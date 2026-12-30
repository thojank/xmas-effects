// Jahresringe (Baustein `ringe`): Um das Alter liegt je Jahr ein Ring, und alle wandern langsam nach außen. Innen wächst
// ein neuer nach, während der äußerste schmaler wird und vergeht.
//
// Laufzeit
// - Naheliegend wäre, die Zahl von außen nach innen immer schmaler zu umranden. Bei 130 Jahren sind das 261 breite
//   Konturen, und die brauchen mindestens siebenmal so lang wie das langsamste andere Plakat.
// - Ein Ring ist aber nichts anderes als alle Stellen mit demselben Abstand zur Zahl. `baue` misst deshalb einmal für
//   jeden Pixel diesen Abstand. Je Bild wird nur noch nachgeschlagen, ob an einem Abstand gerade ein Ring liegt. Das
//   dauert bei jedem Alter und in jeder Schrift gleich lang.
//
// Schnee: Zwischen den Ringen bleibt das Blatt durchsichtig, es deckt nichts zu.
//
// Zustand: ein Blatt mit den Ringen, das neu entsteht, sobald sie weiterwandern oder die Farbe wechselt. Das Bild hängt
// trotzdem allein von `a.t` und `a.farben` ab.

import { kaestenVon, kantenVon, mischeZeichen, setzeText, type Form, type Umriss } from '../umriss';
import { breitenVon, zeichneZeichen } from './satz';
import { weich, type Ctx, type Effekt } from './vertrag';

const PERIODE = 8;
/** Mehr Ringe werden es nicht, auch wenn jemand älter ist. */
const HOECHSTENS = 130;
/** Kürzere Seite des Bildes in der Vorlage. Maße in px gelten für sie und wachsen mit. */
const VORLAGE = 390;
/** Kasten der Zahl als Anteil der Bildbreite und der kürzeren Seite. */
const ZAHL = 190 / VORLAGE;
/**
 * Abstand von Ring zu Ring in px. Zusammen sind die Ringe etwa `alle` breit, solange `schmal` und `breit` es zulassen.
 * `schmal` wächst und schrumpft nicht mit, enger flimmern die Ringe auf jedem Bildschirm.
 */
const RING = { schmal: 4.6, breit: 20, alle: 560 };
/** In so vielen Sekunden rücken die Ringe um eine halbe Ringbreite weiter. Erst stehen sie, ab `ab` bewegen sie sich. */
const SCHRITT = { dauer: 2, ab: 0.35 };

/** Gerätepixel je px, wie höchstens in `richteLeinwand`. */
const DICHTE = 2;
/**
 * So viele Pixel hat das Blatt höchstens. Das reicht bis zum großen Tablet, denn erst ein Blatt, das nicht mehr genau auf
 * die Leinwand passt und vergrößert werden muss, wird teuer.
 */
const HOECHSTENS_PIXEL = 5_500_000;
/** So viele Gitterpunkte bekommen einen genau gemessenen Abstand. Dazwischen ist er fast linear, da genügt der Mittelwert. */
const GITTERPUNKTE = 280_000;
/** Stufen je px, in denen der Abstand gespeichert ist. */
const FEINHEIT = 32;
/** Abstand der Punkte auf dem Umriss, in Gitterweiten. */
const PUNKTABSTAND = 0.25;

type Zeichen = { form: Form; x: number; y: number };
type Zahl = { zeichen: Zeichen[]; s: number };

/** Setzt die Zahl mittig in ihrer natürlichen Breite, wie in der Vorlage. Eine breitere Form ließe den Ringen weniger Platz. */
function setzeZahl(u: Umriss, text: string, mitteX: number, mitteY: number, breite: number, hoehe: number): Zahl {
  const stufen = breitenVon(u);
  const lage = stufen[stufen.length >> 1];
  const satz = setzeText(u, text);
  const { links, rechts, oben, unten } = kantenVon(satz, () => lage, () => 1);
  const s = Math.min(breite / (rechts - links), hoehe / (oben - unten));
  const anfang = mitteX - ((links + rechts) / 2) * s;
  const y = mitteY + ((oben + unten) / 2) * s;
  const kaesten = kaestenVon(satz, () => lage, () => 1);
  return {
    s,
    zeichen: satz.zeichen.map((zeichen, i) => {
      const form = mischeZeichen(zeichen, lage, 1);
      return { form, x: anfang + (kaesten[i].mitte - form.b / 2) * s, y };
    }),
  };
}

