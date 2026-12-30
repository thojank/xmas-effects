// Funkenflug (Baustein `funken`): Der Himmel ist ein Raster aus Sternchen. Vier Explosionen laufen als Ringe darüber,
// und wo ein Ring vorbeigezogen ist, werden die Sternchen im Namen groß. Mit jeder Explosion steht er deutlicher da.
//
// Laufzeit
// - Ein Bild besteht aus rund 7000 Sternchen, bei sehr langen Wörtern auf dem Handy aus bis zu 27000. Einzeln gestempelt
//   wäre das zu langsam. Gestempelt wird deshalb nur, was sich gerade ändert: der Streifen um den Ring. Davor und dahinter
//   steht das Raster still und kommt fertig von einem Blatt.
// - Dafür muss ein Ring das Feld verlassen haben, bevor der nächste beginnt. Darauf sind die Zeiten in `EXPLOSIONEN`
//   abgestimmt.
// - Jede Größe hat einen eigenen Stempel und wird 1:1 gesetzt, nie skaliert. So bleibt jedes Sternchen unverzerrt.
//
// Zustand: nur Vorgerendertes in der Schriftfarbe, also Stempel und Blätter. Neue Farben ergeben kein neues Plakat, darum
// entsteht beides in `zeichne` neu, sobald die Farbe wechselt. Das Bild hängt trotzdem allein von `a.t` und `a.farben` ab.

import { schriftZu } from '@/lib/schriften';
import { versalien } from '../umriss';
import { satzpfad, setzeBlock } from './satz';
import { STERNCHEN, zeichneSternchen } from './sternchen';
import { PERIODE, namenszeilen, weich, type Ctx, type Effekt, type Vorgabe } from './vertrag';

/** Abstand der Sternchen in px und wie viele es höchstens sind. Auf großen Bildschirmen wird das Raster gröber. */
const ABSTAND = 6;
const HOECHSTENS = 7500;
/**
 * Bleiben je Buchstabe der längsten Zeile weniger als `ab` Sternchen, ist sie nicht mehr zu lesen. Dann wird das Raster
 * feiner, bis es mindestens `bis` sind, und darf mehr als `HOECHSTENS` haben. Unter `kleinster` px sind Sternchen nur noch
 * Punkte. Der Abstand ist dann immer ganz: Bei halben px läge ihre Mitte zwischen zwei Gerätepixeln, und das Kleine verschwömme.
 */
const FEINER = { ab: 5, bis: 6, kleinster: 3 };
/** Gerätepixel je px, wie höchstens in `richteLeinwand`. */
const DICHTE = 2;

/**
 * Durchmesser eines Sternchens als Anteil des Abstands: im Himmel, im Namen und im Ring zusätzlich. Himmel und Name sind
 * etwas größer als in der Vorlage, weil dort grob verkleinerte Stempel voller wirken als diese sauber gemalten.
 */
const HIMMEL = 0.28;
const NAME = 1.42;
const RING = 1.44;
/** Um so viel größer als der Himmel muss ein Sternchen sein, damit es eigens gestempelt wird. */
const SICHTBAR = 1.08;
/** Stufe zwischen zwei Stempeln, in Gerätepixeln Durchmesser. */
const STUFE = 0.5;

/** Ort als Anteil des Rasters, Beginn in Sekunden. */
const EXPLOSIONEN = [
  { x: 0.28, y: 0.25, ab: 0.3 },
  { x: 0.75, y: 0.45, ab: 1.2 },
  { x: 0.35, y: 0.75, ab: 2.1 },
  { x: 0.6, y: 0.2, ab: 3 },
];
/** Bis ein Ring so weit ist wie die Diagonale des Rasters, und bis er erloschen ist. */
const LAEUFT = 1.5;
const GLUEHT = 1.7;
/** Breite des Rings, halber Streifen, in dem er zu sehen ist, und Weg, auf dem der Name dahinter wächst. In Sternchen. */
const RINGBREITE = 6;
const STREIFEN = 13;
const WAECHST = 8;
const STRAHLEN = 14;
/** Diesen Anteil dessen, was vom Namen noch fehlt, schreibt jede Explosion. */
const SCHREIBT = 0.62;
const ERLISCHT_AB = 8;

