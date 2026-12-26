// Fenster: Der Name steht quer und füllt das Format, seine Buchstaben sind das Fenster zu einem Foto. Der Name bewegt
// sich nie. Dahinter fährt das Foto wie unter einer Kamera: Es gleitet zu einem Ausschnitt, fährt ein wenig darüber
// hinaus, setzt sich und bleibt kurz stehen. Der letzte Halt ist der Ruhepunkt, auf der Karte der gewählte Ausschnitt.
//
// Das Foto ist nie bunt. Aus ihm kommt nur Helligkeit, die Farben sind Grund und Schrift der Karte. In allen drei
// Behandlungen reicht der Ton nie bis zum Grund: `farbtoene` sucht den schwächsten Ton, der noch den Mindestabstand
// hält, und füllt damit den ganzen Buchstaben. Deshalb bleibt seine Kante überall zu sehen, auch wo das Foto leer ist.
//
// Ohne Foto steht der Name voll in der Schriftfarbe. Kommt es später, blendet `zeige` es über die vollen Buchstaben ein,
// siehe „Spätes Bild“ in `vertrag.ts`.
//
// Karte und Labor zeichnen mit demselben Kern (`baueKern`). Die Karte ruft `baueFenster` mit festen Werten auf, das Labor
// (`components/labor/experimente/fenster.ts`) stellt dieselben Werte über Regler ein. Der Baustein steht nicht im
// Register von `szenen.ts`: Er braucht ein Bild, und nur Karten mit Bild sollen diese Datei laden.

import type { Bildart, Kartenbild } from '@/lib/bild';
import { kontrast, type Farben } from '@/lib/farben';
import { mischeFarbe } from '@/lib/farbmischung';
import { lageAufAchse, schriftZu } from '@/lib/schriften';
import { kantenVon, setzeText, stelleQuer, zeichneQuer, type Feld, type Satz, type Umriss } from '../umriss';
import { istHochformat, teileBahnen } from './bahnen';
import { glaette, mittele, tonBei, type Foto } from './foto';
import { weich, type Augenblick, type Ctx, type Effekt, type Vorgabe, type Zeichner } from './vertrag';

export { fotoAus, type Foto } from './foto';

/** Was eine Karte über ihr Bild weiß: der Ausschnitt am Ruhepunkt und die Behandlung. Dieselbe Form wie `KartenDaten.bild`. */
export type Bildwahl = Pick<Kartenbild, 'punkt' | 'art'>;

/**
 * Zeichnet das Fenster. Ohne Foto stehen die Buchstaben voll. `zeige` gibt das Foto dazu: `sofort` stellt es ohne
 * Übergang hin, sonst blendet es ein. Steht schon ein Foto da, löst das neue es immer sofort ab.
 */
export type FensterZeichner = Zeichner & { zeige: (foto: Foto, sofort: boolean) => void };

/** Dauer des Ruhepunkts und der beiden Halte dazwischen, in Sekunden. */
const RUHE = 2.6;
const HALT = 0.5;
/** Wie weit eine Fahrt über ihr Ziel hinausgeht. 1 sind rund vier Prozent des Wegs. */
const SCHWUNG = 1;

/** Dauer der Einblendung eines späten Fotos, in Einheiten von `t`. */
const EINBLENDEN = 1.2;

/** Ausschnitt: `u` und `v` sagen, welcher Anteil des Überstands links und oben liegt, `nah` vergrößert. */
export type Ausschnitt = { u: number; v: number; nah: number };

/** Alles, was den Kern einstellt. Auf der Karte stehen die Werte fest, im Labor kommen sie aus den Reglern. */
export type Fensterwerte = {
  art: Bildart;
  /** Lage auf der Stärkenachse der Schrift, 0 bis 1. */
  staerke: number;
  /** Tonumfang im Buchstaben, 1 nutzt alles, was der Mindestabstand erlaubt. */
  umfang: number;
  /** Abstand der Rasterpunkte in px. */
  abstand: number;
  /** Dauer einer Fahrt von Halt zu Halt. */
  fahrt: number;
  /** Die Halte der Kamera. Der erste ist der Ruhepunkt und zeigt, worum es im Bild geht. */
  halte: readonly Ausschnitt[];
  /** Arten, den Namen auf Bahnen zu verteilen. Bei fast gleicher Fläche bleibt es bei der ersten. */
  aufteilungen: readonly (readonly string[])[];
  // Das Labor lässt die beiden folgenden weg, seine Bilder sind so abgenommen.
  /** Klafft es zwischen gedrehten Bahnen weiter als so viele px, rücken sie zusammen. Ohne Angabe verteilt sich zwischen ihnen alles, was frei bleibt. */
  weiteste?: number;
  /** So weit unter das Feld in px reicht das Raster. Bei 0 fehlt an der Fußkante die letzte Punktreihe, der Rand wird zackig. */
  tiefer?: number;
};

