// Auftakt und Schluss, Richtung „Quer gelesen“: Jeder Namensteil ist eine Bahn über die ganze Höhe, durch die
// Zeichen läuft eine Welle der Stärke. Im Querformat liegen die Bahnen als Zeilen untereinander.
//
// Die Bahnen füllen das Feld. Wo das Verhältnis von Schrift und Format das nicht hergibt, gilt der Reihe nach:
// - Zu dick (schmale Schrift, mehrere Teile): Die Spalten werden ungleich. Einige Bahnen laufen über die ganze
//   Länge, die übrigen teilen sich den Rest und sind kürzer. Was hinter einer kurzen Bahn frei bliebe, füllt ihr
//   eigener Text, fein wiederholt, bis über den Bildrand.
// - Zu dünn (breite Schrift, kurzer Name): Neben den Bahnen laufen feine Bänder mit dem ganzen Text, ebenfalls bis
//   über den Bildrand. Anschnitt gibt es dabei nur oben oder rechts, nie am Fuß.
// - Bringt das Hochformat quer gelesen zu wenig, stehen die Bahnen waagerecht.
// Mit Wiederholung ist genau eine Bahn die kräftigste, alle anderen sind sichtbar feiner (Entscheidung E4).
//
// Am Schluss macht das Plakat dem Rückkanal Platz (`weiche`): Es wird für das niedrigere Feld neu aufgebaut, in
// derselben Richtung und Schriftbreite. Der Name wird dabei kleiner, und was frei wird, füllen weitere feine Bahnen.
// Dazwischen wandern alle Bahnen von ihrem alten Platz an den neuen.

import { kantenVon, setzeText, stelleQuer, zeichneQuer, type Bahnlage, type Feld, type Kanten, type Satz, type Umriss } from '../umriss';
import { PERIODE, phase, teileName, verbindeTeile, type Ctx, type Effekt, type Zeichner } from './vertrag';

const HOECHSTENS_BAHNEN = 4;
/** Versatz der Welle von Zeichen zu Zeichen, über alle Bahnen fortgezählt. */
const PHASENSCHRITT = 0.62;
/** Das Sechsfache des Kleintexts von 19 px. So groß soll die größte Bahn zu jeder Zeit mindestens sein. */
const MINDESTGROESSE = 6 * 19;
/** So viele schmalere Breiten und Zeitpunkte der Schleife probiert `waehleBreite`. */
const BREITENSTUFEN = 24;
const PROBEN = 12;
/** Kleinster Abstand zweier Bahnen in px, waagerecht mindestens dieser Anteil der Feldhöhe. */
const LUECKE = 14;
const LUECKE_QUER = 0.03;
/** Kürzer als mit diesem Anteil ihrer vollen Länge wird keine Bahn, die sich den Rest mit anderen teilt. */
const KLEINSTER_ANTEIL = 0.4;
/** Ab diesem Anteil der Länge gilt eine Bahn als voll und bekommt keine Wiederholung hinter sich. */
const VOLL_AB = 0.92;
/** Abstand zwischen Wort und Wiederholung in Schriftgrößen. */
const WORTABSTAND = 0.28;
/**
 * Feine Bänder neben den Bahnen: ab diesem freien Rest (Anteil der Feldbreite und px), jedes etwa so dick wie dieser
 * Anteil der dicksten Bahn, in der Schrift nie kleiner als `kleinste` px und nie größer als `groesste` der Hauptbahn.
 */
const BAND = { ab: 0.12, abPx: 36, anteil: 0.62, kleinste: 24, groesste: 0.8, fein: 48 };
/** Der Artikel im Schluss: bis zu so vielen Buchstaben, so groß im Verhältnis zur Hauptbahn, in px begrenzt. */
const ARTIKEL = { laenge: 3, teil: 0.2, kleinste: 22, groesste: 36, luft: 0.4 };
/** Mehr Zeichen als diese zeichnet ein Plakat nicht je Bild. */
const HOECHSTENS_ZEICHEN = 360;
/** Das Hochformat liest waagerecht erst, wenn der Name so um diesen Faktor größer wird. */
const VORTEIL_WAAGERECHT = 1.15;
/** Mehr als dieser Anteil des Feldes bleibt nicht leer, solange eine Anordnung das schafft. */
const HOECHSTENS_LEER = 0.2;

