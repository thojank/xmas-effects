// Zusammenfinden (Baustein `finden`): Buchstaben des Namens fallen wie Schnee durchs Bild, finden sich zu „Frohe
// Weihnachten“, stehen und fallen weiter. Jedes Teilchen fällt je Schleife genau einmal durch die ganze Höhe, so
// schließt sich die Bewegung von selbst. Der Name fällt mit, in eigenen, großen Zeichen.
//
// Im Hochformat steht alles quer wie im Auftakt: „FROHE“, „WEIHNACHTEN“ und der Name sind drei Bahnen über die
// lange Seite, gelesen von unten nach oben. Die beiden Bahnen des Grußes sind gleich breit. Entworfen wird in einem
// Rahmen in Leserichtung (`lang` mal `quer`), erst `zuFeld` dreht ihn ins Feld. Gefallen wird immer nach unten.
// An der Fußkante schmilzt, was fällt.

import { schriftZu } from '@/lib/schriften';
import {
  kaestenVon, kantenVon, mischeZeichen, pfad, setzeText, versalien, zeichneAufBahn,
  type Feld, type Form, type Umriss, type Umrisszeichen,
} from '../umriss';
import { PERIODE, phase, verbindeTeile, teileName, weich, zufall, type Effekt } from './vertrag';

const RUHE = { von: 3.4, bis: 6 };
/** Obergrenze der Teilchen. Mehr hält das Zeitbudget auf einem gebremsten Handy nicht. */
const HOECHSTENS_TEILCHEN = 1200;
/** Kleinste Zeilenhöhe der Teilchen in px und Breite im Verhältnis dazu. */
const KLEINSTE_ZEILE = 5.5;
const TEILCHENFORM = 0.85;
/** Schmaler als so viel seiner Höhe wird ein Buchstabe, über eine Zelle gezogen, zum Balken. Das trifft I und l. */
const SCHMAL = 0.45;
/** So viele fertige Pfade je Buchstabe, von normal bis fett. */
const STUFEN = 7;
/** Luft zwischen zwei Teilchen in px. */
const FUGE = 0.7;
/** Anteil der Querseite für den Namen und für die Luft zwischen Gruß und Namen. */
const NAME_HOCH = { hoch: 0.26, quer: 0.3 };
const LUFT = 0.045;
/** Abstand zwischen zwei Zeilen des Grußes als Anteil seiner Höhe. */
const ZEILENFUGE = 0.035;
/**
 * So weit dürfen die großen Buchstaben über ihre eigene Form hinaus in die Höhe gezogen werden. Darüber zerfällt
 * das Wort in Stämme. Vorher nutzt die Zeile die Breitenachse der Schrift, soweit sie eine hat.
 * Im Hochformat gilt dieselbe Grenze auch in die Länge, dort für das kurze Wort.
 */
const STRECKUNG = 2;
/** Kürzere Wörter bekommen im Hochformat keine eigene Bahn in der Breite der anderen. */
const KUERZESTES_WORT = 4;
/** Abstände zwischen den großen Buchstaben: Anteil an der Zeilenlänge und kleinster Abstand in px. */
const ZWISCHENRAUM = { anteil: 0.18, kleinster: 8 };
/** Die höhere Zeile trägt gröbere Teilchen, höchstens um so viel. */
const GROEBER = 1.8;
/**
 * Schriften mit hohem Strichkontrast, sonst bleibt vom Wort ein Strichmuster aus Stämmen.
 * `teilchen`: Um so viel ihrer Höhe wachsen die Haarstriche der Teilchen nach oben und unten, solange sie
 * niedriger als `bis` px sind. Größer gezeichnet wäre der Versatz als Franse zu sehen.
 * `gross`: Um so viele Teilchenzeilen wachsen alle Striche der großen Buchstaben. Dafür sind sie von Haus aus
 * leichter (`fuellung` statt `GRUSS_FUELLUNG`), so werden die Striche gleichmäßiger.
 */
