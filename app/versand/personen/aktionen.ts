'use server';

import { revalidatePath } from 'next/cache';
import { aenderePerson, archivierePerson, datenmodell, ladeAlles, ladePerson, loeschePerson, loeschfolgen, type Genannt, type Loeschergebnis, type Loeschfolgen } from '@/lib/daten';
import { heuteInBerlin } from '@/lib/text';
import { istAngemeldet } from '@/lib/zugang';
import { angabenfehler, leseAngaben, ohneVerborgene, type Angaben, type Angabenfehler } from './angaben';

const FEHLT = 'Diese Person gibt es nicht mehr. Bitte die Seite neu laden.';

/** Warum hier niemand etwas ändern darf. Leer heißt: Es darf. */
async function verweigert(id: number): Promise<string> {
  if (!(await istAngemeldet())) return 'Nicht angemeldet.';
  if (datenmodell !== 'neu') return 'Personen gibt es nur im neuen Datenmodell.';
  return Number.isSafeInteger(id) && id > 0 ? '' : 'Diese Nummer ist ungültig.';
}

const alsText = (fehler: unknown) => (fehler instanceof Error ? fehler.message : 'unbekannter Fehler');

/**
 * Speichert geänderte Angaben. Was nicht in `roh` steht, bleibt. Vor- und Nachname zählen nur, wenn danach „Person“ gilt. Ein
 * leerer `fehler` heißt gespeichert.
 */
export async function speicherePerson(id: number, roh: unknown): Promise<Angabenfehler> {
  const nein = await verweigert(id);
  if (nein) return { feld: '', fehler: nein };
  const gelesen = leseAngaben(roh);
  const falsch = angabenfehler(gelesen, heuteInBerlin());
  if (falsch) return falsch;
  const gescheitert = (fehler: unknown): Angabenfehler => ({ feld: '', fehler: `Speichern fehlgeschlagen: ${alsText(fehler)}` });
  let teil: Partial<Angaben>;
  try {
    const person = await ladePerson(id);
    if (!person) return { feld: '', fehler: FEHLT };
    teil = ohneVerborgene(gelesen, gelesen.typ ?? person.typ);
  } catch (fehler) {
    return gescheitert(fehler);
  }
  if (!Object.keys(teil).length) return { feld: '', fehler: 'Es kam nichts an, das sich speichern lässt.' };
  try {
    await aenderePerson(id, teil);
  } catch (fehler) {
    // Fehlt in Baserow nur eine Spalte, ist der Rest trotzdem gespeichert, und die Seite soll das zeigen. Antwortet Baserow
    // gar nicht, träte beim Neuzeichnen dessen Fehler an die Stelle des Blatts und dieser Meldung.
    if (await ladePerson(id).catch(() => null)) revalidatePath('/versand', 'layout');
    return gescheitert(fehler);
  }
  revalidatePath('/versand', 'layout');
  return { feld: '', fehler: '' };
}

/** Archiviert oder holt zurück. Leer heißt gelungen. */
export async function setzeArchiviert(id: number, an: boolean): Promise<string> {
  const nein = await verweigert(id);
  if (nein) return nein;
  try {
    await archivierePerson(id, an === true);
  } catch (fehler) {
    return `${an === true ? 'Archivieren' : 'Zurückholen'} fehlgeschlagen: ${alsText(fehler)}`;
  }
  revalidatePath('/versand', 'layout');
  return '';
}

export type Personenergebnis =
  | Exclude<Loeschergebnis, { art: 'abgebrochen' }>
  /**
   * `geloescht` zählt die Karten, die weg sind, `null` heißt unbekannt. `rest` ist, was von der Person noch da ist, `null`
   * heißt: nicht nachgesehen oder nicht lesbar.
   */
  | { art: 'abgebrochen'; geloescht: number | null; rest: Loeschfolgen | null; grund: string };

/**
 * Löscht eine archivierte Person mit allen Karten und Antworten. `genannt` ist, was die Rückfrage gezeigt hat.
 *
 * Ohne `revalidatePath`: Das zeichnete die Seite einer Person neu, die es nicht mehr gibt, und führte mit der falschen
 * Meldung zur Liste. Bricht das Löschen ab, nähme ein Fehler beim Zeichnen den Dialog mit dem Stand weg. Der Browser
 * lädt deshalb selbst neu, siehe `Kartei.tsx` und `PersonLoeschen.tsx`.
 */
export async function loescheEndgueltig(id: number, genannt: Genannt): Promise<Personenergebnis> {
  const nein = await verweigert(id);
  if (nein) return { art: 'abgebrochen', geloescht: 0, rest: null, grund: nein };
  const ergebnis = await loeschePerson(id, genannt);
  if (ergebnis.art !== 'abgebrochen') return ergebnis;
  const { geloeschteKarten, grund } = ergebnis;
  const bestand = await ladeAlles().catch(() => null);
  if (!bestand) return { art: 'abgebrochen', geloescht: geloeschteKarten || null, rest: null, grund };
  const liste = Array.isArray(genannt) ? genannt : [];
  // Verloren ging höchstens die Antwort von Baserow, gelöscht ist die Person trotzdem.
  if (!bestand.personen.some((person) => person.id === id)) return { art: 'geloescht', karten: geloeschteKarten, antworten: liste.filter((karte) => karte?.antwort === true).length };
  const rest = loeschfolgen(bestand.karten.filter(({ personId }) => personId === id));
  const nochDa = new Set(rest.karten.map((karte) => karte.id));
  const geloescht = liste.filter((karte) => !nochDa.has(karte?.id)).length;
  return { art: 'abgebrochen', geloescht, rest, grund };
}