/** Stärke schwankt um `mitte` um höchstens `hub`. */
type Welle = { mitte: number; hub: number };
const WECHSELND: Welle = { mitte: 0.5, hub: 0.5 };
const FEIN: Welle = { mitte: 0.14, hub: 0.14 };
const KRAEFTIG: Welle = { mitte: 0.74, hub: 0.26 };
// Mit Wiederholung: Zwischen der kräftigsten Bahn und allen anderen bleibt zu jeder Zeit ein klarer Abstand.
const STAERKSTE: Welle = { mitte: 0.8, hub: 0.2 };
const MITTEL: Welle = { mitte: 0.4, hub: 0.08 };
const KLEINES_BAND: Welle = { mitte: 0.18, hub: 0.08 };

const staerke = ({ mitte, hub }: Welle, p: number, lfd: number) => mitte + hub * Math.sin(p - lfd * PHASENSCHRITT);

const istHochformat = (feld: Feld) => feld.w <= feld.h;
const lang = (k: Kanten) => k.rechts - k.links;
const dick = (k: Kanten) => k.oben - k.unten;
const summe = (werte: readonly number[]) => werte.reduce((a, b) => a + b, 0);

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
function groessteBahn(saetze: readonly Satz[], feld: Feld, breite: number, welle: Welle): number {
  let kleinste = Infinity;
  for (let probe = 0; probe < PROBEN; probe++) {
    const p = (2 * Math.PI * probe) / PROBEN;
    let anfang = 0;
    const kanten = saetze.map((satz) => {
      const ab = anfang;
      anfang += satz.zeichen.length;
      return kantenVon(satz, () => breite, (i) => staerke(welle, p, ab + i));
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
function waehleBreite(u: Umriss, saetze: readonly Satz[], feld: Feld, welle: Welle): number {
  const { breite: normal } = u.normal;
  if (!u.hatBreite || !istHochformat(feld) || groessteBahn(saetze, feld, normal, welle) >= MINDESTGROESSE) return normal;
  const stufen = Array.from({ length: BREITENSTUFEN }, (_, i) => normal * (1 - (i + 1) / BREITENSTUFEN));
  const groessen = stufen.map((breite) => groessteBahn(saetze, feld, breite, welle));
  const ziel = Math.min(MINDESTGROESSE, 0.99 * Math.max(...groessen));
  return stufen[groessen.findIndex((groesse) => groesse >= ziel)];
}

// ---------------------------------------------------------------- Anordnung

/**
 * Der Aufbau eines Plakats, in `baue` festgelegt. Je Bild ändern sich nur noch die Maße, nie die Rollen: Sonst
 * spränge die Anordnung, während die Stärke atmet.
 */
type Aufbau = {
  gedreht: boolean;
  /** Alle Bahnen in der Reihenfolge des Zeichnens: Hauptbahnen, Wiederholungen dahinter, Bänder, Artikel. */
  saetze: Satz[];
  wellen: Welle[];
  haupt: number;
  /** Je Hauptbahn: Sie teilt sich mit anderen, was die vollen Bahnen übrig lassen. */
  geteilt: boolean[];
  /** Je Wiederholung die Hauptbahn, hinter der sie läuft. */
  hinter: number[];
  baender: number;
  /** Schriftgröße des Artikels in px. Sein Satz ist der letzte. */
  artikel: number | null;
};

const lueckeIn = (feld: Feld, gedreht: boolean) => (gedreht ? LUECKE : Math.max(LUECKE, LUECKE_QUER * feld.h));
/** Länge einer Bahn und Platz quer dazu. */
const masseIn = (feld: Feld, gedreht: boolean) => (gedreht ? { laengs: feld.h, quer: feld.w } : { laengs: feld.w, quer: feld.h });

/**
 * Maßstab jeder Hauptbahn. Volle Bahnen laufen über die ganze Länge, geteilte bekommen gemeinsam den Rest.
 * Passt auch das nicht, schrumpfen alle. `reserve` ist der Platz des Artikels vor der ersten Bahn in px.
 */
function massstaebe(kanten: readonly Kanten[], geteilt: readonly boolean[], feld: Feld, gedreht: boolean, reserve: number): number[] {
  const { laengs, quer } = masseIn(feld, gedreht);
  const platz = quer - lueckeIn(feld, gedreht) * (kanten.length - 1);
  const voll = kanten.map((k, i) => Math.max(1, laengs - (i === 0 ? reserve : 0)) / lang(k));
  const fest = summe(kanten.map((k, i) => (geteilt[i] ? 0 : dick(k) * voll[i])));
  const teil = summe(kanten.map((k, i) => (geteilt[i] ? dick(k) * voll[i] : 0)));
  const anteil = teil > 0 ? Math.max(0, Math.min(1, (platz - fest) / teil)) : 1;
  const s = voll.map((v, i) => v * (geteilt[i] ? anteil : 1));
  const gesamt = summe(kanten.map((k, i) => dick(k) * s[i]));
  return gesamt > platz ? s.map((wert) => (wert * platz) / gesamt) : s;
}

/** Die Aufteilung in volle und geteilte Bahnen, bei der der Name die größte Fläche bekommt. */
function teileAuf(kanten: readonly Kanten[], feld: Feld, gedreht: boolean, reserve: number): boolean[] {
  const flaeche = (geteilt: readonly boolean[]) => {
    const s = massstaebe(kanten, geteilt, feld, gedreht, reserve);
    return summe(kanten.map((k, i) => lang(k) * dick(k) * s[i] ** 2));
  };
  const { laengs } = masseIn(feld, gedreht);
  // Alle voll, wenn es passt: Dann ist nichts zu teilen. Sonst gilt zunächst, dass alle gleich schrumpfen.
  const keine = kanten.map(() => false);
  const sVoll = massstaebe(kanten, keine, feld, gedreht, reserve);
  if (sVoll.every((s, i) => lang(kanten[i]) * s >= VOLL_AB * (laengs - (i === 0 ? reserve : 0)))) return keine;
  let beste = kanten.map(() => true);
  let groesste = flaeche(beste);
  for (let maske = 1; maske < (1 << kanten.length) - 1; maske++) {
    const geteilt = kanten.map((_, i) => Boolean(maske & (1 << i)));
    const s = massstaebe(kanten, geteilt, feld, gedreht, reserve);
    const kurz = geteilt.some((ist, i) => ist && lang(kanten[i]) * s[i] < KLEINSTER_ANTEIL * laengs);
    const zuDick = geteilt.some((ist, i) => !ist && lang(kanten[i]) * s[i] < VOLL_AB * (laengs - (i === 0 ? reserve : 0)));
    if (kurz || zuDick) continue;
    const wert = flaeche(geteilt);
    if (wert > groesste) [beste, groesste] = [geteilt, wert];
  }
  return beste;
}

/** Wo jede Bahn in diesem Bild steht. `kanten` gehören zu `aufbau.saetze`, mit den Stärken dieses Bildes. */
function ordne(aufbau: Aufbau, feld: Feld, kanten: readonly Kanten[]): Bahnlage[] {
  const { gedreht, haupt: n, geteilt, hinter, baender } = aufbau;
  const { quer } = masseIn(feld, gedreht);
  const luecke = lueckeIn(feld, gedreht);
  const artikel = aufbau.artikel === null ? null : { kanten: kanten[kanten.length - 1], s: aufbau.artikel / 1000 };
  const reserve = artikel ? lang(artikel.kanten) * artikel.s + ARTIKEL.luft * 1000 * artikel.s : 0;
  const s = massstaebe(kanten.slice(0, n), geteilt, feld, gedreht, reserve);
  const rest = quer - summe(s.map((wert, i) => dick(kanten[i]) * wert)) - luecke * (n - 1);
  const je = baender ? Math.max(0, (rest - luecke * baender) / baender) : 0;
  // Ohne Bänder verteilt sich, was frei bleibt, zwischen die Bahnen.
  const frei = !baender && n > 1 ? Math.max(0, rest) / (n - 1) : 0;

  const lagen: Bahnlage[] = [];
  let q = gedreht ? feld.x : feld.y;
  const setze = (nummer: number, groesse: number, ab: number, breit: number) => {
    lagen[nummer] = { s: groesse, an: gedreht ? q : q + kanten[nummer].oben * groesse, ab };
    q += breit;
  };
  for (let i = 0; i < n; i++) setze(i, s[i], i === 0 ? reserve : 0, dick(kanten[i]) * s[i] + luecke + frei);
  hinter.forEach((bahn, j) => {
    const [vorn, lage] = [kanten[bahn], lagen[bahn]];
    const ab = (lage.ab ?? 0) + (lang(vorn) + WORTABSTAND * 1000) * lage.s;
    // Dieselbe Grundlinie wie das Wort davor, auch wenn die feinen Zeichen etwas niedriger sind.
    lagen[n + j] = { s: lage.s, an: gedreht ? lage.an + (vorn.oben - kanten[n + j].oben) * lage.s : lage.an, ab };
  });
  for (let j = 0; j < baender; j++) {
    const nummer = n + hinter.length + j;
    setze(nummer, je / dick(kanten[nummer]), 0, je + luecke);
  }
  if (artikel) {
    // Oben bündig mit der ersten Bahn, am Anfang der Leserichtung.
    const [vorn, lage] = [kanten[0], lagen[0]];
    const an = gedreht ? lage.an : lage.an - vorn.oben * lage.s + artikel.kanten.oben * artikel.s;
    lagen[kanten.length - 1] = { s: artikel.s, an, ab: 0 };
  }
  return lagen;
}

type Vorgabe = {
  u: Umriss;
  feld: Feld;
  /** Die Hauptbahnen in Leserichtung. */
  teile: readonly string[];
  /** Der ganze Text für die feinen Bänder. */
  ganz: string;
  artikel: string | null;
  breite: number;
  /** Stärken ohne Wiederholung, je Hauptbahn. */
  ruhig: readonly Welle[];
};

/** So oft wiederholt, dass der Text `strecke` px füllt, mit Reserve für das Atmen der Stärke. */
function wiederhole(u: Umriss, text: string, laenge: number, strecke: number, budget: number): Satz {
  const zeichen = Math.max(1, [...text].length + 1);
  const oft = Math.max(1, Math.min(Math.ceil((1.4 * strecke) / Math.max(1, laenge)) + 1, Math.floor(budget / zeichen)));
  return setzeText(u, Array.from({ length: oft }, () => text).join(' '));
}

type Entwurf = { aufbau: Aufbau; leer: number; flaeche: number };

/**
 * Legt für eine Richtung fest, welche Bahnen es gibt. `leer` und `flaeche` dienen der Wahl der Richtung.
 * Mit Wiederholung bekommen die Bahnen andere Stärken und damit andere Maße, deshalb dann ein zweiter Durchgang.
 */
function entwirf(v: Vorgabe, gedreht: boolean): Entwurf {
  const erster = entwirfMit(v, gedreht, v.ruhig);
  const { wellen, haupt, hinter, baender } = erster.aufbau;
  return hinter.length + baender ? entwirfMit(v, gedreht, wellen.slice(0, haupt)) : erster;
}

function entwirfMit(v: Vorgabe, gedreht: boolean, annahme: readonly Welle[]): Entwurf {
  const { u, feld, teile, breite } = v;
  const { laengs, quer } = masseIn(feld, gedreht);
  const luecke = lueckeIn(feld, gedreht);
  // Über den Feldrand hinaus bis zum Bildrand: oben beim Lesen von unten, rechts beim Lesen von links.
  const bisRand = laengs + (gedreht ? feld.y : feld.x);
  const mittel = (satz: Satz, welle: Welle) => kantenVon(satz, () => breite, () => welle.mitte);
  const haupt = teile.map((teil) => setzeText(u, teil));
  const n = haupt.length;
  const kanten = haupt.map((satz, i) => mittel(satz, annahme[i]));

  // Der Artikel richtet sich nach der Bahn, vor der er steht, und nimmt ihr dafür etwas Länge.
  const artikelSatz = v.artikel ? setzeText(u, v.artikel) : null;
  const artikelWelle: Welle = { mitte: Math.max(u.normal.staerke, 0.3), hub: 0 };
  let artikel: number | null = null;
  let reserve = 0;
  let geteilt = teileAuf(kanten, feld, gedreht, 0);
  if (artikelSatz) {
    const erste = 1000 * massstaebe(kanten, geteilt, feld, gedreht, 0)[0];
    artikel = Math.max(ARTIKEL.kleinste, Math.min(ARTIKEL.groesste, ARTIKEL.teil * erste));
    reserve = (lang(mittel(artikelSatz, artikelWelle)) + ARTIKEL.luft * 1000) * (artikel / 1000);
    geteilt = teileAuf(kanten, feld, gedreht, reserve);
  }
  const s = massstaebe(kanten, geteilt, feld, gedreht, reserve);
  const dicken = s.map((wert, i) => dick(kanten[i]) * wert);
  const rest = quer - summe(dicken) - luecke * (n - 1);
  let budget = HOECHSTENS_ZEICHEN - summe(haupt.map((satz) => satz.zeichen.length));

  // Wiederholung hinter jeder Bahn, die nicht bis ans Ende reicht.
  const hinter: number[] = [];
  const schwaenze: Satz[] = [];
  haupt.forEach((_, i) => {
    const ab = (i === 0 ? reserve : 0) + lang(kanten[i]) * s[i];
    if (ab >= VOLL_AB * laengs) return;
    const wort = (lang(kanten[i]) + WORTABSTAND * 1000) * s[i];
    const schwanz = wiederhole(u, teile[i], wort, bisRand - ab, budget / (n - i));
    budget -= schwanz.zeichen.length;
    hinter.push(i);
    schwaenze.push(schwanz);
  });

  // Feine Bänder mit dem ganzen Text, wenn quer genug frei bleibt.
  const baender: Satz[] = [];
  let klein = false;
  if (rest >= Math.max(BAND.ab * quer, BAND.abPx)) {
    const probe = mittel(setzeText(u, v.ganz), FEIN);
    const groesseBei = (anzahl: number) => (1000 * (rest - luecke * anzahl)) / anzahl / dick(probe);
    const groesste = BAND.groesste * 1000 * Math.max(...s);
    let anzahl = Math.max(1, Math.round(rest / (BAND.anteil * Math.max(...dicken) + luecke)));
    while (groesseBei(anzahl) > groesste) anzahl++;
    while (anzahl > 1 && groesseBei(anzahl) < BAND.kleinste) anzahl--;
    const groesse = groesseBei(anzahl);
    if (groesse >= BAND.kleinste) {
      klein = groesse < BAND.fein;
      const wort = ((lang(probe) + WORTABSTAND * 1000) * groesse) / 1000;
      for (let j = 0; j < anzahl; j++) baender.push(wiederhole(u, v.ganz, wort, bisRand, budget / anzahl));
    }
  }

  const wiederholt = schwaenze.length + baender.length > 0;
  // Die größte Bahn ist die kräftigste, bei gleich großen die letzte.
  const staerkste = s.reduce((beste, wert, i) => (wert >= s[beste] * 0.98 ? i : beste), 0);
  const wellen = [
    ...haupt.map((_, i) => (wiederholt ? (i === staerkste ? STAERKSTE : MITTEL) : v.ruhig[i])),
    ...schwaenze.map(() => FEIN),
    // Kleine Schrift bricht hauchfein weg, deshalb dort etwas mehr Stärke.
    ...baender.map(() => (klein ? KLEINES_BAND : FEIN)),
    ...(artikelSatz ? [artikelWelle] : []),
  ];
  return {
    aufbau: {
      gedreht,
      saetze: [...haupt, ...schwaenze, ...baender, ...(artikelSatz ? [artikelSatz] : [])],
      wellen,
      haupt: n,
      geteilt,
      hinter,
      baender: baender.length,
      artikel,
    },
    leer: baender.length ? 0 : Math.max(0, rest) / quer,
    flaeche: summe(kanten.map((k, i) => lang(k) * dick(k) * s[i] ** 2)),
  };
}

/** Im Querformat immer waagerecht. Im Hochformat quer gelesen, außer waagerecht wird der Name deutlich größer. */
function entscheide(v: Vorgabe): Aufbau {
  const waagerecht = entwirf(v, false);
  if (!istHochformat(v.feld)) return waagerecht.aufbau;
  const quer = entwirf(v, true);
  if (quer.leer > HOECHSTENS_LEER && waagerecht.leer <= HOECHSTENS_LEER) return waagerecht.aufbau;
  if (waagerecht.leer > HOECHSTENS_LEER && quer.leer <= HOECHSTENS_LEER) return quer.aufbau;
  return waagerecht.flaeche > VORTEIL_WAAGERECHT * quer.flaeche ? waagerecht.aufbau : quer.aufbau;
}

// ---------------------------------------------------------------- Ausweichen

/** Eine Bahn, wie sie in einem Bild steht. Mitten im Übergang mischt sich ihre Stärke aus zwei Wellen. */
type Spur = {
  satz: Satz;
  lage: Bahnlage;
  staerken: { welle: Welle; ab: number; gewicht: number }[];
  deckkraft: number;
};
/** Alle Bahnen eines Bildes samt der Feldhöhe, zu der ihre Lagen gehören. Der Schlüssel nennt die Rolle der Bahn. */
type Stand = { hoehe: number; spuren: Map<string, Spur> };
/** Ein Aufbau und das Feld, für das er entworfen ist. */
type Fassung = { aufbau: Aufbau; feld: Feld };

const zwischen = (a: number, b: number, anteil: number) => a + (b - a) * anteil;

/** Wo die Bahnen einer Fassung in diesem Augenblick stehen. */
function standVon({ aufbau, feld }: Fassung, breite: number, p: number): Stand {
  const { saetze, wellen, haupt: n, hinter, baender } = aufbau;
  let anfang = 0;
  const ab = saetze.map((satz) => {
    anfang += satz.zeichen.length;
    return anfang - satz.zeichen.length;
  });
  const kanten = saetze.map((satz, bahn) => kantenVon(satz, () => breite, (i) => staerke(wellen[bahn], p, ab[bahn] + i)));
  const lagen = ordne(aufbau, feld, kanten);
  // Hauptbahn, Wiederholung hinter einer Hauptbahn, Band, Artikel: So finden sich die Bahnen zweier Fassungen.
  const rolle = (bahn: number) => {
    if (bahn < n) return `haupt ${bahn}`;
    if (bahn < n + hinter.length) return `hinter ${hinter[bahn - n]}`;
    return bahn < n + hinter.length + baender ? `band ${bahn - n - hinter.length}` : 'artikel';
  };
  const spuren = new Map<string, Spur>();
  saetze.forEach((satz, bahn) => {
    spuren.set(rolle(bahn), { satz, lage: lagen[bahn], staerken: [{ welle: wellen[bahn], ab: ab[bahn], gewicht: 1 }], deckkraft: 1 });
  });
  return { hoehe: feld.h, spuren };
}

/**
 * Der Stand auf dem Weg von `von` nach `nach`. Bahnen, die es auf beiden Seiten gibt, wandern. Eine Bahn, die nur
 * eine Seite kennt, steht auf der anderen dort, wo sie stünde, wenn das ganze Plakat maßstäblich größer oder kleiner
 * wäre, und ist dort unsichtbar: So rücken neue feine Bahnen vom Rand herein, statt aufzutauchen.
 */
function mische(von: Stand, nach: Stand, anteil: number, feld: Feld, gedreht: boolean): Stand {
  const ecke = gedreht ? feld.x : feld.y;
  const massstaeblich = ({ s, an, ab = 0 }: Bahnlage, f: number): Bahnlage => ({ s: s * f, an: ecke + (an - ecke) * f, ab: ab * f });
  const spuren = new Map<string, Spur>();
  for (const rolle of new Set([...von.spuren.keys(), ...nach.spuren.keys()])) {
    const [a, b] = [von.spuren.get(rolle), nach.spuren.get(rolle)];
    const eine = (a ?? b) as Spur;
    const alt = a?.lage ?? massstaeblich(eine.lage, von.hoehe / nach.hoehe);
    const neu = b?.lage ?? massstaeblich(eine.lage, nach.hoehe / von.hoehe);
    spuren.set(rolle, {
      // Die Wiederholungen beider Seiten beginnen gleich, die längere reicht für beide.
      satz: a && b && b.satz.zeichen.length > a.satz.zeichen.length ? b.satz : eine.satz,
      lage: { s: zwischen(alt.s, neu.s, anteil), an: zwischen(alt.an, neu.an, anteil), ab: zwischen(alt.ab ?? 0, neu.ab ?? 0, anteil) },
      staerken: [
        ...(a ?? eine).staerken.map((teil) => ({ ...teil, gewicht: teil.gewicht * (1 - anteil) })),
        ...(b ?? eine).staerken.map((teil) => ({ ...teil, gewicht: teil.gewicht * anteil })),
      ].filter((teil) => teil.gewicht > 0.001),
      deckkraft: zwischen(a?.deckkraft ?? 0, b?.deckkraft ?? 0, anteil),
    });
  }
  return { hoehe: zwischen(von.hoehe, nach.hoehe, anteil), spuren };
}

function zeichneStand(ctx: Ctx, stand: Stand, feld: Feld, a: { gedreht: boolean; breite: number; p: number }): void {
  const zeichneSpuren = (spuren: readonly Spur[]) => {
    if (!spuren.length) return;
    let anfang = 0;
    const ab = spuren.map(({ satz }) => {
      anfang += satz.zeichen.length;
      return anfang - satz.zeichen.length;
    });
    zeichneQuer(ctx, spuren.map((spur) => spur.satz), { ...feld, h: stand.hoehe }, {
      staerke: (bahn, lfd) => summe(spuren[bahn].staerken.map((teil) => teil.gewicht * staerke(teil.welle, a.p, teil.ab + lfd - ab[bahn]))),
      gedreht: a.gedreht,
      breite: a.breite,
      stelle: () => spuren.map((spur) => spur.lage),
    });
  };
  const alle = [...stand.spuren.values()];
  zeichneSpuren(alle.filter((spur) => spur.deckkraft >= 0.999));
  for (const spur of alle) {
    if (spur.deckkraft >= 0.999 || spur.deckkraft <= 0.001) continue;
    ctx.globalAlpha = spur.deckkraft;
    zeichneSpuren([spur]);
  }
  ctx.globalAlpha = 1;
}

function baueQuer(u: Umriss, feld: Feld, text: string, a: {
  ganz: string;
  artikel: string | null;
  /** Feste Bahnen, wenn die Aufteilung nach gemessener Breite nicht passt. */
  teile?: readonly string[];
  ruhig: (bahn: number, bahnen: number) => Welle;
}): Zeichner {
  const messe = (bahn: string) => kantenVon(setzeText(u, bahn), () => u.normal.breite, () => 0.5);
  const teile = a.teile ?? teileBahnen(text, feld, messe);
  const ruhig = teile.map((_, i) => a.ruhig(i, teile.length));
  const breite = waehleBreite(u, teile.map((teil) => setzeText(u, teil)), feld, ruhig[ruhig.length - 1]);
  const vorgabe: Vorgabe = { u, feld, teile, ganz: a.ganz, artikel: a.artikel, breite, ruhig };
  const aufbau = entscheide(vorgabe);
  const { gedreht } = aufbau;

  // Je Feldhöhe eine Fassung. Richtung und Schriftbreite bleiben die des ganzen Feldes: Sonst kippte ein Plakat
  // auf kleinen Telefonen in die Waagerechte, sobald das Feld niedriger wird.
  const fassungen = new Map<number, Fassung>([[feld.h, { aufbau, feld }]]);
  const fassungFuer = (hoehe: number): Fassung => {
    const enger = { ...feld, h: hoehe };
    const fassung = fassungen.get(hoehe) ?? { aufbau: entwirf({ ...vorgabe, feld: enger }, gedreht).aufbau, feld: enger };
    fassungen.set(hoehe, fassung);
    return fassung;
  };
  // Was gerade gilt, und der Weg dorthin. `von` ist der Stand, der beim Aufbruch zu sehen war: Er entsteht erst
  // beim nächsten Bild, weil erst dort die Zeit bekannt ist.
  let jetzt = fassungFuer(feld.h);
  let wandel: { von: Stand | null; anteil: number } | null = null;
  let zuletzt: Stand | null = null;
  let bisher = jetzt;

  return {
    weiche: (hoehe, anteil) => {
      if (hoehe !== jetzt.feld.h) {
        // Mitten im Übergang geht es von dem Bild aus weiter, das zuletzt zu sehen war.
        if (!wandel) bisher = jetzt;
        wandel = { von: wandel ? zuletzt : null, anteil };
        jetzt = fassungFuer(hoehe);
      }
      if (wandel) wandel.anteil = anteil;
      if (anteil >= 1) [wandel, zuletzt] = [null, null];
    },
    zeichne: (ctx, augenblick) => {
      const p = phase(augenblick.t);
      ctx.fillStyle = augenblick.farben.schrift;
      if (wandel) {
        wandel.von ??= standVon(bisher, breite, p);
        zuletzt = mische(wandel.von, standVon(jetzt, breite, p), wandel.anteil, feld, gedreht);
        zeichneStand(ctx, zuletzt, feld, { gedreht, breite, p });
        return;
      }
      const { saetze, wellen } = jetzt.aufbau;
      zeichneQuer(ctx, saetze, jetzt.feld, {
        staerke: (bahn, lfd) => staerke(wellen[bahn], p, lfd),
        gedreht,
        breite,
        stelle: (kanten) => ordne(jetzt.aufbau, jetzt.feld, kanten),
      });
    },
  };
}

export const auftakt: Effekt = {
  periode: PERIODE,
  standbild: 2,
  ruhe: null,
  baue: ({ umriss, name, feld }) => baueQuer(umriss, feld, name, { ganz: verbindeTeile(teileName(name)), artikel: null, ruhig: () => WECHSELND }),
};

/**
 * Der Absender als Plakat. Ein kurzes erstes Wort wie „Die“ ist der Artikel: Er steht klein am Anfang der Bahn, der
 * Name füllt das Format. Ohne Artikel ist das erste Wort fein und die übrigen sind kräftig, ein einzelnes ist kräftig.
 * In „Claudia und Thorsten“ steht das „und“ beim zweiten Namen, in einer eigenen Bahn würde es größer als die Namen.
 */
export const schluss: Effekt = {
  periode: PERIODE,
  standbild: 2,
  ruhe: null,
  baue: ({ umriss, absender, feld }) => {
    const ganz = absender.trim().replace(/\s+/g, ' ');
    const [erstes, ...uebrige] = ganz.split(' ');
    const artikel = uebrige.length && [...erstes].length <= ARTIKEL.laenge ? erstes : null;
    return baueQuer(umriss, feld, artikel ? uebrige.join(' ') : ganz, {
      ganz,
      artikel,
      teile: !artikel && uebrige.length === 2 && [...uebrige[0]].length <= ARTIKEL.laenge ? [erstes, uebrige.join(' ')] : undefined,
      ruhig: (bahn, bahnen) => (artikel || bahnen === 1 || bahn > 0 ? KRAEFTIG : FEIN),
    });
  },
};
