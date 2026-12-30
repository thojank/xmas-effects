// Jahresringe (Baustein `ringe`): Um das Alter wandert je Jahr ein Ring nach außen.
// Platzhalter: Exportname und Zeiten stehen fest, gezeichnet wird noch nichts.

import type { Effekt } from './vertrag';

export const ringe: Effekt = {
  periode: 8,
  standbild: 0,
  ruhe: { von: 0, bis: 8 },
  baue: () => ({ zeichne: () => {} }),
};
