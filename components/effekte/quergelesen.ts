// Auftakt und Schluss, Richtung „Quer gelesen“: Jeder Namensteil ist eine Bahn über die ganze Höhe, durch die
// Zeichen läuft eine Welle der Stärke. Im Querformat liegen die Bahnen als Zeilen untereinander.

import { kantenVon, setzeText, stelleQuer, zeichneQuer, type Feld, type Kanten, type Satz, type Umriss } from '../umriss';
import { PERIODE, phase, teileName, verbindeTeile, type Effekt, type Zeichner } from './vertrag';

const HOECHSTENS_BAHNEN = 4;
/** Versatz der Welle von Zeichen zu Zeichen, über alle Bahnen fortgezählt. */
const PHASENSCHRITT = 0.62;
/** Das Sechsfache des Kleintexts von 19 px. So groß soll die größte Bahn zu jeder Zeit mindestens sein. */
const MINDESTGROESSE = 6 * 19;
/** So viele schmalere Breiten und Zeitpunkte der Schleife probiert `waehleBreite`. */
const BREITENSTUFEN = 24;
const PROBEN = 12;

/** Stärke schwankt um `mitte` um höchstens `hub`. */
type Welle = { mitte: number; hub: number };
const WECHSELND: Welle = { mitte: 0.5, hub: 0.5 };
const FEIN: Welle = { mitte: 0.14, hub: 0.14 };
const KRAEFTIG: Welle = { mitte: 0.74, hub: 0.26 };

const staerke = ({ mitte, hub }: Welle, p: number, lfd: number) => mitte + hub * Math.sin(p - lfd * PHASENSCHRITT);

const istHochformat = (feld: Feld) => feld.w <= feld.h;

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

/** Schriftgröße der größten Bahn in px, am kleinsten Punkt der Schleife. */
function groessteBahn(saetze: readonly Satz[], feld: Feld, breite: number, welle: (lfd: number) => Welle): number {
  let kleinste = Infinity;
  for (let probe = 0; probe < PROBEN; probe++) {
    const p = (2 * Math.PI * probe) / PROBEN;
    let anfang = 0;
    const kanten = saetze.map((satz) => {
      const ab = anfang;
      anfang += satz.zeichen.length;
      return kantenVon(satz, () => breite, (i) => staerke(welle(ab + i), p, ab + i));
    });
    const lagen = stelleQuer(kanten, feld, { gedreht: true });
    kleinste = Math.min(kleinste, 1000 * Math.max(...lagen.map((lage) => lage.s)));
  }
  return kleinste;
}

/**
 * Normale Breite oder, wenn der Größenkontrast sonst nicht reicht, eine echte schmalere, gerade so schmal wie nötig.
 * Reicht auch die schmalste nicht, gilt die breiteste, die praktisch ebenso groß wird. Im Querformat begrenzt meist
 * die Höhe, dort hilft Schmälern nicht.
 */
function waehleBreite(u: Umriss, saetze: readonly Satz[], feld: Feld, welle: (lfd: number) => Welle): number {
  const { breite: normal } = u.normal;
  if (!u.hatBreite || !istHochformat(feld) || groessteBahn(saetze, feld, normal, welle) >= MINDESTGROESSE) return normal;
  const stufen = Array.from({ length: BREITENSTUFEN }, (_, i) => normal * (1 - (i + 1) / BREITENSTUFEN));
  const groessen = stufen.map((breite) => groessteBahn(saetze, feld, breite, welle));
  const ziel = Math.min(MINDESTGROESSE, 0.99 * Math.max(...groessen));
  return stufen[groessen.findIndex((groesse) => groesse >= ziel)];
}

function baueQuer(u: Umriss, text: string, feld: Feld, welle: (lfd: number) => Welle): Zeichner {
  const mittel = (bahn: string) => kantenVon(setzeText(u, bahn), () => u.normal.breite, () => 0.5);
  const saetze = teileBahnen(text, feld, mittel).map((bahn) => setzeText(u, bahn));
  const breite = waehleBreite(u, saetze, feld, welle);
  const gedreht = istHochformat(feld);
  return {
    zeichne: (ctx, a) => {
      const p = phase(a.t);
      ctx.fillStyle = a.farben.schrift;
      zeichneQuer(ctx, saetze, feld, { staerke: (_, lfd) => staerke(welle(lfd), p, lfd), gedreht, breite });
    },
  };
}

export const auftakt: Effekt = {
  periode: PERIODE,
  standbild: 2,
  ruhe: null,
  baue: ({ umriss, name, feld }) => baueQuer(umriss, name, feld, () => WECHSELND),
};

/** Der Absender als Plakat: erstes Wort fein, die übrigen kräftig. Ein einzelnes Wort ist kräftig. */
export const schluss: Effekt = {
  periode: PERIODE,
  standbild: 2,
  ruhe: null,
  baue: ({ umriss, absender, feld }) => {
    const [erstes, ...uebrige] = absender.trim().split(/\s+/);
    const feine = uebrige.length ? setzeText(umriss, erstes).zeichen.length : 0;
    return baueQuer(umriss, absender, feld, (lfd) => (lfd < feine ? FEIN : KRAEFTIG));
  },
};
