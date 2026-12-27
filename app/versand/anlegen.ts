'use server';

import { revalidatePath } from 'next/cache';
import { anlassZu } from '@/lib/anlass';
import { datenmodell, ladeAlles, legeKartenAn, legePersonAn, type Bestand } from '@/lib/daten';
import { GEBURTSTAG_LAENGE, geburtstagsfehler, ordneGeburtstag } from '@/lib/geburtstag';
import { LAENGEN } from '@/lib/karte';
import { STANDARD_SPRACHE, leseSprache } from '@/lib/sprache';
import { heuteInBerlin } from '@/lib/text';
import type { Typ } from '@/lib/typen';
import { istAngemeldet } from '@/lib/zugang';
import { aussendungstitel } from './aussendungen/angaben';

/** Eine vorhandene Person mit demselben Namen und das, woran man sie erkennt. */
export type Namensvetter = { id: number; name: string; angaben: readonly string[] };

export type Anlageergebnis =
  /** Es ist nichts angelegt, außer der Text sagt etwas anderes. `feld` ist das Feld, um das es geht. */
  | { art: 'fehler'; fehler: string; feld: '' | 'name' | 'geburtstag' | 'aussendung' }
  /** Es ist nichts angelegt. Weiter geht es, wenn alle diese Nummern in `genannt` stehen. */
  | { art: 'gleich'; name: string; gleiche: readonly Namensvetter[] }
  /** `karte` ist `keine`, wenn keine gewünscht war. Bei `gescheitert` ist nur die Person da. `grund` sagt, was fehlt. */
  | { art: 'angelegt'; personId: number; name: string; karte: 'da' | 'keine' | 'gescheitert' | 'unklar'; grund: string };

const fehlschlag = (fehler: string, feld: '' | 'name' | 'geburtstag' | 'aussendung' = ''): Anlageergebnis => ({ art: 'fehler', fehler, feld });

/** Groß- und Kleinschreibung und doppelte Leerzeichen zählen nicht als Unterschied, wie beim Umzug. */
const namensform = (name: string) => name.normalize('NFC').toLocaleLowerCase('de').replace(/\s+/g, ' ').trim();

function findeGleiche(name: string, { personen, karten }: Bestand): Namensvetter[] {
  return personen.filter((person) => namensform(person.name) === namensform(name)).map((person) => {
    const anzahl = karten.filter(({ personId }) => personId === person.id).length;
    return {
      id: person.id,
      name: person.name,
      angaben: [
        person.archiviert && 'archiviert', person.geburtstag, person.wohnort?.name ?? '', person.telefon,
        anzahl === 0 ? 'keine Karte' : anzahl === 1 ? '1 Karte' : `${anzahl} Karten`,
      ].filter(Boolean),
    };
  });
}

/**
 * Legt eine Person an und auf Wunsch gleich ihre Karte. Felder: `name`, `typ`, `sprache`, `telefon`, `link`, `geburtstag`
 * und `aussendung`, eine Nummer oder leer für „Noch keine Karte“. `genannt` sind die Personen gleichen Namens, nach denen
 * schon gefragt wurde.
 *
 * Alles, woran die Karte scheitern kann, wird vor der Person geprüft. Danach bleibt nur ein Ausfall von Baserow.
 */
export async function legeNeuePersonAn(daten: FormData, genannt: readonly number[]): Promise<Anlageergebnis> {
  if (!(await istAngemeldet())) return fehlschlag('Nicht angemeldet.');
  if (datenmodell !== 'neu') return fehlschlag('Personen gibt es nur im neuen Datenmodell.');
  const feld = (schluessel: string, laenge: number) => String(daten.get(schluessel) ?? '').trim().replace(/\s+/g, ' ').slice(0, laenge).trim();
  const name = feld('name', LAENGEN.name);
  if (!name) return fehlschlag('Bitte einen Namen eintragen.', 'name');
  const geburtstag = ordneGeburtstag(feld('geburtstag', GEBURTSTAG_LAENGE));
  const falsch = geburtstagsfehler(geburtstag, heuteInBerlin());
  if (falsch) return fehlschlag(falsch, 'geburtstag');
  const wahl = daten.get('typ');
  const typ: Typ = wahl === 'person' || wahl === 'familie' ? wahl : '';
  const sprache = leseSprache(daten.get('sprache'));
  const telefon = feld('telefon', LAENGEN.telefon);
  const link = feld('link', LAENGEN.link);
  const ziel = feld('aussendung', 20);

  try {
    const bestand = await ladeAlles();
    const aussendung = ziel ? bestand.aussendungen.find(({ id }) => String(id) === ziel) : undefined;
    if (ziel && !aussendung) return fehlschlag('Diese Aussendung gibt es nicht mehr. Bitte eine andere wählen oder die Seite neu laden.', 'aussendung');
    const titel = aussendung && aussendungstitel(bestand.aussendungen).get(aussendung.id);
    if (aussendung && !aussendung.jahr) return fehlschlag(`Der Aussendung „${titel}“ fehlt das Jahr. Bitte erst dort eintragen.`, 'aussendung');
    if (aussendung && !geburtstag && anlassZu(aussendung.anlass).braucht === 'geburtstag') {
      return fehlschlag(`Ohne Geburtstag gibt es keine Karte in „${titel}“, denn sie zeigt das Datum. Trag ihn ein oder wähle „Noch keine Karte“.`, 'geburtstag');
    }

    const gleiche = findeGleiche(name, bestand);
    // Auch wer zwischen Frage und Antwort dazukam, gehört genannt. Das fängt zugleich den zweiten Versuch nach einem Ausfall ab.
    const schonGenannt = new Set(Array.isArray(genannt) ? genannt : []);
    if (gleiche.some(({ id }) => !schonGenannt.has(id))) return { art: 'gleich', name, gleiche };

    const personId = await legePersonAn({
      name,
      // Leeres bleibt weg. So klappt das Anlegen auch, solange in Baserow ein Feld fehlt, das hier niemand ausgefüllt hat.
      ...(typ && { typ }),
      ...(sprache !== STANDARD_SPRACHE && { sprache }),
      ...(telefon && { telefon }),
      ...(link && { link }),
      ...(geburtstag && { geburtstag }),
    });
    // Wirft nie. Ab hier ist die Person da, und das muss jede Antwort sagen.
    const { angelegt, fehler } = aussendung ? await legeKartenAn(aussendung.id, [personId], []) : { angelegt: 0, fehler: '' };
    revalidatePath('/versand', 'layout');
    return { art: 'angelegt', personId, name, karte: !aussendung ? 'keine' : angelegt === null ? 'unklar' : angelegt ? 'da' : 'gescheitert', grund: fehler };
  } catch (fehler) {
    // Fehlt nur ein Feld, ist die Person trotzdem entstanden. Die Liste soll sie zeigen.
    revalidatePath('/versand', 'layout');
    return fehlschlag(`Anlegen fehlgeschlagen: ${fehler instanceof Error ? fehler.message : 'unbekannter Fehler'}`);
  }
}
