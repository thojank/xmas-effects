// Wie ein Text auf Bahnen verteilt wird. Kein Effekt, sondern gemeinsamer Bestand: Auftakt und Schluss, das Ersatzplakat,
// die Miniaturen und das Fenster teilen einen Namen damit gleich auf.

import { stelleQuer, type Feld, type Kanten } from '../umriss';
import { teileName, verbindeTeile } from './vertrag';

const HOECHSTENS_BAHNEN = 4;

/** Im Hochformat stehen Bahnen gedreht über die ganze Höhe, im Querformat als Zeilen untereinander. */
export const istHochformat = (feld: Feld) => feld.w <= feld.h;

/** Alle Arten, `anzahl` Teile in höchstens `bahnen` Abschnitte zu schneiden, als Listen der Abschnittsenden. */
function schnitte(anzahl: number, bahnen: number, ab = 0): number[][] {
  const ganz = [[anzahl]];
  if (bahnen === 1) return ganz;
  for (let ende = ab + 1; ende < anzahl; ende++) {
    for (const rest of schnitte(anzahl, bahnen - 1, ende)) ganz.push([ende, ...rest]);
  }
  return ganz;
}

/**
 * Verteilt einen Text auf Bahnen, bis vier Teile je Teil eine. Darüber stehen benachbarte Teile zusammen, und es
 * gilt die Aufteilung, bei der die kleinste Bahn am größten ist. `messe` liefert die Kanten eines Textes.
 */
export function teileBahnen(text: string, feld: Feld, messe: (text: string) => Kanten): string[] {
  const teile = teileName(text);
  if (teile.length <= HOECHSTENS_BAHNEN) return teile;
  const gemessen = new Map<string, Kanten>();
  const kanten = (bahn: string) => {
    const bekannt = gemessen.get(bahn) ?? messe(bahn);
    gemessen.set(bahn, bekannt);
    return bekannt;
  };
  let beste: string[] = [];
  let bestes = 0;
  for (const enden of schnitte(teile.length, HOECHSTENS_BAHNEN)) {
    const bahnen = enden.map((ende, i) => verbindeTeile(teile.slice(enden[i - 1] ?? 0, ende)));
    const kleinste = Math.min(...stelleQuer(bahnen.map(kanten), feld, { gedreht: istHochformat(feld) }).map((lage) => lage.s));
    if (kleinste > bestes) [beste, bestes] = [bahnen, kleinste];
  }
  return beste;
}
