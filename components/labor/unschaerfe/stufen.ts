// Weg `stufen`: Jede Fläche wird in `baue` einmal in sechs Unschärfestufen gerechnet (Kastenfilter über die
// Bildpunkte, ohne `ctx.filter`). Je Bild werden nur zwei benachbarte Stufen kopiert und überblendet.
// Weiche Stufen liegen verkleinert vor: Ein weiches Bild braucht keine volle Auflösung, das spart Speicher und Füllzeit.
//
// Was hier teuer ist, ist der Bau, nicht das Bild: Sechs Stufen je Fläche kosten bei acht Zeilen in voller
// Kartengröße rund 100 ms. Wer ein Werk baut, muss deshalb dafür sorgen, dass es nur bei neuen Eingaben geschieht
// (siehe `Laborbild`). Je Bild wird gemischt, wo sich Radius oder Farbe geändert haben, sonst nur kopiert.

import type { Ctx } from '../../effekte/vertrag';
import { alsBild, leseFeld, luftFuer, maleMaske, verkleinere, zeichneWeich, type Feld } from './masken';
import {
  STANDARD_SCHWELLE, farbanteile, fliessen, schwelleFuer,
  type Flaeche, type Lage, type Male, type Schmelze, type Schmelzlage, type Umgebung, type Wegbau, type Weichwerk,
} from './vertrag';

const STUFEN = 6;
/** Stufen der Schmelze. Sie liegen alle in einer Auflösung vor, damit je Bild eine einzige Schleife reicht. */
const SCHMELZSTUFEN = 5;
/** Höchste Dichte des Feldes, in dem geschmolzen wird. Darüber kostete die Schleife je Bild zu viel. */
const SCHMELZDICHTE = 1;
/** Stärkste Verkleinerung einer weichen Stufe. */
const KLEINSTE = 8;

/** Radius der Stufe `i`: dicht bei scharf, weit bei weich, weil das Auge kleine Unschärfen genauer unterscheidet. */
const stufenradius = (i: number, anzahl: number, groesster: number) => groesster * (i / (anzahl - 1)) ** 2;

/** Zwischen welchen Stufen ein Radius liegt und wie weit. */
function ordne(radien: readonly number[], radius: number): { unten: number; anteil: number } {
  let unten = 0;
  while (unten < radien.length - 2 && radius >= radien[unten + 1]) unten++;
  const spanne = radien[unten + 1] - radien[unten];
  return { unten, anteil: spanne > 0 ? Math.min(1, Math.max(0, (radius - radien[unten]) / spanne)) : 0 };
}

type Stufe = { bild: HTMLCanvasElement; faktor: number };

/** Die fertige Mischung einer Stufe mit der nächsten, gefärbt. `anteil` und `farbe` sagen, was gerade darin steht. */
type Mischung = { bild: HTMLCanvasElement; stift: Ctx | null; anteil: number; farbe: string };

