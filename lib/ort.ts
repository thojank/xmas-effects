// Der Ort einer Urlaubskarte: Form, Grenzen und was sich daraus rechnen lässt. Läuft im Browser und auf dem Server.
//
// Koordinaten haben überall höchstens zwei Nachkommastellen, das ist etwa ein Kilometer. Dafür sorgt `leseOrt`: Alles,
// was gespeichert, angezeigt oder verschickt wird, geht durch diese Funktion.

import type { Kartenstand } from './karte';
import { anspracheVon, type Ansprache, type Sprache } from './sprache';
import type { Zahl } from './stoff';
import { fuelle } from './woerterbuch';
import { datumForm, zahlForm, type Tag } from './zahlform';

/** Höchstlänge von Name, Region und Land. */
export const ORT_LAENGE = 40;
const TIEFSTE = -450;
const HOECHSTE = 8900;
const KENNUNG_MUSTER = /^[A-Z]{2}$/;
/** Dafür hat `Intl.DisplayNames` einen Namen, es sind aber keine Länder: Bündnisse, Sammelgebiete und Platzhalter. */
const KEIN_LAND: ReadonlySet<string> = new Set(['EU', 'EZ', 'QO', 'UN', 'XA', 'XB', 'ZZ']);

export type Punkt = { breite: number; laenge: number };

export type Ort = {
  /** Wie er auf der Karte steht. Nie leer. */
  name: string;
  region: string;
  land: string;
  /** Zweistellige Kennung des Landes, etwa „ES“. Nur mit ihr lässt es sich in einer anderen Sprache nennen. */
  landkennung?: string;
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
  /**
   * Kilometer bis zum Wohnort des Empfängers, siehe `mitWohnort`. Fehlt ohne Wohnort. `null` heißt: Es gibt einen, aber
   * keine Angabe. Dann steht auch die Entfernung nach Hause nicht da.
   */
  zumEmpfaenger?: number | null;
};

/** Wo der Empfänger wohnt. Privat: steht nur in der Einstellung, nie auf der Karte, im Entwurf oder in einem Auftrag. */
export type Wohnort = { name: string } & Punkt;

/** Ein Treffer der Ortssuche. Region und Land helfen nur beim Wählen, gespeichert werden sie nicht. */
export type Ortstreffer = Wohnort & { region: string; land: string };

/** Zwei Nachkommastellen. Mehr verlässt den Browser nur für die Frage nach dem Ortsnamen. */
export const rundeGrad = (grad: number) => Math.round(grad * 100) / 100 + 0;

const text = (wert: unknown, laenge = ORT_LAENGE) => (typeof wert === 'string' ? wert.normalize('NFC').replace(/[\u0000-\u001f\u007f<>{}[\]\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, laenge).trim() : '');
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
  // Was dasteht, aber nicht stimmt, wird zu `null`: Sonst nennte die Karte plötzlich die Entfernung nach Hause.
  const zumEmpfaenger = zahl(d.zumEmpfaenger, 10, 20100);
  const region = text(d.region);
  return {
    name, region, land: text(d.land),
    ...(typeof d.landkennung === 'string' && KENNUNG_MUSTER.test(d.landkennung) && { landkennung: d.landkennung }),
    // Ohne Region bliebe der Auftakt leer.
    ebene: d.ebene === 'region' && region ? 'region' : 'ort',
    ...(punkt && { breite: rundeGrad(punkt.breite), laenge: rundeGrad(punkt.laenge) }),
    ...(hoehe !== undefined && { hoehe: Math.round(hoehe) + 0 }),
    ...(datum && { datum: String(d.datum).slice(0, 10) }),
    // Ohne Koordinaten gibt es nichts, wozu die Entfernung gehört.
    ...(punkt && entfernung !== undefined && { entfernung: Math.round(entfernung / 10) * 10 }),
    ...(d.zumEmpfaenger !== undefined && { zumEmpfaenger: punkt && zumEmpfaenger !== undefined ? Math.round(zumEmpfaenger / 10) * 10 : null }),
  };
}

