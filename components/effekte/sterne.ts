// Sternchen (Baustein `sterne`): Fünf Sternchen steigen auf und platzen, darunter steht groß der Gruß.
// Platzhalter: Exportname und Zeiten stehen fest, gezeichnet wird noch nichts.

import { PERIODE, type Effekt } from './vertrag';

export const sterne: Effekt = {
  periode: PERIODE,
  standbild: 4.4,
  ruhe: { von: 4.1, bis: 8 },
  baue: () => ({ zeichne: () => {} }),
};