/** So viel Kontrast hält auch der schwächste Ton im Buchstaben gegen den Grund. */
const MINDESTABSTAND = 1.9;
/** Zwischenstufen der Suche nach dem schwächsten Ton. */
const STUFEN = 64;

/**
 * Eine dünne Bahn zeigt vom Bild fast nichts. Der Satz sucht deshalb die Fassung, die am meisten Fläche füllt: schmalere
 * Schrift wird bei gleicher Länge größer, und ein langes Wort steht mehrmals nebeneinander. Schmaler als dieser Wert
 * der Breitenachse (100 ist normal) wird sie nie, sonst zerfällt das Wort in Bildstreifen.
 */
const SCHMALSTE = 70;
const BREITENSTUFEN = 10;
/** Mit Wiederholungen stehen höchstens so viele Bahnen nebeneinander. */
const HOECHSTENS_BAHNEN = 4;
/** Um so viel mehr muss eine schmalere oder wiederholte Fassung füllen, damit sie den Vorzug bekommt. */
const VORTEIL = 0.02;
const LUECKE = 12;
/** Der Abstand, auf den Bahnen zusammenrücken, zwischen denen es sonst klafft. */
const LUECKE_ENG = 24;

/** Halbmesser eines vollen Rasterpunkts als Anteil des Punktabstands. Ab 0,71 schließen sich die Lücken. */
const VOLL = 0.74;
/** Kleinere Punkte in px fallen weg, sie wären nur Grieß. */
const FEINSTER_PUNKT = 0.35;
/** Breite des weichen Übergangs an der Schwelle, sonst hätte die Kante Treppen. */
const SAUM = 0.05;
/** So viele Punkte des Fotos glättet die Schwelle, damit Flächen entstehen und kein Korn. */
const GROB = 6;
/** Wie stark mittlere Töne auseinanderrücken, 0 lässt sie, 1 folgt ganz der weichen Kurve. */
const HAERTE = 0.8;

/** Fährt von 0 nach 1, erst langsam, dann ein wenig über 1 hinaus und zurück. */
function gleite(x: number): number {
  const c = Math.max(0, Math.min(1, x)) ** 1.7 - 1;
  return 1 + (SCHWUNG + 1) * c * c * c + SCHWUNG * c * c;
}

/** Die Buchstaben als ein Pfad. `zeichneQuer` malt sonst selbst, hier sammelt eine Zeichenfläche ohne Farbe nur die Wege. */
function alsPfad(male: (ctx: Ctx) => void): Path2D {
  const weg = new Path2D();
  const sammler = {
    beginPath: () => undefined,
    fill: () => undefined,
    moveTo: weg.moveTo.bind(weg),
    lineTo: weg.lineTo.bind(weg),
    quadraticCurveTo: weg.quadraticCurveTo.bind(weg),
    bezierCurveTo: weg.bezierCurveTo.bind(weg),
    closePath: weg.closePath.bind(weg),
  };
  male(sammler as unknown as Ctx);
  return weg;
}

/**
 * Dieselben Bahnen einmal und mehrmals nebeneinander. Wenige dünne Bahnen lassen zwischen sich eine Lücke, und in ihr
 * verschwindet gerade die Mitte des Bilds.
 */
export function wiederholt(bahnen: readonly string[]): string[][] {
  const oft = Math.max(1, Math.floor(HOECHSTENS_BAHNEN / bahnen.length));
  return Array.from({ length: oft }, (_, i) => Array.from({ length: i + 1 }, () => bahnen).flat());
}