const KONTRAST = { teilchen: 0.07, bis: 16, gross: 1.1, fuellung: 0.38 };
/** So viel seiner Fläche füllt ein H der großen Buchstaben. Fetter liefen im langen Wort die Innenräume zu. */
const GRUSS_FUELLUNG = 0.52;
/** Um so viel wachsen waagerechte Striche nach oben und unten, als Anteil der Zeilenhöhe. */
const QUERSTRICH = 0.02;
/** Geringste Breite eines Strichs im Verhältnis zur Höhe eines Teilchens. */
const HAARSTRICH = 0.45;
/** Stärken des fallenden Namens, an denen sein Kasten gemessen wird: 1 ist fett, 0 die normale Stärke. Fett zuerst. */
const NAMENSSTAERKEN = [1, 0.75, 0.5, 0.25, 0];
/** Rasterpunkte je px beim Abtasten der großen Buchstaben, auf breiten Feldern weniger. */
const RASTER = 2;
const RASTER_BREITE = 800;

type Flug = {
  /** Beginn des Falls nach dem Ruhepunkt und seine Dauer. */
  ab: number;
  dauer: number;
  /** Mitte in Ruhe, waagerechter Ort im Fallen, Streuung der Höhe. */
  x: number;
  y: number;
  xFall: number;
  streuung: number;
  drehung: number;
};
type Teilchen = Flug & { buchstabe: number; w: number; h: number; gross: number; blass: number };

/**
 * Ein Buchstabe als fertige Pfade im Einheitsquadrat um den Nullpunkt, dazu Seitenverhältnis und Farbanteil.
 * `klein` sind dieselben Stufen mit verstärkten Haarstrichen, ohne hohen Strichkontrast dieselben Pfade.
 */
type Buchstabe = { stufen: Path2D[]; klein: Path2D[]; seiten: number; fuellung: number };

type Abschnitt = { x: number; y: number; w: number; h: number };
type Zelle = Abschnitt & { buchstabe: number };

/** Anteil der Form an ihrem Rechteck, genähert über alle Punkte. Kontrollpunkte zählen mit, das reicht zum Vergleichen. */
function fuellungVon({ p, k, x0, x1, y0, y1 }: Form): number {
  let flaeche = 0;
  let n = 0;
  for (const kontur of p.split('Z')) {
    const punkte = [...kontur].reduce((summe, befehl) => summe + ({ M: 1, L: 1, Q: 2, C: 3 }[befehl] ?? 0), 0);
    for (let i = 0; i < punkte; i++) {
      const a = n + 2 * i;
      const b = n + 2 * ((i + 1) % punkte);
      flaeche += (k[a] * k[b + 1] - k[b] * k[a + 1]) / 2;
    }
    n += 2 * punkte;
  }
  return Math.abs(flaeche) / Math.max(1, (x1 - x0) * (y1 - y0));
}

/** Die feinste Stärke, bei der das H kräftig genug ist, sonst die fetteste. Gleicht feine und fette Schriften an. */
function grussStaerke(u: Umriss, breite: number, fuellung = GRUSS_FUELLUNG): number {
  const [h] = setzeText(u, 'H').zeichen;
  for (let staerke = 0; h && staerke < 1; staerke += 0.05) {
    if (fuellungVon(mischeZeichen(h, breite, staerke)) >= fuellung) return staerke;
  }
  return 1;
}

/**
 * Eine Zeile des Grußes im Rahmen: ihr Feld und der Wert der Breitenachse, mit dem sie gesetzt wird.
 * `weitest`: So weit dürfen ihre Buchstaben über die eigene Form hinaus in die Länge gezogen werden. Was der Zeile
 * dann an Länge fehlt, geht in die Abstände zwischen den Buchstaben.
 */
type Grusszeile = { text: string; feld: Feld; breite: number; weitest: number };

const breiteVon = (form: Form) => form.x1 - form.x0 || 260;
const lueckeIn = (laenge: number, zeichen: number) => Math.max(ZWISCHENRAUM.kleinster, (ZWISCHENRAUM.anteil * laenge) / zeichen);

/** Versalhöhe in px, bei der die Zeile mit unverzerrten Buchstaben genau `laenge` px lang ist. */
function eigeneHoehe(u: Umriss, text: string, laenge: number, breite: number, staerke: number): number {
  const formen = setzeText(u, text).zeichen.map((zeichen) => mischeZeichen(zeichen, breite, staerke));
  const summe = formen.reduce((bisher, form) => bisher + breiteVon(form), 0);
  return (u.masse.versal * Math.max(1, laenge - lueckeIn(laenge, formen.length) * (formen.length - 1))) / Math.max(1, summe);
}

