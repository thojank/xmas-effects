// Linienstich (Baustein `linien`): Waagerechte Linien wie auf einem Geldschein. Alle laufen in derselben Welle über das
// Bild, und nur wo sie dicker werden, steht das Alter. Die Zahl steht still, die Linien ziehen durch sie hindurch.
//
// `baue` liest die Zahl einmal in ein Raster und zeichnet sie weich. Je Bild wird dort nur nachgesehen, wie dick eine
// Linie an einer Stelle ist.

import { schriftZu } from '@/lib/schriften';
import type { Umriss } from '../umriss';
import { formAuf, setzeKasten, zeichneZeichen, type Zeile } from './satz';
import { phase, type Ctx, type Effekt } from './vertrag';

const PERIODE = 8;
/** So viele Linien sind es, quer auf dem Telefon weniger: Enger als `eng` px sähe die Zahl gefüllt aus statt gestochen. */
const LINIEN = { anzahl: 62, eng: 7 };
/** Höhe des Bildes bis zur Fußkante in der Vorlage. Alle Maße in px gelten für sie und wachsen mit. */
const VORLAGE = 706;
/** Freier Rand der Zahl und Abstand zwischen untereinander stehenden Ziffern, in px der Vorlage. */
const FREI = { oben: 28, unten: 36, seite: 24, zwischen: 24 };
/** Eine Linie außerhalb der Zahl, halbe Dicke in px der Vorlage. */
const HAARLINIE = 0.45;
/**
 * Halbe Dicke in der Zahl als Anteil des Abstands zur nächsten Linie. Sie atmet zwischen `ruhig` und beidem zusammen.
 * Etwas weniger als in der Vorlage: Auch wo sie am dicksten sind, bleibt zwischen zwei Linien ein Spalt.
 */
const DICK = { ruhig: 0.42 * 0.72, atmet: 0.42 * 0.28 };
/** So weit hebt sich eine Linie in der Zahl an, in px der Vorlage. Das gibt den Kanten den Zug eines Stichs. */
const HEBT = 3;
/** Die Welle: Ausschlag in px, Winkel je px in der Breite und Versatz von Linie zu Linie. */
const WELLE = { hoch: 9, laenge: 0.016, versatz: 0.09 };
/** Weite des Rasters in px der Vorlage und wie oft es weichgezeichnet wird. Zugleich der Abstand der Punkte auf einer Linie. */
const RASTER = 3;
const WEICH = 2;
/**
 * Schriften mit hohem Strichkontrast. Ihre Haarstriche sind dünner als der Abstand zweier Linien und fielen dazwischen
 * durch: Aus der 0 würden zwei Bögen, und die 3 in Fraunces, oben flach, läse sich als 5. Wie bei einem Schnitt für kleine
 * Größen stehen die Ziffern deshalb leichter da und sind ringsum gleich viel dicker, um `dicker` px der Vorlage.
 */
const KONTRAST = { staerke: 0.5, dicker: 11 };
/** Außerhalb der Zahl genügt jede vierte Spalte: Die Welle ist so flach, dass man die geraden Stücke nicht sieht. */
const GROB = 4;

type Gesetzt = { zeile: Zeile; x: number; y: number };

/** Hochkant jede Ziffer in ihrem eigenen Kasten untereinander, quer die Zahl in einer Zeile. `dicker` ist der Zuschlag in px. */
function setzeZahl(u: Umriss, zahl: string, breite: number, hoehe: number, m: number, dicker: number): Gesetzt[] {
  const teile = breite > hoehe ? [zahl] : [...zahl];
  const w = breite - 2 * FREI.seite * m - dicker;
  const schritt = (hoehe - (FREI.oben + FREI.unten - FREI.zwischen) * m) / teile.length;
  const h = schritt - FREI.zwischen * m;
  const staerke = dicker ? KONTRAST.staerke : 1;
  return teile.map((teil, i) => {
    const zeile = setzeKasten(u, teil, w, h - dicker, { staerke });
    return { zeile, x: (breite - zeile.w) / 2, y: FREI.oben * m + i * schritt + (h - zeile.h) / 2 };
  });
}

type Raster = { spalten: number; zeilen: number; q: number; deckt: Float32Array };