/** `null`, wenn Name oder Koordinaten fehlen. */
export function leseWohnort(roh: unknown): Wohnort | null {
  if (typeof roh !== 'object' || roh === null) return null;
  const d = roh as Record<string, unknown>;
  const [name, punkt] = [text(d.name), lesePunkt(d.breite, d.laenge)];
  return name && punkt ? { name, breite: rundeGrad(punkt.breite), laenge: rundeGrad(punkt.laenge) } : null;
}

/** Prüft einen Treffer der Ortssuche, auf dem Server wie im Browser. */
export function leseTreffer(roh: unknown): Ortstreffer | null {
  const wohnort = leseWohnort(roh);
  if (!wohnort) return null;
  const { region, land } = roh as Record<string, unknown>;
  // In der Region stehen auch Kreis und Stadt, damit sich gleichnamige Orte unterscheiden.
  return { ...wohnort, region: text(region, 3 * ORT_LAENGE), land: text(land) };
}

/** Nennt zu einer Kennung das Land, gekürzt wie in `leseOrt`. Leer heißt unbekannt. */
function landnamen(sprache: Sprache): (kennung: string) => string {
  const namen = new Intl.DisplayNames(sprache, { type: 'region', fallback: 'none' });
  // Bei allem, was keine zwei Buchstaben sind, wirft `of` einen Fehler.
  return (kennung) => (KENNUNG_MUSTER.test(kennung) && !KEIN_LAND.has(kennung) ? text(namen.of(kennung)) : '');
}

/** Aus „Spanien“, „Spain“ oder „España“ wird je nach Sprache „ES“. Leer heißt unbekannt. */
export function landkennungZu(land: string, sprache: Sprache): string {
  const gesucht = text(land).toLowerCase();
  if (!gesucht) return '';
  const nameZu = landnamen(sprache);
  const buchstaben = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  // Veraltete Kennungen tragen denselben Namen wie ihre Nachfolger, „DD“ etwa heißt auch „Deutschland“. `Intl.Locale`
  // ersetzt sie, es zählt also nur, was dabei bleibt, wie es ist.
  return buchstaben.flatMap((a) => buchstaben.map((b) => a + b))
    .find((kennung) => nameZu(kennung).toLowerCase() === gesucht && new Intl.Locale(`und-${kennung}`).region === kennung) ?? '';
}

/**
 * Der Ort für eine Karte in anderer Sprache. Das Land kommt aus der Kennung, ohne sie entfällt es, sonst stünde
 * „Spanien“ auf einer englischen Karte. Name und Region bleiben, wie sie getippt sind.
 */
export function ortInSprache(ort: Ort, sprache: Sprache): Ort {
  return { ...ort, land: ort.landkennung ? landnamen(sprache)(ort.landkennung) : '' };
}

/** Was groß im Auftakt, im Seitentitel und in der Linkvorschau steht. */
export const ortsname = (ort: Ort) => (ort.ebene === 'region' ? ort.region : ort.name);

/** Zweite Zeile im Auftakt: „Andalusien, Spanien · 11.1.2026“. Was schon groß dasteht, wiederholt sie nicht. */
export function ortszeile(ort: Ort, sprache: Sprache): string {
  const wo = [...new Set([ort.region, ort.land])].filter((teil) => teil && teil !== ortsname(ort)).join(', ');
  const tag = leseDatum(ort.datum);
  return [wo, tag && datumForm(tag, sprache)].filter(Boolean).join(' · ');
}

