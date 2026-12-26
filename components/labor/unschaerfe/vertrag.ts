// Schnittstelle für Unschärfe im Labor. Ein Experiment ist einmal geschrieben und läuft auf jedem Weg:
// `filter` (ctx.filter, fehlt in Safari auf dem iPhone), `stufen` (vorgerechnete Stufen, läuft überall, Standard),
// `css` (filter: blur() auf Ebenen über der Kachel) und `webgl` (Shader mit three.js, erst bei Bedarf geladen).
//
// So benutzt ein Experiment sie (`hilfen.weich`)
// 1. In `baue`: `const zeile = weich.flaeche(breite, hoehe, male, groessterRadius)`. `male(ctx)` zeichnet einmal
//    scharf aus den Umrissen hinein, in logischen Pixeln von (0, 0) bis (breite, hoehe). Es zählt nur die Deckkraft:
//    Die Farbe kommt je Bild dazu, deshalb braucht eine neue Farbe keinen neuen Bau.
// 2. Je Bild in `zeichne`: `weich.beginne(ctx)`, dann je Fläche höchstens einmal `zeile.zeige({ x, y, farbe, radius,
//    alpha, massstab })`, dann `weich.beende()`. Was nicht gezeigt wird, ist in diesem Bild nicht zu sehen.
// 3. Für Unschärfe plus harte Schwelle zwischen zwei Formen: `weich.schmelze(breite, hoehe, maleA, maleB, radius)`
//    und je Bild `zeige({ x, y, farbe, k, zaehigkeit })`. `k = 0` ist Form A, `k = 1` Form B, beide scharf.
//
// Was zu beachten ist
// - `x`, `y` sind die Mitte der Fläche im Bild. `radius` ist die Unschärfe im Bild in logischen Pixeln, gemeint wie
//   bei CSS `blur()`. Mehr als `groessterRadius` (gemessen an der Fläche selbst, also `radius / massstab`) gibt es nicht.
// - Um jede Fläche liegt von selbst genug Luft für den größten Radius. Ein Rand entsteht nur, wenn `male` über
//   (0, 0) bis (breite, hoehe) hinaus zeichnet: Das wird abgeschnitten.
// - Reihenfolge: Flächen liegen in der Reihenfolge von `zeige` übereinander. Bei `css` und `webgl` liegen sie
//   immer über allem, was direkt ins `ctx` gezeichnet wird. Wer auf jedem Weg dasselbe Bild will, zeichnet
//   Direktes vor `beginne` und danach nichts mehr.
// - Flächen kosten Speicher und Bauzeit (jede wird in sechs Stufen gerechnet). Eine je Zeile ist richtig,
//   eine je Zeichen nicht. Angelegt wird nur in `baue`, nie je Bild.
// - Die Fußkante hält das Experiment selbst ein: Auch der weiche Rand einer Fläche darf nicht unter das Feld reichen.
// - `filter` und `css` können nicht schmelzen. Dort läuft `schmelze` über den Weg `stufen` und zeichnet ins `ctx`.
// - Später kann ein Bild an die Stelle einer Fläche treten: Die Wege behandeln die Fläche als Textur mit Deckkraft,
//   der Weg `webgl` hat dafür schon den Schalter `alsBild` und eine Maske für die Stärke je Bildpunkt.

import type { Ctx } from '../../effekte/vertrag';

export type Weg = 'stufen' | 'filter' | 'css' | 'webgl';

/** Zeichnet deckend in eine Fläche. Die Farbe ist gleich, es zählt die Deckkraft. */
export type Male = (ctx: Ctx) => void;

export type Lage = {
  /** Mitte der Fläche im Bild, logische Pixel. */
  x: number;
  y: number;
  /** `#rrggbb`, aus `a.farben` oder `mischeFarbe`. */
  farbe: string;
  /** Unschärfe im Bild, 0 ist scharf. */
  radius?: number;
  alpha?: number;
  /** Vergrößerung um die Mitte. `massstabY` nur, wenn die Höhe anders skaliert als die Breite. */
  massstab?: number;
  massstabY?: number;
};