function baueFlaeche(breite: number, hoehe: number, male: Male, groesster: number, dichte: number, stift: () => Ctx | null): Flaeche {
  const luft = luftFuer(groesster);
  const scharf = maleMaske(breite, hoehe, luft, dichte, male);
  const radien = Array.from({ length: STUFEN }, (_, i) => stufenradius(i, STUFEN, groesster));
  const baueStufen = (): Stufe[] => {
    // Das gelesene Feld lebt nur hier: Nach dem Bau bleiben allein die Bilder der Stufen im Speicher.
    const feld = leseFeld(scharf);
    return radien.map((radius, i) => {
      if (i === 0) return { bild: scharf, faktor: 1 };
      const sigma = radius * dichte;
      const faktor = Math.min(KLEINSTE, 2 ** Math.max(0, Math.floor(Math.log2(sigma / 2))));
      return { bild: alsBild(zeichneWeich(verkleinere(feld, faktor), sigma / faktor)), faktor };
    });
  };
  const stufen = baueStufen();
  // Je Stufe eine eigene Mischfläche in deren Auflösung: Weiche Stufen sind klein, ihr Mischen kostet dann fast
  // nichts. Und was darin steht, bleibt gültig, solange Radius und Farbe gleich bleiben: Eine Zeile, die steht,
  // wird je Bild nur noch kopiert. Eine geteilte Fläche würde in einem Bild mehrfach überschrieben, das bremst Safari.
  const mischungen: Mischung[] = stufen.slice(0, -1).map(({ bild: vorlage }) => {
    const bild = document.createElement('canvas');
    bild.width = vorlage.width + 2;
    bild.height = vorlage.height + 2;
    return { bild, stift: bild.getContext('2d'), anteil: -1, farbe: '' };
  });

  const zeige = (lage: Lage) => {
    const ctx = stift();
    if (!ctx) return;
    const sx = lage.massstab ?? 1;
    const sy = lage.massstabY ?? sx;
    const alpha = lage.alpha ?? 1;
    if (alpha <= 0 || sx <= 0 || sy <= 0) return;
    const { unten, anteil } = ordne(radien, Math.min(groesster, (lage.radius ?? 0) / Math.sqrt(sx * sy)));
    const a = stufen[unten];
    const b = stufen[unten + 1];
    const mischung = mischungen[unten];
    const mischstift = mischung.stift;
    if (!mischstift) return;
    const { width: w, height: h } = a.bild;
    if (mischung.anteil !== anteil || mischung.farbe !== lage.farbe) {
      // Beide Stufen addiert ergeben genau ihre Mischung. Übereinander gedeckt bliebe die schärfere zu lange stehen.
      // `copy` ersetzt die ganze Fläche, davor ist nichts zu leeren.
      mischstift.globalCompositeOperation = 'copy';
      mischstift.globalAlpha = 1 - anteil;
      mischstift.drawImage(a.bild, 0, 0);
      if (anteil > 0.003) {
        mischstift.globalCompositeOperation = 'lighter';
        mischstift.globalAlpha = anteil;
        mischstift.drawImage(b.bild, 0, 0, (b.bild.width * b.faktor) / a.faktor, (b.bild.height * b.faktor) / a.faktor);
      }
      mischstift.globalCompositeOperation = 'source-in';
      mischstift.globalAlpha = 1;
      mischstift.fillStyle = lage.farbe;
      mischstift.fillRect(0, 0, w, h);
      mischung.anteil = anteil;
      mischung.farbe = lage.farbe;
    }
    const bLog = (w * a.faktor) / dichte;
    const hLog = (h * a.faktor) / dichte;
    const vorher = ctx.globalAlpha;
    ctx.globalAlpha = vorher * Math.min(1, alpha);
    ctx.drawImage(mischung.bild, 0, 0, w, h, lage.x - (breite / 2 + luft) * sx, lage.y - (hoehe / 2 + luft) * sy, bLog * sx, hLog * sy);
    ctx.globalAlpha = vorher;
  };
  return { breite, hoehe, zeige };
}

