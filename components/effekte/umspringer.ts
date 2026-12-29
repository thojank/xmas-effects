// Umspringer (Bausteine `jahr`, `jahr-fein` und `jahr-gegensatz`): nur vier Ziffern, so groß, dass sie sich überschneiden.
// Die neue Ziffer der Jahreszahl schiebt die alte nach oben hinaus. Nach dem Ruhepunkt kommt das alte Jahr Ziffer für
// Ziffer von der Seite zurück.
//
// Bewegt wird nur die Lage. Form, Größe, Breite und Stärke jeder Ziffer stehen ab `baue` fest. Alte und neue Ziffer
// fahren mit derselben Kurve genau eine Bildlänge versetzt: Kein Platz ist je leer, und beide decken sich nie.
//
// Zum Fuß hin sind die Ziffern in der Bewegung angeschnitten, das erlaubt der Vertrag nur diesem Plakat.

import { mischeZeichen, setzeText, type Feld, type Form, type Umriss } from '../umriss';
import { breitenVon, zeichneZeichen } from './satz';
import { ueberschneidungsfarbe, zeichneUeberdruck, type Druckform } from './ueberdruck';
import type { Effekt, Vorgabe } from './vertrag';

/** Für alle drei gleich. Das Ruhefenster beginnt erst dort, wo auch der Wechsel mehrerer Ziffern fertig ist. */
const ZEITEN = { periode: 10.6, standbild: 5, ruhe: { von: 3.4, bis: 6.4 } } as const;
/** `versatz` liegt zwischen zwei Plätzen. Beim Hinweg teilen sich alle wechselnden Plätze höchstens `spielraum`. */
const HIN = { ab: 1.2, dauer: 1.9, versatz: 0.15, spielraum: 0.3 };
const ZURUECK = { ab: 6.4, dauer: 1.9, versatz: 0.6 };

type Art = 'fett' | 'fein' | 'gegensatz';
/** Anteile des Feldes: `x` 0 ist linksbündig, 1 rechtsbündig, `y` die Oberkante, `h` die Höhe. */
type Lage = { x: number; y: number; h: number };
const lage = (x: number, y: number, h: number): Lage => ({ x, y, h });

/** Verschieden große Ziffern, Platz 1 bis 4 in Leserichtung. In diesen Schriften wirken gleich große wie eine Wand. */
const VERSETZT = [lage(0, 0, 0.6), lage(1, 0.03, 0.3), lage(0, 0.68, 0.32), lage(1, 0.4, 0.6)];
const LAGEN: Readonly<Record<string, readonly Lage[]>> = {
  anybody: VERSETZT,
  'roboto-slab': VERSETZT,
  'bricolage-grotesque': [lage(0, 0.12, 0.34), lage(1, 0, 0.6), lage(0, 0.4, 0.6), lage(1, 0.6, 0.36)],
  archivo: [lage(0, 0, 0.3), lage(1, 0.05, 0.42), lage(0, 0.3, 0.44), lage(1, 0.42, 0.58)],
  'big-shoulders-display': [lage(0, 0, 0.72), lage(1, 0, 0.26), lage(0.02, 0.72, 0.28), lage(1, 0.3, 0.7)],
};
/** Haarfein liefen die schmalen Ziffern sonst nebeneinander her, ohne sich zu treffen. */
const LAGEN_FEIN: typeof LAGEN = {
  ...LAGEN,
  'big-shoulders-display': [lage(0, 0, 0.72), lage(0.8, 0.07, 0.6), lage(0.2, 0.36, 0.64), lage(1, 0.42, 0.58)],
};
/** Breiter als dieser Anteil des Feldes wird keine der verschieden großen Ziffern. */
const HOECHSTENS_BREIT = 0.8;

