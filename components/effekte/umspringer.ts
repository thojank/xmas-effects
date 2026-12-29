// Umspringer (Bausteine `jahr`, `jahr-fein` und `jahr-gegensatz`): Die neue Ziffer der Jahreszahl schiebt die alte hinaus.
// Platzhalter: Exportnamen und Zeiten stehen fest, gezeichnet wird noch nichts.

import type { Effekt } from './vertrag';

/** Für alle drei gleich. Das Ruhefenster beginnt erst dort, wo auch der Wechsel mehrerer Ziffern fertig ist. */
const ZEITEN = { periode: 10.6, standbild: 5, ruhe: { von: 3.4, bis: 6.4 } } as const;

const platzhalter: Effekt['baue'] = () => ({ zeichne: () => {} });

export const jahr: Effekt = { ...ZEITEN, baue: platzhalter };
export const jahrFein: Effekt = { ...ZEITEN, baue: platzhalter };
export const jahrGegensatz: Effekt = { ...ZEITEN, baue: platzhalter };
