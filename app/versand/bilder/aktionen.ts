'use server';

import { ladeTabelle } from '@/lib/baserow';
import { istBildId, leseBildname } from '@/lib/bild';
import { bildspeicher } from '@/lib/bildspeicher';
import { istAngemeldet } from '@/lib/zugang';
import { leseNutzung, type Bildkarte, type Nutzung } from './nutzung';

// Anders als sonst ohne `revalidatePath`: Es ließe die Seite im selben Zug neu zeichnen, und das kostete jedes Mal
// einen weiteren Zugriff auf den Speicher. Was sich geändert hat, weiß die Seite aus der Antwort.

const NICHT_ANGEMELDET = 'Nicht angemeldet.';
const OHNE_SPEICHER = 'Für Bilder ist kein Speicher eingerichtet.';
const UNBEKANNT = 'Dieses Bild gibt es nicht mehr. Bitte die Seite neu laden.';

const grund = (fehler: unknown) => (fehler instanceof Error ? fehler.message : 'unbekannter Fehler');

/** Ohne diese Auskunft wird nichts gelöscht: Ein Bild, das doch auf einer Karte steht, käme nicht zurück. */
async function frageNutzung(): Promise<Nutzung | string> {
  try {
    return leseNutzung((await ladeTabelle()).liste);
  } catch (fehler) {
    return `Nichts gelöscht, denn welche Karten Bilder nutzen, ist gerade nicht zu lesen: ${grund(fehler)}`;
  }
}

/** Gibt eine Fehlermeldung zurück, leer heißt: umbenannt. */
export async function benenneBild(id: string, name: string): Promise<string> {
  if (!(await istAngemeldet())) return NICHT_ANGEMELDET;
  const neu = leseBildname(name);
  if (!neu) return 'Bitte einen Namen eintragen.';
  if (!istBildId(id)) return UNBEKANNT;
  const speicher = bildspeicher();
  if (!speicher) return OHNE_SPEICHER;
  try {
    return (await speicher.benenne(id, neu)) ? '' : UNBEKANNT;
  } catch (fehler) {
    return `Umbenennen fehlgeschlagen: ${grund(fehler)}`;
  }
}

/** Ohne Fehler und ohne Karten ist das Bild gelöscht. Mit Karten ist nichts passiert, erst muss jemand zustimmen. */
export type Loeschantwort = { fehler: string; karten: readonly Bildkarte[] };

/** `genannt` sind die Nummern der Karten, denen beim Nachfragen schon zugestimmt wurde. Kommt eine dazu, wird neu gefragt. */
export async function loescheBild(id: string, genannt: number[]): Promise<Loeschantwort> {
  if (!(await istAngemeldet())) return { fehler: NICHT_ANGEMELDET, karten: [] };
  if (!istBildId(id)) return { fehler: UNBEKANNT, karten: [] };
  const speicher = bildspeicher();
  if (!speicher) return { fehler: OHNE_SPEICHER, karten: [] };
  const nutzung = await frageNutzung();
  if (typeof nutzung === 'string') return { fehler: nutzung, karten: [] };
  const karten = nutzung[id] ?? [];
  const zugestimmt = new Set(Array.isArray(genannt) ? genannt : []);
  if (karten.some((karte) => !zugestimmt.has(karte.id))) return { fehler: '', karten };
  try {
    await speicher.loesche([id]);
  } catch (fehler) {
    return { fehler: `Löschen fehlgeschlagen: ${grund(fehler)}`, karten: [] };
  }
  return { fehler: '', karten: [] };
}

/** `nutzung` ist der neue Stand aller Karten, `null` bei einem Fehler davor. */
export type Aufraeumantwort = { fehler: string; geloescht: readonly string[]; nutzung: Nutzung | null };

/** Löscht die gezeigten Bilder, außer denen, die inzwischen auf einer Karte stehen. */
export async function raeumeAuf(ids: string[]): Promise<Aufraeumantwort> {
  const nichts = (fehler: string, nutzung: Nutzung | null = null) => ({ fehler, geloescht: [], nutzung });
  if (!(await istAngemeldet())) return nichts(NICHT_ANGEMELDET);
  const gezeigt = Array.isArray(ids) ? ids.filter(istBildId) : [];
  const speicher = bildspeicher();
  if (!speicher) return nichts(OHNE_SPEICHER);
  const nutzung = await frageNutzung();
  if (typeof nutzung === 'string') return nichts(nutzung);
  const geloescht = gezeigt.filter((id) => !nutzung[id]);
  try {
    await speicher.loesche(geloescht);
  } catch (fehler) {
    return nichts(`Löschen fehlgeschlagen: ${grund(fehler)}`, nutzung);
  }
  return { fehler: '', geloescht, nutzung };
}
