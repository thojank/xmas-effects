// Farben der Karte: Vorlagen, Prüfung und Kontrast. Läuft im Browser und auf dem Server, deshalb ohne Pakete.

/** Hex-Werte wie „#0f2a1f“. In der Einstellung darf `akzent` leer sein, dann übernimmt die Schriftfarbe. */
export type Farben = { grund: string; schrift: string; akzent: string };

export const FARBVORLAGEN: readonly { id: string; name: string; grund: string; schrift: string }[] = [
  { id: 'nacht', name: 'Nacht', grund: '#0a0a0a', schrift: '#f2f2f0' },
  { id: 'papier', name: 'Papier', grund: '#f2f2f0', schrift: '#0a0a0a' },
  { id: 'tanne', name: 'Tanne', grund: '#0f2a1f', schrift: '#f1ead9' },
  { id: 'glut', name: 'Glut', grund: '#c42d15', schrift: '#f7ecdc' },
  { id: 'tiefblau', name: 'Tiefblau', grund: '#0b1e4b', schrift: '#f3e7c3' },
  { id: 'orange', name: 'Orange', grund: '#ff5b1f', schrift: '#0a0a0a' },
  { id: 'rose', name: 'Rosé', grund: '#f6c9d4', schrift: '#7a0f1e' },
  { id: 'messing', name: 'Messing', grund: '#c9a227', schrift: '#101010' },
];

/** Unter diesem Kontrast warnt die Versandseite (WCAG AA für Lesetext). */
export const KONTRAST_MINDEST = 4.5;

/** Liest eine Farbe aus fremder Hand. Alles außer sechsstelligem Hex mit Raute ergibt `null`. */
export function leseHex(wert: unknown): string | null {
  if (typeof wert !== 'string') return null;
  const hex = wert.trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(hex) ? hex : null;
}

/** Relative Leuchtdichte nach WCAG. */
function leuchtdichte(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((stelle) => {
    const anteil = Number.parseInt(hex.slice(stelle, stelle + 2), 16) / 255;
    return anteil <= 0.04045 ? anteil / 12.92 : ((anteil + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Kontrast zweier Farben nach WCAG, ungerundet. Erwartet Werte, die `leseHex` geprüft hat. */
export function kontrast(a: string, b: string): number {
  const [dunkel, hell] = [leuchtdichte(a), leuchtdichte(b)].sort((x, y) => x - y);
  return (hell + 0.05) / (dunkel + 0.05);
}

/** „4,8 zu 1“. */
export function kontrastText(wert: number): string {
  // Aufgerundet stünde neben der Warnung sonst genau der Wert, der verlangt ist.
  const gezeigt = wert < KONTRAST_MINDEST ? Math.min(wert, KONTRAST_MINDEST - 0.1) : wert;
  return `${gezeigt.toFixed(1).replace('.', ',')} zu 1`;
}
