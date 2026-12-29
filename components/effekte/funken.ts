// Funkenflug (Baustein `funken`): Der Himmel ist ein Raster aus Sternchen, Explosionen schreiben darin den Namen.
// Platzhalter: Exportname und Zeiten stehen fest, gezeichnet wird noch nichts.

import { PERIODE, type Effekt } from './vertrag';

export const funken: Effekt = {
  periode: PERIODE,
  standbild: 5.6,
  ruhe: { von: 4.8, bis: 8 },
  baue: () => ({ zeichne: () => {} }),
};
