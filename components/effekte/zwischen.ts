// Zwischen den Jahren (Baustein `zwischen`): Altes und neues Jahr stehen zweistellig übereinander und überlappen sich.
// Das neue kommt von unten dazu, dann zieht das alte nach oben weiter. Quer stehen beide nebeneinander, dort kommt das
// neue von rechts, und das alte geht nach links.
//
// Bewegt wird nur die Lage. Form, Größe und Stärke der Ziffern stehen ab `baue` fest.

import type { Feld, Umriss } from '../umriss';
import { formAuf, satzpfad, setzeBreit, setzeKasten, zeichneZeichen, type Zeile } from './satz';
import { ueberschneidungsfarbe, zeichneUeberdruck, type Druckform } from './ueberdruck';
import { PERIODE, weich, zweistellig, type Ctx, type Effekt } from './vertrag';

/**
 * So viel ihrer Höhe teilen sich beide Zahlen, wenn der Platz reicht. Quer gilt es für die Breite. Ab `breiter` wechselt
 * die Schrift auf eine breitere Form, wenn sie eine hat. Über `hoechstens` werden beide Zahlen kleiner.
 */
const UEBERLAPPUNG = { gewuenscht: 0.2, breiter: 0.3, hoechstens: 0.5 };
/** Abstand zum Bildrand, wenn eine Zahl draußen ist, in px. */
const DRAUSSEN = 10;
const KOMMT = { ab: 0.2, bis: 2.2 };
const GEHT = { ab: 5, bis: 7 };
/** Hier tauschen beide zurück, damit die Runde wieder mit dem alten Jahr beginnt. */
const ZURUECK_AB = 8.3;

const mische = (von: number, bis: number, anteil: number) => von + (bis - von) * anteil;

/** Eine Zahl und ihre Orte entlang der Bewegung in px: draußen, neben der anderen und, nur beim neuen Jahr, allein. */
type Zahl = { pfad: (ctx: Ctx, ort: number) => void; draussen: number; zuZweit: number };
type Anordnung = { alt: Zahl; neu: Zahl & { allein: number } };

/** Hochkant: je eine Zeile über die volle Breite. */
function stelleUntereinander(u: Umriss, jahre: { alt: string; neu: string }, feld: Feld): Anordnung {
  // Auf kurzen Bildschirmen deckten sich die schmalsten Formen sonst zur Hälfte, und „99“ und „00“ wären nicht zu lesen.
  const zielhoehe = feld.h / (2 - UEBERLAPPUNG.breiter);
  const setze = (breite: number) => {
    const alt = setzeBreit(u, jahre.alt, breite, { zielhoehe });
    return { alt, neu: setzeBreit(u, jahre.neu, breite, { zielhoehe: alt.h }) };
  };
  const zuHoch = ({ alt, neu }: { alt: Zeile; neu: Zeile }) =>
    (alt.h + neu.h - UEBERLAPPUNG.hoechstens * Math.min(alt.h, neu.h)) / feld.h;
  let zeilen = setze(feld.w);
  // Ohne Breitenachse bleibt nur, beide kleiner zu setzen.
  if (zuHoch(zeilen) > 1) zeilen = setze(feld.w / zuHoch(zeilen));

  const { alt, neu } = zeilen;
  const summe = alt.h + neu.h;
  const gemeinsam = Math.max(UEBERLAPPUNG.gewuenscht * alt.h, summe - feld.h);
  const oben = feld.y + (feld.h - (summe - gemeinsam)) / 2;
  const unten = feld.y + feld.h;
  const pfadFuer = (zeile: Zeile) => {
    const x = feld.x + (feld.w - zeile.w) / 2;
    return (ctx: Ctx, y: number) => satzpfad(ctx, zeile, x, y);
  };
  return {
    alt: { pfad: pfadFuer(alt), draussen: -alt.h - DRAUSSEN, zuZweit: oben },
    neu: {
      pfad: pfadFuer(neu), draussen: unten + DRAUSSEN, zuZweit: oben + alt.h - gemeinsam,
      // Allein steht das neue Jahr in der Mitte zwischen Bildkante und Fuß.
      allein: (unten - neu.h) / 2,
    },
  };
}

