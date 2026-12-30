// Brandung (Baustein `brandung`): Der Ort läuft in Zeilen, hinten klein, vorn groß. Die Welle geht durch die Stärke.
// Platzhalter: Exportname und Zeiten stehen fest, gezeichnet wird noch nichts.

import type { Effekt } from './vertrag';

export const brandung: Effekt = {
  periode: 10,
  standbild: 3,
  ruhe: { von: 1.95, bis: 4.05 },
  baue: () => ({ zeichne: () => {} }),
};