/** Der Name im Raster: Anteil der Höhe und Abstand der Zeilen in px. */
const SATZ = { hoehe: 0.86, luft: 26 };
/** Stärken, unter denen gewählt wird. */
const STAERKEN = [0.72, 0.6, 0.48, 0.36, 0.24];
/**
 * So viel ihrer Fläche dürfen die Zeilen füllen, je nach Platz für einen Buchstaben in Sternchen. In einem langen Namen
 * bleiben je Buchstabe keine sechs, dort liefen fette Striche zu einer Fläche zusammen. Kurze Namen stehen immer fett.
 */
const DICHTGRENZE = { eng: 0.52, weit: 1, engBis: 6, weitAb: 12 };
/** Um so viele Sternchen dicker liest das Raster Schriften mit hohem Strichkontrast. Ihre Haarstriche fielen sonst durch. */
const HAARSTRICH = 0.6;
/** Je Sternchen so viele Messpunkte im Quadrat. */
const FEINHEIT = 6;

const begrenzt = (x: number) => Math.max(0, Math.min(1, x));
/** Schnell los, sanft ankommen. */
const ausrollen = (x: number) => 1 - (1 - begrenzt(x)) ** 3;
/** Wie weit der Name nach so vielen Explosionen geschrieben ist. */
const geschrieben = (explosionen: number) => 1 - (1 - SCHREIBT) ** explosionen;
/** Durchmesser eines Sternchens, das zum Anteil `name` im Namen liegt. `himmel` ist sein Durchmesser ohne ihn. */
const mische = (himmel: number, name: number) => himmel + (NAME - himmel) * name;

function leinwand(breite: number, hoehe: number, lesen = false): Ctx {
  const cv = document.createElement('canvas');
  cv.width = breite;
  cv.height = hoehe;
  const ctx = cv.getContext('2d', { willReadFrequently: lesen });
  if (!ctx) throw new Error('Keine Zeichenfläche');
  return ctx;
}

type Raster = { spalten: number; zeilen: number; q: number; x: number; y: number };

const textzeilen = ({ umriss, name, sprache }: Vorgabe) => namenszeilen(name).map((zeile) => versalien(umriss, zeile, sprache));
const laengste = (texte: readonly string[]) => Math.max(...texte.map((text) => text.length));

function legeRaster({ feld }: Vorgabe, texte: readonly string[]): Raster {
  // In halben px: Dann liegt jedes Sternchen auf ganzen Gerätepixeln.
  let q = Math.max(ABSTAND, Math.ceil(Math.sqrt((feld.w * feld.h) / HOECHSTENS) * DICHTE) / DICHTE);
  const breite = feld.w / laengste(texte);
  if (breite / q < FEINER.ab) q = Math.max(FEINER.kleinster, Math.floor(breite / FEINER.bis));
  const spalten = Math.max(1, Math.floor(feld.w / q));
  // Im Ring ragt ein Sternchen aus seinem Kästchen, unten braucht es dafür Platz über der Fußkante.
  const zeilen = Math.max(1, Math.floor(feld.h / q - (HIMMEL + RING - 1) / 2));
  return { spalten, zeilen, q, x: Math.round(feld.x + (feld.w - spalten * q) / 2), y: Math.round(feld.y) };
}

