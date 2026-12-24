// Textbaum (Baustein `baum`): ein Dreieck aus Laufschrift, unten so breit wie das Feld. Jede Zeile ist ein Band aus
// Wörtern, das sich zwischen zwei Ruhepunkten einmal ganz herumschiebt. Hält es, steht in jeder Zeile genau ein Wort,
// auf ihre Breite eingepasst, in den untersten Zeilen der Name.

import { STANDARD_WORTE } from '@/lib/karte';
import {
  kantenVon, laengeVon, mischeZeichen, pfad, setzeText, versalien, type Feld, type Form, type Satz, type Umriss, type Umrisszeichen,
} from '../umriss';
import { PERIODE, phase, teileName, weich, type Ctx, type Effekt } from './vertrag';

const RUHE = { von: 3, bis: 6 };
/** Obere Breite des Baums als Anteil der unteren. Eine echte Spitze hätte Platz für höchstens einen Buchstaben. */
const SPITZE = 0.07;
/** Steilste Neigung des Zeilenrands. Im flachen Querformat werden daraus Stufen, sonst lägen die äußeren Zeichen. */
const NEIGUNG = 0.27;
/** Luft zwischen zwei Zeilen als Anteil der Höhe der unteren, dazu ein fester Teil in px. */
const LUFT = { anteil: 0.055, fest: 1.5 };
/** Anteil der Zeilenhöhe für alles über der Versalhöhe und unter der Grundlinie. */
const RAGT_OBEN = 0.17;
const RAGT_UNTEN = 0.12;
/** So weit bleibt die unterste Grundlinie vom Rand weg, als Anteil der Zeilenhöhe: Runde Zeichen reichen tiefer. */
const UEBERHANG = 0.02;
/** Unter dieser Schriftgröße in px beginnt keine Zeile mehr. */
const KLEINSTE = 12;
/** Unter dieser Schriftgröße in px wird keine Zeile feiner als normal. */
const FEIN_AB = 24;
/** „Frohe“ und „Weihnachten“ stehen immer beide über dem Namen. */
const GRUSSZEILEN = 2;
const HOECHSTENS_ZEILEN = 30;
/** Größte Zeilenhöhe als Anteil des Feldes. Sonst füllte ein Name mit zwei Buchstaben den ganzen Baum. */
const HOECHSTE_ZEILE = { hoch: 0.36, quer: 0.7 };
/** Die Streckung der Zeichen, auf die die Zeilenzahl zielt. Etwas über 1 wirkt schmal und hoch wie Holzschrift. */
const STRECKUNG = 1.12;

/** Feinste Stärke im Lauf. Ganz unten auf der Achse bleibt von großen Zeichen nur ein Haarstrich. */
const FEINSTE = 0.15;

type Achsen = { breite: number; staerke: number };
type Wort = { text: string; istName: boolean };
type Zeile = Achsen & { wort: Wort; satz: Satz; b: number; h: number; y: number };

type Zeichen = {
  zeichen: Umrisszeichen;
  form: Form;
  istName: boolean;
  /** Abstand zum nächsten Zeichen, fest auf den Ruhepunkt gerechnet. */
  kern: number;
  /** Ragt über Versalhöhe oder Grundlinie hinaus und wird deshalb ganz in die Zeile eingepasst. */
  ragt: boolean;
};
type Band = Zeile & {
  zeichen: Zeichen[];
  /** Kanten des Ruhewortes in Einheiten des Gevierts. */
  links: number;
  weite: number;
  richtung: 1 | -1;
  kleinsteStaerke: number;
};

/**
 * Höhe eines Punktes in der Zeile, 0 bis 1. Umlautpunkte und Unterlängen bekommen einen schmalen Streifen, der
 * Buchstabe behält den Rest. So stoßen sie nie an die Nachbarzeile, und das Ü sieht nicht aus wie ein kleines ü.
 */
function passeEin({ y0, y1 }: Form, versal: number, y: number): number {
  const fuss = y0 < -0.06 * versal ? RAGT_UNTEN : 0;
  const kopf = y1 > 1.06 * versal ? 1 - RAGT_OBEN : 1;
  if (y < 0) return fuss ? fuss * (1 - y / y0) : y / versal;
  if (y > versal) return kopf < 1 ? kopf + ((1 - kopf) * (y - versal)) / (y1 - versal) : y / versal;
  return fuss + ((kopf - fuss) * y) / versal;
}

/** Versalhöhe geteilt durch Wortbreite, also die Zeilenhöhe je px Breite ohne Verzerrung. */
function verhaeltnis(satz: Satz, { breite, staerke }: Achsen): number {
  const { links, rechts } = kantenVon(satz, () => breite, () => staerke);
  return satz.umriss.masse.versal / Math.max(1, rechts - links);
}

/**
 * Stapelt die Zeilen von unten nach oben ins Dreieck. Liefert den Platz, der oben übrig bleibt, negativ bei zu viel.
 * `streckung` gilt für alle Zeilen gleich, damit keine aus der Reihe fällt.
 */
