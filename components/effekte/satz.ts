// Satz ohne Verzerrung. Kein Effekt, sondern gemeinsamer Bestand der Plakate, die Zeichen nie stauchen oder strecken:
// Breite und Höhe wachsen immer mit demselben Faktor. Schmaler oder breiter wird eine Zeile nur über die Breitenachse
// der Schrift, kräftiger nur über die Stärkenachse.
//
// - `setzeBreit`, `setzeBlock`, `setzeKasten` und `feinsteLesbare` messen und gehören nach `baue`. `zeichneSatz`,
//   `satzpfad`, `formAuf` und `zeichneZeichen` laufen je Bild und legen keine Listen oder Formen an.
// - Alles in einer `Zeile` steht in px, gemessen ab ihrer linken oberen Ecke, y nach unten. Nur `Form` und `Umrisszeichen`
//   bleiben in Einheiten des Gevierts mit y nach oben.
// - Kanten sind immer die sichtbaren, nicht die Laufweite: Die Tinte beginnt genau bei x und y.
// - Gemessen wird bei der Bezugsstärke `staerke`. Die Plätze bleiben danach fest, auch wenn sich die Stärke je Bild
//   ändert, sonst zitterte die Zeile. Nimm als Bezug die kräftigste Stärke, die vorkommt, dann passt jede andere hinein.

import {
  findeZeichen, kaestenVon, kantenVon, mischeZeichen, pfadMitMatrix, setzeText,
  type Form, type Kanten, type Satz, type Umriss, type Umrisszeichen,
} from '../umriss';
import type { Ctx } from './vertrag';

/** Der feste Platz eines Zeichens. `mitte` und `w` in px, `w` ist die Laufweite. Leerzeichen haben einen Platz ohne Pfad. */
export type Platz = {
  /** Das gesetzte Zeichen, etwa „-“ oder „ “. Aus einem fehlenden Akzent ist hier schon der Grundbuchstabe geworden. */
  readonly name: string;
  readonly mitte: number;
  readonly w: number;
  readonly zeichen: Umrisszeichen;
  /** Zuletzt gemischte Form und ihre Stärke. Nur über `formAuf` lesen. */
  readonly form: Form;
  staerke: number;
};

/** Eine gesetzte Zeile. `s` sind px je Einheit des Gevierts, `grund` ist der Weg von der Oberkante zur Grundlinie in px. */
export type Zeile = {
  readonly w: number;
  readonly h: number;
  readonly s: number;
  readonly grund: number;
  /** Lage auf der Breitenachse, 0 bis 1. Einmal gewählt, bleibt sie in jeder Bewegung gleich. */
  readonly breite: number;
  /** Bezugsstärke 0 bis 1, mit der gemessen wurde. */
  readonly staerke: number;
  readonly plaetze: readonly Platz[];
};

/** Zeilen untereinander, linksbündig. `y` ist die Oberkante der Zeile ab der Oberkante des Blocks. */
export type Block = {
  readonly w: number;
  readonly h: number;
  readonly zeilen: readonly { readonly zeile: Zeile; readonly y: number }[];
};

/** Dieselben Stufen wie in `docs/entwuerfe-je-anlass.html`, damit die Zeilen dort und hier gleich hoch werden. */
const STUFEN = [0, 0.25, 0.5, 0.75, 1];
const STUFEN_JE_SCHRIFT: Readonly<Record<string, readonly number[]>> = {
  anybody: [0, 0.15, 0.3, 0.5, 0.75, 1],
  playfair: [0, 0.5, 1],
};
const OHNE_BREITE = [0];

/** So viel niedriger als bisher soll eine Zeile werden, wenn `setzeBlock` nach einer breiteren Form sucht. */
const NIEDRIGER = 0.93;
/** Weniger Gewinn an Höhe, in px, lohnt den Wechsel der Form nicht. */
const MINDESTGEWINN = 0.5;
/** Zu hoch wiegt schwerer als zu niedrig, sonst sprengte die Wunschhöhe den Platz. */
const ZU_HOCH = 4;

/** Stufen der Breitenachse, unter denen gewählt wird, von schmal nach breit. Ohne Breitenachse nur eine. */
export function breitenVon(u: Umriss): readonly number[] {
  return u.hatBreite ? STUFEN_JE_SCHRIFT[u.schrift] ?? STUFEN : OHNE_BREITE;
}

/** Ein Text in einer Stufe der Breitenachse, in Einheiten des Gevierts. */
type Mass = Kanten & { breite: number; w: number; h: number };
type Vermessen = { u: Umriss; text: string; satz: Satz; staerke: number; masse: readonly Mass[] };

