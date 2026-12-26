// Weg `filter`: `ctx.filter = 'blur()'` beim Kopieren der scharfen Fläche. Der kürzeste Weg, aber in Safari auf
// dem iPhone abgeschaltet. Er dient nur dem Vergleich und meldet ehrlich, wenn es ihn nicht gibt.

import type { Ctx } from '../../effekte/vertrag';
import { faerbe, luftFuer, maleMaske } from './masken';
import { baueStufenwerk } from './stufen';
import type { Flaeche, Lage, Male, Umgebung, Wegbau, Weichwerk } from './vertrag';

let geprueft: boolean | null = null;

/** Probiert es aus: Ein Fleck mit Filter muss über seinen Rand hinaus Farbe hinterlassen. Die Eigenschaft allein beweist nichts. */
function kannFilter(): boolean {
  if (geprueft !== null) return geprueft;
  const probe = document.createElement('canvas');
  probe.width = probe.height = 24;
  const ctx = probe.getContext('2d', { willReadFrequently: true });
  if (!ctx || typeof ctx.filter !== 'string') return (geprueft = false);
  ctx.filter = 'blur(3px)';
  ctx.fillRect(8, 8, 8, 8);
  return (geprueft = ctx.getImageData(5, 12, 1, 1).data[3] > 0);
}

function baueFlaeche(breite: number, hoehe: number, male: Male, luft: number, dichte: number, stift: () => Ctx | null): Flaeche {
  const maske = maleMaske(breite, hoehe, luft, dichte, male);
  const farbig = document.createElement('canvas');
  let farbe = '';
  const zeige = (lage: Lage) => {
    const ctx = stift();
    const alpha = lage.alpha ?? 1;
    const sx = lage.massstab ?? 1;
    const sy = lage.massstabY ?? sx;
    if (!ctx || alpha <= 0) return;
    if (farbe !== lage.farbe) {
      faerbe(farbig, maske, lage.farbe);
      farbe = lage.farbe;
    }
    const vorher = ctx.globalAlpha;
    ctx.globalAlpha = vorher * Math.min(1, alpha);
    // Der Filter rechnet in Bildpunkten des Puffers, nicht in den logischen Pixeln der Transformation.
    const radius = (lage.radius ?? 0) * ctx.getTransform().a;
    ctx.filter = radius > 0.05 ? `blur(${radius.toFixed(2)}px)` : 'none';
    ctx.drawImage(farbig, lage.x - (breite / 2 + luft) * sx, lage.y - (hoehe / 2 + luft) * sy, (maske.width / dichte) * sx, (maske.height / dichte) * sy);
    ctx.filter = 'none';
    ctx.globalAlpha = vorher;
  };
  return { breite, hoehe, zeige };
}

function baue(umgebung: Umgebung): Weichwerk {
  // Schmelzen kann der Filter nicht (er hat keine Schwelle für durchsichtigen Grund). Das übernimmt der Weg `stufen`.
  const kern = baueStufenwerk(umgebung);
  let ctx: Ctx | null = null;
  return {
    ...kern,
    weg: 'filter',
    flaeche: (breite, hoehe, male, groesster) => baueFlaeche(breite, hoehe, male, luftFuer(groesster), umgebung.dichte, () => ctx),
    beginne: (neu) => {
      ctx = neu;
      kern.beginne(neu);
    },
    beende: () => {
      ctx = null;
      kern.beende();
    },
  };
}

export const filter: Wegbau = { weg: 'filter', verfuegbar: kannFilter, baue };
