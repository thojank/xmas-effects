// Sternchen (Baustein `sterne`): Feuerwerk aus Schriftzeichen. Fünf Sternchen aus fünf Schriften steigen auf und
// platzen, darunter steht groß der Gruß mit einem Sternchen am Ende. Wofür es steht, sagt der Spruch im Fuß.

import { versalien, type Feld, type Umriss } from '../umriss';
import { setzeBlock, setzeBreit, zeichneSatz, type Zeile } from './satz';
import { STERNCHEN, zeichneSternchen } from './sternchen';
import { PERIODE, nurZeichenbares, weich, type Effekt } from './vertrag';

/** Feld der Vorlage `docs/entwuerfe-je-anlass.html`. Alle festen Maße unten gelten für diese Größe und wachsen mit. */
const VORLAGE = { w: 362, h: 678 };
/** Der Gruß: größte Höhe, Abstand der Zeilen und Abstand, in dem die großen Sternchen über ihm enden. */
const GRUSS = { hoehe: 300, luft: 10, schnitt: 10 };
/** Das kleine Sternchen am Ende: Platz neben der letzten Zeile, Durchmesser, Mitte unter ihrer Oberkante. */
const ZEICHEN = { platz: 58, durchmesser: 50, mitte: 26 };
/** Quer füllt eine Zeile die Breite, dort misst sich das kleine Sternchen an der Zeilenhöhe. */
const ZEICHEN_QUER = 0.45;

/** Höhe der Fläche über dem Gruß, bei der die Durchmesser gelten. Mehr Platz macht sie höchstens um ein Viertel größer. */
const FLAECHE = 404;
const HOECHSTENS_GROESSER = 1.25;
/** Quer ist die Fläche flach und breit. Größer rücken die Sternchen dort wieder zusammen, oben schneidet der Rand sie an. */
const QUER_GROESSER = 1.5;
/**
 * `x` ist ein Anteil der Bildbreite, `y` der Fläche über dem Gruß. `platzt` in Sekunden. Gezeichnet wird von oben nach
 * unten, das erste liegt also hinten.
 */
const STERNE = [
  { schrift: 'playfair', x: 0.66, y: 0.33, durchmesser: 330, platzt: 0.5, akzent: true },
  { schrift: 'fraunces', x: 0.16, y: 0.72, durchmesser: 190, platzt: 1.4, akzent: false },
  { schrift: 'unbounded', x: 0.82, y: 0.8, durchmesser: 170, platzt: 2.1, akzent: true },
  { schrift: 'big-shoulders-display', x: 0.23, y: 0.17, durchmesser: 120, platzt: 2.7, akzent: false },
  { schrift: 'hepta-slab', x: 0.5, y: 0.88, durchmesser: 92, platzt: 3.2, akzent: false },
] as const;

/** Aufsteigender Punkt: Durchmesser und Drehung im Bogenmaß bis zum Platzen. */
const PUNKT = { durchmesser: 12, mindestens: 7, drehung: 5 };
const STEIGT = 0.7;
const SPRINGT = 0.8;
/** Drehung danach, im Bogenmaß je Sekunde. */
const DREHT = 0.16;
const SCHRUMPFT_AB = 8.2;
/** So weit reicht ein Sternchen beim Drehen von seiner Mitte, in Durchmessern. Die Blätter von Fraunces stehen über die Hälfte hinaus. */
const REICHT = 0.54;
/** Ohne Akzentfarbe: Deckkraft eines Sternchens hinter einem, das es berührt. */
const HINTEN = 0.6;

/** Schnell los, sanft ankommen. */
const ausrollen = (x: number) => 1 - (1 - x) ** 3;
/** Springt um ein Zehntel über das Ziel hinaus und federt zurück. */
function springen(x: number): number {
  const rest = Math.min(1, x) - 1;
  return 1 + 2.7 * rest ** 3 + 1.7 * rest ** 2;
}

type Gruss = {
  zeilen: readonly { zeile: Zeile; y: number }[];
  zeichen: { x: number; y: number; durchmesser: number };
  /** Oberkante der ersten Zeile. */
  oben: number;
  /** Bis hierher zählt die Fläche der Sternchen: die Oberkante, die der Gruß ohne das kleine Sternchen hätte. */
  flaecheBis: number;
};