function vermiss(u: Umriss, text: string, staerke: number): Vermessen {
  const satz = setzeText(u, text);
  const masse = breitenVon(u).map((breite) => {
    const kanten = kantenVon(satz, () => breite, () => staerke);
    return { ...kanten, breite, w: kanten.rechts - kanten.links, h: kanten.oben - kanten.unten };
  });
  return { u, text, satz, staerke, masse };
}

/** px je Einheit, mit denen ein Text die Breite füllt. 0, wenn nichts zu sehen ist. */
const massstab = (mass: Mass, breite: number) => (mass.w > 0 ? Math.max(0, breite) / mass.w : 0);
const hoeheAuf = (mass: Mass, breite: number) => mass.h * massstab(mass, breite);

/** Die Stufe, deren Höhe der Wunschhöhe am nächsten kommt. */
function waehle(masse: readonly Mass[], breite: number, zielhoehe: number): Mass {
  const fehler = (mass: Mass) => {
    const zuviel = hoeheAuf(mass, breite) - zielhoehe;
    return zuviel > 0 ? ZU_HOCH * zuviel : -zuviel;
  };
  return masse.reduce((beste, mass) => (fehler(mass) < fehler(beste) ? mass : beste));
}

const hoechste = (masse: readonly Mass[]) => masse.reduce((beste, mass) => (mass.h * beste.w > beste.h * mass.w ? mass : beste));

function baueZeile({ u, text, satz, staerke }: Vermessen, mass: Mass, s: number): Zeile {
  const { breite, links, oben } = mass;
  // Dieselbe Zerlegung wie in `setzeText`, das die Namen nicht herausgibt.
  const namen = Array.from(text.normalize('NFC').replace(/\s/g, ' ')).flatMap((z) => findeZeichen(u, z));
  const kaesten = kaestenVon(satz, () => breite, () => staerke);
  const plaetze = satz.zeichen.map((zeichen, i): Platz => {
    const form = mischeZeichen(zeichen, breite, staerke);
    return { name: namen[i], mitte: (kaesten[i].mitte - links) * s, w: form.b * s, zeichen, form, staerke };
  });
  return { w: mass.w * s, h: mass.h * s, s, grund: oben * s, breite, staerke, plaetze };
}

/** Eine Zeile über die volle Breite, ihre Höhe folgt aus der Schrift. Ohne `zielhoehe` gilt die höchste, also schmalste Form. */
export function setzeBreit(u: Umriss, text: string, breite: number, a: { zielhoehe?: number; staerke?: number } = {}): Zeile {
  const vermessen = vermiss(u, text, a.staerke ?? 1);
  const mass = a.zielhoehe === undefined ? hoechste(vermessen.masse) : waehle(vermessen.masse, breite, a.zielhoehe);
  return baueZeile(vermessen, mass, massstab(mass, breite));
}

/**
 * Mehrere Zeilen in eine Höhe, jede so breit wie der Block: Sind sie zu hoch, bekommt immer die höchste eine breitere
 * Form. Reicht das nicht, werden alle gemeinsam kleiner und damit schmaler als `breite`. `luft` ist der Abstand in px.
 * Jeder Text behält seine Zeile, auch wenn nichts davon zeichenbar ist.
 */
export function setzeBlock(u: Umriss, texte: readonly string[], breite: number, hoehe: number, a: { luft?: number; staerke?: number } = {}): Block {
  if (!texte.length) return { w: 0, h: 0, zeilen: [] };
  const vermessen = texte.map((text) => vermiss(u, text, a.staerke ?? 1));
  const wahl = vermessen.map(({ masse }) => hoechste(masse));
  // Höchstens die halbe Höhe: In sehr flachen Feldern bliebe neben der Luft sonst nichts für die Schrift.
  const luft = Math.min(a.luft ?? 8, hoehe / (2 * Math.max(1, texte.length - 1)));
  const frei = Math.max(0, hoehe - luft * (texte.length - 1));
  const summe = () => wahl.reduce((h, mass) => h + hoeheAuf(mass, breite), 0);

  while (summe() > frei) {
    let hoch = 0;
    let stelle = -1;
    let breiter = wahl[0];
    for (let i = 0; i < wahl.length; i++) {
      const h = hoeheAuf(wahl[i], breite);
      const mass = waehle(vermessen[i].masse, breite, h * NIEDRIGER);
      if (h > hoch && hoeheAuf(mass, breite) < h - MINDESTGEWINN) [hoch, stelle, breiter] = [h, i, mass];
    }
    if (stelle < 0) break;
    wahl[stelle] = breiter;
  }

  const passend = Math.min(1, frei / Math.max(1e-9, summe()));
  let y = 0;
  const zeilen = vermessen.map((text, i) => {
    const zeile = baueZeile(text, wahl[i], massstab(wahl[i], breite) * passend);
    const lage = { zeile, y };
    y += zeile.h + luft;
    return lage;
  });
  return { w: Math.max(...zeilen.map(({ zeile }) => zeile.w)), h: y - luft, zeilen };
}

