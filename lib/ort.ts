// Der Ort einer Urlaubskarte: Form, Grenzen und was sich daraus rechnen lässt. Läuft im Browser und auf dem Server.
//
// Koordinaten haben überall höchstens zwei Nachkommastellen, das ist etwa ein Kilometer. Dafür sorgt `leseOrt`: Alles,
// was gespeichert, angezeigt oder verschickt wird, geht durch diese Funktion.

import type { Kartenstand } from './karte';
import type { Sprache } from './sprache';
import type { Zahl } from './stoff';
import { fuelle } from './woerterbuch';
import { datumForm, zahlForm, type Tag } from './zahlform';

/** Höchstlänge von Name, Region und Land. */
export const ORT_LAENGE = 40;
const TIEFSTE = -450;
const HOECHSTE = 8900;

export type Punkt = { breite: number; laenge: number };

export type Ort = {
  /** Wie er auf der Karte steht. Nie leer. */
  name: string;
  region: string;
  land: string;
  /** Was groß im Auftakt steht. */
  ebene: 'ort' | 'region';
  /** Dezimalgrad mit zwei Nachkommastellen. Es gibt beide oder keine. */
  breite?: number;
  laenge?: number;
  /** Ganze Meter. */
  hoehe?: number;
  /** Tag als JJJJ-MM-TT, nie eine Uhrzeit. */
  datum?: string;
  /**
   * Kilometer bis nach Hause, auf zehn gerundet. Rechnet nur der Server (`lib/heimat.ts`), weil nur er den Heimatort
   * kennt. Gespeichert wird das Ergebnis, damit die Karte ohne ihn auskommt.
   */
  entfernung?: number;
};

/** Zwei Nachkommastellen. Mehr verlässt den Browser nur für die Frage nach dem Ortsnamen. */
export const rundeGrad = (grad: number) => Math.round(grad * 100) / 100 + 0;

const text = (wert: unknown) => (typeof wert === 'string' ? wert.normalize('NFC').replace(/[\u0000-\u001f\u007f<>{}[\]\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, ORT_LAENGE).trim() : '');
const zahl = (wert: unknown, von: number, bis: number) => (typeof wert === 'number' && wert >= von && wert <= bis ? wert : undefined);

/** Ein Punkt auf der Erde, ungerundet. `null` heißt: keine brauchbaren Koordinaten. */
export function lesePunkt(breite: unknown, laenge: unknown): Punkt | null {
  const [b, l] = [zahl(breite, -90, 90), zahl(laenge, -180, 180)];
  return b === undefined || l === undefined ? null : { breite: b, laenge: l };
}

/** Schneidet eine Uhrzeit ab und lehnt Tage ab, die es nicht gibt. */
export function leseDatum(wert: unknown): Tag & { jahr: number } | null {
  const [, j, m, t] = (typeof wert === 'string' && wert.match(/^(\d{4})-(\d{2})-(\d{2})(?!\d)/)) || [];
  const [jahr, monat, tag] = [Number(j), Number(m), Number(t)];
  const probe = new Date(Date.UTC(jahr, monat - 1, tag));
  return j && jahr >= 1900 && probe.getUTCMonth() === monat - 1 && probe.getUTCDate() === tag ? { jahr, monat, tag } : null;
}

/** `null` ohne Ortsnamen. Alles andere darf fehlen, Ungültiges fällt einzeln weg. */
export function leseOrt(roh: unknown): Ort | null {
  if (typeof roh !== 'object' || roh === null) return null;
  const d = roh as Record<string, unknown>;
  const name = text(d.name);
  if (!name) return null;
  const punkt = lesePunkt(d.breite, d.laenge);
  const hoehe = zahl(d.hoehe, TIEFSTE, HOECHSTE);
  const datum = leseDatum(d.datum);
  const entfernung = zahl(d.entfernung, 5, 20100);
  const region = text(d.region);
  return {
    name, region, land: text(d.land),
    // Ohne Region bliebe der Auftakt leer.
    ebene: d.ebene === 'region' && region ? 'region' : 'ort',
    ...(punkt && { breite: rundeGrad(punkt.breite), laenge: rundeGrad(punkt.laenge) }),
    ...(hoehe !== undefined && { hoehe: Math.round(hoehe) + 0 }),
    ...(datum && { datum: String(d.datum).slice(0, 10) }),
    // Ohne Koordinaten gibt es nichts, wozu die Entfernung gehört.
    ...(punkt && entfernung !== undefined && { entfernung: Math.round(entfernung / 10) * 10 }),
  };
}

/** Was groß im Auftakt, im Seitentitel und in der Linkvorschau steht. */
export const ortsname = (ort: Ort) => (ort.ebene === 'region' ? ort.region : ort.name);

/** Zweite Zeile im Auftakt: „Andalusien, Spanien · 11.1.2026“. Was schon groß dasteht, wiederholt sie nicht. */
export function ortszeile(ort: Ort, sprache: Sprache): string {
  const wo = [...new Set([ort.region, ort.land])].filter((teil) => teil && teil !== ortsname(ort)).join(', ');
  const tag = leseDatum(ort.datum);
  return [wo, tag && datumForm(tag, sprache)].filter(Boolean).join(' · ');
}

/** Kürzester Weg über die Erdkugel in km, auf zehn gerundet. Unter fünf Kilometern gibt es keine Angabe. */
export function entfernungZwischen(a: Punkt, b: Punkt): number | undefined {
  const rad = (grad: number) => (grad * Math.PI) / 180;
  const h = Math.sin(rad(b.breite - a.breite) / 2) ** 2
    + Math.cos(rad(a.breite)) * Math.cos(rad(b.breite)) * Math.sin(rad(b.laenge - a.laenge) / 2) ** 2;
  return Math.round((2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))) / 10) * 10 || undefined;
}

