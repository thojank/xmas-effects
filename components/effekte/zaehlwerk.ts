// Zählwerk (Baustein `zaehlwerk`): Zählt von eins bis zum Alter, jeder Schritt in einer anderen Schrift.
// Platzhalter: Exportname und Zeiten stehen fest, gezeichnet wird noch nichts.

import type { Effekt } from './vertrag';

export const zaehlwerk: Effekt = {
  periode: 9,
  standbild: 7,
  ruhe: { von: 5.3, bis: 8.4 },
  baue: () => ({ zeichne: () => {} }),
};