/** Wert der Breitenachse, bei dem die Zeile von selbst `hoehe` hoch ist. Schmaler heißt höher. */
function breiteFuer(u: Umriss, text: string, laenge: number, hoehe: number, staerke: number): number {
  let [von, bis] = [0, 1];
  for (let schritt = 0; schritt < 10; schritt++) {
    const mitte = (von + bis) / 2;
    if (eigeneHoehe(u, text, laenge, mitte, staerke) > hoehe) von = mitte;
    else bis = mitte;
  }
  return (von + bis) / 2;
}

/**
 * Verteilt die Höhe auf die Zeilen. Jede Zeile läuft über die ganze Länge, alle sind gleich stark verzerrt, am
 * liebsten gar nicht: Zuerst gleicht die Breitenachse aus, erst dann wird gestreckt, höchstens um `STRECKUNG`.
 * `streckung` ist der Wunsch vor dieser Grenze, `hoch` die belegte Höhe samt Fugen.
 */
function entwirfGruss(u: Umriss, texte: readonly string[], laenge: number, hoehe: number): { zeilen: Grusszeile[]; hoch: number; streckung: number } {
  const fuge = ZEILENFUGE * hoehe;
  const platz = Math.max(1, hoehe - fuge * (texte.length - 1));
  const staerke = grussStaerke(u, u.normal.breite);
  const bei = (breite: number) => texte.map((text) => eigeneHoehe(u, text, laenge, breite, staerke));
  const summe = (werte: readonly number[]) => werte.reduce((a, b) => a + b, 0);
  const schmal = bei(0);
  const breit = u.hatBreite ? bei(1) : schmal;
  let streckung = 1;
  let hoehen: number[];
  let breiten: number[];
  if (summe(schmal) <= platz) {
    streckung = platz / summe(schmal);
    hoehen = schmal.map((eigen) => eigen * Math.min(streckung, STRECKUNG));
    breiten = texte.map(() => 0);
  } else if (summe(breit) >= platz) {
    streckung = platz / summe(breit);
    hoehen = breit.map((eigen) => eigen * streckung);
    breiten = texte.map(() => 1);
  } else {
    const anteil = (platz - summe(breit)) / (summe(schmal) - summe(breit));
    hoehen = breit.map((eigen, i) => eigen + anteil * (schmal[i] - eigen));
    breiten = texte.map((text, i) => breiteFuer(u, text, laenge, hoehen[i], staerke));
  }
  let y = 0;
  const zeilen = texte.map((text, i) => {
    const zeile = { text, breite: breiten[i], weitest: Infinity, feld: { x: 0, y, w: laenge, h: hoehen[i] } };
    y += hoehen[i] + fuge;
    return zeile;
  });
  return { zeilen, hoch: y - fuge, streckung };
}

/**
 * Gruß im Hochformat: Jede Zeile ist dort eine Bahn, und alle Bahnen sind gleich breit, die Zeilen also gleich hoch.
 * Dafür ist jede Zeile für sich verzerrt, am liebsten gar nicht: Zuerst nimmt sie die Breite der Schrift, bei der
 * sie von selbst so hoch ist. Wo die Achse endet oder fehlt, wird das lange Wort in die Höhe gezogen und das kurze
 * in die Länge, beides höchstens um `STRECKUNG`. Gleich stark verzerrt wie in `entwirfGruss` können sie nicht
 * sein: Dann verhielten sich die Höhen wie die Längen der Wörter.
 * Reicht die Streckung nicht, werden alle Zeilen gemeinsam niedriger. `hoch` ist die belegte Höhe samt Fugen,
 * den Rest bekommt der Name.
 */