/** Je Sternchen, zu welchem Anteil es im Namen liegt, 0 bis 1. */
function liesNamen({ feld, umriss }: Vorgabe, texte: readonly string[], { spalten, zeilen, q }: Raster): Float32Array {
  const dicker = schriftZu(umriss.schrift).kontrast ? HAARSTRICH * q : 0;
  const breite = spalten * FEINHEIT;
  const hoehe = zeilen * FEINHEIT;
  const ctx = leinwand(breite, hoehe, true);
  ctx.scale(FEINHEIT / q, FEINHEIT / q);
  ctx.lineWidth = dicker;
  ctx.lineJoin = 'round';

  const lies = (staerke: number) => {
    const block = setzeBlock(umriss, texte, spalten * q - dicker, feld.h * SATZ.hoehe, { luft: SATZ.luft, staerke });
    ctx.clearRect(0, 0, spalten * q, zeilen * q);
    ctx.beginPath();
    for (const { zeile, y } of block.zeilen) satzpfad(ctx, zeile, (spalten * q - zeile.w) / 2, (zeilen * q - block.h) / 2 + y);
    ctx.fill();
    if (dicker) ctx.stroke();
    const { data } = ctx.getImageData(0, 0, breite, hoehe);
    const anteile = new Float32Array(spalten * zeilen);
    let summe = 0;
    for (let i = 3, punkt = 0; i < data.length; i += 4, punkt++) {
      if (!data[i]) continue;
      const deckung = data[i] / (255 * FEINHEIT * FEINHEIT);
      anteile[Math.floor(punkt / breite / FEINHEIT) * spalten + Math.floor((punkt % breite) / FEINHEIT)] += deckung;
      summe += deckung;
    }
    const flaeche = block.zeilen.reduce((bisher, { zeile }) => bisher + zeile.w * zeile.h, 0) / (q * q);
    return { anteile, dichte: summe / flaeche };
  };

  const platz = spalten / laengste(texte);
  const { eng, weit, engBis, weitAb } = DICHTGRENZE;
  const grenze = eng + (weit - eng) * begrenzt((platz - engBis) / (weitAb - engBis));
  let gelesen = lies(STAERKEN[0]);
  for (let i = 1; i < STAERKEN.length && gelesen.dichte > grenze; i++) gelesen = lies(STAERKEN[i]);
  return gelesen.anteile;
}

type Stempel = {
  /** Malt alle Stempel in dieser Farbe neu. */
  faerbe: (farbe: string) => void;
  /** Setzt ein Sternchen um `x/y`. */
  setze: (ziel: Ctx, x: number, y: number, durchmesser: number) => void;
};

/** Alle Größen nebeneinander auf einer Leinwand, jede in einem Kästchen mit gerader Kante: So liegt die Mitte auf einem ganzen Pixel. */
function baueStempel(groesster: number): Stempel {
  const umriss = new Path2D(STERNCHEN.playfair);
  const kanten: number[] = [];
  const stellen: number[] = [];
  let breite = 0;
  for (let n = 0; n <= Math.ceil((groesster * DICHTE) / STUFE); n++) {
    kanten.push(2 * Math.ceil((n * STUFE) / 2) + 2);
    stellen.push(breite);
    breite += kanten[n];
  }
  const letzter = kanten.length - 1;
  const ctx = leinwand(breite, kanten[letzter]);
  return {
    faerbe: (farbe) => {
      ctx.clearRect(0, 0, breite, kanten[letzter]);
      ctx.fillStyle = farbe;
      for (let n = 1; n <= letzter; n++) zeichneSternchen(ctx, umriss, stellen[n] + kanten[n] / 2, kanten[n] / 2, n * STUFE);
    },
    setze: (ziel, x, y, durchmesser) => {
      const n = Math.min(letzter, Math.round((durchmesser * DICHTE) / STUFE));
      const kante = kanten[n];
      const w = kante / DICHTE;
      ziel.drawImage(ctx.canvas, stellen[n], 0, kante, kante, x - w / 2, y - w / 2, w, w);
    },
  };
}

