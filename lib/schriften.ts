// Register der Plakatschriften. Läuft im Browser und auf dem Server, deshalb ohne Pakete.

export type Achse = { min: number; max: number; normal: number };

export type Schrift = {
  /** Zugleich Name des Pakets unter @fontsource-variable. Gespeicherte Karten verweisen darauf. */
  id: string;
  name: string;
  /** Name der Schrift in der CSS-Datei des Pakets. */
  familie: string;
  text: string;
  beweglich: string;
  achsen: { breite: Achse | null; staerke: Achse };
  /** Die Schrift enthält das ẞ. Sonst wird ß in Versalien zu SS. */
  grossesEszett: boolean;
  /** Hoher Strichkontrast. In wenigen Pixeln Höhe bleiben von den Haarstrichen sonst nur die Stämme übrig. */
  kontrast?: boolean;
  /**
   * Leichteste Stärke auf den Plakaten, wenn die Achse tiefer reicht, als ein Strich trägt. Feiner mischt der
   * Zeichenkern die Schrift nie. Die Auswahl zeigt weiter die ganze Achse.
   */
  feinste?: number;
  /**
   * `false`: Die Schrift taugt nicht für Fließtext, der Grußtext des Anschreibens steht dann in Instrument Serif.
   * Die Plakate bleiben in der Schrift der Karte.
   */
  anschreiben?: false;
  /**
   * Die Schrift hat eine Kursive, die als Auszeichnung für Spruch und Grußzeile wählbar ist. Sie steht dort als
   * Text in der Seite, die Datei dazu nennt `kartenschriften.css`. Umrisse der Kursiven gibt es nicht.
   */
  kursive?: true;
};