function entwirfGleichHoch(u: Umriss, texte: readonly string[], laenge: number, hoehe: number): { zeilen: Grusszeile[]; hoch: number } {
  const fuge = ZEILENFUGE * hoehe;
  const staerke = grussStaerke(u, u.normal.breite);
  const schmal = texte.map((text) => eigeneHoehe(u, text, laenge, 0, staerke));
  const breit = u.hatBreite ? texte.map((text) => eigeneHoehe(u, text, laenge, 1, staerke)) : schmal;
  // Das längste Wort ist von selbst das niedrigste. Es bestimmt, wie hoch alle Zeilen werden dürfen.
  const zeile = Math.min(Math.max(1, hoehe - fuge * (texte.length - 1)) / texte.length, STRECKUNG * Math.min(...schmal));
  const zeilen = texte.map((text, i) => {
    const breite = zeile >= schmal[i] ? 0 : zeile <= breit[i] ? 1 : breiteFuer(u, text, laenge, zeile, staerke);
    return { text, breite, weitest: STRECKUNG, feld: { x: 0, y: i * (zeile + fuge), w: laenge, h: zeile } };
  });
  return { zeilen, hoch: texte.length * (zeile + fuge) - fuge };
}

function baueBuchstabe(zeichen: Umrisszeichen, u: Umriss, haarstrich: number): Buchstabe {
  let seiten = 1;
  let fuellung = 0;
  const stufen: Path2D[] = [];
  const klein: Path2D[] = [];
  for (let i = 0; i < STUFEN; i++) {
    const staerke = u.normal.staerke + ((1 - u.normal.staerke) * i) / (STUFEN - 1);
    const form = mischeZeichen(zeichen, u.normal.breite, staerke);
    const w = form.x1 - form.x0;
    const h = form.y1 - form.y0;
    seiten = w / h;
    fuellung = fuellungVon(form);
    /** Die Form, um `stauchung` niedriger und je einmal um jeden Versatz verschoben. */
    const alsPfad = (stauchung: number, versaetze: readonly number[]) => {
      const weg = new Path2D();
      for (const versatz of versaetze) {
        // `pfad` ruft nur Befehle auf, die auch Path2D kennt.
        pfad(weg as unknown as CanvasRenderingContext2D, form, (x, y) => [(x - form.x0) / w - 0.5, (0.5 - (y - form.y0) / h) * stauchung + versatz]);
      }
      return weg;
    };
    stufen.push(alsPfad(1, [0]));
    // Dreimal dieselbe Form, zusammen gefüllt: Die waagerechten Striche werden dicker, ohne zweiten Aufruf je Bild.
    klein.push(haarstrich ? alsPfad(1 - 2 * haarstrich, [0, -haarstrich, haarstrich]) : stufen[i]);
  }
  return { stufen, klein, seiten, fuellung };
}

/** Je Spalte aufsummierte Deckung. So kostet jeder Streifen nur eine Differenz, egal wie hoch er ist. */
type Raster = { b: number; h: number; jePx: number; summen: Uint32Array };

/**
 * Zeichnet den Gruß groß in ein Raster: jede Zeile über die volle Breite und auf ihre Höhe gestreckt.
 * Mit `weitest` werden die Buchstaben nur begrenzt breiter, dann füllen größere Abstände die Zeile.
 * `zugabe` in px lässt alle Striche wachsen, für Schriften, deren Haarstriche sonst zwischen die Teilchen fallen.
 */