/** Gleich große Ziffern: Höhe als Anteil der Feldhöhe, Breite als Anteil der Feldbreite. */
const GLEICH = { hoch: 0.56, hoechstensHoch: 0.64, breit: 0.56, hoechstensBreit: 0.74 };
/** So viele Ziffernhöhen decken Platz 1 und 3 oder 2 und 4 zusammen. Etwas weniger als zwei, damit sie sich treffen. */
const PAARHOEHE = 1.9;

/** Breite zu Höhe der Ziffern 2 und 0, die auf der Breitenachse gesucht wird. */
const PROPORTION = 0.72;
const PROPORTION_JE_SCHRIFT: Readonly<Record<string, number>> = { playfair: 0.62 };
/**
 * Breite zu Höhe des Feldes, für das die Proportion gilt. Auf einem kurzen Bildschirm, etwa in Safari mit Leisten, sind
 * die Ziffern niedriger und damit schmaler. Dort wird im selben Verhältnis eine breitere Form gesucht, sonst stünden
 * sie nebeneinander, ohne sich zu treffen.
 */
const BEZUGSFELD = 362 / 678;

const FEIN = 0;
const FETT = 1;
const WECHSELND = [FEIN, FETT, FEIN, FETT];
const GEGENSATZ: Readonly<Record<string, readonly number[]>> = {
  'bricolage-grotesque': [FETT, FEIN, FEIN, FETT],
  archivo: [FETT, FETT, FEIN, FEIN],
  anybody: [FEIN, FETT, FETT, FEIN],
  'roboto-slab': [FEIN, FETT, FETT, FEIN],
};

/**
 * Querformat: So viel der schmaleren von zwei Nachbarinnen liegt über der anderen. Unter den verschieden großen Ziffern
 * brauchen ungleiche mehr, sie treffen sich nur mit einem Teil ihrer Höhe. Fast gleich hohe brauchen weniger, sonst
 * wären die schmalen, haarfeinen von Big Shoulders nicht mehr zu lesen. Liegt eine ganz unter der anderen, rückt sie
 * halb unter sie.
 */
const UEBERLAPPUNG = { gleich: 0.2, aehnlich: 0.12, ungleich: 0.28, gestapelt: 0.5 };
/** Ab diesem Verhältnis der Höhen gelten zwei Ziffern als ähnlich. */
const AEHNLICH = 0.8;

function staerkenFuer(art: Art, schrift: string): readonly number[] {
  if (art === 'gegensatz') return GEGENSATZ[schrift] ?? WECHSELND;
  return WECHSELND.map(() => (art === 'fett' ? FETT : FEIN));
}

/** Kräftig anfahren, kräftig bremsen. Außerhalb von 0 bis 1 begrenzt. */
function schub(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c < 0.5 ? 8 * c ** 4 : 1 - 8 * (1 - c) ** 4;
}

const breiteVon = (form: Form) => form.x1 - form.x0;
const hoeheVon = (form: Form) => form.y1 - form.y0;

/** Ein Platz der Jahreszahl. `breite` und `hoehe` sind die Maße von 2 und 0 in der Stärke des Platzes, im Geviert. */
type Platz = { alt: Form; neu: Form; breite: number; hoehe: number };

/** Größe und Stelle eines Platzes. `links` und `oben` ergeben die Kante einer Ziffer in px ab dem Feld. */
type Stelle = { s: number; links: (form: Form) => number; oben: (form: Form) => number };

function messe(u: Umriss, jahre: { alt: string; neu: string }, staerken: readonly number[], breite: number): Platz[] {
  const forme = (ziffer: string, staerke: number) => mischeZeichen(setzeText(u, ziffer).zeichen[0], breite, staerke);
  return staerken.map((staerke, i) => {
    // Die Größe kommt immer von 2 und 0, nie von der Ziffer selbst: Sonst wüchse eine schmale 1.
    const bezug = [forme('2', staerke), forme('0', staerke)];
    return {
      alt: forme(jahre.alt[i], staerke), neu: forme(jahre.neu[i], staerke),
      breite: Math.max(...bezug.map(breiteVon)), hoehe: Math.max(...bezug.map(hoeheVon)),
    };
  });
}

