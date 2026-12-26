// Feld (T4, Masse): Der Name füllt das Format als Raster. Ein Fleck wandert in Schüben hindurch. Wo er ist, wird die
// Schrift fett, an seinem Rand nimmt die Stärke weich ab. Am Ruhepunkt zieht er sich auf eine Wiederholung in der
// Mitte zusammen: Dort steht der Name einmal fett und in der Akzentfarbe, alles andere ist leicht.
//
// Jede Wiederholung hat eine feste Zelle, bemessen an der fetten Schrift. Leichte Zeichen stehen mittig in ihrer
// Zelle und laufen dadurch weiter, das Raster bleibt stehen, während der Fleck hindurchzieht.
//
// Rechenzeit: Je Zeichen und Bild wird nichts gemischt. `baue` mischt jedes Zeichen des Namens einmal in zwölf
// Stärken, das erste Bild malt sie als kleine Bilder auf einen Bogen, danach kopiert jedes Bild nur noch.

import { kaestenVon, kantenVon, mischeZeichen, pfad, setzeText, versalien, type Form, type Umriss, type Umrisszeichen } from '../../umriss';
import { namenszeilen, weich, zufall, type Ctx } from '../../effekte/vertrag';
import { zahl, type Experiment } from '../vertrag';

/** Vorbereitete Stärken je Zeichen. Mehr Stufen kosten nur Platz auf dem Bogen, keine Zeit je Bild. */
const STUFEN = 12;
/** Leichtes Ende der Stärkeachse, das fette ist 1. Zusammen 90 Prozent des Bereichs. */
const LEICHT = 0.1;
/** Deckkraft der leichtesten Stufe. Die fette deckt ganz. */
const BLASS = 0.62;
/** Zeilenabstand in Versalhöhen. Darunter stießen Umlautpunkte an die Zeile darüber. */
const ZEILE = 1.42;
/** Luft zwischen zwei Zeilen, wenn ein Zeichen höher ragt als üblich, als Anteil seiner Höhe. */
const LUFT = 0.04;
/** Abstand zwischen zwei Wiederholungen in Gevierten. */
const LUECKE = 0.5;
/** Kleinste Schriftgröße in px. */
const KLEINSTE = 12;
/** Passt der ganze Name erst unter diesem Anteil der gewünschten Größe in eine Zeile, wechseln die Zeilen seine Teile ab. */
const TEILEN_AB = 0.75;
/** Jede zweite Zeile ist um diesen Anteil ihrer Zelle versetzt, wie Mauerwerk. */
const VERSATZ = 0.5;
/** Wo die Ruhezeile sitzt, als Anteil der Höhe: etwas über der Mitte. */
const MITTE = 0.45;

const SCHUEBE = 6;
/** Dauer eines Schubs bei Tempo 1. */
const SCHUB = 1.1;
/** Anteil eines Schubs, in dem der Fleck fährt. Den Rest steht er. */
const FAHRT = 0.5;
const RUHE = 2.4;
/** Wie weit der Fleck über sein Ziel hinausschießt, bevor er zurückfedert. */
const SCHWUNG = 1.9;
/** Stationen des Flecks als Anteil von Breite und Höhe, im Zickzack, damit jeder Schub weit führt. */
const STATIONEN: readonly (readonly [number, number])[] = [[0.76, 0.14], [0.22, 0.34], [0.72, 0.64], [0.3, 0.86], [0.66, 0.28]];
const STREUUNG = 0.06;

/** Fährt von 0 nach 1 und schießt dabei über 1 hinaus. */
function schnappe(x: number): number {
  const c = Math.max(0, Math.min(1, x)) - 1;
  return 1 + (SCHWUNG + 1) * c * c * c + SCHWUNG * c * c;
}

type Glyphe = {
  /** Formen von leicht bis fett. */
  stufen: Form[];
  /** Kanten über alle Stufen, gemessen ab der Mitte der Zelle, in Einheiten des Gevierts. */
  x0: number;
  x1: number;
};

type Einheit = {
  /** Glyphe und Mitte der Zelle ab dem linken Rand der sichtbaren Zeile, je sichtbarem Zeichen. */
  zeichen: { glyphe: number; mitte: number }[];
  /** Sichtbare Breite in Einheiten des Gevierts, fett gesetzt. */
  breite: number;
};

