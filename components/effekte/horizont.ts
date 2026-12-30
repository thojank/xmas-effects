// Horizont (Baustein `horizont`): Der Ort geht über dem Wasser auf und wieder unter. Darüber steht er noch einmal, mit
// jeder Wiederholung feiner. Darunter spiegelt er sich.
//
// - Die Spiegelung ist ein Blatt mit dem umgedrehten Ort. Je Bild kommen daraus waagerechte Streifen aufs Wasser, jeder
//   etwas zur Seite verschoben und genau so groß wie auf dem Blatt. Zwischen zwei Streifen fehlen ein paar Zeilen, das
//   sind die Lücken. Gestaucht wird nichts.
// - Als Pfade wäre dasselbe zu langsam: Jeder der rund fünfzig Streifen müsste den ganzen Text füllen.
//
// Zustand: das Blatt entsteht neu, wenn die Grundfarbe wechselt. Das Bild hängt trotzdem allein von `a.t` und `a.farben` ab.

import { versalien, type Feld, type Umriss } from '../umriss';
import { feinsteLesbare, satzpfad, setzeBlock, setzeBreit, type Block, type Zeile } from './satz';
import { namenszeilen, phase, verbindeTeile, weich, type Ctx, type Effekt } from './vertrag';

const PERIODE = 10;
/** Kürzere Seite des Bildes in der Vorlage `docs/entwuerfe-je-anlass.html`. Maße in px gelten für sie und wachsen mit. */
const VORLAGE = 390;
/** Anteil des Feldes über dem Wasser. Quer ist es flach, dort braucht der Ort mehr davon. */
const HIMMEL = { hoch: 378 / 678, quer: 0.58 };
/** Abstand der Zeilen, und so weit schwebt der Ort über dem Wasser, wenn beide dieselbe Farbe haben. */
const LUFT = 7;

/** Aufgang ab 0, Untergang bis zum Ende der Runde. Dazwischen steht der Ort. */
const RUHE = { von: 2.6, bis: 8.4 };
/** So weit unter der Wasserlinie beginnt und endet der oberste Buchstabe, in px. */
const TAUCHT = 10;

/** Stärke der Wiederholungen von unten nach oben. Mehr gibt es nicht, der Rest des Himmels bleibt frei. */
const FEINER = [0.62, 0.38, 0.2, 0.08, 0, 0, 0, 0];
/** Mindestens diesen Anteil der Höhe darunter braucht eine Wiederholung, sonst bleibt sie weg. */
const ZU_FLACH = 0.6;
/** Darunter gilt mindestens die normale Stärke der Schrift, in px Schriftgröße. */
const KLEIN = 24;
/** Dünner wird ein Stamm auch darüber nicht, in px. */
const STAMM = 1;

/** Zusammen höchstens so viele Zeichen, dann teilen sich zwei Namensteile eine Zeile. */
const KURZ = 7;
/** So viel der Breite muss der Ort füllen, damit eine Aufteilung in mehr Zeilen in Frage kommt. */
const FAST_BREIT = 0.9;

/** Streifen am Horizont und wie viel bis zum unteren Rand dazukommt. `voll` ist der Anteil ohne die Lücke. */
const STREIFEN = { hoch: 3, dazu: 7, voll: 0.86, weniger: 0.2 };
/**
 * Zwei Wellen, die gegeneinander laufen. `runden` je Schleife, ganze Zahlen, sonst spränge die Naht. `neigt` im Bogenmaß
 * je px Tiefe, `weit` und `dazu` in px wie bei den Streifen.
 */
const WELLEN = [{ runden: 5, neigt: 0.16, weit: 1.5, dazu: 13 }, { runden: 3, neigt: -0.07, weit: 0, dazu: 7 }] as const;

/** Gerätepixel je px, wie höchstens in `richteLeinwand`. */
const DICHTE = 2;
/** So viele Pixel hat das Blatt höchstens. Auf dem Wasser fällt weniger Schärfe nicht auf. */
const HOECHSTENS_PIXEL = 5_500_000;