export type Flaeche = { breite: number; hoehe: number; zeige: (lage: Lage) => void };

export type Schmelzlage = {
  x: number;
  y: number;
  farbe: string;
  /** 0 ist Form A, 1 ist Form B. An beiden Enden steht die Form scharf mit sauberen Kanten. */
  k: number;
  /** 0 bis 1: wie weit die Formen unterwegs zerfließen, als Anteil des größten Radius. */
  zaehigkeit: number;
  alpha?: number;
  /** Ab welcher Dichte das weiche Feld als Form gilt, 0 bis 1. Kleiner heißt: Die Masse bleibt dicker. Vorgabe 0,42. */
  schwelle?: number;
};

export type Schmelze = { breite: number; hoehe: number; zeige: (lage: Schmelzlage) => void };

export type Weichzeichner = {
  weg: Weg;
  flaeche: (breite: number, hoehe: number, male: Male, groessterRadius: number) => Flaeche;
  schmelze: (breite: number, hoehe: number, maleA: Male, maleB: Male, groessterRadius: number) => Schmelze;
  beginne: (ctx: Ctx) => void;
  beende: () => void;
};

// ---------------------------------------------------------------- Seite des Labors

/** Was ein Weg von der Kachel braucht. */
export type Umgebung = {
  /** Pixel des Puffers je logischem Pixel. */
  dichte: number;
  /** Logische Größe des Bildes bis zur Fußkante. */
  breite: number;
  hoehe: number;
  /** Element über der Zeichenfläche, in logischen Pixeln bemessen. `null`, wo es kein Dokument gibt (Zählung der Fußkante). */
  buehne: HTMLElement | null;
  /** Der Weg meldet, dass er nicht mehr zeichnen kann, etwa nach einem verlorenen WebGL-Kontext. */
  verloren?: () => void;
};

/** Ein gebauter Weg. `leere` verwirft alle Flächen vor einem neuen `baue`, `raeume` gibt alles frei. */
export type Weichwerk = Weichzeichner & { leere: () => void; raeume: () => void };

export type Wegbau = {
  weg: Weg;
  /** Ob der Browser den Weg kann. Bei `false` zeigt die Kachel „nicht verfügbar“, statt scharf zu zeichnen. */
  verfuegbar: () => boolean;
  /** Wirft, wenn der Weg sich doch nicht einrichten lässt (kein WebGL-Kontext). */
  baue: (umgebung: Umgebung) => Weichwerk;
};

export const STANDARD_WEG: Weg = 'stufen';
export const STANDARD_SCHWELLE = 0.42;

/**
 * Schwelle und halbe Breite der Kante für ein weiches Feld mit Unschärfe `sigma` in Bildpunkten des Feldes.
 * Ohne Unschärfe ergibt beides genau das Feld selbst (die scharfe Form mit ihren geglätteten Kanten), mit Unschärfe
 * eine Kante von etwa anderthalb Bildpunkten. Stufen und Shader rechnen damit gleich.
 */
export function schwelleFuer(sigma: number, schwelle: number): { mitte: number; halb: number } {
  const anteil = Math.min(1, Math.max(0, sigma / 2));
  return { mitte: 0.5 + (schwelle - 0.5) * anteil, halb: Math.min(0.5, 0.3 / Math.max(0.01, sigma)) };
}

/** Wie stark das Feld bei `k` zerfließt: an beiden Enden gar nicht, in der Mitte ganz. */
export function fliessen(k: number): number {
  const c = Math.min(1, Math.max(0, k));
  return Math.sin(Math.PI * c) ** 0.75;
}

/** `#rrggbb` als drei Anteile von 0 bis 1. */
export function farbanteile(hex: string): [number, number, number] {
  const kanal = (stelle: number) => (Number.parseInt(hex.slice(stelle, stelle + 2), 16) || 0) / 255;
  return [kanal(1), kanal(3), kanal(5)];
}