function baueSchmelze(breite: number, hoehe: number, maleA: Male, maleB: Male, groesster: number, dichte: number, stift: () => Ctx | null): Schmelze {
  const luft = luftFuer(groesster);
  const fein = Math.min(dichte, SCHMELZDICHTE);
  const radien = Array.from({ length: SCHMELZSTUFEN }, (_, i) => stufenradius(i, SCHMELZSTUFEN, groesster));
  const felder = (male: Male): Feld[] => {
    const feld = leseFeld(maleMaske(breite, hoehe, luft, fein, male));
    return radien.map((radius) => zeichneWeich(feld, radius * fein));
  };
  const a = felder(maleA);
  const b = felder(maleB);
  // An den Enden steht die Form in voller Auflösung, damit der Ruhepunkt saubere Kanten hat.
  const scharf = [maleMaske(breite, hoehe, luft, dichte, maleA), maleMaske(breite, hoehe, luft, dichte, maleB)];
  const bild = document.createElement('canvas');
  bild.width = a[0].b;
  bild.height = a[0].h;
  const bildstift = bild.getContext('2d');
  const daten = bildstift?.createImageData(bild.width, bild.height) ?? null;
  const farbig = document.createElement('canvas');

  const zeige = (lage: Schmelzlage) => {
    const ctx = stift();
    const alpha = lage.alpha ?? 1;
    if (!ctx || !bildstift || !daten || alpha <= 0) return;
    const k = Math.min(1, Math.max(0, lage.k));
    const radius = Math.min(1, Math.max(0, lage.zaehigkeit)) * groesster * fliessen(k);
    const vorher = ctx.globalAlpha;
    ctx.globalAlpha = vorher * Math.min(1, alpha);
    const links = lage.x - breite / 2 - luft;
    const oben = lage.y - hoehe / 2 - luft;
    if (k <= 0 || k >= 1) {
      const maske = scharf[k <= 0 ? 0 : 1];
      const ziel = farbig.getContext('2d');
      if (ziel) {
        if (farbig.width !== maske.width) farbig.width = maske.width;
        if (farbig.height !== maske.height) farbig.height = maske.height;
        ziel.globalCompositeOperation = 'copy';
        ziel.drawImage(maske, 0, 0);
        ziel.globalCompositeOperation = 'source-in';
        ziel.fillStyle = lage.farbe;
        ziel.fillRect(0, 0, maske.width, maske.height);
        ctx.drawImage(farbig, links, oben, maske.width / dichte, maske.height / dichte);
      }
      ctx.globalAlpha = vorher;
      return;
    }
    const { unten, anteil } = ordne(radien, radius);
    const { mitte, halb } = schwelleFuer(radius * fein, lage.schwelle ?? STANDARD_SCHWELLE);
    const [a0, a1, b0, b1] = [a[unten].werte, a[unten + 1].werte, b[unten].werte, b[unten + 1].werte];
    const [rot, gruen, blau] = farbanteile(lage.farbe).map((anteilFarbe) => Math.round(255 * anteilFarbe));
    const ga0 = ((1 - anteil) * (1 - k)) / 255;
    const ga1 = (anteil * (1 - k)) / 255;
    const gb0 = ((1 - anteil) * k) / 255;
    const gb1 = (anteil * k) / 255;
    const steil = 255 / (2 * halb);
    const ab = 127.5 - mitte * steil;
    const ziel = daten.data;
    for (let i = 0, n = 0; i < a0.length; i++, n += 4) {
      const dicht = a0[i] * ga0 + a1[i] * ga1 + b0[i] * gb0 + b1[i] * gb1;
      ziel[n] = rot;
      ziel[n + 1] = gruen;
      ziel[n + 2] = blau;
      // Das Feld für Bildpunkte klemmt selbst auf 0 bis 255.
      ziel[n + 3] = dicht * steil + ab;
    }
    bildstift.putImageData(daten, 0, 0);
    ctx.drawImage(bild, links, oben, bild.width / fein, bild.height / fein);
    ctx.globalAlpha = vorher;
  };
  return { breite, hoehe, zeige };
}

/** Der Kern, den auch die Wege `filter` und `css` für das Schmelzen benutzen. */
export function baueStufenwerk({ dichte }: Umgebung): Weichwerk {
  let ctx: Ctx | null = null;
  const stift = () => ctx;
  return {
    weg: 'stufen',
    flaeche: (breite, hoehe, male, groesster) => baueFlaeche(breite, hoehe, male, Math.max(0.5, groesster), dichte, stift),
    schmelze: (breite, hoehe, maleA, maleB, groesster) => baueSchmelze(breite, hoehe, maleA, maleB, Math.max(0.5, groesster), dichte, stift),
    beginne: (neu) => {
      ctx = neu;
    },
    beende: () => {
      ctx = null;
    },
    // Flächen gehören dem Experiment. Mit ihm verschwinden sie, hier ist nichts festzuhalten.
    leere: () => undefined,
    raeume: () => {
      ctx = null;
    },
  };
}

export const stufen: Wegbau = { weg: 'stufen', verfuegbar: () => true, baue: baueStufenwerk };
