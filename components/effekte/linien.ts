// Linienstich (Baustein `linien`): Waagerechte Linien, nur ihre Stärke formt das Alter.
// Platzhalter: Exportname und Zeiten stehen fest, gezeichnet wird noch nichts.

import type { Effekt } from './vertrag';

export const linien: Effekt = {
  periode: 8,
  standbild: 2,
  ruhe: { von: 0, bis: 8 },
  baue: () => ({ zeichne: () => {} }),
};
