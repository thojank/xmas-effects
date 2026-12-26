'use server';

import { revalidatePath } from 'next/cache';
import { aendereEmpfaenger, empfaengerPerId, ladeTabelle, legeEmpfaengerAn } from '@/lib/baserow';
import { LAENGEN } from '@/lib/karte';
import { STANDARD_SPRACHE, leseSprache } from '@/lib/sprache';
import { jetztInBerlin, neuerCode } from '@/lib/text';
import { ZUSTAENDE, zustand, type Typ } from '@/lib/typen';
import { istAngemeldet } from '@/lib/zugang';

const NICHT_ANGEMELDET = 'Nicht angemeldet.';
const UNBEKANNT = 'Diese Person gibt es in der Tabelle nicht mehr. Bitte die Seite neu laden.';

const alsText = (fehler: unknown) => `Speichern fehlgeschlagen: ${fehler instanceof Error ? fehler.message : 'unbekannter Fehler'}`;

/** `angelegt` ist der Name nach Erfolg, sonst leer. */
export type AnlegeStand = { fehler: string; angelegt: string };

export async function neuerEmpfaenger(_vorher: AnlegeStand, daten: FormData): Promise<AnlegeStand> {
  if (!(await istAngemeldet())) return { fehler: NICHT_ANGEMELDET, angelegt: '' };
  const feld = (schluessel: string, laenge: number) =>
    String(daten.get(schluessel) ?? '').trim().replace(/\s+/g, ' ').slice(0, laenge);
  const name = feld('name', LAENGEN.name);
  if (!name) return { fehler: 'Bitte einen Namen eintragen.', angelegt: '' };
  const wahl = daten.get('typ');
  const typ: Typ = wahl === 'person' || wahl === 'familie' ? wahl : '';
  const sprache = leseSprache(daten.get('sprache'));
  const link = feld('link', LAENGEN.link);
  const telefon = feld('telefon', LAENGEN.telefon);
  try {
    const { vergeben } = await ladeTabelle();
    // Leeres bleibt weg. So klappt das Anlegen nur mit Namen auch, solange ein neues Feld in Baserow fehlt.
    await legeEmpfaengerAn({
      name,
      kuerzel: neuerCode(vergeben),
      ...(typ && { typ }),
      // Deutsch ist das leere Feld. Geschrieben wird nur eine andere Sprache.
      ...(sprache !== STANDARD_SPRACHE && { sprache }),
      ...(link && { link }),
      ...(telefon && { telefon }),
    });
  } catch (fehler) {
    // Fehlt nur ein Feld, ist die Zeile trotzdem entstanden. Die Liste soll sie zeigen, sonst legt man sie doppelt an.
    revalidatePath('/versand');
    return { fehler: alsText(fehler), angelegt: '' };
  }
  revalidatePath('/versand');
  return { fehler: '', angelegt: name };
}

export async function merkeKopiert(id: number): Promise<string> {
  if (!(await istAngemeldet())) return NICHT_ANGEMELDET;
  try {
    const e = await empfaengerPerId(id);
    if (!e) return UNBEKANNT;
    if (zustand(e) !== 'neu') return '';
    await aendereEmpfaenger(e.id, { status: ZUSTAENDE.kopiert });
  } catch (fehler) {
    return alsText(fehler);
  }
  revalidatePath('/versand');
  return '';
}

export async function setzeVerschickt(id: number, an: boolean): Promise<string> {
  if (!(await istAngemeldet())) return NICHT_ANGEMELDET;
  try {
    const e = await empfaengerPerId(id);
    if (!e) return UNBEKANNT;
    // Geöffnet bleibt geöffnet und geantwortet bleibt geantwortet, auch wenn „verschickt“ zurückgenommen wird.
    const bisher = zustand(e);
    const status = ZUSTAENDE[bisher === 'geoeffnet' || bisher === 'geantwortet' ? bisher : an ? 'verschickt' : 'kopiert'];
    await aendereEmpfaenger(e.id, {
      // Ein zweiter Klick aus einem alten Fenster verschiebt den Zeitpunkt nicht.
      angeschrieben: an ? e.angeschrieben || jetztInBerlin() : '',
      ...(status !== e.status && { status }),
    });
  } catch (fehler) {
    return alsText(fehler);
  }
  revalidatePath('/versand');
  return '';
}
