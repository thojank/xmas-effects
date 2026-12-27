// Eigene Bilder: Form und Grenzen, die Vorrat und Karte teilen. Läuft im Browser und auf dem Server, deshalb ohne Pakete.

/** Grenzen eines Bilds im Vorrat. Der Browser hält sie ein, der Server prüft sie nach. */
export const BILDGRENZEN = {
  /** Längste Seite in px. */
  kante: 1600,
  bytes: 600_000,
  /** Zeichen des Namens. */
  name: 80,
} as const;

/** Behandlungen des Bilds auf der Karte. Gespeicherte Karten verweisen auf die IDs. */
export const BILDARTEN = [
  { id: 'raster', name: 'Raster' },
  { id: 'duoton', name: 'Duoton' },
  { id: 'schwelle', name: 'Schwelle' },
] as const;

export type Bildart = (typeof BILDARTEN)[number]['id'];

/** Das Bild einer Karte, wie es in der Einstellung steht. */
export type Kartenbild = {
  /** Name im Vorrat. Leer nur im Entwurf, siehe `leseBild`. */
  id: string;
  /**
   * Wie es im Vorrat hieß, als es gewählt wurde. Nur für die Gestaltung, damit sie dafür nicht den Vorrat lesen muss.
   * Fehlt bei älteren Karten. Privat wie die ID: steht weder auf der Karte noch im Entwurf.
   */
  name?: string;
  /** Welcher Ausschnitt zu sehen ist: der Anteil des Überstands links und oben, je 0 bis 1. So passt er zu jedem Format. */
  punkt: { x: number; y: number };
  art: Bildart;
};

/** Ein Bild heißt nach seinem Inhalt: die ersten 16 Zeichen seiner Prüfsumme. Nur so ein Name erreicht den Speicher. */
export function istBildId(wert: unknown): wert is string {
  return typeof wert === 'string' && /^[0-9a-f]{16}$/.test(wert);
}

/** Der Name eines Bilds ist nur Beschriftung: eine Zeile ohne Steuerzeichen. Leer heißt, es bleibt nichts übrig. */
export function leseBildname(roh: unknown): string {
  if (typeof roh !== 'string') return '';
  // macOS zerlegt Umlaute in Dateinamen in zwei Zeichen. `\p{C}` trifft auch Schreibrichtungszeichen und halbe Zeichen.
  const text = roh.normalize('NFC').replace(/\s+/g, ' ').replace(/\p{C}/gu, '').trim();
  return [...text].slice(0, BILDGRENZEN.name).join('').trim();
}

const istObjekt = (wert: unknown): wert is Record<string, unknown> => typeof wert === 'object' && wert !== null && !Array.isArray(wert);

const anteil = (wert: unknown) => (typeof wert === 'number' && Number.isFinite(wert) ? Math.min(1, Math.max(0, wert)) : 0.5);

/**
 * Prüft das Bild einer Karte. Ohne gültige ID gibt es keines.
 *
 * Nur der Entwurf steht in einer Adresse und trägt deshalb nie eine ID. Dort ist sie immer leer, damit die Vorschau
 * trotzdem weiß, dass die Karte ein Bild hat.
 */
export function leseBild(roh: unknown, imEntwurf = false): Kartenbild | null {
  if (!istObjekt(roh)) return null;
  const id = imEntwurf ? '' : istBildId(roh.id) ? roh.id : null;
  if (id === null) return null;
  const punkt = istObjekt(roh.punkt) ? roh.punkt : {};
  const name = imEntwurf ? '' : leseBildname(roh.name);
  return {
    id,
    ...(name && { name }),
    punkt: { x: anteil(punkt.x), y: anteil(punkt.y) },
    art: BILDARTEN.find((art) => art.id === roh.art)?.id ?? 'raster',
  };
}