const breiteste = ({ alt, neu }: Platz) => Math.max(breiteVon(alt), breiteVon(neu));
const hoechste = ({ alt, neu }: Platz) => Math.max(hoeheVon(alt), hoeheVon(neu));

/**
 * Breite zu Höhe von 2 und 0 in der mittleren Stärke. Beim Gegensatz gäbe sonst allein die fetteste Ziffer das Maß vor,
 * und die haarfeinen neben ihr verlören den Halt im Feld.
 */
function proportionVon(u: Umriss, staerken: readonly number[], breite: number): number {
  const mittel = staerken.reduce((summe, staerke) => summe + staerke, 0) / staerken.length;
  const [platz] = messe(u, { alt: '0', neu: '0' }, [mittel], breite);
  return platz.breite / platz.hoehe;
}

/** Die Form der Breitenachse, deren Ziffern der gesuchten Proportion am nächsten kommen. */
function waehleBreite(u: Umriss, staerken: readonly number[], { w, h }: Feld): number {
  const ziel = (PROPORTION_JE_SCHRIFT[u.schrift] ?? PROPORTION) * Math.max(1, w / h / BEZUGSFELD);
  const fehler = (breite: number) => Math.abs(Math.log(proportionVon(u, staerken, breite) / ziel));
  return breitenVon(u).reduce((beste, breite) => (fehler(breite) < fehler(beste) ? breite : beste));
}

function stelleVerschiedene(plaetze: readonly Platz[], lagen: readonly Lage[], { w, h }: Feld): Stelle[] {
  return plaetze.map((platz, i) => {
    const { x, y, h: anteil } = lagen[i];
    const s = Math.min((anteil * h) / platz.hoehe, (HOECHSTENS_BREIT * w) / breiteste(platz));
    // Wird die Ziffer kleiner als ihr Platz, bleibt sie an der Feldkante, an der er liegt.
    const halt = y === 0 ? 0 : y + anteil > 0.99 ? 1 : 0.5;
    return {
      s,
      links: (form) => x * (w - breiteVon(form) * s),
      oben: (form) => y * h + halt * (anteil * h - hoeheVon(form) * s),
    };
  });
}

function stelleGleiche(plaetze: readonly Platz[], proportion: number, { w, h }: Feld): Stelle[] {
  const gewachsen = Math.min(GLEICH.hoechstensHoch * h, (GLEICH.breit * w) / proportion);
  // Fette Ziffern sind breiter als das Mittel, manche 7 breiter als 2 und 0. Über das Feld hinaus darf keine.
  const passend = Math.min(...plaetze.map((platz) => (w * platz.hoehe) / breiteste(platz)));
  const hoehe = Math.min(Math.max(GLEICH.hoch * h, gewachsen), (GLEICH.hoechstensBreit * w) / proportion, passend);
  const versatz = Math.max(0, h - PAARHOEHE * hoehe);
  const kanten = [0, versatz, h - hoehe - versatz];
  return plaetze.map((platz, i) => {
    const s = hoehe / platz.hoehe;
    return {
      s,
      links: (form) => (i % 2 ? w - breiteVon(form) * s : 0),
      // Mediävalziffern sind verschieden hoch. Die höhere der beiden bestimmt die Kante, so springt der Platz nicht.
      oben: (form) => (i < kanten.length ? Math.min(kanten[i], h - hoechste(platz) * s) : h - hoeheVon(form) * s),
    };
  });
}