/** Setzt den Namen quer. Von allen Aufteilungen und allen Breiten der Schrift gilt die, die am meisten Fläche füllt. */
function setzeName(umriss: Umriss, feld: Feld, { aufteilungen, staerke, weiteste = Infinity }: Fensterwerte): { weg: Path2D; bahnen: number; groesse: number } {
  const gedreht = istHochformat(feld);
  const kantenVonBahnen = (saetze: readonly Satz[], breite: number) => saetze.map((satz) => kantenVon(satz, () => breite, () => staerke));
  /** Anteil der Fläche, den die Bahnen füllen. Brauchen sie mehr als die Breite, schrumpfen sie auch in der Höhe. */
  const fuellt = (saetze: readonly Satz[], breite: number) => {
    const hoehen = kantenVonBahnen(saetze, breite).reduce((summe, k) => summe + ((k.oben - k.unten) * feld.h) / (k.rechts - k.links), 0);
    const bedarf = hoehen / (feld.w - LUECKE * (saetze.length - 1));
    return bedarf <= 1 ? bedarf : bedarf ** -2;
  };
  const fassungen = aufteilungen
    .map((zeilen) => zeilen.map((zeile) => setzeText(umriss, zeile)))
    .map((saetze) => saetze.filter((satz) => satz.zeichen.some(({ p }) => p)));

  const { normal, hatBreite } = umriss;
  const { breite: achse } = schriftZu(umriss.schrift).achsen;
  const schmalste = hatBreite && achse ? Math.min(normal.breite, Math.max(0, lageAufAchse(achse, SCHMALSTE))) : normal.breite;
  let [bahnen, breite] = [fassungen[0], normal.breite];
  if (gedreht) {
    let beste = fuellt(bahnen, breite);
    for (const saetze of fassungen) {
      for (let i = 0; i <= BREITENSTUFEN; i++) {
        const b = normal.breite + ((schmalste - normal.breite) * i) / BREITENSTUFEN;
        const wert = fuellt(saetze, b);
        if (wert > beste + VORTEIL) [beste, bahnen, breite] = [wert, saetze, b];
      }
    }
  }
  const kanten = kantenVonBahnen(bahnen, breite);
  const verteilt = stelleQuer(kanten, feld, { gedreht, luecke: LUECKE });
  // Klafft es zwischen den Bahnen, verschwindet dort gerade die Mitte des Bilds. Dann rücken sie zusammen, und der Rest
  // bleibt rechts frei, wie neben einer einzelnen Bahn.
  const abstand = gedreht && verteilt.length > 1 ? verteilt[1].an - verteilt[0].an - (kanten[0].oben - kanten[0].unten) * verteilt[0].s : 0;
  const lagen = abstand > weiteste ? verteilt.map((lage, i) => ({ ...lage, an: lage.an - i * (abstand - LUECKE_ENG) })) : verteilt;
  return {
    weg: alsPfad((ctx) => zeichneQuer(ctx, bahnen, feld, { gedreht, breite, luecke: LUECKE, staerke: () => staerke, stelle: () => lagen })),
    bahnen: bahnen.length,
    groesse: Math.max(...lagen.map(({ s }) => 1000 * s)),
  };
}

/** Der schwächste und der stärkste Ton im Buchstaben. `umfang` 1 nutzt alles, was der Mindestabstand erlaubt. */
function farbtoene({ grund, schrift }: Farben, umfang: number): { schwach: string; stark: string } {
  let anteil = 1;
  for (let i = 0; i <= STUFEN; i++) {
    if (kontrast(grund, mischeFarbe(grund, schrift, i / STUFEN)) >= MINDESTABSTAND) {
      anteil = i / STUFEN;
      break;
    }
  }
  return { schwach: mischeFarbe(grund, schrift, 1 - umfang * (1 - anteil)), stark: schrift };
}

/** Ob die Schrift heller ist als der Grund. Dann zeigen helle Stellen des Fotos die Schriftfarbe, sonst die dunklen. */
const istHell = ({ grund, schrift }: Farben) => kontrast(schrift, '#000000') > kontrast(grund, '#000000');

/** Aus der Helligkeit im Foto (0 bis 1) wird der Anteil der Schriftfarbe. Mittlere Töne rücken auseinander, sonst wirkt es flau. */
function anteilAus(ton: number, hell: boolean): number {
  const x = hell ? ton : 1 - ton;
  return x + HAERTE * (weich(x) - x);
}

