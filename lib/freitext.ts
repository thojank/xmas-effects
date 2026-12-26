// Freie Seiten: bis zu drei Plakate, deren Zeilen Thorsten selbst schreibt. Umbrochen wird nichts von allein.
// Läuft im Browser und auf dem Server, deshalb ohne Pakete.

export const FREITEXT_IDS = ['text1', 'text2', 'text3'] as const;
export type FreitextId = (typeof FREITEXT_IDS)[number];

export const FREITEXT_GRENZEN = { zeilen: 4, zeichen: 18 } as const;

/** Die Zeilen je freier Seite. Ohne Eintrag ist die Seite leer. */
export type Freitext = Partial<Record<FreitextId, readonly string[]>>;

export const istFreitext = (id: string): id is FreitextId => FREITEXT_IDS.some((bekannt) => bekannt === id);

/** Bringt Zeilen in ihre gespeicherte Form: sauber, gekürzt, ohne leere. */
export function leseZeilen(wert: unknown): string[] {
  if (!Array.isArray(wert)) return [];
  return wert
    .map((zeile: unknown) => (typeof zeile === 'string' ? zeile : '').normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim())
    .map((zeile) => Array.from(zeile).slice(0, FREITEXT_GRENZEN.zeichen).join('').trim())
    .filter(Boolean)
    .slice(0, FREITEXT_GRENZEN.zeilen);
}

export function leseFreitext(wert: unknown): Freitext {
  const text: Freitext = {};
  if (typeof wert !== 'object' || wert === null) return text;
  for (const id of FREITEXT_IDS) {
    const zeilen = leseZeilen((wert as Record<string, unknown>)[id]);
    if (zeilen.length) text[id] = zeilen;
  }
  return text;
}
