// Zusammenfinden (Baustein `finden`): Buchstaben des Namens fallen wie Schnee durchs Bild, finden sich zu „Frohe
// Weihnachten“, stehen und fallen weiter. Jedes Teilchen fällt je Schleife genau einmal durch die ganze Höhe, so
// schließt sich die Bewegung von selbst. Der Name fällt mit, in eigenen, großen Zeichen.

import { kantenVon, mischeZeichen, pfad, setzeText, versalien, zeichneAufBahn, type Feld, type Form, type Umriss, type Umrisszeichen } from '../umriss';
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
/** Anteil der Höhe für den Namen und für die Luft darüber. */
const NAME_HOCH = { hoch: 0.24, quer: 0.3 };
const LUFT = 0.045;
/** So viel seiner Fläche füllt ein H der großen Buchstaben. Fetter liefen im langen Wort die Innenräume zu. */
const GRUSS_FUELLUNG = 0.52;
/** Um so viel wachsen waagerechte Striche nach oben und unten, als Anteil der Zeilenhöhe. */
const QUERSTRICH = 0.02;
/** Geringste Breite eines Strichs im Verhältnis zur Höhe eines Teilchens. */
const HAARSTRICH = 0.45;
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

/** Ein Buchstabe als fertige Pfade im Einheitsquadrat um den Nullpunkt, dazu Seitenverhältnis und Farbanteil. */
type Buchstabe = { stufen: Path2D[]; seiten: number; fuellung: number };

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
function grussStaerke(u: Umriss): number {
  const [h] = setzeText(u, 'H').zeichen;
  for (let staerke = 0; h && staerke < 1; staerke += 0.05) {
    if (fuellungVon(mischeZeichen(h, u.normal.breite, staerke)) >= GRUSS_FUELLUNG) return staerke;
  }
  return 1;
}

function baueBuchstabe(zeichen: Umrisszeichen, u: Umriss): Buchstabe {
  let seiten = 1;
  let fuellung = 0;
  const stufen = Array.from({ length: STUFEN }, (_, i) => {
    const staerke = u.normal.staerke + ((1 - u.normal.staerke) * i) / (STUFEN - 1);
    const form = mischeZeichen(zeichen, u.normal.breite, staerke);
    const w = form.x1 - form.x0;
    const h = form.y1 - form.y0;
    seiten = w / h;
    fuellung = fuellungVon(form);
    const weg = new Path2D();
    // `pfad` ruft nur Befehle auf, die auch Path2D kennt.
    pfad(weg as unknown as CanvasRenderingContext2D, form, (x, y) => [(x - form.x0) / w - 0.5, 0.5 - (y - form.y0) / h]);
    return weg;
  });
  return { stufen, seiten, fuellung };
}

/** Je Spalte aufsummierte Deckung. So kostet jeder Streifen nur eine Differenz, egal wie hoch er ist. */
type Raster = { b: number; h: number; jePx: number; summen: Uint32Array };