/** Das Foto in den Farben der Karte: weich (Duoton) oder in zwei Flächen (Schwelle). */
function faerbe(foto: Foto, farben: Farben, umfang: number, schwelle: boolean): HTMLCanvasElement | null {
  const flaeche = Object.assign(document.createElement('canvas'), { width: foto.breite, height: foto.hoehe });
  const ctx = flaeche.getContext('2d');
  if (!ctx) return null;
  const { schwach, stark } = farbtoene(farben, umfang);
  const hell = istHell(farben);
  const tabelle = new Uint32Array(256);
  const bytes = new Uint8ClampedArray(tabelle.buffer);
  for (let wert = 0; wert < 256; wert++) {
    const ton = anteilAus(wert / 255, hell);
    const farbe = mischeFarbe(schwach, stark, schwelle ? (ton - 0.5) / SAUM + 0.5 : ton);
    for (const kanal of [0, 1, 2]) bytes[4 * wert + kanal] = Number.parseInt(farbe.slice(1 + 2 * kanal, 3 + 2 * kanal), 16);
    bytes[4 * wert + 3] = 255;
  }
  const bild = ctx.createImageData(foto.breite, foto.hoehe);
  const ziel = new Uint32Array(bild.data.buffer);
  for (let i = 0; i < ziel.length; i++) ziel[i] = tabelle[foto.ton[i]];
  ctx.putImageData(bild, 0, 0);
  return flaeche;
}

/** Punkte eines Rasters unter 45 Grad, aber nur, wo ein Buchstabe ist. Der Name steht still, also bleiben es dieselben. */
function rasterpunkte(weg: Path2D, breite: number, hoehe: number, abstand: number): Float32Array {
  const ctx = Object.assign(document.createElement('canvas'), { width: Math.ceil(breite), height: Math.ceil(hoehe) }).getContext('2d', { willReadFrequently: true });
  if (!ctx) return new Float32Array();
  ctx.fill(weg);
  // Ein Punkt, dessen Mitte knapp daneben liegt, reicht noch in den Buchstaben. Der Rand zählt deshalb mit.
  ctx.lineWidth = 2 * VOLL * abstand;
  ctx.stroke(weg);
  const { width, height } = ctx.canvas;
  const { data } = ctx.getImageData(0, 0, width, height);
  const punkte: number[] = [];
  const spalte = abstand * Math.SQRT2;
  for (let zeile = 0; (zeile * spalte) / 2 < height; zeile++) {
    for (let x = zeile % 2 ? spalte / 2 : 0; x < width; x += spalte) {
      const y = (zeile * spalte) / 2;
      if (data[4 * (Math.floor(y) * width + Math.floor(x)) + 3]) punkte.push(x, y);
    }
  }
  return Float32Array.from(punkte);
}

/** Zuletzt gefärbte Fassung je Vorlage. Beim Ziehen des Ausschnitts entsteht das Plakat für jedes Bild neu, das gefärbte Foto nicht. */
const GEFAERBT = new WeakMap<Foto, { fuer: string; bild: HTMLCanvasElement | null }>();

function gefaerbtes(vorlage: Foto, farben: Farben, umfang: number, schwelle: boolean): HTMLCanvasElement | null {
  const fuer = `${farben.grund} ${farben.schrift} ${umfang} ${schwelle}`;
  const bekannt = GEFAERBT.get(vorlage);
  if (bekannt?.fuer === fuer) return bekannt.bild;
  const bild = faerbe(vorlage, farben, umfang, schwelle);
  GEFAERBT.set(vorlage, { fuer, bild });
  return bild;
}

// ---------------------------------------------------------------- Kern

/** Zeiten einer Runde. Anders als bei Physik stehen alle fest. */
type Zeiten = { periode: number; standbild: number; ruhe: { von: number; bis: number } };

/** Zeiten für eine Runde: je Halt eine Fahrt, dazwischen kurze Halte, am Ende der Ruhepunkt. */
export function zeitenFuer(halte: number, fahrt: number): Zeiten {
  const periode = halte * fahrt + (halte - 1) * HALT + RUHE;
  const ruhe = { von: periode - RUHE, bis: periode };
  return { periode, ruhe, standbild: (ruhe.von + ruhe.bis) / 2 };
}

const zwischen = (a: number, b: number, anteil: number) => a + (b - a) * anteil;
const begrenzt = (x: number) => Math.min(1, Math.max(0, x));

/** Maßstab, bei dem das Foto das ganze Feld gerade deckt. */
const deckung = (foto: Foto, feld: Feld) => Math.max(feld.w / foto.breite, feld.h / foto.hoehe);

/**
 * So viele px ragt das Foto am Ruhepunkt waagerecht und senkrecht über das Feld. So weit lässt sich der Ausschnitt
 * verschieben: `punkt.x` ist der Anteil von `x`, der links übersteht. Bei etwa 0 wirkt die Richtung nicht.
 */
