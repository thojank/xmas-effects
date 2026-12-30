// Lebensspirale (Baustein `spirale`): Alle Jahre von der Geburt bis zum gefeierten Jahr, von fein bis fett.
// Platzhalter: Exportname und Zeiten stehen fest, gezeichnet wird noch nichts.

import type { Effekt } from './vertrag';

export const spirale: Effekt = {
  periode: 14,
  standbild: 5,
  ruhe: { von: 4.2, bis: 13 },
  baue: () => ({ zeichne: () => {} }),
};
