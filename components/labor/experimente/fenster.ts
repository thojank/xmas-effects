// Fenster (Stufe 1 aus `docs/konzept-bilder.md`): Der Name steht quer und füllt das Format, seine Buchstaben sind das
// Fenster zu einem Foto. Der Name bewegt sich nie. Dahinter fährt das Foto wie unter einer Kamera: Es gleitet zu einem
// Ausschnitt, fährt ein wenig darüber hinaus, setzt sich und bleibt kurz stehen. Der letzte Halt ist der Ruhepunkt.
//
// Das Foto ist nie bunt. Aus ihm kommt nur Helligkeit, die Farben sind Grund und Schrift der Karte. In allen drei
// Behandlungen reicht der Ton nie bis zum Grund: `farbtoene` sucht den schwächsten Ton, der noch den Mindestabstand
// hält, und füllt damit den ganzen Buchstaben. Deshalb bleibt seine Kante überall zu sehen, auch wo das Foto leer ist.
//
// Ohne Foto (nicht geladen) steht der Name voll in der Schriftfarbe.

import { kontrast, type Farben } from '@/lib/farben';
import { lageAufAchse, schriftZu } from '@/lib/schriften';
import { namenszeilen, weich, type Ctx } from '../../effekte/vertrag';
import { kantenVon, setzeText, stelleQuer, zeichneQuer, type Feld, type Satz, type Umriss } from '../../umriss';
import { fotoZu, glaette, ladeFoto, mittele, tonBei, type Foto } from '../foto';
import { teilungen } from '../satz';
import { mischeFarbe, wahl, zahl, type Experiment } from '../vertrag';

const ORDNER = '/labor/fenster/';
const adresseZu = (foto: string) => `${ORDNER}${foto}.jpg`;

/** Dauer des Ruhepunkts und der beiden Halte dazwischen, in Sekunden. */
const RUHE = 2.6;
const HALT = 0.5;
/** Dauer einer Fahrt bei Tempo 1. */
const FAHRT = 3;
/** Wie weit eine Fahrt über ihr Ziel hinausgeht. 1 sind rund vier Prozent des Wegs. */
const SCHWUNG = 1;

/**
 * Ausschnitt: `u` und `v` sagen, welcher Anteil des Überstands links und oben liegt, `nah` vergrößert. Der erste ist
 * der Ruhepunkt und zeigt, worum es im Bild geht.
 */
