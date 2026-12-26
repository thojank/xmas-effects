// Zeilen für Experimente, die ganze Zeilen bewegen oder weichzeichnen: einmal setzen, dann als Ganzes malen.

import { kantenVon, setzeText, stelleQuer, zeichneQuer, type Feld, type Umriss } from '../umriss';
import { verbindeTeile, type Ctx } from '../effekte/vertrag';

export type Zeile = {
  /** Linke obere Ecke und Größe der sichtbaren Zeile im Bild, logische Pixel. */
  x: number;
  y: number;
  breite: number;
  hoehe: number;
  /** Schriftgröße in px. */
  groesse: number;
  /** Malt die Zeile mit der linken oberen Ecke bei (`x`, `y`), in der Farbe, die `ctx.fillStyle` gerade hat. */
  male: (ctx: Ctx, x?: number, y?: number) => void;
};

/**
 * Setzt Texte untereinander, jede Zeile füllt die Breite des Feldes. Ist der Block zu hoch, schrumpft er als Ganzes
 * und steht dann oben im Feld. `staerke` ist die Lage auf der Stärkeachse von 0 bis 1. Texte ohne zeichenbares
 * Zeichen fallen weg. Gehört nach `baue`: `male` ist dafür gedacht, einmal in eine Fläche zu zeichnen.
 */
export function setzeZeilen(umriss: Umriss, texte: readonly string[], feld: Feld, staerke: number): Zeile[] {
  const breite = () => umriss.normal.breite;
  const gesetzt = texte
    .map((text) => setzeText(umriss, text))
    .map((satz) => ({ satz, kanten: kantenVon(satz, breite, () => staerke) }))
    .filter(({ kanten }) => kanten.rechts > kanten.links);
  if (!gesetzt.length) return [];
  const lagen = stelleQuer(gesetzt.map(({ kanten }) => kanten), feld, { gedreht: false });
  return gesetzt.map(({ satz, kanten }, i) => {
    const { s, an } = lagen[i];
    const zeile = { x: feld.x, y: an - kanten.oben * s, breite: (kanten.rechts - kanten.links) * s, hoehe: (kanten.oben - kanten.unten) * s };
    return {
      ...zeile,
      groesse: 1000 * s,
      male: (ctx, x = zeile.x, y = zeile.y) => zeichneQuer(ctx, [satz], { x, y, w: zeile.breite, h: zeile.hoehe }, {
        staerke: () => staerke, gedreht: false, stelle: () => [{ s, an: y + kanten.oben * s }],
      }),
    };
  });
}

/** Alle Arten, Namensteile der Reihe nach auf Zeilen zu verteilen. Bei höchstens vier Teilen sind das acht. */
export function teilungen(teile: readonly string[]): string[][] {
  const arten: string[][] = [];
  for (let schnitte = 0; schnitte < 2 ** Math.max(0, teile.length - 1); schnitte++) {
    const zeilen: string[][] = [[]];
    teile.forEach((teil, i) => {
      zeilen[zeilen.length - 1].push(teil);
      if (i < teile.length - 1 && schnitte & (1 << i)) zeilen.push([]);
    });
    arten.push(zeilen.map(verbindeTeile));
  }
  return arten;
}