/** Zeichnet den Gruß groß in ein Raster: jede Zeile über die volle Breite und auf ihre Höhe gestreckt. */
function rastere(u: Umriss, zeilen: readonly { text: string; feld: Feld }[], w: number, h: number): Raster | null {
  const jePx = Math.min(RASTER, RASTER_BREITE / w);
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w * jePx));
  cv.height = Math.max(1, Math.round(h * jePx));
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.scale(jePx, jePx);
  const staerke = grussStaerke(u);
  for (const { text, feld } of zeilen) {
    const formen = setzeText(u, text).zeichen.map((z) => mischeZeichen(z, u.normal.breite, staerke));
    const breiteVon = (form: Form) => form.x1 - form.x0 || 260;
    const luecke = Math.max(4, (feld.w * 0.27) / formen.length);
    const sx = (feld.w - luecke * (formen.length - 1)) / formen.reduce((summe, form) => summe + breiteVon(form), 0);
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
  baue: ({ feld, umriss, name }) => {
    const z = zufall(99);
    const hochformat = feld.w <= feld.h;
    const { breite, staerke: normal } = umriss.normal;

    // Der Name steht unten in einer Zeile, so breit wie das Feld, solange er dafür nicht zu hoch wird.
    const namenssatz = setzeText(umriss, verbindeTeile(teileName(name)));
    const kanten = kantenVon(namenssatz, () => breite, () => 1);
    const massstab = Math.min(
      feld.w / (kanten.rechts - kanten.links),
      ((hochformat ? NAME_HOCH.hoch : NAME_HOCH.quer) * feld.h) / (kanten.oben - kanten.unten),
    );
    const grundlinie = feld.y + feld.h + kanten.unten * massstab;
    const nameX = feld.x - kanten.links * massstab;

    const grussHoch = feld.h * (1 - LUFT) - (kanten.oben - kanten.unten) * massstab;
    const fuge = 0.035 * grussHoch;
    const texte = hochformat ? ['Frohe', 'Weihnachten'] : ['Frohe Weihnachten'];
    const zeilenH = (grussHoch - fuge * (texte.length - 1)) / texte.length;
    const zeilen = texte.map((text, i) => ({
      text: versalien(umriss, text),
      feld: { x: 0, y: i * (zeilenH + fuge), w: feld.w, h: zeilenH },
    }));
    const buchstaben = setzeText(umriss, versalien(umriss, name)).zeichen
      .filter((zeichen) => {
        const form = mischeZeichen(zeichen, breite, normal);
        // Ein Bindestrich, auf eine ganze Zelle gestreckt, wäre ein Klotz und kein Buchstabe.
        return form.y1 - form.y0 > 0.4 * umriss.masse.versal;
      })
      .map((zeichen) => baueBuchstabe(zeichen, umriss));
    const bild = buchstaben.length ? rastere(umriss, zeilen, feld.w, grussHoch) : null;
    let zellen: Zelle[] = [];
    // Das lange Wort hat schmale Striche und braucht feine Teilchen, das kurze trägt größere.
    for (let hoehe = KLEINSTE_ZEILE; bild; hoehe *= 1.04) {
      zellen = besetze(zeilen.flatMap(({ text, feld: zeile }) => schneide(bild, zeile, text.length < 6 ? 1.6 * hoehe : hoehe)), buchstaben);
      if (zellen.length <= HOECHSTENS_TEILCHEN) break;
    }

    const unten = feld.y + feld.h;
    /** Zuerst löst sich, was unten steht, und zuerst findet sich, was unten steht. Wie Schnee, der liegen bleibt. */
    const flugVon = (x: number, y: number): Flug => {
      const hoehe = (unten - y) / feld.h;
      const ab = 0.9 * hoehe + 0.7 * z();
      const an = PERIODE - RUHE.bis + RUHE.von - 0.9 * (1 - hoehe) - 0.6 * z();
      return { ab, dauer: an - ab, x, y, xFall: feld.x + z() * feld.w, streuung: z() - 0.5, drehung: (z() - 0.5) * 1.6 };
    };
    const teilchen = zellen.map((zelle): Teilchen => {
      const nah = z() ** 9;
      return {
        ...flugVon(feld.x + zelle.x, feld.y + zelle.y),
        buchstabe: zelle.buchstabe,
        w: Math.max(1.2, zelle.w - FUGE),
        h: zelle.h - FUGE,
        gross: zelle.h * (0.9 + 5 * nah),
        blass: 0.35 + 0.65 * Math.min(1, 2.5 * nah + 0.5 * z()),
      };
    });
    const namensflug = namenssatz.zeichen.map(() => flugVon(0, grundlinie));

    // Rand, damit nichts sichtbar auftaucht oder verschwindet: so hoch wie das größte Zeichen.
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

    return {
      zeichne: (ctx, a) => {
        const zeit = ((a.t % PERIODE) - RUHE.bis + PERIODE) % PERIODE;
        const p = phase(a.t);
        ctx.fillStyle = a.farben.schrift;
        const grund = ctx.getTransform();
        for (const teil of teilchen) {
          const s = fall(teil, zeit);
          const frei = s ? lose(s) : 0;
          const { stufen, seiten } = buchstaben[teil.buchstabe];
          const x = teil.x + (teil.xFall - teil.x) * frei;
          const y = s ? yBei(teil, teil.y, s, frei) : teil.y;
          const w = teil.w + (teil.gross * seiten - teil.w) * frei;
          const h = teil.h + (teil.gross - teil.h) * frei;
          const winkel = teil.drehung * frei;
          const cos = grund.a * Math.cos(winkel);
          const sin = grund.a * Math.sin(winkel);
          const welle = 0.5 + 0.5 * Math.sin(2 * p + teil.buchstabe + 9 * teil.streuung);
          ctx.setTransform(cos * w, sin * w, -sin * h, cos * h, grund.a * x + grund.e, grund.d * y + grund.f);
          ctx.globalAlpha = 1 + (teil.blass - 1) * frei;
          ctx.fill(stufen[Math.round((STUFEN - 1) * (1 - frei * welle))]);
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
            const frei = freiVon(i);
            const x = nameX + weg;
            return {
              x: x + (flug.xFall - x) * 0.6 * frei,
              y: s ? yBei(flug, grundlinie, s, frei) : grundlinie,
              winkel: flug.drehung * 0.6 * frei,
            };
          },
        });
      },
    };
  },
};
