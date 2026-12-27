'use server';

import { istBildId, leseBildname } from '@/lib/bild';
import { bildspeicher, frischAb, type Bildspeicher } from '@/lib/bildspeicher';
import { datenmodell, ladeBildquellen } from '@/lib/daten';
import { istAngemeldet } from '@/lib/zugang';
import { leseNutzung, type Bildstelle, type Nutzung } from './nutzung';

// Anders als sonst ohne `revalidatePath`: Es ließe die Seite im selben Zug neu zeichnen, und das kostete jedes Mal
// einen weiteren Zugriff auf den Speicher. Was sich geändert hat, weiß die Seite aus der Antwort.

const NICHT_ANGEMELDET = 'Nicht angemeldet.';
const OHNE_SPEICHER = 'Für Bilder ist kein Speicher eingerichtet.';
const UNBEKANNT = 'Dieses Bild gibt es nicht mehr. Bitte die Seite neu laden.';

const grund = (fehler: unknown) => (fehler instanceof Error ? fehler.message : 'unbekannter Fehler');

/** Ohne diese Auskunft wird nichts gelöscht: Ein Bild, das doch jemand nutzt, käme nicht zurück. */
async function frageNutzung(): Promise<Nutzung | string> {
  try {
    return leseNutzung(await ladeBildquellen());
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

/** Ohne Fehler und ohne Stellen ist das Bild gelöscht. Mit Stellen ist nichts passiert, erst muss jemand zustimmen. */
export type Loeschantwort = { fehler: string; stellen: readonly Bildstelle[] };

/** `genannt` sind die Schlüssel der Stellen, denen beim Nachfragen schon zugestimmt wurde. Kommt eine dazu, wird neu gefragt. */
export async function loescheBild(id: string, genannt: string[]): Promise<Loeschantwort> {
  if (!(await istAngemeldet())) return { fehler: NICHT_ANGEMELDET, stellen: [] };
  if (!istBildId(id)) return { fehler: UNBEKANNT, stellen: [] };
  const speicher = bildspeicher();
  if (!speicher) return { fehler: OHNE_SPEICHER, stellen: [] };
  const nutzung = await frageNutzung();
  if (typeof nutzung === 'string') return { fehler: nutzung, stellen: [] };
  const stellen = nutzung[id] ?? [];
  const zugestimmt = new Set(Array.isArray(genannt) ? genannt : []);
  if (stellen.some(({ schluessel }) => !zugestimmt.has(schluessel))) return { fehler: '', stellen };
  try {
    await speicher.loesche([id]);
  } catch (fehler) {
    return { fehler: `Löschen fehlgeschlagen: ${grund(fehler)}`, stellen: [] };
  }
  return { fehler: '', stellen: [] };
}

/** `frisch` sind Bilder, die niemand nutzt, die aber zu neu sind. `nutzung` ist der neue Stand aller Stellen, `null` bei einem Fehler davor. */
export type Aufraeumantwort = { fehler: string; geloescht: readonly string[]; frisch: readonly string[]; nutzung: Nutzung | null };

/** Die frisch hochgeladenen Bilder, siehe `frischAb`. Im alten Datenmodell gibt es diese Schonfrist nicht. */
async function leseFrische(speicher: Bildspeicher): Promise<ReadonlySet<string>> {
  if (datenmodell !== 'neu') return new Set();
  const ab = frischAb();
  return new Set((await speicher.liste()).filter(({ tag }) => tag >= ab).map(({ id }) => id));
}

/** Löscht die gezeigten Bilder, außer denen, die inzwischen jemand nutzt oder die gerade erst hochgeladen sind. */
export async function raeumeAuf(ids: string[]): Promise<Aufraeumantwort> {
  const nichts = (fehler: string, nutzung: Nutzung | null = null): Aufraeumantwort => ({ fehler, geloescht: [], frisch: [], nutzung });
  if (!(await istAngemeldet())) return nichts(NICHT_ANGEMELDET);
  const gezeigt = Array.isArray(ids) ? ids.filter(istBildId) : [];
  const speicher = bildspeicher();
  if (!speicher) return nichts(OHNE_SPEICHER);
  let frische: ReadonlySet<string>;
  try {
    frische = await leseFrische(speicher);
  } catch (fehler) {
    return nichts(`Nichts gelöscht, denn seit wann die Bilder im Vorrat liegen, ist gerade nicht zu lesen: ${grund(fehler)}`);
  }
  // Zuletzt, damit zwischen dieser Auskunft und dem Löschen möglichst wenig geschieht.
  const nutzung = await frageNutzung();
  if (typeof nutzung === 'string') return nichts(nutzung);
  const ungenutzt = gezeigt.filter((id) => !nutzung[id]);
  const geloescht = ungenutzt.filter((id) => !frische.has(id));
  try {
    await speicher.loesche(geloescht);
  } catch (fehler) {
    return nichts(`Löschen fehlgeschlagen: ${grund(fehler)}`, nutzung);
  }
  return { fehler: '', geloescht, frisch: ungenutzt.filter((id) => frische.has(id)), nutzung };
}