/** Kurze Teile teilen sich eine Zeile, wie in der Vorlage. Ein „DEL“ allein wäre sonst das größte Wort des Plakats. */
function fasseKurze(teile: readonly string[]): string[] {
  return teile.reduce<string[]>((zeilen, teil) => {
    const zusammen = verbindeTeile([...zeilen.slice(-1), teil]);
    const passt = zeilen.length > 0 && zusammen.length <= KURZ && !zeilen[zeilen.length - 1].endsWith('-');
    return passt ? [...zeilen.slice(0, -1), zusammen] : [...zeilen, teil];
  }, []);
}

/**
 * Der Ort groß in Zeilen. Es gewinnt die höchste Aufteilung, die noch von Rand zu Rand reicht: Quer stehen die Teile
 * deshalb meist nebeneinander. Reicht keine so weit, gewinnt die breiteste.
 */
function setzeOrt(u: Umriss, ort: string, breite: number, hoehe: number, luft: number): Block {
  const zeilen = fasseKurze(namenszeilen(ort));
  const bloecke = [setzeBlock(u, zeilen, breite, hoehe, { luft })];
  while (zeilen.length > 1) {
    const laengen = zeilen.slice(1).map((zeile, i) => zeile.length + zeilen[i].length);
    const stelle = laengen.indexOf(Math.min(...laengen));
    zeilen.splice(stelle, 2, verbindeTeile(zeilen.slice(stelle, stelle + 2)));
    bloecke.push(setzeBlock(u, zeilen, breite, hoehe, { luft }));
  }
  const volle = bloecke.filter(({ w }) => w >= breite * FAST_BREIT);
  return volle.length
    ? volle.reduce((beste, block) => (block.h > beste.h ? block : beste))
    : bloecke.reduce((beste, block) => (block.w > beste.w ? block : beste));
}

/** Eine Wiederholung über die volle Breite, so hoch wie möglich. Zu feine Striche verschwänden, dann wird sie kräftiger. */
function setzeWiederholung(u: Umriss, ort: string, breite: number, hoehe: number, staerke: number): Zeile {
  const zeile = setzeBreit(u, ort, breite, { zielhoehe: hoehe, staerke });
  const { normal } = u;
  const mindestens = zeile.s * 1000 < KLEIN ? normal.staerke : feinsteLesbare(u, zeile.breite, zeile.s, STAMM);
  return mindestens > staerke ? setzeBreit(u, ort, breite, { zielhoehe: hoehe, staerke: mindestens }) : zeile;
}

/** Alle Zeilen als Pfade, der große Ort unten auf der Wasserlinie. `y` ist 0 am Wasser und wächst nach unten. */
function stapleZeilen(u: Umriss, ort: string, feld: Feld, himmel: number, luft: number): Path2D[] {
  const pfade: Path2D[] = [];
  const lege = (zeile: Zeile, x: number, y: number) => {
    const pfad = new Path2D();
    // `satzpfad` ruft nur Befehle auf, die auch Path2D kennt.
    satzpfad(pfad as unknown as Ctx, zeile, x, y);
    pfade.push(pfad);
  };
  const block = setzeOrt(u, ort, feld.w, himmel, luft);
  for (const { zeile, y } of block.zeilen) lege(zeile, feld.x + (feld.w - block.w) / 2, y - block.h);

  let frei = himmel - block.h - luft;
  let vorige = 0;
  for (const staerke of FEINER) {
    if (frei <= 0) break;
    const zeile = setzeWiederholung(u, ort, feld.w, frei, staerke);
    if (zeile.h > frei || zeile.h < vorige * ZU_FLACH) break;
    lege(zeile, feld.x, frei - himmel - zeile.h);
    frei -= zeile.h + luft;
    vorige = zeile.h;
  }
  return pfade;
}

type Streifen = { y: number; hoch: number; wellen: readonly { runden: number; versatz: number; weit: number }[] };

