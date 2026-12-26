'use server';

import { revalidatePath } from 'next/cache';
import { aendereEmpfaenger, empfaengerPerId } from '@/lib/baserow';
import { LAENGEN, STANDARD, alsKartenJson, pruefeStand, standVon, type Kartenstand } from '@/lib/karte';
import { kiAnschreiben, kiAnweisung } from '@/lib/ki';
import { STANDARD_SPRACHE, type Sprache } from '@/lib/sprache';
import type { Typ } from '@/lib/typen';
import { istAngemeldet } from '@/lib/zugang';
import { ANWEISUNG_LAENGE } from './formular';

const NICHT_ANGEMELDET = 'Nicht angemeldet.';
const LEERER_STAND: Kartenstand = { name: '', typ: '', sprache: STANDARD_SPRACHE, anschreiben: '', gruss: '', einstellung: STANDARD };

export type Eingaben = Kartenstand & { link: string; telefon: string };

const grund = (fehler: unknown) => (fehler instanceof Error ? fehler.message : 'unbekannter Fehler');

// Die Typen der Aktionen gelten nur im eigenen Code. Von außen kann alles ankommen.
const zeile = (wert: unknown, laenge: number) => (typeof wert === 'string' ? wert.trim().replace(/\s+/g, ' ').slice(0, laenge) : '');

export async function speichereKarte(id: number, roh: Eingaben): Promise<string> {
  if (!(await istAngemeldet())) return NICHT_ANGEMELDET;
  try {
    const e = await empfaengerPerId(id);
    if (!e) return 'Diese Person gibt es in der Tabelle nicht mehr. Bitte zurück zur Übersicht.';
    const { einstellung, sprache: gewaehlt, ...texte } = pruefeStand(roh, standVon(e));
    if (!texte.name) return 'Bitte einen Namen eintragen.';
    // Ohne das Feld `Sprache` bleibt die Karte deutsch, und das Feld wird nie geschrieben: Baserow ließe es
    // wortlos fallen, und jedes Speichern endete mit der Meldung über ein fehlendes Feld.
    const feldDa = e.sprache !== null;
    const sprache = feldDa ? gewaehlt : STANDARD_SPRACHE;
    const link = zeile(roh?.link, LAENGEN.link);
    await aendereEmpfaenger(e.id, {
      ...texte,
      ...(feldDa && { sprache }),
      link,
      telefon: zeile(roh?.telefon, LAENGEN.telefon),
      // Der alte Instagram-Name belegt einen leeren Link vor. Wer den Link leert, will ihn nicht zurückbekommen.
      karte: alsKartenJson(link ? einstellung : { ...einstellung, insta: '' }, sprache),
    });
  } catch (fehler) {
    // Fehlt nur ein Feld in Baserow, ist der Rest gespeichert. Die Übersicht soll das zeigen.
    revalidatePath('/versand');
    return `Speichern fehlgeschlagen: ${grund(fehler)}`;
  }
  revalidatePath('/versand');
  return '';
}

export async function frageKi(roh: Eingaben, anweisung: string): Promise<{ fehler: string; stand?: Kartenstand }> {
  if (!(await istAngemeldet())) return { fehler: NICHT_ANGEMELDET };
  try {
    // Einzeln übergeben, damit das Telefon nie beim Modell landet.
    const stand = await kiAnweisung({
      stand: pruefeStand(roh, LEERER_STAND),
      link: zeile(roh?.link, LAENGEN.link),
      anweisung: zeile(anweisung, ANWEISUNG_LAENGE),
    });
    return { fehler: '', stand };
  } catch (fehler) {
    return { fehler: `Die KI hat nichts geändert: ${grund(fehler)}` };
  }
}

export async function verbessereAnschreiben(text: string, typ: Typ, sprache: Sprache): Promise<{ fehler: string; anschreiben?: string }> {
  if (!(await istAngemeldet())) return { fehler: NICHT_ANGEMELDET };
  const stand = pruefeStand({ anschreiben: text, typ, sprache }, LEERER_STAND);
  if (!stand.anschreiben) return { fehler: 'Es gibt noch kein Anschreiben zum Verbessern.' };
  try {
    return { fehler: '', anschreiben: await kiAnschreiben(stand) };
  } catch (fehler) {
    return { fehler: `Das Anschreiben bleibt, wie es war: ${grund(fehler)}` };
  }
}
