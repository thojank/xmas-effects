// Goldregen (Baustein `goldregen`): Der Name läuft als Leuchtspur auf Fallkurven, oben haarfein, unten fett.
// Platzhalter: Exportname und Zeiten stehen fest, gezeichnet wird noch nichts.

import { PERIODE, type Effekt } from './vertrag';

export const goldregen: Effekt = {
  periode: PERIODE,
  standbild: 4.6,
  ruhe: { von: 2.7, bis: 4.8 },
  baue: () => ({ zeichne: () => {} }),
};
