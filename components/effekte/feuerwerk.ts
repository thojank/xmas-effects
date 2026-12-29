// Feuerwerk (Baustein `feuerwerk`): Der Name platzt in Strahlen auseinander.
// Platzhalter: Exportname und Zeiten stehen fest, gezeichnet wird noch nichts.

import type { Effekt } from './vertrag';

export const feuerwerk: Effekt = {
  periode: 8,
  standbild: 4.6,
  ruhe: { von: 4, bis: 6.4 },
  baue: () => ({ zeichne: () => {} }),
};
