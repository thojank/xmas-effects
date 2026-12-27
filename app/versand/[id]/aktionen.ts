'use server';

import { revalidatePath } from 'next/cache';
import { INZWISCHEN_FEST, NUR_VORGEMERKT, datenmodell, karteZuId, speichereGestaltung, type Gestaltungseingaben, type Speicherwunsch } from '@/lib/daten';
import type { Uebersetzung } from '@/lib/eigentexte';
import { LAENGEN, STANDARD, pruefeStand, standVon, type Kartenstand } from '@/lib/karte';
import { mitEntfernung } from '@/lib/heimat';
import { kiAnschreiben, kiAnweisung, kiOrt, kiTag, kiUebersetzung } from '@/lib/ki';
import { leseOrt } from '@/lib/ort';
import { STANDARD_SPRACHE } from '@/lib/sprache';
import type { Vorschlaege } from '@/lib/stoff';
import { istAngemeldet } from '@/lib/zugang';
import { ANWEISUNG_LAENGE } from './formular';

const NICHT_ANGEMELDET = 'Nicht angemeldet.';
const LEERER_STAND: Kartenstand = { name: '', typ: '', sprache: STANDARD_SPRACHE, anschreiben: '', gruss: '', geburtstag: '', einstellung: STANDARD };

export type Eingaben = Gestaltungseingaben;

const grund = (fehler: unknown) => (fehler instanceof Error ? fehler.message : 'unbekannter Fehler');

// Die Typen der Aktionen gelten nur im eigenen Code. Von außen kann alles ankommen.
const zeile = (wert: unknown, laenge: number) => (typeof wert === 'string' ? wert.trim().replace(/\s+/g, ' ').slice(0, laenge) : '');

const KARTE_FEHLT = datenmodell === 'neu'
  ? 'Diese Karte gibt es nicht mehr. Bitte zurück zur Übersicht.'
  : 'Diese Person gibt es in der Tabelle nicht mehr. Bitte zurück zur Übersicht.';

/** Im neuen Datenmodell zeigen auch die Seiten der Person und der Aussendung, wie die Karte dasteht. */
function frischeAuf(): void {
  if (datenmodell === 'neu') revalidatePath('/versand', 'layout');
  else revalidatePath('/versand');
}

/** `neu` gibt es nur im neuen Datenmodell. Fehlt es, lässt sich dort keine feste Karte ändern. */
export async function speichereKarte(id: number, roh: Eingaben, neu?: Speicherwunsch): Promise<string> {
  if (!(await istAngemeldet())) return NICHT_ANGEMELDET;
  try {
    const e = await karteZuId(id);
    if (!e) return KARTE_FEHLT;
    const eingaben = { ...pruefeStand(roh, standVon(e)), link: zeile(roh?.link, LAENGEN.link), telefon: zeile(roh?.telefon, LAENGEN.telefon) };
    const abgelehnt = await speichereGestaltung(e, eingaben, { warFest: neu?.warFest === true, uebernimmPerson: neu?.uebernimmPerson === true });
    if (abgelehnt) {
      // Mit der frischen Seite steht der Hinweis auf die verschickte Karte da. Erst danach gilt ein zweites Speichern als bewusst.
      if (abgelehnt === INZWISCHEN_FEST || abgelehnt === NUR_VORGEMERKT) frischeAuf();
      return abgelehnt;
    }
  } catch (fehler) {
    // Fehlt nur ein Feld in Baserow, ist der Rest gespeichert. Die Übersicht soll das zeigen.
    frischeAuf();
    return `Speichern fehlgeschlagen: ${grund(fehler)}`;
  }
  frischeAuf();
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