/** Wie sehr jeder Punkt des Rasters in der Zahl liegt, 0 bis 1, mit weichen Kanten. `dicker` ist der Zuschlag in px. */
function rastere(gesetzt: readonly Gesetzt[], breite: number, hoehe: number, q: number, dicker: number): Raster {
  const spalten = Math.ceil(breite / q) + 1;
  const zeilen = Math.ceil(hoehe / q) + 1;
  const cv = document.createElement('canvas');
  cv.width = spalten;
  cv.height = zeilen;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Keine Zeichenfläche');
  // Um einen halben Punkt versetzt: Der Rasterpunkt 0 liegt damit genau auf der Bildkante.
  ctx.setTransform(1 / q, 0, 0, 1 / q, 0.5, 0.5);
  ctx.lineWidth = dicker;
  ctx.lineJoin = 'round';
  for (const { zeile, x, y } of gesetzt) fuelleZiffern(ctx, zeile, x, y, dicker > 0);
  const { data } = ctx.getImageData(0, 0, spalten, zeilen);
  let deckt = Float32Array.from({ length: spalten * zeilen }, (_, i) => data[i * 4 + 3] / 255);
  for (let runde = 0; runde < WEICH; runde++) {
    const vorher = deckt;
    deckt = vorher.map((wert, i) => (2 * wert + (vorher[i - 1] ?? 0) + (vorher[i + 1] ?? 0) + (vorher[i - spalten] ?? 0) + (vorher[i + spalten] ?? 0)) / 6);
  }
  return { spalten, zeilen, q, deckt };
}

/** Jede Ziffer einzeln: In Fraunces und Cinzel laufen manche andersherum, gemeinsam gefüllt entstünden Löcher, wo sie sich berühren. */
function fuelleZiffern(ctx: Ctx, zeile: Zeile, x: number, y: number, dicker: boolean): void {
  zeile.plaetze.forEach(({ mitte }, i) => {
    const form = formAuf(zeile, i);
    ctx.beginPath();
    zeichneZeichen(ctx, form, zeile.s, x + mitte - (form.b / 2) * zeile.s, y + zeile.grund);
    ctx.fill();
    if (dicker) ctx.stroke();
  });
}

export const linien: Effekt = {
  periode: PERIODE,
  standbild: 2,
  ruhe: { von: 0, bis: PERIODE },
  baue: ({ feld, umriss, alter }) => {
    const breite = feld.w + 2 * feld.x;
    const hoehe = feld.y + feld.h;
    const anzahl = Math.max(1, Math.min(LINIEN.anzahl, Math.floor(hoehe / LINIEN.eng)));
    const abstand = hoehe / anzahl;
    /** Maßstab der Linien gegenüber der Vorlage. */
    const m = abstand / (VORLAGE / LINIEN.anzahl);
    const dicker = schriftZu(umriss.schrift).kontrast ? KONTRAST.dicker * m : 0;
    const gesetzt = setzeZahl(umriss, String(alter?.alter ?? 1), breite, hoehe, hoehe / VORLAGE, dicker);
    const { spalten, zeilen, q, deckt } = rastere(gesetzt, breite, hoehe, RASTER * m, dicker);

    /** Deckung in Spalte `i` auf der Höhe `y` px. */
    const lies = (i: number, y: number) => {
      const zeile = Math.max(0, Math.min(zeilen - 1.001, y / q));
      const o = Math.floor(zeile) * spalten + i;
      return deckt[o] + (deckt[o + spalten] - deckt[o]) * (zeile % 1);
    };
    // Einmal angelegt und je Linie überschrieben: die Punkte der Unterkante, die auf dem Rückweg gebraucht werden.
    const orte = new Float32Array(spalten);
    const unten = new Float32Array(spalten);

    return {
      zeichne(ctx, a) {
        const w = phase(a.t, PERIODE);
        const dick = (DICK.ruhig + DICK.atmet * (0.62 + 0.38 * Math.sin(w)));
        ctx.fillStyle = a.farben.schrift;
        for (let linie = 0; linie < anzahl; linie++) {
          const y0 = (linie + 0.5) * abstand;
          let punkte = 0;
          ctx.beginPath();
          for (let i = 0; i < spalten; i++) {
            const winkel = (i * q * WELLE.laenge) / m + linie * WELLE.versatz + w;
            const y = y0 + Math.sin(winkel) * WELLE.hoch * m;
            const drin = lies(i, y);
            if (drin === 0 && i % GROB && i < spalten - 1) continue;
            // Die Welle rückt die Linien mal enger, mal weiter. Mit fester Dicke liefen sie an den engen Stellen zusammen.
            const platz = abstand + Math.cos(winkel) * WELLE.versatz * WELLE.hoch * m;
            const halb = HAARLINIE * m + drin * dick * platz;
            const mitte = y - drin * HEBT * m;
            orte[punkte] = i * q;
            unten[punkte++] = mitte + halb;
            ctx.lineTo(i * q, mitte - halb);
          }
          while (punkte--) ctx.lineTo(orte[punkte], unten[punkte]);
          ctx.fill();
        }
      },
    };
  },
};
