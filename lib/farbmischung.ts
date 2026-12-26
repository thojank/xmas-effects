// Mischt zwei Farben der Karte. Getrennt von `lib/farben.ts`, weil nur einzelne Effekte und das Labor mischen.

/**
 * Mischung zweier Kartenfarben, `k = 0` ist `a`, `k = 1` ist `b`. Erwartet `#rrggbb`, wie `a.farben` sie liefert.
 * Für Abstufungen einer einzelnen Farbe bleibt `ctx.globalAlpha` der Weg.
 */
export function mischeFarbe(a: string, b: string, k: number): string {
  const anteil = Math.min(1, Math.max(0, k));
  const kanal = (stelle: number) => {
    const von = Number.parseInt(a.slice(stelle, stelle + 2), 16);
    const bis = Number.parseInt(b.slice(stelle, stelle + 2), 16);
    return Math.round(von + (bis - von) * anteil).toString(16).padStart(2, '0');
  };
  return `#${kanal(1)}${kanal(3)}${kanal(5)}`;
}
