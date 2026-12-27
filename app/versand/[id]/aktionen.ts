'use server';

import { revalidatePath } from 'next/cache';
import { aendereEmpfaenger, empfaengerPerId } from '@/lib/baserow';
import type { Uebersetzung } from '@/lib/eigentexte';
import { geburtstagsfehler } from '@/lib/geburtstag';
import { LAENGEN, STANDARD, alsKartenJson, fehltNoch, jahrDerKarte, pruefeStand, standVon, type Kartenstand } from '@/lib/karte';
import { mitEntfernung } from '@/lib/heimat';
import { kiAnschreiben, kiAnweisung, kiOrt, kiTag, kiUebersetzung } from '@/lib/ki';
import { leseOrt, mitWohnort } from '@/lib/ort';
import { STANDARD_SPRACHE } from '@/lib/sprache';
import type { Vorschlaege } from '@/lib/stoff';
import { heuteInBerlin } from '@/lib/text';
import { istAngemeldet } from '@/lib/zugang';
import { ANWEISUNG_LAENGE } from './formular';

const NICHT_ANGEMELDET = 'Nicht angemeldet.';
const LEERER_STAND: Kartenstand = { name: '', typ: '', sprache: STANDARD_SPRACHE, anschreiben: '', gruss: '', geburtstag: '', einstellung: STANDARD };

export type Eingaben = Kartenstand & { link: string; telefon: string };

const grund = (fehler: unknown) => (fehler instanceof Error ? fehler.message : 'unbekannter Fehler');

// Die Typen der Aktionen gelten nur im eigenen Code. Von außen kann alles ankommen.
const zeile = (wert: unknown, laenge: number) => (typeof wert === 'string' ? wert.trim().replace(/\s+/g, ' ').slice(0, laenge) : '');

export async function speichereKarte(id: number, roh: Eingaben): Promise<string> {
  if (!(await istAngemeldet())) return NICHT_ANGEMELDET;
  try {
    const e = await empfaengerPerId(id);
    if (!e) return 'Diese Person gibt es in der Tabelle nicht mehr. Bitte zurück zur Übersicht.';
    const { einstellung, sprache: gewaehlt, geburtstag, ...texte } = pruefeStand(roh, standVon(e));
    const heute = heuteInBerlin();
    if (!texte.name) return 'Bitte einen Namen eintragen.';
    const falsch = geburtstagsfehler(geburtstag, heute);
    if (falsch) return falsch;
    const fehlt = fehltNoch({ geburtstag, einstellung });
    if (fehlt) return `Zum Speichern fehlt noch ${fehlt}.`;
    einstellung.fuerJahr = jahrDerKarte({ geburtstag, einstellung }, heute);
    // Der Browser kennt den Heimatort nicht. Was er als Entfernung schickt, zählt deshalb nie.
    // Ebenso die zum Wohnort: Auf der Karte steht, was der Server aus beiden Orten rechnet.
    if (einstellung.ort) einstellung.ort = mitWohnort(mitEntfernung(einstellung.ort), einstellung.wohnort);
    // Ohne das Feld `Sprache` bleibt die Karte deutsch, und das Feld wird nie geschrieben: Baserow ließe es
    // wortlos fallen, und jedes Speichern endete mit der Meldung über ein fehlendes Feld.
    const feldDa = e.sprache !== null;
    const sprache = feldDa ? gewaehlt : STANDARD_SPRACHE;
    const link = zeile(roh?.link, LAENGEN.link);
    await aendereEmpfaenger(e.id, {
      ...texte,
      ...(feldDa && { sprache }),
      // Ebenso der Geburtstag. Ohne das Feld kann ihn hier niemand eintragen.
      ...(e.geburtstag !== null && { geburtstag }),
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

export async function verbessereAnschreiben(roh: Eingaben): Promise<{ fehler: string; anschreiben?: string }> {
  if (!(await istAngemeldet())) return { fehler: NICHT_ANGEMELDET };
  const stand = pruefeStand(roh, LEERER_STAND);
  if (!stand.anschreiben) return { fehler: 'Es gibt noch kein Anschreiben zum Verbessern.' };
  try {
    return { fehler: '', anschreiben: await kiAnschreiben(stand) };
  } catch (fehler) {
    return { fehler: `Das Anschreiben bleibt, wie es war: ${grund(fehler)}` };
  }
}

/** Übersetzt die eigenen Texte, die an `stellen` noch in der alten Sprache stehen. Gespeichert wird hier nichts. */
export async function uebersetzeTexte(roh: Eingaben, stellen: string[]): Promise<{ fehler: string; uebersetzung?: Uebersetzung }> {
  if (!(await istAngemeldet())) return { fehler: NICHT_ANGEMELDET };
  try {
    return { fehler: '', uebersetzung: await kiUebersetzung(pruefeStand(roh, LEERER_STAND), Array.isArray(stellen) ? stellen : []) };
  } catch (fehler) {
    return { fehler: `Die Texte bleiben, wie sie waren: ${grund(fehler)}` };
  }
}

/** Kilometer nach Hause zu gerundeten Koordinaten. `null` ohne `HEIMATORT`, dann entfällt die Angabe. */
export async function rechneEntfernung(breite: number, laenge: number): Promise<number | null> {
  if (!(await istAngemeldet())) return null;
  const ort = leseOrt({ name: 'Ort', breite, laenge });
  return (ort && mitEntfernung(ort).entfernung) ?? null;
}

/** Vorschläge zum Ort für die Auswahlliste. Auf die Karte kommt davon nur, was jemand anhakt. */
export async function schlageOrtVor(roh: Eingaben): Promise<{ fehler: string; vorschlaege?: Vorschlaege }> {
  if (!(await istAngemeldet())) return { fehler: NICHT_ANGEMELDET };
  try {
    return { fehler: '', vorschlaege: await kiOrt(pruefeStand(roh, LEERER_STAND)) };
  } catch (fehler) {
    return { fehler: `Keine Vorschläge: ${grund(fehler)}` };
  }
}

/** Vorschläge zum Geburtstag aus der Tagesseite der Wikipedia. Ohne KI oder ohne Netz folgt ein Satz, warum es keine gibt. */
export async function schlageTagVor(roh: Eingaben): Promise<{ fehler: string; vorschlaege?: Vorschlaege }> {
  if (!(await istAngemeldet())) return { fehler: NICHT_ANGEMELDET };
  try {
    return { fehler: '', vorschlaege: await kiTag(pruefeStand(roh, LEERER_STAND)) };
  } catch (fehler) {
    return { fehler: `Keine Vorschläge: ${grund(fehler)}` };
  }
}