function rastere(u: Umriss, zeilen: readonly Grusszeile[], w: number, h: number, zugabe: number): Raster | null {
  const jePx = Math.min(RASTER, RASTER_BREITE / w);
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w * jePx));
  cv.height = Math.max(1, Math.round(h * jePx));
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.scale(jePx, jePx);
  ctx.lineWidth = zugabe;
  ctx.lineJoin = 'round';
  for (const { text, feld, breite, weitest } of zeilen) {
    const staerke = grussStaerke(u, breite, zugabe ? KONTRAST.fuellung : GRUSS_FUELLUNG);
    const formen = setzeText(u, text).zeichen.map((z) => mischeZeichen(z, breite, staerke));
    const summe = formen.reduce((bisher, form) => bisher + breiteVon(form), 0);
    const ueblich = lueckeIn(feld.w, formen.length);
    const voll = (feld.w - ueblich * (formen.length - 1)) / summe;
    // Ein einzelner Buchstabe hat keinen Abstand, in den die fehlende Länge gehen könnte.
    const sx = formen.length > 1 ? Math.min(voll, (weitest * feld.h) / u.masse.versal) : voll;
    const luecke = sx < voll ? (feld.w - sx * summe) / (formen.length - 1) : ueblich;
    // Dreimal übereinander: Feine Querstriche fielen sonst zwischen zwei Teilchenzeilen, und das H zerfiele.
    const dicker = QUERSTRICH * feld.h;
    let x = feld.x;
    for (const form of formen) {
      if (form.p) {
        const xAn = x - form.x0 * sx;
        const sy = (feld.h - 2 * dicker) / (form.y1 - form.y0);
        for (const versatz of [-dicker, 0, dicker]) {
          ctx.beginPath();
          pfad(ctx, form, (gx, gy) => [xAn + gx * sx, feld.y + feld.h - dicker + versatz - (gy - form.y0) * sy]);
          ctx.fill();
          if (zugabe && !versatz) ctx.stroke();
        }
      }
      x += breiteVon(form) * sx + luecke;
    }
  }
  const { data } = ctx.getImageData(0, 0, cv.width, cv.height);
  const b = cv.width;
  const summen = new Uint32Array(b * (cv.height + 1));
  for (let i = 0; i < b * cv.height; i++) summen[i + b] = summen[i] + data[4 * i + 3];
  return { b, h: cv.height, jePx, summen };
}

/** Zerlegt die großen Buchstaben zeilenweise in waagerechte Abschnitte von Kante zu Kante. */
function schneide({ b, h: hoch, jePx, summen }: Raster, { y: oben, h }: Feld, zeilenhoehe: number): Abschnitt[] {
  const abschnitte: Abschnitt[] = [];
  const anzahl = Math.max(1, Math.round(h / zeilenhoehe));
  const hoehe = h / anzahl;
  for (let i = 0; i < anzahl; i++) {
    const von = Math.min(hoch, Math.round((oben + i * hoehe) * jePx));
    const bis = Math.min(hoch, Math.round((oben + (i + 1) * hoehe) * jePx));
    let anfang = -1;
    for (let x = 0; x <= b; x++) {
      const deckung = x < b ? summen[bis * b + x] - summen[von * b + x] : 0;
      const innen = deckung > 0.42 * 255 * (bis - von);
      if (innen && anfang < 0) anfang = x;
      if (innen || anfang < 0) continue;
      // Haarstriche von Serifenschriften werden breit genug für ein schmales Teilchen, sonst zerfällt das Wort.
      // Ganz so breit wie ein Stamm dürfen sie nicht werden, sonst liest sich jede Serife als eigener Buchstabe.
      const w = Math.max(HAARSTRICH * hoehe, (x - anfang) / jePx);
      const mitte = (anfang + x) / 2 / jePx;
      abschnitte.push({ x: Math.max(0, Math.min(b / jePx - w, mitte - w / 2)), y: oben + i * hoehe, w, h: hoehe });
      anfang = -1;
    }
  }
  return abschnitte;
}

/** Setzt den Namen fortlaufend in die Abschnitte, jeden bis an beide Kanten gefüllt. */
function besetze(abschnitte: readonly Abschnitt[], buchstaben: readonly Buchstabe[]): Zelle[] {
  const breite = buchstaben.map((_, i) => i).filter((i) => buchstaben[i].seiten >= SCHMAL);
  const fuellungen = breite.map((i) => buchstaben[i].fuellung).sort((a, b) => a - b);
  const mittlere = fuellungen[fuellungen.length >> 1] ?? 0;
  const kraeftige = breite.filter((i) => buchstaben[i].fuellung >= mittlere);
  let naechster = 0;
  return abschnitte.flatMap(({ x, y, w, h }) => {
    const reihe: number[] = [];
    let summe = 0;
    do {
      let i = naechster++ % buchstaben.length;
      // Allein in einem Strich steht nur ein kräftiger, breiter Buchstabe. Ein L oder I ließe den Strich ausfransen.
      if (!reihe.length && w < 1.6 * h * TEILCHENFORM && kraeftige.length) {
        while (!kraeftige.includes(i)) i = naechster++ % buchstaben.length;
      }
      reihe.push(i);
      summe += buchstaben[i].seiten;
    } while (summe * h * TEILCHENFORM < w - 0.5 * h * TEILCHENFORM);
    let links = x;
    return reihe.map((buchstabe) => {
      const eigen = (buchstaben[buchstabe].seiten / summe) * w;
      links += eigen;
      return { x: links - eigen / 2, y: y + h / 2, w: eigen, h, buchstabe };
    });
  });
}