type Ausschnitt = { u: number; v: number; nah: number };
const HALTE: Readonly<Record<string, readonly [Ausschnitt, Ausschnitt, Ausschnitt]>> = {
  landschaft: [{ u: 0.52, v: 0.5, nah: 1 }, { u: 0.08, v: 0.5, nah: 1.12 }, { u: 0.9, v: 0.35, nah: 1.3 }],
  bauwerk: [{ u: 0.42, v: 0.5, nah: 1 }, { u: 0.06, v: 0.55, nah: 1.15 }, { u: 0.75, v: 0.1, nah: 1.3 }],
  stillleben: [{ u: 0.45, v: 0.5, nah: 1 }, { u: 0.95, v: 0.45, nah: 1.15 }, { u: 0.1, v: 0.8, nah: 1.3 }],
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
const HOECHSTENS_BAHNEN = 4;
/** Um so viel mehr muss eine schmalere oder wiederholte Fassung füllen, damit sie den Vorzug bekommt. */
const VORTEIL = 0.02;
const LUECKE = 12;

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
 * Setzt den Namen quer. Von allen Arten, seine Teile auf Bahnen zu verteilen, und allen Breiten der Schrift gilt die,
 * die am meisten Fläche füllt. Ein Name aus einem Wort darf dafür mehrmals nebeneinanderstehen.
 */
function setzeName(umriss: Umriss, name: string, feld: Feld, staerke: number): { weg: Path2D; bahnen: number; groesse: number } {
  const gedreht = feld.w <= feld.h;
  const kantenVonBahnen = (saetze: readonly Satz[], breite: number) => saetze.map((satz) => kantenVon(satz, () => breite, () => staerke));
  /** Anteil der Fläche, den die Bahnen füllen. Brauchen sie mehr als die Breite, schrumpfen sie auch in der Höhe. */
  const fuellt = (saetze: readonly Satz[], breite: number) => {
    const hoehen = kantenVonBahnen(saetze, breite).reduce((summe, k) => summe + ((k.oben - k.unten) * feld.h) / (k.rechts - k.links), 0);
    const bedarf = hoehen / (feld.w - LUECKE * (saetze.length - 1));
    return bedarf <= 1 ? bedarf : bedarf ** -2;
  };
  const teile = namenszeilen(name);
  // Die Teilung in lauter einzelne Teile kommt zuerst: Bei fast gleicher Fläche bleibt es dabei.
  const texte = teile.length === 1 ? Array.from({ length: HOECHSTENS_BAHNEN }, (_, i) => Array.from({ length: i + 1 }, () => name)) : teilungen(teile).reverse();
  const fassungen = texte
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
  const lagen = stelleQuer(kantenVonBahnen(bahnen, breite), feld, { gedreht, luecke: LUECKE });
  return {
    weg: alsPfad((ctx) => zeichneQuer(ctx, bahnen, feld, { gedreht, breite, luecke: LUECKE, staerke: () => staerke })),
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

export const fenster: Experiment = {
  id: 'fenster',
  name: 'Fenster',
  punkt: 'Bildprobe',
  satz: 'Der Name steht quer und still, seine Buchstaben sind das Fenster zu einem Foto. Das Foto fährt langsam dahinter vorbei, immer in den Farben der Karte.',
  regler: [
    { id: 'staerke', name: 'Schriftstärke', min: 0, max: 1, schritt: 0.05, standard: 0.65 },
    { id: 'tempo', name: 'Tempo der Bewegung', min: 0.5, max: 2, schritt: 0.05, standard: 1 },
    { id: 'umfang', name: 'Tonumfang', min: 0.2, max: 1, schritt: 0.05, standard: 0.9 },
    { id: 'raster', name: 'Rastergröße', min: 3, max: 16, schritt: 0.5, standard: 5.5, einheit: 'px' },
  ],
  wahlen: [
    { id: 'art', name: 'Behandlung', standard: 'raster', werte: [{ wert: 'duoton', name: 'Duoton' }, { wert: 'raster', name: 'Raster' }, { wert: 'schwelle', name: 'Schwelle' }] },
    { id: 'foto', name: 'Foto', standard: 'landschaft', werte: [{ wert: 'landschaft', name: 'Landschaft' }, { wert: 'bauwerk', name: 'Bauwerk' }, { wert: 'stillleben', name: 'Stillleben' }] },
  ],
  lade: (werte) => ladeFoto(adresseZu(wahl(werte, 'foto'))),
  effekt: (werte) => {
    const staerke = zahl(werte, 'staerke');
    const umfang = zahl(werte, 'umfang');
    const abstand = zahl(werte, 'raster');
    const art = wahl(werte, 'art');
    const motiv = wahl(werte, 'foto');
    const fahrt = FAHRT / zahl(werte, 'tempo');
    const halte = HALTE[motiv];
    const periode = halte.length * fahrt + (halte.length - 1) * HALT + RUHE;
    const ruhe = { von: periode - RUHE, bis: periode };

    /** Der Ausschnitt zur Zeit `t`: drei Fahrten, dazwischen kurze Halte, am Ende der Ruhepunkt. */
    const blick = (t: number): Ausschnitt => {
      const zeit = ((t % periode) + periode) % periode;
      const nr = Math.min(halte.length - 1, Math.floor(zeit / (fahrt + HALT)));
      const zug = gleite((zeit - nr * (fahrt + HALT)) / fahrt);
      const von = halte[nr];
      const nach = halte[(nr + 1) % halte.length];
      const zwischen = (a: number, b: number) => a + (b - a) * zug;
      const rand = (x: number) => Math.min(1, Math.max(0, x));
      return { u: rand(zwischen(von.u, nach.u)), v: rand(zwischen(von.v, nach.v)), nah: Math.max(1, zwischen(von.nah, nach.nah)) };
    };

    return {
      periode,
      ruhe,
      standbild: (ruhe.von + ruhe.bis) / 2,
      baue: ({ feld, umriss, name }) => {
        const { weg, bahnen, groesse } = setzeName(umriss, name, feld, staerke);
        const satz = `${bahnen} ${bahnen === 1 ? 'Bahn' : 'Bahnen'}, Schrift bis ${Math.round(groesse)} px`;
        const foto = fotoZu(adresseZu(motiv));
        if (!foto) {
          return {
            befund: `${satz}. Das Foto ließ sich nicht laden, der Name steht ohne Bild.`,
            zeichne: (ctx, a) => {
              ctx.fillStyle = a.farben.schrift;
              ctx.fill(weg);
            },
          };
        }

        // Das Foto deckt immer das ganze Feld. Was übersteht, ist der Weg, den es fahren kann.
        const deckt = Math.max(feld.w / foto.breite, feld.h / foto.hoehe);
        const lageZu = (t: number) => {
          const { u, v, nah } = blick(t);
          const [b, h] = [foto.breite * deckt * nah, foto.hoehe * deckt * nah];
          return { x: feld.x - (b - feld.w) * u, y: feld.y - (h - feld.h) * v, b, h };
        };

        if (art === 'raster') {
          const punkte = rasterpunkte(weg, feld.w + 2 * feld.x, feld.y + feld.h, abstand);
          const grob = mittele(foto, abstand / deckt / 2);
          return {
            befund: `${satz}, ${punkte.length / 2} Rasterpunkte`,
            zeichne: (ctx, a) => {
              const { schwach, stark } = farbtoene(a.farben, umfang);
              const hell = istHell(a.farben);
              const lage = lageZu(a.t);
              ctx.save();
              ctx.clip(weg);
              ctx.fillStyle = schwach;
              ctx.fillRect(feld.x, feld.y, feld.w, feld.h);
              ctx.fillStyle = stark;
              ctx.beginPath();
              for (let i = 0; i < punkte.length; i += 2) {
                const [x, y] = [punkte[i], punkte[i + 1]];
                const ton = tonBei(grob, (x - lage.x) / lage.b, (y - lage.y) / lage.h);
                const r = VOLL * abstand * Math.sqrt(anteilAus(ton, hell));
                if (r < FEINSTER_PUNKT) continue;
                ctx.moveTo(x + r, y);
                ctx.arc(x, y, r, 0, 2 * Math.PI);
              }
              ctx.fill();
              ctx.restore();
            },
          };
        }

        const schwelle = art === 'schwelle';
        const vorlage = schwelle ? glaette(foto, GROB) : foto;
        // Das gefärbte Foto hängt nur an den Farben. Es entsteht mit dem ersten Bild und neu, wenn sie sich ändern.
        let gefaerbt: { fuer: string; bild: HTMLCanvasElement | null } | null = null;
        return {
          befund: satz,
          zeichne: (ctx, a) => {
            const fuer = `${a.farben.grund} ${a.farben.schrift}`;
            if (gefaerbt?.fuer !== fuer) gefaerbt = { fuer, bild: faerbe(vorlage, a.farben, umfang, schwelle) };
            const lage = lageZu(a.t);
            ctx.save();
            ctx.clip(weg);
            ctx.fillStyle = a.farben.schrift;
            ctx.fillRect(feld.x, feld.y, feld.w, feld.h);
            if (gefaerbt.bild) ctx.drawImage(gefaerbt.bild, lage.x, lage.y, lage.b, lage.h);
            ctx.restore();
          },
        };
      },
    };
  },
};
