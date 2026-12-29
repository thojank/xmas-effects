// Zwölf Monate (Baustein `monate`): Der aktive Monat füllt die Breite, die anderen stehen klein und fein.
// Platzhalter: Exportname und Zeiten stehen fest, gezeichnet wird noch nichts.

import type { Effekt } from './vertrag';

export const monate: Effekt = {
  periode: 12,
  standbild: 0.8,
  ruhe: { von: 0, bis: 2.1 },
  baue: () => ({ zeichne: () => {} }),
};
