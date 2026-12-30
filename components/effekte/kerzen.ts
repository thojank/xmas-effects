// Kerzen (Baustein `kerzen`): Der Name brennt ab, seine Buchstaben werden dünner und wachsen nach. Darunter der Gruß.
// Platzhalter: Exportname und Zeiten stehen fest, gezeichnet wird noch nichts.

import type { Effekt } from './vertrag';

export const kerzen: Effekt = {
  periode: 9,
  standbild: 1.2,
  ruhe: { von: 0, bis: 2.2 },
  baue: () => ({ zeichne: () => {} }),
};
