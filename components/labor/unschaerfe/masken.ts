// Rechnen mit Masken: eine Fläche scharf malen, ihre Deckkraft lesen, verkleinern und weichzeichnen.
// Alles hier läuft in `baue`, nie je Bild, und ohne `ctx.filter`.

import type { Male } from './vertrag';

/** Deckkraft einer Fläche, zeilenweise, 0 bis 255. */
export type Feld = { b: number; h: number; werte: Float32Array };

/** Luft um eine Fläche in logischen Pixeln. Nach drei Radien ist von einer weichen Kante nichts mehr zu sehen. */
export const luftFuer = (radius: number) => Math.ceil(3 * radius) + 2;

/**
 * Malt die Fläche scharf in Weiß, mit `luft` ringsum. `male` wird auf (0, 0) bis (breite, hoehe) beschnitten,
 * damit nichts in die Luft ragt und dort beim Weichzeichnen als Rand stehen bleibt.
 */
export function maleMaske(breite: number, hoehe: number, luft: number, dichte: number, male: Male): HTMLCanvasElement {
  const bild = document.createElement('canvas');
  bild.width = Math.max(1, Math.ceil((breite + 2 * luft) * dichte));
  bild.height = Math.max(1, Math.ceil((hoehe + 2 * luft) * dichte));
  const ctx = bild.getContext('2d', { willReadFrequently: true });
  if (!ctx) return bild;
  ctx.setTransform(dichte, 0, 0, dichte, luft * dichte, luft * dichte);
  ctx.beginPath();
  ctx.rect(0, 0, breite, hoehe);
  ctx.clip();
  ctx.fillStyle = '#fff';
  male(ctx);
  return bild;
}

export function leseFeld(bild: HTMLCanvasElement): Feld {
  const { width: b, height: h } = bild;
  const daten = bild.getContext('2d', { willReadFrequently: true })?.getImageData(0, 0, b, h).data;
  const werte = new Float32Array(b * h);
  if (daten) for (let i = 0; i < werte.length; i++) werte[i] = daten[4 * i + 3];
  return { b, h, werte };
}

/** Mittelt je `faktor` × `faktor` Bildpunkte. Am Rand zählt, was da ist. */
export function verkleinere(feld: Feld, faktor: number): Feld {
  if (faktor <= 1) return feld;
  const b = Math.ceil(feld.b / faktor);
  const h = Math.ceil(feld.h / faktor);
  const werte = new Float32Array(b * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < b; x++) {
      let summe = 0;
      for (let v = y * faktor; v < Math.min(feld.h, (y + 1) * faktor); v++) {
        for (let u = x * faktor; u < Math.min(feld.b, (x + 1) * faktor); u++) summe += feld.werte[v * feld.b + u];
      }
      // Durch die volle Zelle geteilt: Jenseits des Randes ist die Fläche leer.
      werte[y * b + x] = summe / (faktor * faktor);
    }
  }
  return { b, h, werte };
}

/** Breiten dreier Kastenfilter, die zusammen einer Glocke mit `sigma` gleichen. */
function kaesten(sigma: number): number[] {
  const ideal = Math.sqrt((12 * sigma * sigma) / 3 + 1);
  let unten = Math.floor(ideal);
  if (unten % 2 === 0) unten--;
  const oben = unten + 2;
  const anzahlUnten = Math.round((12 * sigma * sigma - 3 * unten * unten - 12 * unten - 9) / (-4 * unten - 4));
  return [0, 1, 2].map((i) => (i < anzahlUnten ? unten : oben));
}

/** Ein Kastenfilter entlang einer Richtung, laufende Summe. Außerhalb ist das Feld leer. */
function kasten(von: Float32Array, nach: Float32Array, laenge: number, reihen: number, schritt: number, sprung: number, radius: number): void {
  const anteil = 1 / (2 * radius + 1);
  for (let r = 0; r < reihen; r++) {
    const start = r * sprung;
    let summe = 0;
    for (let i = 0; i <= Math.min(radius, laenge - 1); i++) summe += von[start + i * schritt];
    for (let i = 0; i < laenge; i++) {
      nach[start + i * schritt] = summe * anteil;
      const kommt = i + radius + 1;
      const geht = i - radius;
      if (kommt < laenge) summe += von[start + kommt * schritt];
      if (geht >= 0) summe -= von[start + geht * schritt];
    }
  }
}

/** Weichzeichnen wie eine Glocke mit `sigma` in Bildpunkten des Feldes: dreimal Kasten quer, dreimal hoch. */
export function zeichneWeich(feld: Feld, sigma: number): Feld {
  if (sigma < 0.3) return feld;
  const a = Float32Array.from(feld.werte);
  const b = new Float32Array(a.length);
  for (const breite of kaesten(sigma)) {
    const radius = Math.max(0, (breite - 1) / 2);
    kasten(a, b, feld.b, feld.h, 1, feld.b, radius);
    kasten(b, a, feld.h, feld.b, feld.b, 1, radius);
  }
  // Nach quer und hoch liegt das Ergebnis jedes Mal wieder in `a`.
  return { b: feld.b, h: feld.h, werte: a };
}

/** Das Feld als weißes Bild mit Deckkraft. */
export function alsBild(feld: Feld): HTMLCanvasElement {
  const bild = document.createElement('canvas');
  bild.width = feld.b;
  bild.height = feld.h;
  const ctx = bild.getContext('2d');
  if (!ctx) return bild;
  const daten = ctx.createImageData(feld.b, feld.h);
  for (let i = 0; i < feld.werte.length; i++) {
    daten.data[4 * i] = daten.data[4 * i + 1] = daten.data[4 * i + 2] = 255;
    daten.data[4 * i + 3] = feld.werte[i];
  }
  ctx.putImageData(daten, 0, 0);
  return bild;
}

/** Färbt ein weißes Maskenbild in `ziel` ein. `ziel` hat danach die Größe der Maske. */
export function faerbe(ziel: HTMLCanvasElement, maske: HTMLCanvasElement, farbe: string): void {
  if (ziel.width !== maske.width) ziel.width = maske.width;
  if (ziel.height !== maske.height) ziel.height = maske.height;
  const ctx = ziel.getContext('2d');
  if (!ctx) return;
  ctx.globalCompositeOperation = 'copy';
  ctx.drawImage(maske, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = farbe;
  ctx.fillRect(0, 0, ziel.width, ziel.height);
  ctx.globalCompositeOperation = 'source-over';
}
