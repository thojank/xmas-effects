import 'server-only';
import { entfernungZwischen, lesePunkt, rundeGrad, type Ort, type Punkt } from './ort';

/** Aus `HEIMATORT=50.00,10.00`. Zwei Nachkommastellen reichen, genauer rechnet auch hier niemand. */
function heimat(): Punkt | null {
  const [breite, laenge, ...rest] = (process.env.HEIMATORT ?? '').split(',').map((teil) => (teil.trim() ? Number(teil) : NaN));
  const punkt = rest.length ? null : lesePunkt(breite, laenge);
  return punkt && { breite: rundeGrad(punkt.breite), laenge: rundeGrad(punkt.laenge) };
}

/**
 * Der Ort mit seiner Entfernung nach Hause, ohne `HEIMATORT` oder ohne Koordinaten ohne sie. Der Heimatort selbst
 * verlässt den Server nie.
 */
export function mitEntfernung({ entfernung: _alt, ...ort }: Ort): Ort {
  const [von, nach] = [heimat(), lesePunkt(ort.breite, ort.laenge)];
  const entfernung = von && nach ? entfernungZwischen(von, nach) : undefined;
  return entfernung === undefined ? ort : { ...ort, entfernung };
}
