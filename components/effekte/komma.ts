// Das Komma aus Instrument Serif als fertiger Umriss. Kein Effekt, sondern Daten für `kerzen.ts`: Auf den Kopf gestellt ist
// es eine Flamme, und die soll in jeder Karte gleich aussehen, egal in welcher Schrift.
//
// Entstanden einmalig mit einem Wegwerfskript aus `@fontsource/instrument-serif` 5.3.1, Teil „latin“, 400 aufrecht, gelesen
// mit harfbuzzjs. Ursprung ist die Mitte der Oberkante, Höhe 1000, y nach UNTEN (anders als bei `Form`).
//
// Copyright 2022 The Instrument Serif Project Authors, SIL Open Font License 1.1, https://openfontlicense.org.
//
// Hier steht nur eine Zeichenkette: Diese Datei wird auch auf dem Server geladen, und dort gibt es kein `Path2D`. Es
// entsteht erst in `baue`.

import type { Ctx } from './vertrag';

const HOEHE = 1000;

/** Für `new Path2D(…)`. */
export const KOMMA = 'M-124 974Q-166 1017 -197 989Q-232 962 -186 916Q-74 804 -27 707Q19 611 19 506Q19 444 -12 412Q-43 379 -81 352Q-120 325 -151 288Q-182 251 -182 182Q-182 104 -130 52Q-78 0 4 0Q100 0 156 70Q212 139 212 259Q212 464 118 655Q23 846 -124 974Z';

/** Füllt eine Flamme mit `ctx.fillStyle`: das Komma auf dem Kopf, mit dem dicken Ende auf `x/y`. `winkel` neigt sie nach rechts. */
export function zeichneFlamme(ctx: Ctx, komma: Path2D, x: number, y: number, hoehe: number, winkel = 0): void {
  const s = hoehe / HOEHE;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI + winkel);
  ctx.scale(s, s);
  ctx.fill(komma);
  ctx.restore();
}
