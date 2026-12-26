// Die eine Stelle für Texte, die ein Experiment zeigt, ohne dass sie vom Empfänger kommen: Gruß und Stichworte.
// Kein Experiment schreibt den Gruß selbst hin. Mit Stufe 2 kommen hier Englisch und Spanisch dazu, sonst nirgends.

import { STANDARD_WORTE } from '@/lib/karte';

export type Sprache = 'de';

export type Labortexte = {
  /** Der Gruß in zwei Zeilen, wie ihn ein Plakat setzt. */
  gruss: readonly [string, string];
  /** Stichworte, wenn die Karte keine eigenen hat. */
  worte: readonly string[];
  /** Kleintext im Fuß der Kachel. Er hält den Fuß so hoch wie auf einer Karte mit einzeiligem Spruch. */
  fuss: string;
};

const TEXTE: Readonly<Record<Sprache, Labortexte>> = {
  de: { gruss: ['Frohe', 'Weihnachten'], worte: STANDARD_WORTE, fuss: 'Frohe Weihnachten und ruhige Tage.' },
};

export const STANDARD_SPRACHE: Sprache = 'de';

/** Unbekanntes ergibt Deutsch. */
export function leseSprache(wert: unknown): Sprache {
  return typeof wert === 'string' && Object.hasOwn(TEXTE, wert) ? (wert as Sprache) : STANDARD_SPRACHE;
}

export function laborTexte(sprache: Sprache = STANDARD_SPRACHE): Labortexte {
  return TEXTE[sprache];
}