export const zusammenfinden: Effekt = {
  periode: PERIODE,
  standbild: (RUHE.von + RUHE.bis) / 2,
  ruhe: RUHE,
  baue: ({ feld, umriss, name, sprache, grusswort }) => {
    const z = zufall(99);
    const gedreht = feld.w <= feld.h;
    const lang = gedreht ? feld.h : feld.w;
    const quer = gedreht ? feld.w : feld.h;
    const ruhewinkel = gedreht ? -Math.PI / 2 : 0;
    /** Vom Rahmen in Leserichtung ins Feld. Gedreht beginnt die Zeile unten, die erste Zeile steht links. */
    const zuFeld = (x: number, y: number): [number, number] => (gedreht ? [feld.x + y, feld.y + feld.h - x] : [feld.x + x, feld.y + y]);
    const { breite, staerke: normal } = umriss.normal;
    const kontrast = schriftZu(umriss.schrift).kontrast === true;

    // Der Name ist die letzte Zeile des Rahmens, so lang wie das Feld, solange er dafür nicht zu hoch wird.
    const namenssatz = setzeText(umriss, verbindeTeile(teileName(name)));
    const kanten = kantenVon(namenssatz, () => breite, () => 1);
    const massstabBei = (hoch: number) => Math.min(lang / (kanten.rechts - kanten.links), hoch / (kanten.oben - kanten.unten));
    const luft = LUFT * quer;
    const grussPlatz = quer - luft - (kanten.oben - kanten.unten) * massstabBei((gedreht ? NAME_HOCH.hoch : NAME_HOCH.quer) * quer);

    const worte = grusswort.zeilen.map((wort) => versalien(umriss, wort, sprache));
    // Hochformat: jedes Wort in seiner Bahn, alle Bahnen gleich breit. Querformat: ein Wort je Zeile oder beide in einer,
    // es gilt, was die Buchstaben weniger verzerrt. So auch im Hochformat neben einem sehr kurzen Wort: In einer
    // gleich breiten Bahn stünden seine zwei, drei Buchstaben so weit auseinander, dass es niemand mehr liest.
    const sehrKurz = worte.length > 1 && worte.some((wort) => Array.from(wort).length < KUERZESTES_WORT);
    const gruss = gedreht && !sehrKurz
      ? entwirfGleichHoch(umriss, worte, lang, grussPlatz)
      : [worte, [worte.join(' ')]]
        .map((texte) => entwirfGruss(umriss, texte, lang, grussPlatz))
        .reduce((bester, entwurf) => (Math.abs(Math.log(entwurf.streckung)) < Math.abs(Math.log(bester.streckung)) ? entwurf : bester));
    // Bleibt quer Platz, weil die Streckung begrenzt ist, wächst der Name hinein.
    const massstab = massstabBei(quer - luft - gruss.hoch);
    const grundlinie = quer + kanten.unten * massstab;
    const nameAb = -kanten.links * massstab;
    // Im Fallen wechselt die Stärke des Namens zwischen normal und fett. Der Kasten, um den ein Zeichen an der
    // Fußkante schmilzt, umschließt deshalb alle diese Stärken: Nicht in jeder Schrift ist das fette Zeichen das
    // größte, in einer Pixelschrift springen die Kanten mit der Stärke.
    const kaesten = NAMENSSTAERKEN
      .map((anteil) => kaestenVon(namenssatz, () => breite, () => normal + (1 - normal) * anteil))
      .reduce((fett, leichter) => fett.map((kasten, i) => ({
        mitte: kasten.mitte,
        x0: Math.min(kasten.x0, leichter[i].x0), x1: Math.max(kasten.x1, leichter[i].x1),
        y0: Math.min(kasten.y0, leichter[i].y0), y1: Math.max(kasten.y1, leichter[i].y1),
      })));

    const buchstaben = setzeText(umriss, versalien(umriss, name, sprache)).zeichen
      .filter((zeichen) => {
        const form = mischeZeichen(zeichen, breite, normal);
        // Ein Bindestrich, auf eine ganze Zelle gestreckt, wäre ein Klotz und kein Buchstabe.
        return form.y1 - form.y0 > 0.4 * umriss.masse.versal;
      })
      .map((zeichen) => baueBuchstabe(zeichen, umriss, kontrast ? KONTRAST.teilchen : 0));
    const bild = buchstaben.length ? rastere(umriss, gruss.zeilen, lang, gruss.hoch, kontrast ? KONTRAST.gross * KLEINSTE_ZEILE : 0) : null;
    const niedrigste = Math.min(...gruss.zeilen.map((zeile) => zeile.feld.h));
    let zellen: Zelle[] = [];
    // Die niedrige Zeile hat schmale Striche und braucht feine Teilchen, die hohe trägt größere.
    for (let hoehe = KLEINSTE_ZEILE; bild; hoehe *= 1.04) {
      zellen = besetze(gruss.zeilen.flatMap(({ feld: zeile }) => schneide(bild, zeile, hoehe * Math.min(GROEBER, zeile.h / niedrigste))), buchstaben);
      if (zellen.length <= HOECHSTENS_TEILCHEN) break;
    }

    const unten = feld.y + feld.h;
    /** Zuerst löst sich, was unten steht, und zuerst findet sich, was unten steht. Wie Schnee, der liegen bleibt. */
    const flugVon = ([x, y]: readonly [number, number]): Flug => {
      const hoehe = (unten - y) / feld.h;
      const ab = 0.9 * hoehe + 0.7 * z();
      const an = PERIODE - RUHE.bis + RUHE.von - 0.9 * (1 - hoehe) - 0.6 * z();
      return { ab, dauer: an - ab, x, y, xFall: feld.x + z() * feld.w, streuung: z() - 0.5, drehung: (z() - 0.5) * 1.6 };
    };
    const teilchen = zellen.map((zelle): Teilchen => {
      const nah = z() ** 9;
      return {
        ...flugVon(zuFeld(zelle.x, zelle.y)),
        buchstabe: zelle.buchstabe,
        w: Math.max(1.2, zelle.w - FUGE),
        h: zelle.h - FUGE,
        gross: zelle.h * (0.9 + 5 * nah),
        blass: 0.35 + 0.65 * Math.min(1, 2.5 * nah + 0.5 * z()),
      };
    });
    const namensflug = kaesten.map(({ mitte }) => flugVon(zuFeld(nameAb + mitte * massstab, grundlinie)));

    // Rand, damit oben nichts sichtbar auftaucht: so hoch wie das größte Zeichen.
    const rand = Math.max(60, (kanten.oben - kanten.unten) * massstab);
    const umlauf = unten + 2 * rand;
    /** 0 in Ruhe, dazwischen der Anteil des Falls. */
    const fall = (flug: Flug, zeit: number) => {
      const s = (zeit - flug.ab) / flug.dauer;
      return s > 0 && s < 1 ? s : 0;
    };
    const lose = (s: number) => weich(5 * s) * weich(5 * (1 - s));
    const yBei = (flug: Flug, y: number, s: number, frei: number) => {
      const lage = y + umlauf * (weich(s) * 0.5 + s * 0.5 + flug.streuung * 0.8 * frei) + rand;
      return (((lage % umlauf) + umlauf) % umlauf) - rand;
    };
    const ruheCos = Math.cos(ruhewinkel);
    const ruheSin = Math.sin(ruhewinkel);

    return {
      zeichne: (ctx, a) => {
        const zeit = ((a.t % PERIODE) - RUHE.bis + PERIODE) % PERIODE;
        const p = phase(a.t);
        ctx.fillStyle = a.farben.schrift;
        const grund = ctx.getTransform();
        for (const teil of teilchen) {
          const s = fall(teil, zeit);
          const { stufen, klein, seiten } = buchstaben[teil.buchstabe];
          if (!s) {
            ctx.setTransform(
              grund.a * ruheCos * teil.w, grund.a * ruheSin * teil.w, -grund.a * ruheSin * teil.h, grund.a * ruheCos * teil.h,
              grund.a * teil.x + grund.e, grund.d * teil.y + grund.f,
            );
            ctx.globalAlpha = 1;
            ctx.fill((teil.h < KONTRAST.bis ? klein : stufen)[STUFEN - 1]);
            continue;
          }
          const frei = lose(s);
          const x = teil.x + (teil.xFall - teil.x) * frei;
          const y = yBei(teil, teil.y, s, frei);
          let w = teil.w + (teil.gross * seiten - teil.w) * frei;
          let h = teil.h + (teil.gross - teil.h) * frei;
          // Im Fallen richten sich die Buchstaben auf, in Ruhe liegen sie in Leserichtung.
          const winkel = ruhewinkel + (teil.drehung - ruhewinkel) * frei;
          const cos = Math.cos(winkel);
          const sin = Math.sin(winkel);
          // An der Fußkante schmilzt das Teilchen: Es wird so klein, dass es die Kante nie überragt.
          const platz = (unten - y) / (0.5 * (Math.abs(sin) * w + Math.abs(cos) * h));
          if (platz <= 0) continue;
          if (platz < 1) {
            w *= platz;
            h *= platz;
          }
          const welle = 0.5 + 0.5 * Math.sin(2 * p + teil.buchstabe + 9 * teil.streuung);
          ctx.setTransform(
            grund.a * cos * w, grund.a * sin * w, -grund.a * sin * h, grund.a * cos * h,
            grund.a * x + grund.e, grund.d * y + grund.f,
          );
          ctx.globalAlpha = 1 + (teil.blass - 1) * frei;
          ctx.fill((h < KONTRAST.bis ? klein : stufen)[Math.round((STUFEN - 1) * (1 - frei * welle))]);
        }
        ctx.setTransform(grund);
        ctx.globalAlpha = 1;
        const freiVon = (i: number) => {
          const s = fall(namensflug[i], zeit);
          return s ? lose(s) : 0;
        };
        zeichneAufBahn(ctx, namenssatz, {
          groesse: 1000 * massstab,
          breite: () => breite,
          staerke: (i) => 1 - (1 - normal) * freiVon(i) * (0.5 + 0.5 * Math.sin(2 * p + i)),
          ort: (weg, i) => {
            const flug = namensflug[i];
            const s = fall(flug, zeit);
            const [x, ruheY] = zuFeld(nameAb + weg, grundlinie);
            if (!s) return { x, y: ruheY, winkel: ruhewinkel };
            const frei = lose(s);
            const y = yBei(flug, ruheY, s, frei);
            const winkel = ruhewinkel + (flug.drehung * 0.6 - ruhewinkel) * frei;
            // Wie die Teilchen schmilzt das Zeichen um die Mitte seines Kastens. Die liegt nicht auf der Grundlinie,
            // ein Bindestrich etwa schwebt darüber, deshalb rückt der Ort beim Schrumpfen nach.
            const { x0, x1, y0, y1 } = kaesten[i];
            const sin = Math.sin(winkel);
            const cos = Math.cos(winkel);
            const [mitteX, mitteY] = [(massstab * (x0 + x1)) / 2, (massstab * (y0 + y1)) / 2];
            const [versatzX, versatzY] = [cos * mitteX + sin * mitteY, sin * mitteX - cos * mitteY];
            const halb = 0.5 * massstab * (Math.abs(sin) * (x1 - x0) + Math.abs(cos) * (y1 - y0));
            const fallX = x + (flug.xFall - x) * 0.6 * frei;
            // Leerzeichen haben keinen Kasten und werden nicht gezeichnet.
            if (!(halb > 0) || !Number.isFinite(halb)) return { x: fallX, y, winkel };
            const platz = Math.min(1, (unten - y - versatzY) / halb);
            if (platz <= 0) return null;
            return { x: fallX + (1 - platz) * versatzX, y: y + (1 - platz) * versatzY, winkel, sx: platz, sy: platz };
          },
        });
      },
    };
  },
};
