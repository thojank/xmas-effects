// Die eine Stelle für Texte, die ein Experiment zeigt, ohne dass sie vom Empfänger kommen: Gruß und Stichworte.
// Kein Experiment schreibt den Gruß selbst hin. Alles kommt aus dem Wörterbuch der Karte, hier wird nichts übersetzt.

import { STANDARD_SPRACHE, type Sprache } from '@/lib/sprache';
import { STANDARD_ANLASS, grusswort, texteZu, type Grusswort } from '@/lib/anlass';

export { STANDARD_SPRACHE, leseSprache, type Sprache } from '@/lib/sprache';

export type Labortexte = {
  /** Der Gruß in zwei Zeilen, wie ihn ein Plakat setzt. */
  gruss: readonly [string, string];
  /** Derselbe Gruß, wie ihn die Plakate der Karte bekommen. */
  grusswort: Grusswort;
  /** Stichworte, wenn die Karte keine eigenen hat. */
  worte: readonly string[];
  /** Kleintext im Fuß der Kachel. Er hält den Fuß so hoch wie auf einer Karte mit einzeiligem Spruch. */
  fuss: string;
};

/** Je Sprache einmal gebaut: Wer die Texte als Abhängigkeit führt, bekommt immer dasselbe Objekt. */
const GEBAUT = new Map<Sprache, Labortexte>();

export function laborTexte(sprache: Sprache = STANDARD_SPRACHE): Labortexte {
  const fertig = GEBAUT.get(sprache);
  if (fertig) return fertig;
  const { gruss, worte, sprueche } = texteZu(STANDARD_ANLASS, sprache);
  // Deutsch behält seinen Satz, damit die Belege gleich bleiben. Sonst steht ein einzeiliger Spruch der Sprache da.
  const fuss = sprache === 'de' ? 'Frohe Weihnachten und ruhige Tage.' : sprueche.zeit ?? gruss.ganz;
  const texte: Labortexte = { gruss: [gruss.zeile1, gruss.zeile2], grusswort: grusswort(STANDARD_ANLASS, sprache), worte, fuss };
  GEBAUT.set(sprache, texte);
  return texte;
}
