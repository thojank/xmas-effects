// Die eine Stelle für Texte, die ein Experiment zeigt, ohne dass sie vom Empfänger kommen: Gruß und Stichworte.
// Kein Experiment schreibt den Gruß selbst hin. Alles kommt aus dem Wörterbuch der Karte, hier wird nichts übersetzt.

import { STANDARD_SPRACHE, type Sprache } from '@/lib/sprache';
import { WOERTERBUCH } from '@/lib/woerterbuch';

export { STANDARD_SPRACHE, leseSprache, type Sprache } from '@/lib/sprache';

export type Labortexte = {
  /** Der Gruß in zwei Zeilen, wie ihn ein Plakat setzt. */
  gruss: readonly [string, string];
  /** Stichworte, wenn die Karte keine eigenen hat. */
  worte: readonly string[];
  /** Kleintext im Fuß der Kachel. Er hält den Fuß so hoch wie auf einer Karte mit einzeiligem Spruch. */
  fuss: string;
};

export function laborTexte(sprache: Sprache = STANDARD_SPRACHE): Labortexte {
  const { gruss, worte, sprueche } = WOERTERBUCH[sprache];
  // Deutsch behält seinen Satz, damit die Belege gleich bleiben. Sonst steht ein einzeiliger Spruch der Sprache da.
  const fuss = sprache === 'de' ? 'Frohe Weihnachten und ruhige Tage.' : sprueche.zeit ?? gruss.ganz;
  return { gruss: [gruss.zeile1, gruss.zeile2], worte, fuss };
}