/** Ein gesetztes Zeichen im Feld. */
type Platz = { glyphe: number; x: number; y: number; ruhe: boolean };

type Bogen = {
  dichte: number;
  schrift: string;
  akzent: string;
  /** Alle Glyphen in allen Stufen in der Schriftfarbe, eine Zeile je Glyphe, eine Spalte je Stufe. */
  bild: HTMLCanvasElement;
  /** Dasselbe in der Akzentfarbe, für die Wiederholung am Ruhepunkt. */
  betont: HTMLCanvasElement;
  spalte: number;
  zeile: number;
  /** Linke obere Ecke je Platz, auf ganze Pixel des Puffers gelegt. */
  links: Float32Array;
  oben: Float32Array;
};

function setzeEinheit(umriss: Umriss, text: string, breite: number, glyphen: Glyphe[], bekannt: Map<Umrisszeichen, number>): Einheit {
  const satz = setzeText(umriss, text);
  const kanten = kantenVon(satz, () => breite, () => 1);
  const kaesten = kaestenVon(satz, () => breite, () => 1);
  const zeichen: Einheit['zeichen'] = [];
  satz.zeichen.forEach((z, i) => {
    if (!z.p) return;
    let nummer = bekannt.get(z);
    if (nummer === undefined) {
      const stufen = Array.from({ length: STUFEN }, (_, j) => mischeZeichen(z, breite, LEICHT + ((1 - LEICHT) * j) / (STUFEN - 1)));
      nummer = glyphen.push({
        stufen,
        x0: Math.min(...stufen.map((form) => form.x0 - form.b / 2)),
        x1: Math.max(...stufen.map((form) => form.x1 - form.b / 2)),
      }) - 1;
      bekannt.set(z, nummer);
    }
    zeichen.push({ glyphe: nummer, mitte: kaesten[i].mitte - kanten.links });
  });
  return { zeichen, breite: kanten.rechts - kanten.links };
}

/** Sichtbare Breite des fett gesetzten Textes in Einheiten des Gevierts. */
function fetteBreite(umriss: Umriss, text: string, breite: number): number {
  const { links, rechts } = kantenVon(setzeText(umriss, text), () => breite, () => 1);
  return rechts - links;
}