function setzeGruss(u: Umriss, texte: readonly string[], feld: Feld): Gruss {
  const k = feld.h / VORLAGE.h;
  const setze = (zeilen: readonly string[]) => setzeBlock(u, zeilen, feld.w, GRUSS.hoehe * k, { luft: GRUSS.luft * k });
  const quer = feld.w > feld.h;
  let zeilen = texte;
  let block = setze(zeilen);
  // Quer fehlt Höhe: Untereinander blieben die Zeilen schmal, nebeneinander füllen sie die Breite.
  if (quer && zeilen.length > 1 && block.w < feld.w - 1) {
    zeilen = [texte.join(' ')];
    block = setze(zeilen);
  }
  // Die letzte Zeile macht dem kleinen Sternchen Platz und wird dafür als Ganzes kleiner.
  const letzte = block.zeilen[block.zeilen.length - 1].zeile;
  const neben = (m: number) => setzeBreit(u, zeilen[zeilen.length - 1], letzte.w - ZEICHEN.platz * m, { zielhoehe: letzte.h });
  const gewuenscht = quer ? (letzte.h * ZEICHEN_QUER) / ZEICHEN.durchmesser : block.w / VORLAGE.w;
  // Nie höher als die Zeile, sonst ragte es bei einem langen Gruß unter die Fußkante.
  const m = Math.min(gewuenscht, neben(gewuenscht).h / (ZEICHEN.mitte + ZEICHEN.durchmesser / 2));
  const kurz = neben(m);
  const unten = feld.y + feld.h;
  const flaecheBis = unten - block.h;
  const oben = flaecheBis + letzte.h - kurz.h;
  return {
    zeilen: block.zeilen.map(({ zeile, y }) => ({ zeile: zeile === letzte ? kurz : zeile, y: oben + y })),
    zeichen: {
      x: feld.x + letzte.w - (ZEICHEN.durchmesser / 2) * m,
      y: unten - kurz.h + ZEICHEN.mitte * m,
      durchmesser: ZEICHEN.durchmesser * m,
    },
    oben,
    flaecheBis,
  };
}

export const sterne: Effekt = {
  periode: PERIODE,
  standbild: 4.4,
  ruhe: { von: 4.1, bis: 8 },
  baue: ({ feld, umriss, sprache, grusswort }) => {
    const texte = grusswort.zeilen.map((zeile) => versalien(umriss, nurZeichenbares(umriss, zeile), sprache)).filter(Boolean);
    const gruss = setzeGruss(umriss, texte, feld);
    const k = feld.h / VORLAGE.h;
    const breite = feld.w + 2 * feld.x;
    const schnitt = gruss.oben - GRUSS.schnitt * k;
    const flaeche = gruss.flaecheBis - feld.y;
    const massstab = Math.min(HOECHSTENS_GROESSER * k, flaeche / FLAECHE) * (feld.w > feld.h ? QUER_GROESSER : 1);
    const punkt = Math.max(PUNKT.mindestens, PUNKT.durchmesser * k);
    const zeichen = new Path2D(STERNCHEN.playfair);

    const lagen = STERNE.map((stern, i) => ({
      umriss: new Path2D(STERNCHEN[stern.schrift]),
      x: stern.x * breite,
      // Ganz über dem Schnitt, auch gedreht. Darunter ragt es nur, solange es beim Platzen überschwingt.
      y: Math.min(feld.y + stern.y * flaeche, schnitt - stern.durchmesser * massstab * REICHT),
      durchmesser: stern.durchmesser * massstab,
      platzt: stern.platzt,
      // Das erste platzt schon nach 0,5 s und steigt deshalb kürzer. Sonst stünde es an der Naht der Schleife im Bild.
      steigt: Math.min(STEIGT, stern.platzt),
      richtung: i % 2 ? 1 : -1,
      akzent: stern.akzent,
      hinten: 1,
    }));
    // Von vorn nach hinten: Wer ein Sternchen vor sich berührt, ist eine Stufe blasser als dieses.
    for (let i = lagen.length - 2; i >= 0; i--) {
      for (const vorn of lagen.slice(i + 1)) {
        const abstand = Math.hypot(vorn.x - lagen[i].x, vorn.y - lagen[i].y);
        if (abstand < (vorn.durchmesser + lagen[i].durchmesser) / 2) lagen[i].hinten = Math.min(lagen[i].hinten, HINTEN * vorn.hinten);
      }
    }

    return {
      zeichne: (ctx, a) => {
        const t = a.t % PERIODE;
        const { schrift, akzent } = a.farben;
        const einfarbig = akzent === schrift;
        const rest = 1 - weich((t - SCHRUMPFT_AB) / (PERIODE - SCHRUMPFT_AB));

        ctx.save();
        // Beschnitten statt mit einer Fläche in Grundfarbe verdeckt, die auch den Schnee verschluckte.
        ctx.beginPath();
        ctx.rect(0, 0, breite, schnitt);
        ctx.clip();
        for (const stern of lagen) {
          const seit = t - stern.platzt;
          const weg = Math.min(1, 1 + seit / stern.steigt);
          if (weg <= 0) continue;
          ctx.fillStyle = stern.akzent ? akzent : schrift;
          // Der Punkt beginnt im Feld und blendet ein. Unter der Fußkante darf nichts stehen, auch nichts Kommendes.
          ctx.globalAlpha = weich(weg * 3) * (einfarbig ? stern.hinten : 1);
          if (seit < 0) {
            const start = schnitt - punkt / 2;
            zeichneSternchen(ctx, stern.umriss, stern.x, start + (stern.y - start) * ausrollen(weg), punkt, (weg - 1) * PUNKT.drehung);
          } else {
            const durchmesser = (punkt + (stern.durchmesser - punkt) * springen(seit / SPRINGT)) * rest;
            zeichneSternchen(ctx, stern.umriss, stern.x, stern.y, durchmesser, stern.richtung * seit * DREHT);
          }
        }
        ctx.restore();

        ctx.globalAlpha = 1;
        ctx.fillStyle = schrift;
        for (const { zeile, y } of gruss.zeilen) zeichneSatz(ctx, zeile, feld.x, y);
        zeichneSternchen(ctx, zeichen, gruss.zeichen.x, gruss.zeichen.y, gruss.zeichen.durchmesser);
      },
    };
  },
};
