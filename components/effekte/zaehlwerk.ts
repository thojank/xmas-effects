// Zählwerk (Baustein `zaehlwerk`): Zählt von eins bis zum Alter, jeder Schritt in einer anderen Schrift. Das Alter steht
// in der Schrift der Karte und schwillt von fein zu fett.
//
// Hochkant steht jede Stelle in ihrer eigenen Zeile, und alle Zeilen teilen sich die Höhe. Quer steht die Zahl als Ganzes da.

import { mischeZeichen, type Feld, type Form, type Umrisszeichen } from '../umriss';
import { setzeKasten, zeichneSatz, zeichneZeichen } from './satz';
import { PERIODE, weich, type Effekt } from './vertrag';

const RUHE = { von: 5.3, bis: 8.4 };

/** Sekunden je Schritt. Schneller würde aus dem Wechsel ein Blinken. */
const TAKT = 0.42;
/** So lange schwillt das Alter. Nach zehn Schritten davor ist es genau zu Beginn des Ruhefensters fett. */
const SCHWILLT = 1.09;

/** Abstand der Zeilen in px, wie in der Vorlage `docs/entwuerfe-je-anlass.html`. */
const LUFT = 10;
/**
 * Höchster Anteil der Feldhöhe, quer auch der Breite. Gemessen ist die fette Form, feine reichen etwas weiter. Unter der
 * Fußkante darf nichts stehen, und auf breiten Bildschirmen stießen die Serifen von Playfair sonst an den Rand.
 */
const FUELLT = 0.985;

type Ort = { x: number; y: number };
/** Eine Zahl oder Stelle aus einer fremden Schrift, fertig vermessen. `orte` sind die Ursprünge auf der Grundlinie in px. */
type Fremdsatz = { formen: Form[]; s: number; orte: Ort[] };

/** Die Zahlen vor dem Alter, in gleichen Abständen ab eins. In jungen Jahren kommt jede vor. */
function zahlenDavor(alter: number, hoechstens: number): number[] {
  const schritte = Math.min(hoechstens, alter - 1);
  return Array.from({ length: schritte }, (_, i) => Math.round(1 + ((alter - 1) * i) / schritte));
}

/** Was in welchem Kasten steht: hochkant je Stelle einer, quer die ganze Zahl in einem. */
function teileAuf(zahl: number, feld: Feld): { text: string; kasten: Feld }[] {
  const text = String(zahl);
  const rand = (1 - FUELLT) / 2;
  const oben = feld.y + feld.h * rand;
  const hoehe = feld.h * FUELLT;
  if (feld.w > feld.h) return [{ text, kasten: { x: feld.x + feld.w * rand, y: oben, w: feld.w * FUELLT, h: hoehe } }];
  const h = (hoehe - LUFT * (text.length - 1)) / text.length;
  return Array.from(text, (stelle, j) => ({ text: stelle, kasten: { ...feld, y: oben + j * (h + LUFT), h } }));
}

/** So groß wie möglich in den Kasten und mittig. Fremde Ziffern bringen kein Kerning mit, es gilt ihre Laufweite. */
function setzeFremd(ziffern: readonly Umrisszeichen[], text: string, { x, y, w, h }: Feld): Fremdsatz {
  const formen = Array.from(text, (stelle) => mischeZeichen(ziffern[Number(stelle)], 0, 0));
  const letzte = formen[formen.length - 1];
  const links = formen[0].x0;
  const breite = formen.reduce((summe, { b }) => summe + b, 0) - links - (letzte.b - letzte.x1);
  const oben = Math.max(...formen.map(({ y1 }) => y1));
  const hoehe = oben - Math.min(...formen.map(({ y0 }) => y0));
  const s = Math.min(w / breite, h / hoehe);
  const grund = y + (h - hoehe * s) / 2 + oben * s;
  let stift = x + (w - breite * s) / 2 - links * s;
  const orte = formen.map(({ b }) => {
    const ort = { x: stift, y: grund };
    stift += b * s;
    return ort;
  });
  return { formen, s, orte };
}

export const zaehlwerk: Effekt = {
  periode: PERIODE,
  standbild: 7,
  ruhe: RUHE,
  baue: ({ feld, umriss, alter: { alter } = { alter: 1 }, fremdziffern }) => {
    const schriften = fremdziffern ?? [];
    const davor = zahlenDavor(alter, schriften.length)
      .map((zahl, i) => teileAuf(zahl, feld).map(({ text, kasten }) => setzeFremd(schriften[i].ziffern, text, kasten)));
    const ziel = teileAuf(alter, feld).map(({ text, kasten }) => {
      const zeile = setzeKasten(umriss, text, kasten.w, kasten.h);
      return { zeile, x: kasten.x + (kasten.w - zeile.w) / 2, y: kasten.y + (kasten.h - zeile.h) / 2 };
    });
    const zielAb = davor.length * TAKT;

    return {
      zeichne: (ctx, a) => {
        const t = a.t % PERIODE;
        ctx.fillStyle = a.farben.schrift;
        if (t < zielAb) {
          for (const { formen, s, orte } of davor[Math.min(davor.length - 1, Math.floor(t / TAKT))]) {
            ctx.beginPath();
            formen.forEach((form, j) => zeichneZeichen(ctx, form, s, orte[j].x, orte[j].y));
            ctx.fill();
          }
          return;
        }
        const staerke = weich((t - zielAb) / SCHWILLT) * (1 - weich((t - RUHE.bis) / (PERIODE - RUHE.bis)));
        for (const { zeile, x, y } of ziel) zeichneSatz(ctx, zeile, x, y, () => staerke);
      },
    };
  },
};