export function ueberstand(foto: Foto, feld: Feld): { x: number; y: number } {
  const deckt = deckung(foto, feld);
  return { x: Math.max(0, foto.breite * deckt - feld.w), y: Math.max(0, foto.hoehe * deckt - feld.h) };
}

/** Zeichnet ein Foto in die Buchstaben. `da` ist der Stand der Einblendung: 0 zeigt volle Buchstaben, 1 das ganze Foto. */
type Fotomaler = (ctx: Ctx, a: Augenblick, da: number) => void;

/** `bahnen`, `groesse` (px) und `punkte` (Rasterpunkte) beschreiben den Satz, für den Befund im Labor. */
export type Fensterkern = FensterZeichner & { bahnen: number; groesse: number; punkte: number };

export function baueKern({ umriss, feld }: Pick<Vorgabe, 'umriss' | 'feld'>, werte: Fensterwerte): Fensterkern {
  const { art, umfang, abstand, fahrt, halte, tiefer = 0 } = werte;
  const { weg, bahnen, groesse } = setzeName(umriss, feld, werte);
  const { periode } = zeitenFuer(halte.length, fahrt);
  const punkte = art === 'raster' ? rasterpunkte(weg, feld.w + 2 * feld.x, feld.y + feld.h + tiefer, abstand) : new Float32Array();

  // Wo das Foto in diesem Bild liegt, in px. Einmal angelegt und in jedem Bild überschrieben.
  const lage = { x: 0, y: 0, b: 0, h: 0 };
  /** Stellt `lage` auf den Ausschnitt zur Zeit `t`. Das Foto deckt immer das ganze Feld, was übersteht, ist sein Weg. */
  const stelleFoto = (foto: Foto, t: number) => {
    const zeit = ((t % periode) + periode) % periode;
    const nr = Math.min(halte.length - 1, Math.floor(zeit / (fahrt + HALT)));
    const zug = gleite((zeit - nr * (fahrt + HALT)) / fahrt);
    const von = halte[nr];
    const nach = halte[(nr + 1) % halte.length];
    const nah = Math.max(1, zwischen(von.nah, nach.nah, zug));
    const deckt = deckung(foto, feld);
    lage.b = foto.breite * deckt * nah;
    lage.h = foto.hoehe * deckt * nah;
    lage.x = feld.x - (lage.b - feld.w) * begrenzt(zwischen(von.u, nach.u, zug));
    lage.y = feld.y - (lage.h - feld.h) * begrenzt(zwischen(von.v, nach.v, zug));
  };

  const malerRaster = (foto: Foto): Fotomaler => {
    const deckt = deckung(foto, feld);
    const grob = mittele(foto, abstand / deckt / 2);
    // Die Suche nach dem schwächsten Ton hängt nur an den Farben, sie gehört nicht in jedes Bild.
    let toene = { grund: '', schrift: '', schwach: '', hell: false };
    return (ctx, { t, farben }, da) => {
      if (toene.grund !== farben.grund || toene.schrift !== farben.schrift) {
        toene = { grund: farben.grund, schrift: farben.schrift, schwach: farbtoene(farben, umfang).schwach, hell: istHell(farben) };
      }
      stelleFoto(foto, t);
      ctx.save();
      ctx.clip(weg);
      // Beim Einblenden sinkt nur der Ton zwischen den Punkten, von der Schriftfarbe bis auf sein Maß.
      ctx.fillStyle = da < 1 ? mischeFarbe(farben.schrift, toene.schwach, da) : toene.schwach;
      ctx.fillRect(feld.x, feld.y, feld.w, feld.h);
      ctx.fillStyle = farben.schrift;
      // Die Punkte decken den Rand der Buchstaben ein zweites Mal. Voll gesetzt zuckte er im ersten Bild.
      ctx.globalAlpha = Math.min(1, 3 * da);
      ctx.beginPath();
      for (let i = 0; i < punkte.length; i += 2) {
        const x = punkte[i];
        const y = punkte[i + 1];
        const ton = tonBei(grob, (x - lage.x) / lage.b, (y - lage.y) / lage.h);
        const r = VOLL * abstand * Math.sqrt(anteilAus(ton, toene.hell));
        if (r < FEINSTER_PUNKT) continue;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, 2 * Math.PI);
      }
      ctx.fill();
      ctx.restore();
    };
  };

  const malerFlaeche = (foto: Foto): Fotomaler => {
    const schwelle = art === 'schwelle';
    const vorlage = schwelle ? glaette(foto, GROB) : foto;
    // Das gefärbte Foto hängt nur an den Farben. Es entsteht mit dem ersten Bild und neu, wenn sie sich ändern.
    let bild: HTMLCanvasElement | null = null;
    let [grund, schrift] = ['', ''];
    return (ctx, { t, farben }, da) => {
      if (grund !== farben.grund || schrift !== farben.schrift) {
        ({ grund, schrift } = farben);
        bild = gefaerbtes(vorlage, farben, umfang, schwelle);
      }
      stelleFoto(foto, t);
      ctx.save();
      ctx.clip(weg);
      ctx.fillStyle = farben.schrift;
      ctx.fillRect(feld.x, feld.y, feld.w, feld.h);
      ctx.globalAlpha = da;
      if (bild) ctx.drawImage(bild, lage.x, lage.y, lage.b, lage.h);
      ctx.restore();
    };
  };

  let maler: Fotomaler | null = null;
  let da = 0;
  return {
    bahnen,
    groesse,
    punkte: punkte.length / 2,
    zeige: (foto, sofort) => {
      // Ein zweites Foto käme sonst über einen Blitz aus vollen Buchstaben.
      if (sofort || maler) da = 1;
      maler = art === 'raster' ? malerRaster(foto) : malerFlaeche(foto);
    },
    zeichne: (ctx, a) => {
      if (maler && da < 1) da = a.ruhig ? 1 : Math.min(1, da + a.dt / EINBLENDEN);
      if (maler && da > 0) {
        maler(ctx, a, weich(da));
        return;
      }
      ctx.fillStyle = a.farben.schrift;
      ctx.fill(weg);
    },
  };
}