export const feld: Experiment = {
  id: 'feld',
  name: 'Feld',
  punkt: 'T4',
  satz: 'Der Name als Raster. Ein Fleck aus fetter Schrift wandert in Schüben hindurch und rastet auf einer Zeile ein.',
  regler: [
    { id: 'dichte', name: 'Dichte', min: 14, max: 34, schritt: 1, standard: 24, einheit: 'Zeilen je Breite' },
    { id: 'fleck', name: 'Größe des Flecks', min: 0.1, max: 0.6, schritt: 0.02, standard: 0.3, einheit: 'der Breite' },
    { id: 'tempo', name: 'Tempo', min: 0.5, max: 2, schritt: 0.05, standard: 1 },
    { id: 'kante', name: 'Härte der Kante', min: 0, max: 1, schritt: 0.05, standard: 0.35 },
  ],
  effekt: (werte) => {
    const schub = SCHUB / zahl(werte, 'tempo');
    const periode = SCHUEBE * schub + RUHE;
    const ruhe = { von: (SCHUEBE - 1 + FAHRT) * schub, bis: periode };
    const fleck = zahl(werte, 'fleck');
    const kern = zahl(werte, 'kante');
    const dichte = zahl(werte, 'dichte');

    return {
      periode,
      ruhe,
      standbild: (ruhe.von + ruhe.bis) / 2,
      baue: ({ feld: f, umriss, name, sprache }) => {
        const W = f.w + 2 * f.x;
        const kante = f.y + f.h;
        const { versal } = umriss.masse;
        const ganz = versalien(umriss, name, sprache);

        // Größe aus der Dichte. Muss der Name dafür schmaler werden, hilft zuerst die Breitenachse, dann erst die Größe.
        const wunsch = (1000 * W) / (dichte * ZEILE * versal);
        const normal = umriss.normal.breite;
        const passt = (breite: number) => (1000 * f.w) / Math.max(1, fetteBreite(umriss, ganz, breite));
        let breite = normal;
        if (umriss.hatBreite && passt(normal) < wunsch) {
          // Die Breite wächst nahezu gleichmäßig mit der Achse. Reicht die Schätzung nicht, gilt das schmale Ende.
          const anteil = (1000 * f.w / wunsch - fetteBreite(umriss, ganz, 0)) / Math.max(1, fetteBreite(umriss, ganz, normal) - fetteBreite(umriss, ganz, 0));
          breite = Math.max(0, normal * Math.min(1, anteil) - 0.02);
          if (passt(breite) < wunsch) breite = 0;
        }
        const teilen = passt(breite) < TEILEN_AB * wunsch;
        const texte = teilen ? namenszeilen(ganz) : [ganz];
        const groesse = Math.max(KLEINSTE, Math.min(wunsch, ...texte.map((text) => (1000 * f.w) / Math.max(1, fetteBreite(umriss, text, breite)))));
        const s = groesse / 1000;

        const glyphen: Glyphe[] = [];
        const bekannt = new Map<Umrisszeichen, number>();
        const einheiten = texte.map((text) => setzeEinheit(umriss, text, breite, glyphen, bekannt)).filter(({ zeichen }) => zeichen.length);
        if (!einheiten.length) return { zeichne: () => undefined };
        const y0 = Math.min(...glyphen.flatMap(({ stufen }) => stufen.map((form) => form.y0)));
        const y1 = Math.max(...glyphen.flatMap(({ stufen }) => stufen.map((form) => form.y1)));
        const abstand = Math.max(ZEILE * versal, (1 + LUFT) * (y1 - y0)) * s;

        // Von unten gesetzt: Die letzte Zeile steht ganz über der Fußkante, oben darf angeschnitten sein.
        const unterste = kante - 1 + y0 * s;
        const zeilen = Math.max(1, Math.ceil((unterste - y0 * s) / abstand));
        const grundlinie = (zeile: number) => unterste - (zeilen - 1 - zeile) * abstand;
        // Die Ruhezeilen: so viele, wie der Name Teile hat, um die optische Mitte.
        const ziel = MITTE * kante - ((einheiten.length - 1) * abstand) / 2 + (versal * s) / 2;
        const erste = Math.max(0, Math.min(zeilen - einheiten.length, Math.round(zeilen - 1 - (unterste - ziel) / abstand)));

        const plaetze: Platz[] = [];
        let wiederholungen = 0;
        for (let zeile = 0; zeile < zeilen; zeile++) {
          const lage = zeile - erste;
          const einheit = einheiten[((lage % einheiten.length) + einheiten.length) % einheiten.length];
          const runde = Math.floor(lage / einheiten.length);
          const zelle = (einheit.breite + LUECKE * 1000) * s;
          const breiteHier = einheit.breite * s;
          const start = (W - breiteHier) / 2 + (runde % 2 ? VERSATZ * zelle : 0);
          const y = grundlinie(zeile);
          for (let k = Math.floor(-(start + breiteHier) / zelle); start + k * zelle < W; k++) {
            const links = start + k * zelle;
            const inRuhe = runde === 0 && k === 0;
            if (links >= 0 && links + breiteHier <= W && y - y1 * s >= 0) wiederholungen++;
            for (const z of einheit.zeichen) {
              const x = links + z.mitte * s;
              const g = glyphen[z.glyphe];
              if (x + g.x1 * s > 0 && x + g.x0 * s < W) plaetze.push({ glyphe: z.glyphe, x, y, ruhe: inRuhe });
            }
          }
        }

        // Der Weg des Flecks: von der Ruhezeile über die Stationen zurück zur Ruhezeile.
        const wuerfel = zufall(20261224 + plaetze.length);
        const streue = () => (wuerfel() - 0.5) * 2 * STREUUNG;
        const heim: readonly [number, number] = [W / 2, grundlinie(erste) + ((einheiten.length - 1) * abstand) / 2 - (versal * s) / 2];
        const weg = [heim, ...STATIONEN.slice(0, SCHUEBE - 1).map(([x, y]): [number, number] => [(x + streue()) * W, (y + streue()) * kante]), heim];
        const radius = Math.max(1, fleck * W);
        const hoch = (versal * s) / 2;

        let bogen: Bogen | null = null;
        const maleBogen = (dichtePuffer: number, schrift: string, akzent: string): Bogen | null => {
          const m = s * dichtePuffer;
          const spalte = Math.ceil(Math.max(...glyphen.map((g) => g.x1 - g.x0)) * m) + 2;
          const zeile = Math.ceil((y1 - y0) * m) + 2;
          const bild = document.createElement('canvas');
          const betont = document.createElement('canvas');
          bild.width = betont.width = spalte * STUFEN;
          bild.height = betont.height = zeile * glyphen.length;
          const male = (flaeche: HTMLCanvasElement, farbe: string): boolean => {
            const stift: Ctx | null = flaeche.getContext('2d');
            if (!stift) return false;
            stift.fillStyle = farbe;
            glyphen.forEach((g, nummer) => {
              g.stufen.forEach((form, j) => {
                const links = j * spalte + 1 - (g.x0 + form.b / 2) * m;
                const grund = nummer * zeile + 1 + y1 * m;
                stift.globalAlpha = BLASS + ((1 - BLASS) * j) / (STUFEN - 1);
                stift.beginPath();
                pfad(stift, form, (x, y) => [links + x * m, grund - y * m]);
                stift.fill();
              });
            });
            stift.globalAlpha = 1;
            return true;
          };
          if (!male(bild, schrift) || !male(betont, akzent)) return null;
          // Jedes Zeichen landet auf ganzen Pixeln des Puffers. Sonst zeichnete der Browser es beim Kopieren weich.
          const raste = (wert: number) => Math.round(wert * dichtePuffer) / dichtePuffer;
          return {
            dichte: dichtePuffer, schrift, akzent, bild, betont, spalte, zeile,
            links: Float32Array.from(plaetze, (p) => raste(p.x + glyphen[p.glyphe].x0 * s) - 1 / dichtePuffer),
            oben: Float32Array.from(plaetze, (p) => raste(p.y - y1 * s) - 1 / dichtePuffer),
          };
        };

        return {
          befund: `${zeilen} Zeilen, ${wiederholungen} ganze Wiederholungen, ${plaetze.length} Zeichen, ${Math.round(groesse)} px`,
          zeichne: (ctx, a) => {
            const dichtePuffer = ctx.getTransform().a;
            const { schrift, akzent } = a.farben;
            if (!bogen || bogen.dichte !== dichtePuffer || bogen.schrift !== schrift || bogen.akzent !== akzent) {
              bogen = maleBogen(dichtePuffer, schrift, akzent);
            }
            if (!bogen) return;
            const { bild, betont, spalte, zeile, links, oben } = bogen;

            // Lage des Flecks und wie weit er zur Ruhezeile zusammengezogen ist.
            const zeit = ((a.t % periode) + periode) % periode;
            const nr = Math.min(SCHUEBE - 1, Math.floor(zeit / schub));
            const fahrt = zeit >= SCHUEBE * schub ? 1 : Math.min(1, (zeit - nr * schub) / (FAHRT * schub));
            const zug = schnappe(fahrt);
            const x = weg[nr][0] + (weg[nr + 1][0] - weg[nr][0]) * zug;
            const y = weg[nr][1] + (weg[nr + 1][1] - weg[nr][1]) * zug;
            const gefasst = nr === SCHUEBE - 1 ? weich((fahrt - 0.5) / 0.5) : nr === 0 ? 1 - weich(fahrt / 0.5) : 0;

            const b = spalte / dichtePuffer;
            const h = zeile / dichtePuffer;
            const farbig = akzent !== schrift;
            for (let i = 0; i < plaetze.length; i++) {
              const p = plaetze[i];
              const d = Math.hypot(p.x - x, p.y - hoch - y) / radius;
              const imFleck = d >= 1 ? 0 : d <= kern ? 1 : 1 - weich((d - kern) / (1 - kern));
              const staerke = imFleck * (1 - gefasst) + (p.ruhe ? gefasst : 0);
              const stufe = Math.round(staerke * (STUFEN - 1));
              const quelleY = p.glyphe * zeile;
              // Ganz in Ruhe steht nur die Akzentfarbe. Darunter schimmerte an den Kanten sonst die Schriftfarbe.
              if (!(farbig && p.ruhe && gefasst >= 1)) ctx.drawImage(bild, stufe * spalte, quelleY, spalte, zeile, links[i], oben[i], b, h);
              if (farbig && p.ruhe && gefasst > 0) {
                ctx.globalAlpha = gefasst;
                ctx.drawImage(betont, stufe * spalte, quelleY, spalte, zeile, links[i], oben[i], b, h);
                ctx.globalAlpha = 1;
              }
            }
          },
        };
      },
    };
  },
};