/** Quer: beide in einer Zeile, damit sie gleich groß sind und auf einer Grundlinie stehen. */
function stelleNebeneinander(u: Umriss, jahre: { alt: string; neu: string }, feld: Feld): Anordnung {
  // Zusammengeschoben wird die Zeile um den gemeinsamen Teil schmaler, also darf sie vorher breiter sein als das Feld.
  const zeile = setzeKasten(u, jahre.alt + jahre.neu, feld.w / (1 - UEBERLAPPUNG.gewuenscht / 2), feld.h);
  const { plaetze, s } = zeile;
  const ursprung = (i: number) => plaetze[i].mitte - (formAuf(zeile, i).b / 2) * s;
  const zahl = (von: number, bis: number) => ({
    von, bis,
    links: ursprung(von) + formAuf(zeile, von).x0 * s,
    rechts: ursprung(bis) + formAuf(zeile, bis).x1 * s,
  });
  const alt = zahl(0, jahre.alt.length - 1);
  const neu = zahl(jahre.alt.length, plaetze.length - 1);
  const breite = { alt: alt.rechts - alt.links, neu: neu.rechts - neu.links };
  const gemeinsam = UEBERLAPPUNG.gewuenscht * Math.min(breite.alt, breite.neu);
  const mitte = feld.x + feld.w / 2;
  const links = mitte - (breite.alt + breite.neu - gemeinsam) / 2;
  const grund = feld.y + (feld.h - zeile.h) / 2 + zeile.grund;
  const pfadFuer = ({ von, bis, links: kante }: typeof alt) => (ctx: Ctx, x: number) => {
    for (let i = von; i <= bis; i++) zeichneZeichen(ctx, formAuf(zeile, i), s, x - kante + ursprung(i), grund);
  };
  return {
    alt: { pfad: pfadFuer(alt), draussen: -breite.alt - DRAUSSEN, zuZweit: links },
    neu: {
      pfad: pfadFuer(neu), draussen: feld.w + 2 * feld.x + DRAUSSEN, zuZweit: links + breite.alt - gemeinsam,
      allein: mitte - breite.neu / 2,
    },
  };
}

export const zwischen: Effekt = {
  periode: PERIODE,
  standbild: 3.6,
  ruhe: { von: KOMMT.bis, bis: GEHT.ab },
  // Das Jahr steht immer da, sonst baute `szenen.ts` das Ersatzplakat. Die 1 ist nur für den Typ.
  baue: ({ feld, umriss, jahr = 1 }) => {
    const jahre = { alt: zweistellig(jahr - 1), neu: zweistellig(jahr) };
    const { alt, neu } = (feld.w > feld.h ? stelleNebeneinander : stelleUntereinander)(umriss, jahre, feld);
    const ort = { alt: 0, neu: 0 };
    const formen: Druckform[] = [
      { farbe: '', pfad: (ctx) => alt.pfad(ctx, ort.alt) },
      { farbe: '', pfad: (ctx) => neu.pfad(ctx, ort.neu) },
    ];

    return {
      zeichne: (ctx, a) => {
        const t = a.t % PERIODE;
        const kommt = weich((t - KOMMT.ab) / (KOMMT.bis - KOMMT.ab));
        const geht = weich((t - GEHT.ab) / (GEHT.bis - GEHT.ab));
        const zurueck = weich((t - ZURUECK_AB) / (PERIODE - ZURUECK_AB));
        ort.alt = mische(mische(alt.zuZweit, alt.draussen, geht), alt.zuZweit, zurueck);
        ort.neu = mische(mische(mische(neu.draussen, neu.zuZweit, kommt), neu.allein, geht), neu.draussen, zurueck);
        formen[0].farbe = a.farben.schrift;
        formen[1].farbe = a.farben.akzent;
        zeichneUeberdruck(ctx, formen, ueberschneidungsfarbe(a.farben));
      },
    };
  },
};
