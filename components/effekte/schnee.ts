// Schnee hinter dem Plakat: kleine Mittelpunkte der gewählten Schrift, die fallen, pendeln und dabei an- und abschwellen.

import { setzeText, zeichneAufBahn, type Umriss } from '../umriss';
import { PERIODE, phase, zufall, type Augenblick, type Ctx } from './vertrag';

/** `a.t` ist hier die Uhr des Schnees. Sie läuft über Stationswechsel hinweg weiter. */
export type Schnee = { zeichne: (ctx: Ctx, a: Augenblick) => void };

/** Länge der eigenen Schleife. Jede Flocke fällt darin ein- bis viermal ganz durch das Bild. */
export const SCHNEE_PERIODE = 8 * PERIODE;
const ANZAHL = 70;
const DECKKRAFT = 0.28;
/** Kleinste und größte Schriftgröße in px. Vom Mittelpunkt bleibt davon gut ein Zehntel. */
const GROESSE = { von: 12, bis: 32 };

export function baueSchnee(W: number, H: number, umriss: Umriss): Schnee {
  const z = zufall(2412);
  const satz = setzeText(umriss, '·'.repeat(ANZAHL));
  const flocken = satz.zeichen.map(() => ({
    x: z() * W,
    y: z(),
    groesse: GROESSE.von + z() * (GROESSE.bis - GROESSE.von),
    // Ganze Zahlen je Schleife, sonst spränge das Bild am Übergang.
    faelle: 1 + Math.floor(z() * 4),
    pendel: 3 + Math.floor(z() * 4),
    versatz: z() * 2 * Math.PI,
  }));
  // Der Umlauf beginnt und endet außerhalb des Bildes, damit keine Flocke am Rand auftaucht oder verschwindet.
  const rand = GROESSE.bis;
  const { breite, staerke: normal } = umriss.normal;
  return {
    zeichne: (ctx, a) => {
      const t = a.ruhig ? 0 : a.t;
      const runde = (t % SCHNEE_PERIODE) / SCHNEE_PERIODE;
      const p = phase(t, SCHNEE_PERIODE);
      const welle = (i: number) => Math.sin(p * flocken[i].pendel + flocken[i].versatz);
      ctx.fillStyle = a.farben.schrift;
      zeichneAufBahn(ctx, satz, {
        groesse: 1,
        breite: () => breite,
        // Von der normalen Stärke bis fett, nie feiner: Die Zeichen sind klein.
        staerke: (i) => normal + (1 - normal) * (0.5 + 0.5 * welle(i)),
        ort: (_, i) => {
          const { x, y, groesse, faelle } = flocken[i];
          return {
            x: x + welle(i) * W * 0.012,
            y: ((y + runde * faelle) % 1) * (H + 2 * rand) - rand + groesse / 2,
            winkel: 0,
            sx: groesse,
            sy: groesse,
            deckkraft: DECKKRAFT,
          };
        },
      });
    },
  };
}