function staple(zeilen: Zeile[], verhaeltnisse: readonly number[], feld: Feld, streckung: number): number {
  const steigung = (feld.w * (1 - SPITZE)) / feld.h;
  const lehne = 2 * Math.min(NEIGUNG, steigung / 2);
  const hoechste = feld.h * (feld.w <= feld.h ? HOECHSTE_ZEILE.hoch : HOECHSTE_ZEILE.quer);
  let y = feld.h;
  zeilen.forEach((zeile, i) => {
    zeile.b = Math.max(1, feld.w * SPITZE + steigung * Math.max(0, y));
    const k = streckung * verhaeltnisse[i];
    // Eingepasst wird auf halber Höhe der Zeile, dort ist sie um `lehne * h / 2` schmaler als unten.
    zeile.h = Math.min(hoechste, (k * zeile.b) / (1 + (k * lehne) / 2));
    if (i === 0) y -= UEBERHANG * zeile.h;
    zeile.y = y;
    y -= zeile.h * (1 + LUFT.anteil) + LUFT.fest;
  });
  return y;
}

/** Findet die Streckung, bei der die Zeilen das Feld genau füllen, stellt sie ein und gibt sie zurück. */
function fuelle(zeilen: Zeile[], feld: Feld): number {
  const verhaeltnisse = zeilen.map((zeile) => verhaeltnis(zeile.satz, zeile));
  let [von, bis] = [0.02, 12];
  for (let i = 0; i < 40; i++) {
    const mitte = Math.sqrt(von * bis);
    if (staple(zeilen, verhaeltnisse, feld, mitte) > 0) von = mitte;
    else bis = mitte;
  }
  staple(zeilen, verhaeltnisse, feld, von);
  return von;
}

/** Im Ruhepunkt wechseln fette und feine Zeilen. Die Namenszeilen sind immer fett. */
function achsenFuer(u: Umriss, i: number, namenszeilen: number, breite: number): Achsen {
  const fett = i < namenszeilen || (i - namenszeilen) % 2 === 1;
  return { breite: fett ? breite : Math.min(1, breite + 0.25), staerke: fett ? 1 : Math.min(0.22, u.normal.staerke) };
}

/** Sucht Zeilenzahl und Schriftbreite, bei denen die Zeichen am wenigsten verzerrt sind. */
function ordneAn(u: Umriss, feld: Feld, namen: readonly Wort[], worte: readonly Wort[]): Zeile[] {
  const saetze = new Map([...namen, ...worte].map((wort) => [wort, setzeText(u, wort.text)] as const));
  const wortFuer = (i: number) => (i < namen.length ? namen[i] : worte[(i - namen.length) % worte.length]);
  let beste: Zeile[] = [];
  let bester = Infinity;
  for (const breite of u.hatBreite ? [0, 0.25, 0.5, 0.75, 1] : [0]) {
    for (let anzahl = namen.length + GRUSSZEILEN; anzahl <= HOECHSTENS_ZEILEN; anzahl++) {
      const zeilen = Array.from({ length: anzahl }, (_, i): Zeile => {
        const wort = wortFuer(i);
        const satz = saetze.get(wort) ?? setzeText(u, wort.text);
        return { ...achsenFuer(u, i, namen.length, breite), wort, satz, b: 0, h: 0, y: 0 };
      });
      const abweichung = Math.abs(Math.log(fuelle(zeilen, feld) / STRECKUNG));
      const zuKlein = zeilen.some(({ h }) => (1000 * h) / u.masse.versal < KLEINSTE);
      if (zuKlein && beste.length) break;
      if (abweichung < bester) [beste, bester] = [zeilen, abweichung];
    }
  }
  return beste;
}

/** Das Ruhewort, danach andere Wörter, bis das Band gut doppelt so lang ist wie die Zeile. */
function baueBand(u: Umriss, zeile: Zeile, i: number, alle: readonly Wort[]): Band {
  const { breite, staerke, wort, satz } = zeile;
  const laenge = (s: Satz) => laengeVon(s, 1000, () => breite, () => staerke);
  const eigen = laenge(satz);
  const folge = [wort];
  let summe = eigen;
  for (let n = 1; n <= alle.length && summe < 1.3 * eigen; n++) {
    const naechstes = alle[(alle.indexOf(wort) + n) % alle.length];
    if (naechstes === wort) continue;
    folge.push(naechstes);
    summe += laenge(setzeText(u, naechstes.text));
  }
  const zeichen = folge.flatMap(({ text, istName }) => {
    const s = setzeText(u, `${text}·`);
    return s.zeichen.map((z, n): Zeichen => {
      const form = mischeZeichen(z, breite, staerke);
      // Vor dem Punkt kein Kerning: Unter ein T gezogen ragte er im Ruhepunkt noch in die Zeile.
      const naechstes = n < s.zeichen.length - 2 ? s.zeichen[n + 1] : undefined;
      const paar = naechstes && { umriss: u, zeichen: [z, naechstes], paare: [s.paare[n]] };
      return {
        zeichen: z,
        form,
        istName: istName && n < s.zeichen.length - 1,
        kern: paar ? laenge(paar) - form.b - mischeZeichen(naechstes, breite, staerke).b : 0,
        ragt: form.y1 > 1.06 * u.masse.versal || form.y0 < -0.06 * u.masse.versal,
      };
    });
  });
  const { links, rechts } = kantenVon(satz, () => breite, () => staerke);
  const klein = (1000 * zeile.h) / u.masse.versal < FEIN_AB;
  return {
    ...zeile,
    zeichen,
    links,
    weite: rechts - links,
    richtung: i % 2 ? 1 : -1,
    staerke: klein ? Math.max(staerke, u.normal.staerke) : staerke,
    kleinsteStaerke: klein ? u.normal.staerke : 0,
  };
}