// ---------------------------------------------------------------- Karte

/** Die Vorgaben des Experiments. Sie sind auf der Karte nicht wählbar. */
const STAERKE = 0.65;
const UMFANG = 0.9;
const RASTER = 5.5;
const FAHRT = 3;
/** Mehr Luft als das bleibt nicht zwischen den Bahnen. */
const WEITESTE_LUECKE = 48;

/** Wie weit die beiden Halte vom Ruhepunkt weg liegen, als Anteil des Überstands. */
const VERSATZ = { weit: 0.42, zurueck: 0.4, weiter: 0.8 };
/** Ist an der engen Seite weniger Platz als das, liegt auch der zweite Halt auf der freien Seite. */
const ENG = 0.2;

/** Zwei Stellen neben `p`: die eine auf der freien Seite, die andere gegenüber oder, am Rand, noch weiter auf der freien. */
function nachbarn(p: number): [number, number] {
  const frei = p <= 0.5 ? 1 : -1;
  const platz = Math.min(p, 1 - p);
  return [p + frei * VERSATZ.weit, platz < ENG ? p + frei * VERSATZ.weiter : begrenzt(p - frei * VERSATZ.zurueck)];
}

/** Die Fahrt um den gewählten Ausschnitt. Waagerecht und senkrecht wechseln sich die Stellen ab, so liegt nie alles auf einer Linie. */
function halteUm({ x, y }: Bildwahl['punkt']): Ausschnitt[] {
  const [u1, u2] = nachbarn(x);
  const [v2, v1] = nachbarn(y);
  return [{ u: x, v: y, nah: 1 }, { u: u1, v: v1, nah: 1.12 }, { u: u2, v: v2, nah: 1.3 }];
}

/** Zeiten der Station, unabhängig von Bild und Ausschnitt. */
export const FENSTER: Pick<Effekt, 'periode' | 'standbild' | 'ruhe'> = zeitenFuer(3, FAHRT);

/**
 * Baut das Fenster einer Karte. `v.name` ist, was im Fenster steht: dasselbe wie im Auftakt, auf denselben Bahnen.
 * Ändern sich Ausschnitt oder Behandlung, wird neu gebaut und dasselbe Foto mit `sofort` wieder gezeigt.
 */
export function baueFenster({ umriss, feld, name }: Vorgabe, { punkt, art }: Bildwahl): FensterZeichner {
  const messe = (bahn: string) => kantenVon(setzeText(umriss, bahn), () => umriss.normal.breite, () => 0.5);
  const { zeige, zeichne } = baueKern({ umriss, feld }, {
    art, staerke: STAERKE, umfang: UMFANG, abstand: RASTER, fahrt: FAHRT, halte: halteUm(punkt), weiteste: WEITESTE_LUECKE, tiefer: RASTER,
    aufteilungen: wiederholt(teileBahnen(name, feld, messe)),
  });
  return { zeige, zeichne };
}
