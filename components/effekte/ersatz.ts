// Ersatzplakat ohne Umrisse: derselbe Aufbau wie „Quer gelesen“, aber still und in der Textschrift der Karte.

import { stelleQuer, type Bahnlage, type Feld, type Kanten } from '../umriss';
import { teileBahnen } from './quergelesen';
import type { Ctx, Zeichner } from './vertrag';

const FAMILIE = '"Instrument Serif", Georgia, serif';
/** Gemessen wird bei 1000 px, das ergibt dieselben Einheiten wie bei den Umrissen. */
const MESSSCHRIFT = `400 1000px ${FAMILIE}`;

/**
 * Wartet auf die Schrift des Ersatzplakats. Wer nur ein einziges Bild zeichnet, wartet damit vor `bauePlakat`.
 * Bei einem Ladefehler endet das Warten auch, dann gilt Georgia.
 */
export async function ladeErsatzschrift(text: string): Promise<void> {
  await document.fonts.load(MESSSCHRIFT, text).catch(() => undefined);
}

function messeMit(ctx: Ctx, text: string): Kanten {
  const m = ctx.measureText(text);
  return { links: -m.actualBoundingBoxLeft, rechts: m.actualBoundingBoxRight, oben: m.actualBoundingBoxAscent, unten: -m.actualBoundingBoxDescent };
}

type Bahn = Bahnlage & { text: string; links: number; oben: number };

function setzeErsatz(text: string, feld: Feld, gedreht: boolean): Bahn[] {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return [];
  ctx.font = MESSSCHRIFT;
  const bahnen = teileBahnen(text, feld, (bahn) => messeMit(ctx, bahn))
    .map((bahn) => ({ text: bahn, ...messeMit(ctx, bahn) }))
    .filter((bahn) => bahn.rechts > bahn.links);
  if (!bahnen.length) return [];
  return stelleQuer(bahnen, feld, { gedreht }).map((lage, i) => ({ ...lage, ...bahnen[i] }));
}

export function baueErsatz(text: string, feld: Feld): Zeichner {
  const gedreht = feld.w <= feld.h;
  let bahnen: Bahn[] = [];
  const setze = () => {
    bahnen = setzeErsatz(text, feld, gedreht);
  };
  // Vorher gemessen und gezeichnet stünde der Name in einer fremden Schrift da. Bis dahin bleibt das Feld leer.
  if (document.fonts.check(MESSSCHRIFT, text)) setze();
  else void ladeErsatzschrift(text).then(setze);
  return {
    zeichne: (ctx, a) => {
      ctx.save();
      ctx.fillStyle = a.farben.schrift;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      for (const { text: bahn, s, an, links, oben } of bahnen) {
        ctx.save();
        if (gedreht) {
          ctx.translate(an + oben * s, feld.y + feld.h);
          ctx.rotate(-Math.PI / 2);
        } else {
          ctx.translate(feld.x, an);
        }
        ctx.font = `400 ${1000 * s}px ${FAMILIE}`;
        ctx.fillText(bahn, -links * s, 0);
        ctx.restore();
      }
      ctx.restore();
    },
  };
}
