// Countdown (Baustein `countdown`): Fünf Ziffern in fünf Schriften, danach stehen Gruß und Name.
// Platzhalter: Exportname und Zeiten stehen fest, gezeichnet wird noch nichts.

import type { Effekt } from './vertrag';

export const countdown: Effekt = {
  periode: 9.5,
  standbild: 7,
  ruhe: { von: 6.9, bis: 9 },
  baue: () => ({ zeichne: () => {} }),
};