/** Kürzester Weg über die Erdkugel in km, ungerundet. */
function kilometerZwischen(a: Punkt, b: Punkt): number {
  const rad = (grad: number) => (grad * Math.PI) / 180;
  const h = Math.sin(rad(b.breite - a.breite) / 2) ** 2
    + Math.cos(rad(a.breite)) * Math.cos(rad(b.breite)) * Math.sin(rad(b.laenge - a.laenge) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Auf zehn Kilometer gerundet. Unter fünf Kilometern gibt es keine Angabe. */
export function entfernungZwischen(a: Punkt, b: Punkt): number | undefined {
  return Math.round(kilometerZwischen(a, b) / 10) * 10 || undefined;
}

/**
 * Der Ort mit seiner Entfernung zum Wohnort, ohne Wohnort ohne sie. Rechnet immer neu, was vorher dastand, zählt nicht.
 * Ohne Koordinaten und unter zehn Kilometern gibt es keine Angabe. Gemessen wird vor dem Runden, sonst stünde „10 km von
 * dir“ schon ab fünf da.
 */
export function mitWohnort({ zumEmpfaenger: _alt, ...ort }: Ort, wohnort: Wohnort | null): Ort {
  if (!wohnort) return ort;
  const punkt = lesePunkt(ort.breite, ort.laenge);
  const km = punkt ? kilometerZwischen(punkt, wohnort) : 0;
  return { ...ort, zumEmpfaenger: km < 10 ? null : Math.round(km / 10) * 10 };
}

// Wortgetreu aus `docs/texte-urlaub.md`, Abschnitt 5.
const TEXTE: Readonly<Record<Sprache, { hoehe: string; entfernung: string; zumEmpfaenger: Readonly<Record<Ansprache, string>> }>> = {
  de: { hoehe: '{n} m über dem Meer', entfernung: '{n} km von zu Hause', zumEmpfaenger: { person: '{n} km von dir', mehrere: '{n} km von euch' } },
  en: { hoehe: '{n} m above sea level', entfernung: '{n} km from home', zumEmpfaenger: { person: '{n} km from you', mehrere: '{n} km from you' } },
  es: { hoehe: '{n} m sobre el nivel del mar', entfernung: 'a {n} km de casa', zumEmpfaenger: { person: 'a {n} km de ti', mehrere: 'a {n} km de vosotros' } },
};

/** Achtung: „O“ heißt im Deutschen Osten und im Spanischen Westen. */
const RICHTUNG: Readonly<Record<Sprache, { nord: string; sued: string; ost: string; west: string }>> = {
  de: { nord: 'N', sued: 'S', ost: 'O', west: 'W' },
  en: { nord: 'N', sued: 'S', ost: 'E', west: 'W' },
  es: { nord: 'N', sued: 'S', ost: 'E', west: 'O' },
};

/** „51,80° N · 10,33° O“ */
export function koordinaten({ breite, laenge }: Punkt, sprache: Sprache): string {
  const r = RICHTUNG[sprache];
  const grad = (wert: number, richtung: string) => `${zahlForm(Math.abs(wert), sprache, 2)}° ${richtung}`;
  return `${grad(breite, breite < 0 ? r.sued : r.nord)} · ${grad(laenge, laenge < 0 ? r.west : r.ost)}`;
}

/** Alles, was sich aus dem Ort rechnen lässt. Groß steht die Höhe, ohne sie das Datum. */
export function ortszahlen({ typ, sprache, einstellung: { ort } }: Pick<Kartenstand, 'typ' | 'sprache' | 'einstellung'>): Zahl[] {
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
  // Mit Wohnort zählt nur die Entfernung zu ihm. Die ID bleibt dieselbe, eine angehakte Zeile wechselt also nur den Text.
  if (ort.zumEmpfaenger) {
    const n = zahlForm(ort.zumEmpfaenger, sprache);
    zahlen.push({ id: 'entfernung', name: 'Entfernung zum Empfänger', gross: `${n} km`, zeile: fuelle(TEXTE[sprache].zumEmpfaenger[anspracheVon(typ)], { n }) });
  } else if (ort.zumEmpfaenger === undefined && ort.entfernung !== undefined) {
    const n = zahlForm(ort.entfernung, sprache);
    zahlen.push({ id: 'entfernung', name: 'Entfernung nach Hause', gross: `${n} km`, zeile: fuelle(TEXTE[sprache].entfernung, { n }) });
  }
  return zahlen;
}