export const funken: Effekt = {
  periode: PERIODE,
  standbild: 5.6,
  ruhe: { von: 4.8, bis: 8 },
  baue: (v) => {
    const texte = textzeilen(v);
    const raster = legeRaster(v, texte);
    const { spalten, zeilen, q } = raster;
    const anteile = liesNamen(v, texte, raster);
    const stempel = baueStempel((HIMMEL + RING) * q);
    const diagonale = Math.hypot(spalten, zeilen);
    /** Radius, ab dem auch die fernste Ecke hinter dem Ring liegt. */
    const reicht = EXPLOSIONEN.map(({ x, y }) => STREIFEN + Math.hypot(Math.max(x, 1 - x) * spalten, Math.max(y, 1 - y) * zeilen));
    let farbe = '';

    // Der Himmel ist überall gleich, ein Kästchen als Muster genügt.
    const kaestchen = leinwand(q * DICHTE, q * DICHTE);
    kaestchen.scale(DICHTE, DICHTE);
    /**
     * Drei Blätter: zwei für die Stände vor und hinter dem Ring, die immer aufeinanderfolgen, und eines für den leeren
     * Himmel darunter. Ringsum ist ein Kästchen Rand.
     */
    const blaetter = [0, 1, 2].map(() => ({ ctx: leinwand((spalten + 2) * q * DICHTE, (zeilen + 2) * q * DICHTE), stand: -1 }));

    /** Stempelt den Namen, soweit er geschrieben ist. `x/y` ist die Ecke des Rasters. */
    const stempleNamen = (ctx: Ctx, x: number, y: number, anteil: number) => {
      for (let i = 0; i < anteile.length; i++) {
        const durchmesser = mische(HIMMEL, anteile[i] * anteil);
        if (durchmesser < HIMMEL * SICHTBAR) continue;
        stempel.setze(ctx, x + ((i % spalten) + 0.5) * q, y + (Math.floor(i / spalten) + 0.5) * q, durchmesser * q);
      }
    };

    /** Das ruhende Raster nach so vielen Explosionen. */
    const blattNach = (explosionen: number): HTMLCanvasElement => {
      const blatt = blaetter[explosionen ? explosionen % 2 : 2];
      const { ctx } = blatt;
      if (blatt.stand !== explosionen) {
        blatt.stand = explosionen;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.fillStyle = ctx.createPattern(kaestchen.canvas, 'repeat') ?? farbe;
        ctx.fillRect(q * DICHTE, q * DICHTE, spalten * q * DICHTE, zeilen * q * DICHTE);
        ctx.scale(DICHTE, DICHTE);
        if (explosionen) stempleNamen(ctx, q, q, geschrieben(explosionen));
      }
      return ctx.canvas;
    };

    /** Legt einen Ausschnitt eines Blattes an seine Stelle. Die Kästchen zählen mit dem Rand, also ab 0 bis `spalten + 2`. */
    const lege = (ctx: Ctx, blatt: HTMLCanvasElement, von: number, bis: number, oben: number, unten: number) => {
      const [w, h] = [(bis - von) * q, (unten - oben) * q];
      if (w <= 0 || h <= 0) return;
      ctx.drawImage(blatt, von * q * DICHTE, oben * q * DICHTE, w * DICHTE, h * DICHTE, raster.x + (von - 1) * q, raster.y + (oben - 1) * q, w, h);
    };
    const legeGanz = (ctx: Ctx, blatt: HTMLCanvasElement) => lege(ctx, blatt, 0, spalten + 2, 0, zeilen + 2);

    const zeichneRing = (ctx: Ctx, nummer: number, seit: number, radius: number) => {
      const himmelblatt = blattNach(0);
      const vorher = blattNach(nummer);
      const innen = radius - STREIFEN;
      const nachher = innen > 0 ? blattNach(nummer + 1) : vorher;
      const mx = EXPLOSIONEN[nummer].x * spalten;
      const my = EXPLOSIONEN[nummer].y * zeilen;
      const glut = RING * (1 - begrenzt(seit / GLUEHT));
      const fehlt = 1 - geschrieben(nummer);
      /** Spalten einer Zeile, die näher als `r` an der Mitte liegen, als Anfang und Ende. */
      const spanne = (dy: number, r: number): [number, number] => {
        const halb = r > Math.abs(dy) ? Math.sqrt(r * r - dy * dy) : 0;
        const von = Math.max(0, Math.min(spalten, Math.ceil(mx - halb)));
        return [von, Math.max(von, Math.min(spalten, Math.ceil(mx + halb)))];
      };

      // Erst alle Blätter, dann die Stempel. Sonst schnitte das Blatt der nächsten Zeile sie unten ab.
      lege(ctx, vorher, 0, spalten + 2, 0, 1);
      lege(ctx, vorher, 0, spalten + 2, zeilen + 1, zeilen + 2);
      for (let j = 0; j < zeilen; j++) {
        const [aussenVon, aussenBis] = spanne(j - my, radius + STREIFEN);
        if (aussenVon === aussenBis) {
          lege(ctx, vorher, 0, spalten + 2, j + 1, j + 2);
          continue;
        }
        // Im Streifen liegt nur Himmel. Mit dem Namen darunter wären seine weichen Kanten doppelt gemalt, und der Streifen
        // stünde als helles Band darin.
        const [von, bis] = spanne(j - my, innen);
        lege(ctx, vorher, 0, aussenVon + 1, j + 1, j + 2);
        lege(ctx, himmelblatt, aussenVon + 1, von + 1, j + 1, j + 2);
        lege(ctx, nachher, von + 1, bis + 1, j + 1, j + 2);
        lege(ctx, himmelblatt, bis + 1, aussenBis + 1, j + 1, j + 2);
        lege(ctx, vorher, aussenBis + 1, spalten + 2, j + 1, j + 2);
      }
      for (let j = 0; j < zeilen; j++) {
        const dy = j - my;
        const [aussenVon, aussenBis] = spanne(dy, radius + STREIFEN);
        const [von, bis] = spanne(dy, innen);
        for (let i = aussenVon; i < aussenBis; i++) {
          if (i === von) i = bis;
          if (i >= aussenBis) break;
          const dx = i - mx;
          const abstand = Math.hypot(dx, dy);
          const strahl = 0.55 + 0.45 * Math.cos(Math.atan2(dy, dx) * STRAHLEN);
          const himmel = HIMMEL + glut * strahl * Math.exp(-(((abstand - radius) / RINGBREITE) ** 2));
          const anteil = 1 - fehlt * (1 - SCHREIBT * begrenzt((radius - abstand) / WAECHST));
          const durchmesser = mische(himmel, anteile[j * spalten + i] * anteil);
          if (durchmesser < HIMMEL * SICHTBAR) continue;
          stempel.setze(ctx, raster.x + (i + 0.5) * q, raster.y + (j + 0.5) * q, durchmesser * q);
        }
      }
    };

    return {
      zeichne: (ctx, a) => {
        if (a.farben.schrift !== farbe) {
          farbe = a.farben.schrift;
          stempel.faerbe(farbe);
          kaestchen.clearRect(0, 0, q, q);
          stempel.setze(kaestchen, q / 2, q / 2, HIMMEL * q);
          for (const blatt of blaetter) blatt.stand = -1;
        }
        const t = a.t % PERIODE;
        const nummer = EXPLOSIONEN.findLastIndex(({ ab }) => t > ab);
        const seit = nummer < 0 ? 0 : t - EXPLOSIONEN[nummer].ab;
        const radius = diagonale * ausrollen(seit / LAEUFT);
        if (t > ERLISCHT_AB) {
          legeGanz(ctx, blattNach(0));
          stempleNamen(ctx, raster.x, raster.y, geschrieben(EXPLOSIONEN.length) * (1 - weich((t - ERLISCHT_AB) / (PERIODE - ERLISCHT_AB))));
        } else if (nummer >= 0 && radius < reicht[nummer]) {
          zeichneRing(ctx, nummer, seit, radius);
        } else {
          legeGanz(ctx, blattNach(nummer + 1));
          // Das nächste Blatt schon jetzt, solange alles steht. Im ersten Bild der Explosion würde es im feinen Raster rucken.
          if (nummer + 1 < EXPLOSIONEN.length) blattNach(nummer + 2);
        }
      },
    };
  },
};