/** Punkte auf dem Umriss der Zahl, abwechselnd x und y, höchstens `abstand` px auseinander. */
function punkteAuf({ zeichen, s }: Zahl, abstand: number): Float32Array {
  const punkte: number[] = [];
  for (const { form: { p, k }, x, y } of zeichen) {
    let n = 0;
    let [startX, startY, vonX, vonY] = [0, 0, 0, 0];
    // Gerade, quadratische und kubische Kurve in einem: Die fehlenden Kontrollpunkte liegen auf den Enden.
    const kurve = (aX: number, aY: number, bX: number, bY: number, bisX: number, bisY: number) => {
      const laenge = Math.hypot(aX - vonX, aY - vonY) + Math.hypot(bX - aX, bY - aY) + Math.hypot(bisX - bX, bisY - bY);
      const teile = Math.max(1, Math.ceil(laenge / abstand));
      for (let i = 1; i <= teile; i++) {
        const t = i / teile;
        const [g0, g1, g2, g3] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
        punkte.push(g0 * vonX + g1 * aX + g2 * bX + g3 * bisX, g0 * vonY + g1 * aY + g2 * bY + g3 * bisY);
      }
      [vonX, vonY] = [bisX, bisY];
    };
    const px = (i: number) => x + k[n + i] * s;
    const py = (i: number) => y - k[n + i + 1] * s;
    for (const befehl of p) {
      if (befehl === 'M') {
        [startX, startY] = [vonX, vonY] = [px(0), py(0)];
        n += 2;
      } else if (befehl === 'L') {
        kurve(vonX, vonY, px(0), py(0), px(0), py(0));
        n += 2;
      } else if (befehl === 'Q') {
        const [mX, mY, bisX, bisY] = [px(0), py(0), px(2), py(2)];
        kurve(vonX + (2 * (mX - vonX)) / 3, vonY + (2 * (mY - vonY)) / 3, bisX + (2 * (mX - bisX)) / 3, bisY + (2 * (mY - bisY)) / 3, bisX, bisY);
        n += 4;
      } else if (befehl === 'C') {
        kurve(px(0), py(0), px(2), py(2), px(4), py(4));
        n += 6;
      } else {
        kurve(vonX, vonY, startX, startY, startX, startY);
      }
    }
  }
  return Float32Array.from(punkte);
}

/** Gitter über dem Bild mit `q` px Weite. */
type Gitter = { spalten: number; zeilen: number; q: number };

/**
 * Abstand jedes Gitterpunkts zum nächsten Punkt des Umrisses, in px. Jeder Gitterpunkt fragt seine Nachbarn, welcher
 * Punkt ihnen am nächsten liegt, einmal von oben nach unten und einmal zurück. So wird nie jeder mit jedem verglichen.
 */
