// Horizont (Baustein `horizont`): Der Ort geht über dem Wasser auf, darüber wird jede Wiederholung feiner, darunter
// spiegelt er sich. Platzhalter: Exportname und Zeiten stehen fest, gezeichnet wird noch nichts.

import type { Effekt } from './vertrag';

export const horizont: Effekt = {
  periode: 10,
  standbild: 4,
  ruhe: { von: 2.6, bis: 8.4 },
  baue: () => ({ zeichne: () => {} }),
};
