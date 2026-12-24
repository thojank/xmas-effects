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
  },
  {
    id: 'martian-mono', name: 'Martian Mono', familie: 'Martian Mono Variable',
    text: 'Monospace, technisch und kräftig', beweglich: 'Beweglich: Breite und Stärke',
    achsen: { breite: { min: 75, max: 112.5, normal: 100 }, staerke: { min: 100, max: 800, normal: 400 } },
    grossesEszett: true,
  },
];

/** Rechnet einen Wert der Schrift, etwa die Stärke 300, in die Lage 0..1 auf ihrer Achse um. */
export function lageAufAchse({ min, max }: Achse, wert: number): number {
  return max > min ? Math.min(1, Math.max(0, (wert - min) / (max - min))) : 0;
}

export const STANDARD_SCHRIFT = 'bricolage-grotesque';

/** Findet eine Schrift über ihre ID. Unbekanntes ergibt die Standardschrift. */
export function schriftZu(id: unknown): Schrift {
  return SCHRIFTEN.find((s) => s.id === id) ?? SCHRIFTEN.find((s) => s.id === STANDARD_SCHRIFT) ?? SCHRIFTEN[0];
}
