// Höhenprüfung: zählt, was ein Plakat unter die Fußkante zeichnen würde, wenn dort niemand abschnitte.
// Die Regel steht in `components/effekte/vertrag.ts`: Zum Fuß hin ist nichts angeschnitten.

import type { Augenblick, Plakat } from '@/components/szenen';
import type { Farben } from '@/lib/farben';

/** So viele Bilder einer Runde werden geprüft. */
export const PRUEFBILDER = 72;
/** Ab dieser Deckkraft (von 255) zählt ein Pixel. Darunter liegt der weiche Rand einer Kante genau auf der Linie. */
const SICHTBAR = 48;
const SCHRITT = 1 / 60;

export type Befund = {
  /** Größte Zahl sichtbarer Pixel unter der Fußkante in einem Bild, in logischen Pixeln. */
  pixel: number;
  /** Zeitpunkt dieses Bildes. */
  t: number;
  bilder: number;
};

/**
 * Zeichnet eine ganze Runde ohne den Schnitt aus `szenen.ts` auf eine eigene Fläche und zählt je Bild die Pixel
 * unter `feld.y + feld.h`. Physik läuft dabei von vorn, wie beim Betreten der Station.
 */
export function zaehleUnterFuss(baue: () => Plakat | null, W: number, H: number, farben: Farben, bilder: number): Befund {
  const plakat = baue();
  const flaeche = document.createElement('canvas');
  flaeche.width = W;
  flaeche.height = H;
  const ctx = flaeche.getContext('2d', { willReadFrequently: true });
  if (!plakat || !ctx) return { pixel: 0, t: 0, bilder: 0 };
  const kante = Math.ceil(plakat.feld.y + plakat.feld.h);
  const runde = plakat.periode ?? 9;
  const augenblick = (t: number, dt: number): Augenblick => ({
    t, dt, ruhig: false, unruhe: 1, farben, zeiger: { x: 0, y: 0, vx: 0, vy: 0, aktiv: false }, stoss: { x: 0, y: 0 },
  });
  const befund: Befund = { pixel: 0, t: 0, bilder };
  let stand = 0;
  for (let bild = 0; bild < bilder; bild++) {
    const t = (runde * bild) / bilder;
    if (plakat.rechne) {
      // Physik in festen Schritten weiter bis zu diesem Bild.
      const schritte = Math.round((t - stand) / SCHRITT);
      for (let i = 1; i <= schritte; i++) plakat.rechne(augenblick(stand + i * SCHRITT, SCHRITT));
      stand += schritte * SCHRITT;
    }
    ctx.clearRect(0, 0, W, H);
    plakat.zeichne(ctx, augenblick(plakat.rechne ? stand : t, 0));
    if (H <= kante) continue;
    const daten = ctx.getImageData(0, kante, W, H - kante).data;
    let pixel = 0;
    for (let i = 3; i < daten.length; i += 4) if (daten[i] >= SICHTBAR) pixel++;
    if (pixel > befund.pixel) Object.assign(befund, { pixel, t: plakat.rechne ? stand : t });
  }
  return befund;
}