function missAbstaende(punkte: Float32Array, { spalten, zeilen, q }: Gitter): Float32Array {
  const naechster = new Int32Array(spalten * zeilen).fill(-1);
  const quadrat = new Float32Array(spalten * zeilen).fill(Infinity);
  const pruefe = (ort: number, x: number, y: number, punkt: number) => {
    if (punkt < 0) return;
    const dx = punkte[punkt] - x * q;
    const dy = punkte[punkt + 1] - y * q;
    const d = dx * dx + dy * dy;
    if (d < quadrat[ort]) {
      quadrat[ort] = d;
      naechster[ort] = punkt;
    }
  };

  for (let punkt = 0; punkt < punkte.length; punkt += 2) {
    const links = Math.floor(punkte[punkt] / q);
    const oben = Math.floor(punkte[punkt + 1] / q);
    for (let y = Math.max(0, oben); y <= Math.min(zeilen - 1, oben + 1); y++) {
      for (let x = Math.max(0, links); x <= Math.min(spalten - 1, links + 1); x++) pruefe(y * spalten + x, x, y, punkt);
    }
  }
  const frageZeile = (y: number, nachbar: number) => {
    const zeile = y * spalten;
    const davor = nachbar * spalten;
    if (nachbar >= 0 && nachbar < zeilen) {
      for (let x = 0; x < spalten; x++) {
        pruefe(zeile + x, x, y, naechster[davor + x]);
        if (x > 0) pruefe(zeile + x, x, y, naechster[davor + x - 1]);
        if (x < spalten - 1) pruefe(zeile + x, x, y, naechster[davor + x + 1]);
      }
    }
    for (let x = 1; x < spalten; x++) pruefe(zeile + x, x, y, naechster[zeile + x - 1]);
    for (let x = spalten - 2; x >= 0; x--) pruefe(zeile + x, x, y, naechster[zeile + x + 1]);
  };
  for (let y = 0; y < zeilen; y++) frageZeile(y, y - 1);
  for (let y = zeilen - 1; y >= 0; y--) frageZeile(y, y + 1);
  for (let i = 0; i < quadrat.length; i++) quadrat[i] = Math.sqrt(quadrat[i]);
  return quadrat;
}

type Blatt = { ctx: Ctx; bild: ImageData; pixel: Uint32Array; abstand: Uint16Array; dichte: number };

/** Ein leeres Blatt in der Größe des Bildes, dazu je Pixel der Abstand seiner Mitte zur Zahl in `FEINHEIT` Stufen je px. */
function legeBlatt(zahl: Zahl, breite: number, hoehe: number): Blatt {
  const dichte = Math.min(window.devicePixelRatio || 1, DICHTE, Math.sqrt(HOECHSTENS_PIXEL / (breite * hoehe)));
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(breite * dichte));
  cv.height = Math.max(1, Math.round(hoehe * dichte));
  const ctx = cv.getContext('2d');
  if (!ctx) throw new Error('Keine Zeichenfläche');

  const q = Math.max(1, Math.sqrt((breite * hoehe) / GITTERPUNKTE));
  const spalten = Math.ceil(breite / q) + 1;
  const gemessen = missAbstaende(punkteAuf(zahl, PUNKTABSTAND * q), { spalten, zeilen: Math.ceil(hoehe / q) + 1, q });
  const bild = ctx.createImageData(cv.width, cv.height);
  const abstand = new Uint16Array(cv.width * cv.height);
  const [w, h] = [cv.width, cv.height];
  for (let j = 0, n = 0; j < h; j++) {
    const y = ((j + 0.5) * hoehe) / h / q;
    const zeile = Math.floor(y);
    const v = y - zeile;
    for (let i = 0; i < w; i++, n++) {
      const x = ((i + 0.5) * breite) / w / q;
      const spalte = Math.floor(x);
      const u = x - spalte;
      const o = zeile * spalten + spalte;
      const oben = gemessen[o] + (gemessen[o + 1] - gemessen[o]) * u;
      const unten = gemessen[o + spalten] + (gemessen[o + spalten + 1] - gemessen[o + spalten]) * u;
      abstand[n] = (oben + (unten - oben) * v) * FEINHEIT;
    }
  }
  return { ctx, bild, pixel: new Uint32Array(bild.data.buffer), abstand, dichte };
}

/** `#rrggbb` ohne Deckkraft in der Reihenfolge, in der `Uint32Array` die Pixel eines Bildes liest. Alle Browser laufen auf Geräten, die das niedrigste Byte zuerst ablegen. */
function alsPixel(hex: string): number {
  const rgb = Number.parseInt(hex.slice(1), 16);
  return ((rgb & 0xff) << 16) | (rgb & 0xff00) | (rgb >> 16);
}

