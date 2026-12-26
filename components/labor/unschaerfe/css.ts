// Weg `css`: Jede Fläche ist ein eigenes Element über der Kachel, scharf gemalt und eingefärbt. Je Bild ändern
// sich nur `filter: blur()`, `transform` und `opacity`, gerechnet wird auf der Grafikkarte des Browsers.
// Die Ebenen liegen immer über der Zeichenfläche.

import { faerbe, luftFuer, maleMaske } from './masken';
import { baueStufenwerk } from './stufen';
import type { Flaeche, Lage, Male, Umgebung, Wegbau, Weichwerk } from './vertrag';

type Ebene = { element: HTMLCanvasElement; gezeigt: boolean };

function baue(umgebung: Umgebung): Weichwerk {
  const { buehne, dichte } = umgebung;
  if (!buehne) throw new Error('Der Weg „css“ braucht ein Element über der Kachel.');
  const kern = baueStufenwerk(umgebung);
  let ebenen: Ebene[] = [];
  let folge = 0;

  const flaeche = (breite: number, hoehe: number, male: Male, groesster: number): Flaeche => {
    const luft = luftFuer(groesster);
    const maske = maleMaske(breite, hoehe, luft, dichte, male);
    const element = document.createElement('canvas');
    const b = maske.width / dichte;
    const h = maske.height / dichte;
    element.style.cssText = `position:absolute;left:0;top:0;width:${b}px;height:${h}px;transform-origin:50% 50%;will-change:transform,filter,opacity;display:none`;
    element.setAttribute('aria-hidden', 'true');
    buehne.append(element);
    const ebene: Ebene = { element, gezeigt: false };
    ebenen.push(ebene);
    let farbe = '';
    const zeige = (lage: Lage) => {
      const sx = lage.massstab ?? 1;
      const sy = lage.massstabY ?? sx;
      const alpha = Math.min(1, lage.alpha ?? 1);
      if (alpha <= 0 || sx <= 0 || sy <= 0) return;
      if (farbe !== lage.farbe) {
        faerbe(element, maske, lage.farbe);
        farbe = lage.farbe;
      }
      // Der Filter wirkt vor der Vergrößerung, verlangt ist die Unschärfe im Bild.
      const radius = Math.min(groesster, (lage.radius ?? 0) / Math.sqrt(sx * sy));
      const stil = element.style;
      stil.display = 'block';
      stil.zIndex = String(folge++);
      stil.opacity = String(alpha);
      stil.transform = `translate(${lage.x - b / 2}px, ${lage.y - h / 2}px) scale(${sx}, ${sy})`;
      stil.filter = radius > 0.05 ? `blur(${radius.toFixed(2)}px)` : 'none';
      ebene.gezeigt = true;
    };
    return { breite, hoehe, zeige };
  };

  const leere = () => {
    for (const { element } of ebenen) element.remove();
    ebenen = [];
  };

  return {
    ...kern,
    weg: 'css',
    flaeche,
    beginne: (ctx) => {
      folge = 0;
      for (const ebene of ebenen) ebene.gezeigt = false;
      kern.beginne(ctx);
    },
    beende: () => {
      for (const ebene of ebenen) if (!ebene.gezeigt) ebene.element.style.display = 'none';
      kern.beende();
    },
    leere,
    raeume: () => {
      leere();
      kern.raeume();
    },
  };
}

export const css: Wegbau = {
  weg: 'css',
  verfuegbar: () => typeof CSS !== 'undefined' && CSS.supports('filter', 'blur(2px)'),
  baue,
};