/** Die Reihenfolge ist die der Auswahl. */
export const SCHRIFTEN: readonly Schrift[] = [
  {
    id: 'bricolage-grotesque', name: 'Bricolage Grotesque', familie: 'Bricolage Grotesque Variable',
    text: 'Grotesk mit Eigensinn, Standard', beweglich: 'Beweglich: Breite und Stärke',
    achsen: { breite: { min: 75, max: 100, normal: 100 }, staerke: { min: 200, max: 800, normal: 400 } },
    grossesEszett: true,
  },
  {
    id: 'anybody', name: 'Anybody', familie: 'Anybody Variable',
    text: 'Von sehr schmal bis sehr breit', beweglich: 'Beweglich: Breite und Stärke',
    achsen: { breite: { min: 50, max: 150, normal: 100 }, staerke: { min: 100, max: 900, normal: 400 } },
    grossesEszett: true,
  },
  {
    id: 'archivo', name: 'Archivo', familie: 'Archivo Variable',
    text: 'Sachliche Grotesk, schmal bis breit', beweglich: 'Beweglich: Breite und Stärke',
    achsen: { breite: { min: 62, max: 125, normal: 100 }, staerke: { min: 100, max: 900, normal: 400 } },
    grossesEszett: true,
  },
  {
    id: 'schibsted-grotesk', name: 'Schibsted Grotesk', familie: 'Schibsted Grotesk Variable',
    text: 'Ruhige Grotesk, normal bis sehr fett', beweglich: 'Beweglich: Stärke',
    achsen: { breite: null, staerke: { min: 400, max: 900, normal: 400 } },
    grossesEszett: true,
  },
  {
    id: 'big-shoulders-display', name: 'Big Shoulders Display', familie: 'Big Shoulders Display Variable',
    text: 'Schmale, fette Grotesk', beweglich: 'Beweglich: Stärke',
    achsen: { breite: null, staerke: { min: 100, max: 900, normal: 400 } },
    grossesEszett: true,
  },
  {
    id: 'unbounded', name: 'Unbounded', familie: 'Unbounded Variable',
    text: 'Breite, runde Grotesk', beweglich: 'Beweglich: Stärke',
    achsen: { breite: null, staerke: { min: 200, max: 900, normal: 400 } },
    grossesEszett: true,
  },
  {
    id: 'fraunces', name: 'Fraunces', familie: 'Fraunces Variable',
    text: 'Weiche Serife mit Charakter', beweglich: 'Beweglich: Stärke',
    achsen: { breite: null, staerke: { min: 100, max: 900, normal: 400 } },
    grossesEszett: true,
    kontrast: true,
  },
  {
    id: 'playfair', name: 'Playfair', familie: 'Playfair Variable',
    text: 'Serife mit hohem Kontrast', beweglich: 'Beweglich: Breite und Stärke',
    achsen: { breite: { min: 87.5, max: 112.5, normal: 100 }, staerke: { min: 300, max: 900, normal: 400 } },
    grossesEszett: true,
    kontrast: true,
    kursive: true,
  },
  {
    id: 'newsreader', name: 'Newsreader', familie: 'Newsreader Variable',
    text: 'Zeitungsserife, fein bis kräftig', beweglich: 'Beweglich: Stärke',
    achsen: { breite: null, staerke: { min: 200, max: 800, normal: 400 } },
    grossesEszett: true,
    kontrast: true,
  },
  {
    id: 'cinzel', name: 'Cinzel', familie: 'Cinzel Variable',
    text: 'Römische Versalien, klein sind Kapitälchen', beweglich: 'Beweglich: Stärke',
    achsen: { breite: null, staerke: { min: 400, max: 900, normal: 400 } },
    grossesEszett: false,
    kontrast: true,
    anschreiben: false,
  },
  {
    id: 'roboto-slab', name: 'Roboto Slab', familie: 'Roboto Slab Variable',
    text: 'Serifenbetonte, sachlich und stabil', beweglich: 'Beweglich: Stärke',
    achsen: { breite: null, staerke: { min: 100, max: 900, normal: 400 } },
    grossesEszett: true,
  },
  {
    id: 'hepta-slab', name: 'Hepta Slab', familie: 'Hepta Slab Variable',
    text: 'Serifenbetonte, haarfein bis sehr fett', beweglich: 'Beweglich: Stärke',
    achsen: { breite: null, staerke: { min: 1, max: 900, normal: 400 } },
    grossesEszett: true,
    // Bei Stärke 1 misst der Stamm 6 Tausendstel der Schriftgröße, in einer Zeile von 40 px ein Viertelpixel. Ab 100
    // sind es 12, so fein wie Anybody an seinem leichten Ende, und dort beginnen auch die benannten Schnitte.
    feinste: 100,
  },
  {
    id: 'pixelify-sans', name: 'Pixelify Sans', familie: 'Pixelify Sans Variable',
    text: 'Pixelschrift mit harten Kanten', beweglich: 'Beweglich: Stärke',
    achsen: { breite: null, staerke: { min: 400, max: 700, normal: 400 } },
    grossesEszett: true,
    anschreiben: false,
  },
];

/** Rechnet einen Wert der Schrift, etwa die Stärke 300, in die Lage 0..1 auf ihrer Achse um. */
export function lageAufAchse({ min, max }: Achse, wert: number): number {
  return max > min ? Math.min(1, Math.max(0, (wert - min) / (max - min))) : 0;
}

/** Lage 0..1 der leichtesten Stärke, die die Plakate von einer Schrift zeichnen. Ohne `feinste` ist das der Anfang der Achse. */
export function feinsteLage(id: string): number {
  const { achsen, feinste } = schriftZu(id);
  return feinste === undefined ? 0 : lageAufAchse(achsen.staerke, feinste);
}

export const STANDARD_SCHRIFT = 'bricolage-grotesque';

/** Findet eine Schrift über ihre ID. Unbekanntes ergibt die Standardschrift. */
export function schriftZu(id: unknown): Schrift {
  return SCHRIFTEN.find((s) => s.id === id) ?? SCHRIFTEN.find((s) => s.id === STANDARD_SCHRIFT) ?? SCHRIFTEN[0];
}

/** Ob die Schrift eine Kursive für Spruch und Grußzeile mitbringt. */
export function hatKursive(id: string): boolean {
  return schriftZu(id).kursive === true;
}

/** Ob der Grußtext des Anschreibens in dieser Schrift stehen kann. */
export function taugtFuerAnschreiben(id: string): boolean {
  return schriftZu(id).anschreiben !== false;
}