export const ringe: Effekt = {
  periode: PERIODE,
  standbild: 0,
  ruhe: { von: 0, bis: PERIODE },
  baue: ({ feld, umriss, alter }) => {
    const breite = feld.w + 2 * feld.x;
    const hoehe = feld.y + feld.h;
    const kurz = Math.min(breite, hoehe);
    const jahre = alter?.alter ?? 1;
    const zahl = setzeZahl(umriss, String(jahre), breite / 2, hoehe / 2, breite * ZAHL, kurz * ZAHL);
    // Je Ziffer ein Pfad: In Fraunces und Cinzel laufen einzelne Ziffern andersherum. Wo sich zwei berühren, stünde in
    // einem gemeinsamen Pfad ein Loch.
    const ziffern = zahl.zeichen.map(({ form, x, y }) => {
      const weg = new Path2D();
      // `zeichneZeichen` ruft nur Befehle auf, die auch Path2D kennt.
      zeichneZeichen(weg as unknown as Ctx, form, zahl.s, x, y);
      return weg;
    });

    const anzahl = Math.min(jahre, HOECHSTENS);
    const b = Math.max(RING.schmal, (Math.min(RING.breit, RING.alle / anzahl) * kurz) / VORLAGE);
    const { ctx: blatt, bild, pixel, abstand, dichte } = legeBlatt(zahl, breite, hoehe);
    /** Farbe je Abstand. */
    const tafel = new Uint32Array(abstand.reduce((weitester, d) => Math.max(weitester, d), 0) + 1);

    const legeRing = (von: number, bis: number, rgb: number) => {
      const halb = 0.5 / dichte;
      const letzter = Math.min(tafel.length - 1, Math.ceil((bis + halb) * FEINHEIT));
      for (let i = Math.max(0, Math.floor((von - halb) * FEINHEIT)); i <= letzter; i++) {
        const d = i / FEINHEIT;
        // So viel von einem Pixel, dessen Mitte im Abstand d liegt, deckt der Ring.
        const deckt = Math.max(0, Math.min(d + halb, bis) - Math.max(d - halb, von)) * dichte;
        tafel[i] = (Math.round(deckt * 255) << 24) | rgb;
      }
    };
    /** `weg` ist, wie weit die Ringe seit der Ruhelage gewandert sind, `frei` der Streifen um die Zahl ohne Ring. */
    const maleRinge = (weg: number, frei: number, farbe: string) => {
      const rgb = alsPixel(farbe);
      tafel.fill(0);
      // Der Ring −1 wächst aus der Zahl. Der äußerste wird im selben Maß schmaler, so sind es immer gleich viele.
      for (let i = -1; i < anzahl; i++) {
        const mitte = (i + 0.75) * b + weg;
        const halb = (b / 4) * (i === anzahl - 1 ? 1 - weg / b : 1);
        if (mitte + halb > frei) legeRing(Math.max(frei, mitte - halb), mitte + halb, rgb);
      }
      for (let i = 0; i < pixel.length; i++) pixel[i] = tafel[abstand[i]];
      blatt.putImageData(bild, 0, 0);
    };

    let gemalt = '';
    return {
      zeichne(ctx, { t, farben: { schrift, akzent } }) {
        const schritt = (t % PERIODE) / SCHRITT.dauer;
        const halbe = (Math.floor(schritt) + weich(((schritt % 1) - SCHRITT.ab) / (1 - SCHRITT.ab))) % 2;
        // Ohne Akzent hat die Zahl die Farbe der Ringe. Berührte sie der neue Ring, würde sie dick und liefe zu.
        // Mit Akzent liegt die Grenze innerhalb der Zahl, damit der Ring ohne Naht an sie anschließt.
        const frei = akzent === schrift ? b / 2 : -b;
        const stand = `${halbe} ${frei} ${schrift}`;
        if (stand !== gemalt) {
          maleRinge((halbe * b) / 2, frei, schrift);
          gemalt = stand;
        }
        ctx.drawImage(blatt.canvas, 0, 0, breite, hoehe);
        ctx.fillStyle = akzent;
        for (const ziffer of ziffern) ctx.fill(ziffer);
      },
    };
  },
};