/** Teilt das Wasser in Streifen, nach unten immer höher, lückiger und unruhiger. `y` ist die Tiefe unter der Wasserlinie. */
function teileWasser(tiefe: number, mass: number): Streifen[] {
  const streifen: Streifen[] = [];
  for (let y = 0; y < tiefe;) {
    const p = y / tiefe;
    const platz = (STREIFEN.hoch + STREIFEN.dazu * p) * mass;
    streifen.push({
      y,
      hoch: platz * (STREIFEN.voll - STREIFEN.weniger * p),
      wellen: WELLEN.map(({ runden, neigt, weit, dazu }) => ({ runden, versatz: (y / mass) * neigt, weit: (weit + dazu * p) * mass })),
    });
    y += platz;
  }
  return streifen;
}

export const horizont: Effekt = {
  periode: PERIODE,
  standbild: 4,
  ruhe: RUHE,
  baue: ({ feld, umriss, name, sprache }) => {
    const breite = feld.w + 2 * feld.x;
    const fusskante = feld.y + feld.h;
    const mass = Math.min(breite, fusskante) / VORLAGE;
    const luft = LUFT * mass;
    const wasser = Math.round(feld.y + feld.h * (feld.w > feld.h ? HIMMEL.quer : HIMMEL.hoch));
    // Eine Luft weniger: So hoch rückt der Ort, wenn er über dem Wasser schwebt.
    const himmel = Math.max(1, wasser - feld.y - luft);
    const zeilen = stapleZeilen(umriss, versalien(umriss, name, sprache), feld, himmel, luft);
    const streifen = teileWasser(fusskante - wasser, mass);

    // Das Blatt beginnt eine Luft über dem Wasser, damit auch der schwebende Ort seinen Abstand spiegelt.
    const hoehe = himmel + luft;
    const dichte = Math.min(window.devicePixelRatio || 1, DICHTE, Math.sqrt(HOECHSTENS_PIXEL / (breite * hoehe)));
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(breite * dichte);
    cv.height = Math.ceil(hoehe * dichte);
    const blatt = cv.getContext('2d');
    if (!blatt) throw new Error('Keine Zeichenfläche');
    let gemalt = '';
    const maleBlatt = (farbe: string) => {
      blatt.setTransform(1, 0, 0, 1, 0, 0);
      blatt.clearRect(0, 0, cv.width, cv.height);
      blatt.setTransform(dichte, 0, 0, -dichte, 0, luft * dichte);
      blatt.fillStyle = farbe;
      for (const zeile of zeilen) blatt.fill(zeile);
      gemalt = farbe;
    };

    return {
      zeichne: (ctx, { t: zeit, farben: { grund, schrift, akzent } }) => {
        if (grund !== gemalt) maleBlatt(grund);
        const t = zeit % PERIODE;
        const auf = (1 - (1 - Math.min(1, t / RUHE.von)) ** 3) * (1 - weich((t - RUHE.bis) / (PERIODE - RUHE.bis)));
        // In der Farbe des Wassers wüchse der Ort mit ihm zusammen, ein E sähe aus wie ein F.
        const tief = (1 - auf) * (himmel + TAUCHT * mass) - (akzent === schrift ? luft : 0);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, breite, wasser);
        ctx.clip();
        ctx.translate(0, wasser + tief);
        ctx.fillStyle = schrift;
        for (const zeile of zeilen) ctx.fill(zeile);
        ctx.restore();

        ctx.fillStyle = akzent;
        ctx.fillRect(0, wasser, breite, fusskante - wasser);

        const winkel = phase(t, PERIODE);
        for (const { y, hoch, wellen } of streifen) {
          // Je tiefer der Ort steht, desto weiter oben auf dem Blatt beginnt sein Bild im Wasser.
          const von = y + tief + luft;
          const h = Math.min(hoch, hoehe - von, fusskante - wasser - y);
          if (h <= 0) break;
          const x = wellen.reduce((summe, { runden, versatz, weit }) => summe + Math.sin(winkel * runden + versatz) * weit, 0);
          ctx.drawImage(cv, 0, von * dichte, cv.width, h * dichte, x, wasser + y, cv.width / dichte, h);
        }
      },
    };
  },
};
