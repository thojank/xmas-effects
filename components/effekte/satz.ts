// Satz ohne Verzerrung. Kein Effekt, sondern gemeinsamer Bestand der Plakate, die Zeichen nie stauchen oder strecken:
// Breite und Höhe wachsen immer mit demselben Faktor. Schmaler oder breiter wird eine Zeile nur über die Breitenachse
// der Schrift, kräftiger nur über die Stärkenachse.
//
// - `setzeBreit`, `setzeBlock` und `setzeKasten` messen und gehören nach `baue`. `zeichneSatz`, `satzpfad`, `formAuf`
//   und `zeichneZeichen` laufen je Bild und legen keine Listen oder Formen an.
// - Alles in einer `Zeile` steht in px, gemessen ab ihrer linken oberen Ecke, y nach unten. Nur `Form` und `Umrisszeichen`
//   bleiben in Einheiten des Gevierts mit y nach oben.
// - Kanten sind immer die sichtbaren, nicht die Laufweite: Die Tinte beginnt genau bei x und y.
// - Gemessen wird bei der Bezugsstärke `staerke`. Die Plätze bleiben danach fest, auch wenn sich die Stärke je Bild
//   ändert, sonst zitterte die Zeile. Nimm als Bezug die kräftigste Stärke, die vorkommt, dann passt jede andere hinein.

import type { Form, Umriss, Umrisszeichen } from '../umriss';
import type { Ctx } from './vertrag';

/** Der feste Platz eines Zeichens. `mitte` und `w` in px, `w` ist die Laufweite. Leerzeichen haben einen Platz ohne Pfad. */
export type Platz = {
  /** Das gesetzte Zeichen, etwa „-“ oder „ “. Aus einem fehlenden Akzent ist hier schon der Grundbuchstabe geworden. */
  readonly name: string;
  readonly mitte: number;
  readonly w: number;
  readonly zeichen: Umrisszeichen;
  /** Zuletzt gemischte Form und ihre Stärke. Nur über `formAuf` lesen. */
  readonly form: Form;
  staerke: number;
};

/** Eine gesetzte Zeile. `s` sind px je Einheit des Gevierts, `grund` ist der Weg von der Oberkante zur Grundlinie in px. */
export type Zeile = {
  readonly w: number;
  readonly h: number;
  readonly s: number;
  readonly grund: number;
  /** Lage auf der Breitenachse, 0 bis 1. Einmal gewählt, bleibt sie in jeder Bewegung gleich. */
  readonly breite: number;
  /** Bezugsstärke 0 bis 1, mit der gemessen wurde. */
  readonly staerke: number;
  readonly plaetze: readonly Platz[];
};

/** Zeilen untereinander, linksbündig. `y` ist die Oberkante der Zeile ab der Oberkante des Blocks. */
export type Block = {
  readonly w: number;
  readonly h: number;
  readonly zeilen: readonly { readonly zeile: Zeile; readonly y: number }[];
};

/** Stufen der Breitenachse, unter denen gewählt wird, von schmal nach breit. Ohne Breitenachse nur eine. */
export function breitenVon(u: Umriss): readonly number[] {
  throw new Error(`Folgt: ${u.schrift}`);
}

/** Eine Zeile über die volle Breite, ihre Höhe folgt aus der Schrift. Ohne `zielhoehe` gilt die höchste, also schmalste Form. */
export function setzeBreit(u: Umriss, text: string, breite: number, a: { zielhoehe?: number; staerke?: number } = {}): Zeile {
  throw new Error(`Folgt: ${u.schrift} ${text} ${breite} ${a.staerke}`);
}

/** Mehrere Zeilen in eine Höhe: erst breitere Formen, dann alles gemeinsam kleiner. `luft` ist der Abstand in px. */
export function setzeBlock(u: Umriss, texte: readonly string[], breite: number, hoehe: number, a: { luft?: number; staerke?: number } = {}): Block {
  throw new Error(`Folgt: ${u.schrift} ${texte.length} ${breite} ${hoehe} ${a.staerke}`);
}

/** Die größte Form, die ganz in den Kasten passt. Ausgerichtet wird sie vom Aufrufer, über `w` und `h` der Zeile. */
export function setzeKasten(u: Umriss, text: string, breite: number, hoehe: number, a: { staerke?: number } = {}): Zeile {
  throw new Error(`Folgt: ${u.schrift} ${text} ${breite} ${hoehe} ${a.staerke}`);
}

/** Die Form eines Platzes in dieser Stärke. Sie gilt bis zum nächsten Aufruf für denselben Platz. */
export function formAuf(zeile: Zeile, i: number, staerke: number = zeile.staerke): Form {
  throw new Error(`Folgt: ${i} ${staerke}`);
}

/** Hängt ein Zeichen an den laufenden Pfad, füllt nicht. `x/y` ist sein Ursprung auf der Grundlinie in px, `winkel` wie bei ctx.rotate. */
export function zeichneZeichen(ctx: Ctx, form: Form, s: number, x: number, y: number, winkel = 0): void {
  throw new Error(`Folgt: ${form.p} ${s} ${x} ${y} ${winkel}`);
}

/** Hängt die Zeile an den laufenden Pfad, füllt nicht. Für `zeichneUeberdruck` und Schnittpfade. */
export function satzpfad(ctx: Ctx, zeile: Zeile, x: number, y: number, staerkeJe?: (i: number) => number): void {
  throw new Error(`Folgt: ${zeile.w} ${x} ${y} ${staerkeJe?.(0)}`);
}

/** Füllt die Zeile mit `ctx.fillStyle`. `y` ist die Oberkante. `staerkeJe` gibt je Platz eine eigene Stärke 0 bis 1. */
export function zeichneSatz(ctx: Ctx, zeile: Zeile, x: number, y: number, staerkeJe?: (i: number) => number): void {
  ctx.beginPath();
  satzpfad(ctx, zeile, x, y, staerkeJe);
  ctx.fill();
}