/** Die größte Form, die ganz in den Kasten passt. Ausgerichtet wird sie vom Aufrufer, über `w` und `h` der Zeile. */
export function setzeKasten(u: Umriss, text: string, breite: number, hoehe: number, a: { staerke?: number } = {}): Zeile {
  const vermessen = vermiss(u, text, a.staerke ?? 1);
  const passend = (mass: Mass) => Math.min(massstab(mass, breite), mass.h > 0 ? Math.max(0, hoehe) / mass.h : 0);
  const flaeche = (mass: Mass) => passend(mass) ** 2 * mass.w * mass.h;
  const mass = vermessen.masse.reduce((beste, stufe) => (flaeche(stufe) > flaeche(beste) ? stufe : beste));
  return baueZeile(vermessen, mass, passend(mass));
}

const PUNKTE_JE_BEFEHL: Readonly<Record<string, number>> = { M: 1, L: 1, Q: 2, C: 3 };

/** Dicke des Stamms auf halber Höhe in Einheiten des Gevierts. Gedacht für das I, dort trifft die Höhe nur ihn und nicht die Serifen. */
function stammVon({ p, k, y0, y1 }: Form): number {
  const hoehe = (y0 + y1) / 2;
  let [links, rechts] = [Infinity, -Infinity];
  let n = 0;
  for (const kontur of p.split('Z')) {
    const punkte = [...kontur].reduce((summe, befehl) => summe + (PUNKTE_JE_BEFEHL[befehl] ?? 0), 0);
    for (let i = 0; i < punkte; i++) {
      const a = n + 2 * i;
      const b = n + 2 * ((i + 1) % punkte);
      if (k[a + 1] < hoehe === k[b + 1] < hoehe) continue;
      const x = k[a] + ((hoehe - k[a + 1]) / (k[b + 1] - k[a + 1])) * (k[b] - k[a]);
      links = Math.min(links, x);
      rechts = Math.max(rechts, x);
    }
    n += 2 * punkte;
  }
  return Math.max(0, rechts - links);
}

/** Die feinste Stärke, deren Stamm bei `s` px je Einheit mindestens `mindestens` px dick ist, höchstens die normale der Schrift. Für `baue`. */
export function feinsteLesbare(u: Umriss, breite: number, s: number, mindestens: number): number {
  const [i] = setzeText(u, 'I').zeichen;
  const { staerke: normal } = u.normal;
  for (let staerke = 0; i && staerke < normal; staerke += 0.02) {
    if (stammVon(mischeZeichen(i, breite, staerke)) * s >= mindestens) return staerke;
  }
  return normal;
}

/**
 * Die Form eines Platzes in dieser Stärke. Sie gilt bis zum nächsten Aufruf für denselben Platz. Gemischt wird nur, wenn
 * sich die Stärke geändert hat: Eine stehende Zeile kostet je Bild nur ihren Pfad.
 */
export function formAuf(zeile: Zeile, i: number, staerke: number = zeile.staerke): Form {
  const platz = zeile.plaetze[i];
  if (platz.staerke !== staerke) {
    mischeZeichen(platz.zeichen, zeile.breite, staerke, platz.form);
    platz.staerke = staerke;
  }
  return platz.form;
}

/** Hängt ein Zeichen an den laufenden Pfad, füllt nicht. `x/y` ist sein Ursprung auf der Grundlinie in px, `winkel` wie bei ctx.rotate. */
export function zeichneZeichen(ctx: Ctx, form: Form, s: number, x: number, y: number, winkel = 0): void {
  const cos = Math.cos(winkel) * s;
  const sin = Math.sin(winkel) * s;
  pfadMitMatrix(ctx, form, cos, sin, sin, -cos, x, y);
}

/** Hängt die Zeile an den laufenden Pfad, füllt nicht. Für `zeichneUeberdruck` und Schnittpfade. */
export function satzpfad(ctx: Ctx, zeile: Zeile, x: number, y: number, staerkeJe?: (i: number) => number): void {
  const { plaetze, s, grund } = zeile;
  if (!(s > 0)) return;
  for (let i = 0; i < plaetze.length; i++) {
    if (!plaetze[i].zeichen.p) continue;
    const form = formAuf(zeile, i, staerkeJe?.(i));
    zeichneZeichen(ctx, form, s, x + plaetze[i].mitte - (form.b / 2) * s, y + grund);
  }
}

/** Füllt die Zeile mit `ctx.fillStyle`. `y` ist die Oberkante. `staerkeJe` gibt je Platz eine eigene Stärke 0 bis 1. */
export function zeichneSatz(ctx: Ctx, zeile: Zeile, x: number, y: number, staerkeJe?: (i: number) => number): void {
  ctx.beginPath();
  satzpfad(ctx, zeile, x, y, staerkeJe);
  ctx.fill();
}