export const textbaum: Effekt = {
  periode: PERIODE,
  standbild: 4.5,
  ruhe: RUHE,
  baue: ({ feld, umriss, name, worte }) => {
    const namen = teileName(versalien(umriss, name)).map((text) => ({ text, istName: true }));
    const gruss = ['Frohe', 'Weihnachten', ...(worte.length ? worte : STANDARD_WORTE)];
    const andere = gruss.map((text) => ({ text: versalien(umriss, text), istName: false }));
    // Gestapelt wird von unten, gelesen von oben: Über dem Namen steht der Gruß in richtiger Folge.
    const [frohe, weihnachten, ...rest] = andere;
    const zeilen = ordneAn(umriss, feld, [...namen].reverse(), [weihnachten, frohe, ...rest]);
    const alle = [...namen, ...andere];
    const baender = zeilen.map((zeile, i) => baueBand(umriss, zeile, i, alle));

    const { versal } = umriss.masse;
    const mitte = feld.x + feld.w / 2;
    const steigung = (feld.w * (1 - SPITZE)) / feld.h / 2;
    const lehne = Math.min(NEIGUNG, steigung);

    const zeichneBand = (ctx: Ctx, band: Band, i: number, t: number, weg: number, regung: number, namensfarbe: boolean) => {
      const { zeichen, links, weite, h, b } = band;
      const p = phase(t);
      let laenge = 0;
      zeichen.forEach((z, n) => {
        const welle = Math.sin(2 * p - n * 0.55 + i * 1.9);
        const staerke = band.staerke + regung * (FEINSTE + (1 - FEINSTE) * (0.5 + 0.5 * welle) - band.staerke);
        const breite = band.breite - regung * 0.35 * welle;
        mischeZeichen(z.zeichen, breite, Math.max(band.kleinsteStaerke, staerke), z.form);
        laenge += z.form.b + z.kern;
      });
      const unten = feld.y + band.y;
      let x = -links + band.richtung * weg * laenge;
      x -= Math.ceil((x + links) / laenge) * laenge;
      // Höchstens so viele Umläufe, wie in die Zeile passen. Bei x > weite ist der rechte Rand erreicht.
      while (x < weite) {
        for (const { form, istName, kern, ragt } of zeichen) {
          const xAn = x;
          x += form.b + kern;
          if (!form.p || istName !== namensfarbe || xAn + form.x1 <= 0 || xAn + form.x0 >= weite) continue;
          pfad(ctx, form, (gx, gy) => {
            const hoehe = h * (ragt ? passeEin(form, versal, gy) : gy / versal);
            return [mitte + ((xAn + gx) / weite - 0.5) * (b - 2 * lehne * hoehe), unten - hoehe];
          });
        }
      }
    };

    return {
      zeichne: (ctx, a) => {
        // Seit dem Ende des letzten Ruhepunkts, 1 heißt wieder in Ruhe.
        const lauf = (((a.t % PERIODE) - RUHE.bis + PERIODE) % PERIODE) / (PERIODE - RUHE.bis + RUHE.von);
        const inRuhe = lauf <= 0 || lauf >= 1;
        const weg = inRuhe ? 0 : weich(lauf);
        const regung = inRuhe ? 0 : Math.sin(Math.PI * lauf) ** 2;
        ctx.save();
        if (!inRuhe) {
          ctx.beginPath();
          for (const { b, h, y } of baender) {
            // Oben und unten etwas weiter, sonst verlören runde Zeichen beim Anlaufen ihren Überhang.
            const mehr = 0.025 * h;
            const unten = feld.y + y + mehr;
            const oben = unten - h - 2 * mehr;
            const halbUnten = b / 2 + lehne * mehr;
            const halbOben = b / 2 - lehne * (h + mehr);
            ctx.moveTo(mitte - halbUnten, unten);
            ctx.lineTo(mitte + halbUnten, unten);
            ctx.lineTo(mitte + halbOben, oben);
            ctx.lineTo(mitte - halbOben, oben);
            ctx.closePath();
          }
          ctx.clip();
        }
        for (const namensfarbe of [false, true]) {
          ctx.fillStyle = namensfarbe ? a.farben.akzent : a.farben.schrift;
          ctx.beginPath();
          baender.forEach((band, i) => zeichneBand(ctx, band, i, a.t, weg, regung, namensfarbe));
          ctx.fill();
        }
        ctx.restore();
      },
    };
  },
};
