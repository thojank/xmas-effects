// Zwischen den Jahren (Baustein `zwischen`): Altes und neues Jahr stehen zweistellig übereinander und überlappen sich.
// Platzhalter: Exportname und Zeiten stehen fest, gezeichnet wird noch nichts.

import { PERIODE, type Effekt } from './vertrag';

export const zwischen: Effekt = {
  periode: PERIODE,
  standbild: 3.6,
  ruhe: { von: 2.2, bis: 5 },
  baue: () => ({ zeichne: () => {} }),
};
