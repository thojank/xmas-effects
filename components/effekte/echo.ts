// Echo (Baustein `echo`): der Name in gestaffelten Stärken. Platzhalter bis WKR-2.3, zeigt den Namen still im Feld.

import { setzeText, zeichneQuer } from '../umriss';
import { PERIODE, teileName, type Effekt } from './vertrag';

export const echo: Effekt = {
  periode: PERIODE,
  standbild: 4.5,
  ruhe: { von: 3, bis: 6 },
  baue: ({ feld, umriss, name }) => {
    const zeilen = teileName(name).map((teil) => setzeText(umriss, teil));
    return {
      zeichne: (ctx, a) => {
        ctx.fillStyle = a.farben.schrift;
        zeichneQuer(ctx, zeilen, feld, { staerke: () => 0.5, gedreht: false });
      },
    };
  },
};