/** Querformat: eine Zeile, so groß wie möglich. `flaeche` ist das Maß dafür. */
function stelleZeile(plaetze: readonly Platz[], lagen: readonly Lage[] | undefined, { w, h }: Feld): { stellen: Stelle[]; flaeche: number } {
  const groesste = Math.max(...(lagen ?? [lage(0, 0, 1)]).map((l) => l.h));
  // Erst alles für die Höhe 1 der größten Ziffer.
  const je = plaetze.map((platz, i) => (lagen ? lagen[i].h / groesste : 1) / platz.hoehe);
  const breiten = plaetze.map((platz, i) => breiteste(platz) * je[i]);
  // Verschieden große Ziffern behalten ihre Höhe im Bild: Was hochkant oben liegt, liegt auch hier oben.
  const halt = lagen?.map(({ y, h: anteil }) => y / (1 - anteil));
  const ueberlappung = (i: number) => {
    if (!lagen || !halt) return UEBERLAPPUNG.gleich;
    const hoehe = (n: number) => lagen[n].h / groesste;
    const kante = (n: number) => halt[n] * (1 - hoehe(n));
    const [hoch, tief] = kante(i - 1) < kante(i) ? [i - 1, i] : [i, i - 1];
    if (kante(hoch) + hoehe(hoch) <= kante(tief)) return UEBERLAPPUNG.gestapelt;
    const verhaeltnis = Math.min(hoehe(i - 1) / hoehe(i), hoehe(i) / hoehe(i - 1));
    return verhaeltnis > AEHNLICH ? UEBERLAPPUNG.aehnlich : UEBERLAPPUNG.ungleich;
  };
  const links = breiten.map(() => 0);
  for (let i = 1; i < links.length; i++) links[i] = links[i - 1] + breiten[i - 1] - ueberlappung(i) * Math.min(breiten[i - 1], breiten[i]);
  const weite = links[links.length - 1] + breiten[breiten.length - 1];
  const oben = Math.max(...plaetze.map(({ alt, neu }, i) => Math.max(alt.y1, neu.y1) * je[i]));
  const unten = Math.min(...plaetze.map(({ alt, neu }, i) => Math.min(alt.y0, neu.y0) * je[i]));
  const k = Math.min(h / (oben - unten), w / weite);
  const [zeilenhoehe, x0] = [(oben - unten) * k, (w - weite * k) / 2];
  const y0 = (h - zeilenhoehe) / 2;
  const stellen = plaetze.map((_, i): Stelle => {
    const s = je[i] * k;
    return {
      s,
      links: (form) => x0 + (i < 2 ? links[i] * k : (links[i] + breiten[i]) * k - breiteVon(form) * s),
      oben: (form) => y0 + (halt ? halt[i] * (zeilenhoehe - hoeheVon(form) * s) : oben * k - form.y1 * s),
    };
  });
  return { stellen, flaeche: weite * k * zeilenhoehe };
}

type Anordnung = { plaetze: readonly Platz[]; stellen: readonly Stelle[] };

function ordneAn(art: Art, u: Umriss, jahre: { alt: string; neu: string }, feld: Feld): Anordnung {
  const staerken = staerkenFuer(art, u.schrift);
  const lagen = (art === 'fett' ? LAGEN : LAGEN_FEIN)[u.schrift];
  if (feld.w > feld.h) {
    const zeilen = breitenVon(u).map((breite) => {
      const plaetze = messe(u, jahre, staerken, breite);
      return { plaetze, ...stelleZeile(plaetze, lagen, feld) };
    });
    return zeilen.reduce((beste, zeile) => (zeile.flaeche > beste.flaeche ? zeile : beste));
  }
  const breite = waehleBreite(u, staerken, feld);
  const plaetze = messe(u, jahre, staerken, breite);
  return { plaetze, stellen: lagen ? stelleVerschiedene(plaetze, lagen, feld) : stelleGleiche(plaetze, proportionVon(u, staerken, breite), feld) };
}

/** Eine Ziffer mit ihrem Ort im Stand und dem Weg dorthin. `dx` und `dy` gelten für das laufende Bild. */
type Ziffer = { druck: Druckform; neu: boolean; dx: number; dy: number };