// Wortgetreu aus `docs/texte-urlaub.md`, Abschnitt 5.
const TEXTE: Readonly<Record<Sprache, { hoehe: string; entfernung: string }>> = {
  de: { hoehe: '{n} m über dem Meer', entfernung: '{n} km von zu Hause' },
  en: { hoehe: '{n} m above sea level', entfernung: '{n} km from home' },
  es: { hoehe: '{n} m sobre el nivel del mar', entfernung: 'a {n} km de casa' },
};

/** Achtung: „O“ heißt im Deutschen Osten und im Spanischen Westen. */
const RICHTUNG: Readonly<Record<Sprache, { nord: string; sued: string; ost: string; west: string }>> = {
  de: { nord: 'N', sued: 'S', ost: 'O', west: 'W' },
  en: { nord: 'N', sued: 'S', ost: 'E', west: 'W' },
  es: { nord: 'N', sued: 'S', ost: 'E', west: 'O' },
};

/** „51,80° N · 10,33° O“ */
function koordinaten({ breite, laenge }: Punkt, sprache: Sprache): string {
  const r = RICHTUNG[sprache];
  const grad = (wert: number, richtung: string) => `${zahlForm(Math.abs(wert), sprache, 2)}° ${richtung}`;
  return `${grad(breite, breite < 0 ? r.sued : r.nord)} · ${grad(laenge, laenge < 0 ? r.west : r.ost)}`;
}

/** Alles, was sich aus dem Ort rechnen lässt. Groß steht die Höhe, ohne sie das Datum. */
export function ortszahlen({ sprache, einstellung: { ort } }: Kartenstand): Zahl[] {
  if (!ort) return [];
  const zahlen: Zahl[] = [];
  if (ort.hoehe !== undefined) {
    const n = zahlForm(ort.hoehe, sprache);
    const [, zusatz] = TEXTE[sprache].hoehe.split('{n} m ');
    zahlen.push({ id: 'hoehe', name: 'Höhe', gross: `${n} m`, zusatz, zeile: fuelle(TEXTE[sprache].hoehe, { n }) });
  }
  const punkt = lesePunkt(ort.breite, ort.laenge);
  if (punkt) zahlen.push({ id: 'koordinaten', name: 'Koordinaten', gross: '', zeile: koordinaten(punkt, sprache) });
  const tag = leseDatum(ort.datum);
  if (tag) {
    const datum = datumForm(tag, sprache);
    zahlen.push({ id: 'datum', name: 'Datum', gross: datum, zeile: datum });
  }
  if (ort.entfernung !== undefined) {
    const n = zahlForm(ort.entfernung, sprache);
    zahlen.push({ id: 'entfernung', name: 'Entfernung nach Hause', gross: `${n} km`, zeile: fuelle(TEXTE[sprache].entfernung, { n }) });
  }
  return zahlen;
}