function baueZiffer(form: Form, neu: boolean, { x, y }: Feld, { s, links, oben }: Stelle): Ziffer {
  const x0 = x + links(form) - form.x0 * s;
  const y0 = y + oben(form) + form.y1 * s;
  const ziffer: Ziffer = {
    neu, dx: 0, dy: 0,
    druck: { farbe: '', pfad: (ctx) => zeichneZeichen(ctx, form, s, x0 + ziffer.dx, y0 + ziffer.dy) },
  };
  return ziffer;
}

/** Das Jahr steht immer da, sonst baute `szenen.ts` das Ersatzplakat. Die 0 ist nur für den Typ. */
function baue(art: Art, { feld, umriss, jahr: begruesst = 0 }: Vorgabe): ReturnType<Effekt['baue']> {
  const jahre = { alt: String(begruesst - 1).padStart(4, '0'), neu: String(begruesst).padStart(4, '0') };
  const { plaetze, stellen } = ordneAn(art, umriss, jahre, feld);
  const quer = feld.w > feld.h;
  // Eine ganze Bildlänge. Der Rand um das Feld sorgt dafür, dass am Ende auch wirklich nichts mehr zu sehen ist.
  const weg = { x: feld.w + 2 * feld.x, y: feld.y + feld.h };

  const wechselnde = plaetze.map((_, i) => i).filter((i) => jahre.alt[i] !== jahre.neu[i]).reverse();
  const versatz = Math.min(HIN.versatz, HIN.spielraum / Math.max(1, wechselnde.length - 1));
  const reihe = plaetze.map(({ alt, neu }, i) => ({
    alt: baueZiffer(alt, false, feld, stellen[i]),
    neu: baueZiffer(neu, wechselnde.includes(i), feld, stellen[i]),
    /** Beginn des Hinwegs. `null`: Hier steht in beiden Jahren dieselbe Ziffer, sie wechselt erst auf dem Rückweg. */
    hinAb: wechselnde.includes(i) ? HIN.ab + versatz * wechselnde.indexOf(i) : null,
    zurueckAb: ZURUECK.ab + ZURUECK.versatz * i,
    richtung: (quer ? i < 2 : i % 2 === 0) ? -1 : 1,
  }));
  const zuSehen: Druckform[] = [];

  return {
    zeichne: (ctx, a) => {
      const t = a.t % ZEITEN.periode;
      // Die Reihenfolge bleibt über die ganze Runde gleich, es fehlt nur, was gerade außerhalb des Bildes ist.
      zuSehen.length = 0;
      for (const { alt, neu, hinAb, zurueckAb, richtung } of reihe) {
        const hin = hinAb === null ? 1 : schub((t - hinAb) / HIN.dauer);
        const zurueck = schub((t - zurueckAb) / ZURUECK.dauer);
        alt.dx = zurueck > 0 ? -richtung * (1 - zurueck) * weg.x : 0;
        alt.dy = zurueck > 0 ? 0 : -hin * weg.y;
        neu.dx = richtung * zurueck * weg.x;
        neu.dy = (1 - hin) * weg.y;
        alt.druck.farbe = a.farben.schrift;
        neu.druck.farbe = neu.neu ? a.farben.akzent : a.farben.schrift;
        if (hin < 1 || zurueck > 0) zuSehen.push(alt.druck);
        if (hin > 0 && zurueck < 1) zuSehen.push(neu.druck);
      }
      zeichneUeberdruck(ctx, zuSehen, ueberschneidungsfarbe(a.farben));
    },
  };
}

export const jahr: Effekt = { ...ZEITEN, baue: (v) => baue('fett', v) };
export const jahrFein: Effekt = { ...ZEITEN, baue: (v) => baue('fein', v) };
export const jahrGegensatz: Effekt = { ...ZEITEN, baue: (v) => baue('gegensatz', v) };
