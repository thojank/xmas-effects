// Takt (T9, Rhythmus): Die Stichworte kommen einzeln im Takt, ein Wort je Schlag, dazwischen ein harter Schnitt.
// Jedes Wort kommt breiter herein, als das Format ist, schnappt über die Breitenachse auf die Formatbreite zusammen
// und schwingt kurz über. Der Name ist der letzte Schlag, steht in der Akzentfarbe und bleibt stehen.
//
// Jedes Wort steht in einer Zeile, ungetrennt, und füllt die Breite. In die Höhe wird es gestreckt, höchstens um den
// Regler „Streckung“: Kurze Wörter füllen das Format, lange werden ein Band. Das ist der Preis dafür, dass kein
// Wort getrennt wird. Der Name steht in seinen Teilen untereinander, jede Zeile füllt die Breite.
//
// Ohne Breitenachse fährt die Stärke: Das Wort kommt fett und gesperrt herein und schnappt auf leichter und eng.
//
// Kür: Drei Stichworte spielen sich selbst und dauern dafür zwei Schläge. Die Zuordnung hängt an der Stelle des
// Begriffs in der Liste aus `texte.ts`, nicht am deutschen Wort: Eine Übersetzung an derselben Stelle erbt sie.

import { kaestenVon, mischeZeichen, pfad, setzeText, versalien, type Form, type Satz } from '../../umriss';
import { namenszeilen, passeEin, zufall, type Ctx } from '../../effekte/vertrag';
import { laborTexte } from '../texte';
import { zahl, type Experiment } from '../vertrag';

/** Wie ein Wort ankommt. `schlag` ist der Normalfall, die anderen drei sind die Kür. */
type Art = 'schlag' | 'bremst' | 'rieselt' | 'haelt';

/** Stelle des Begriffs in der Liste der Stichworte: Ruhe bremst ab, Schnee rieselt, Pause hält an. */
const KUER: Readonly<Record<number, Art>> = { 0: 'bremst', 5: 'rieselt', 9: 'haelt' };
/** Ein Wort der Kür dauert so viele Schläge. */
const KUERSCHLAEGE = 2;

/** Anteil eines Schlags, in dem ein Wort zusammenschnappt. */
const SCHNAPPEN = 0.6;
/** So viel breiter als das Format kommt ein Wort herein. */
const UEBERBREIT = 1.7;
/** Der Name steht nach dem Schnappen mindestens so lange, in Sekunden. Die Runde endet auf einem ganzen Schlag. */
const RUHE = 2.3;
/** Versatz zwischen den Zeilen des Namens, in Schlägen. */
const VERSATZ = 0.09;
/** Ruhelage auf der Breitenachse: nah am schmalen Ende, mit Luft für das Überschwingen. */
const RUHEBREITE = 0.18;
/** Stärke mit Breitenachse. Ohne Breitenachse ist das die Stärke, mit der ein Wort hereinkommt. */
const FETT = 0.85;
/** Ruhestärke ohne Breitenachse. */
const RUHESTAERKE = 0.5;
/** Beim Überschwingen fährt die Achse so viel mal weiter, als die Breite nachgibt. */
const NACHDRUCK = 5;
/** „Ruhe“ bremst über diesen Anteil ihrer Dauer ab. */
const BREMSWEG = 0.85;
/** „Pause“ schlägt in diesem Anteil eines Schlags auf und steht dann still. */
const AUFSCHLAG = 0.3;
/** „Schnee“: Anteil der Dauer, über den die Zeichen losrieseln, und Anteil, den ein Zeichen fällt. */
const STREUUNG = 0.5;
const FALL = 0.45;
/** Seitliches Pendeln eines fallenden Zeichens als Anteil der Feldbreite. */
const PENDEL = 0.022;
/** Runde Zeichen ragen so weit über Versalhöhe und Grundlinie, als Anteil der Versalhöhe. */
const RUND = 0.06;
/** Abstand zwischen den Zeilen des Namens als Anteil der kleineren Nachbarzeile. */
const LUFT = 0.12;
/** Wo ein Blatt steht, das die Höhe nicht füllt: Anteil des freien Platzes über ihm. Die optische Mitte liegt über der rechnerischen. */
const OBEN = 0.42;

type Verlauf = (i: number) => number;

type Zeile = {
  satz: Satz;
  formen: Form[];
  /** Nullpunkte in Einheiten des Gevierts, und die sichtbaren Kanten. */
  x: Float32Array;
  links: number;
  rechts: number;
  /** Maßstab in px je Einheit, mit dem die ruhende Zeile die Breite füllt. */
  s: number;
  oben: number;
  hoehe: number;
  /** Nur „Schnee“: wann jedes Zeichen losfällt und wohin es pendelt, je 0 bis 1. */
  start: Float32Array;
  seite: Float32Array;
};

/** Was auf einem Schlag steht: ein Stichwort oder der Name. */
type Blatt = { art: Art; von: number; dauer: number; zeilen: Zeile[]; name: boolean; wort: string };

/** Ein Platz im Takt, vor dem Bau: welcher Begriff, wie lange. */
type Platz = { stelle: number; art: Art; schlaege: number };

/** Fährt von 0 nach 1 und schießt dabei um `schwung` über 1 hinaus. */
function schnappe(x: number, schwung: number): number {
  const c = Math.max(0, Math.min(1, x)) - 1;
  return 1 + (schwung + 1) * c * c * c + schwung * c * c;
}

/** Mischt alle Zeichen und reiht sie mit Kerning auf. Danach stehen in `zeile` Nullpunkte und sichtbare Kanten. */
function ordne(zeile: Zeile, breite: Verlauf, staerke: Verlauf): void {
  const { satz, formen, x } = zeile;
  const kaesten = kaestenVon(satz, breite, staerke);
  zeile.links = Infinity;
  zeile.rechts = -Infinity;
  for (let i = 0; i < formen.length; i++) {
    const form = mischeZeichen(satz.zeichen[i], breite(i), staerke(i), formen[i]);
    x[i] = kaesten[i].mitte - form.b / 2;
    if (form.p) {
      zeile.links = Math.min(zeile.links, x[i] + form.x0);
      zeile.rechts = Math.max(zeile.rechts, x[i] + form.x1);
    }
  }
}

/** Wählt die Begriffe für `anzahl` Schläge: zuerst die der Kür, dann die übrigen, gezeigt in der Reihenfolge der Liste. */
function plane(stichworte: number, anzahl: number): Platz[] {
  const alle = Array.from({ length: stichworte }, (_, stelle) => stelle);
  const kuer = alle.filter((stelle) => KUER[stelle]);
  const rest = alle.filter((stelle) => !KUER[stelle]);
  return [...kuer, ...rest].slice(0, anzahl).sort((a, b) => a - b)
    .map((stelle) => ({ stelle, art: KUER[stelle] ?? 'schlag', schlaege: KUER[stelle] ? KUERSCHLAEGE : 1 }));
}

export const takt: Experiment = {
  id: 'takt',
  name: 'Takt',
  punkt: 'T9',
  satz: 'Ein Stichwort je Schlag, hart geschnitten: Es kommt zu breit herein, schnappt auf die Formatbreite zusammen und schwingt über. Der Name ist der letzte Schlag und bleibt stehen.',
  regler: [
    // Bei 160 wechselt das Bild 2,7-mal je Sekunde. Mehr wäre Blinken.
    { id: 'bpm', name: 'Schläge pro Minute', min: 60, max: 160, schritt: 2, standard: 96 },
    { id: 'schwung', name: 'Überschwingen', min: 0, max: 1, schritt: 0.05, standard: 0.5 },
    { id: 'worte', name: 'Zahl der Wörter', min: 3, max: 8, schritt: 1, standard: 5 },
    { id: 'hoehe', name: 'Streckung', min: 1, max: 4, schritt: 0.1, standard: 2.4, einheit: 'fach in die Höhe' },
  ],
  effekt: (werte, hilfen) => {
    const schlag = 60 / zahl(werte, 'bpm');
    const schwung = 3.4 * zahl(werte, 'schwung');
    const strecke = zahl(werte, 'hoehe');
    const stichworte = laborTexte(hilfen.sprache).worte;
    const plaetze = plane(stichworte.length, zahl(werte, 'worte'));
    const vorlauf = plaetze.reduce((summe, platz) => summe + platz.schlaege, 0) * schlag;
    // Der Name hat höchstens vier Zeilen, so lange dauert sein Schnappen samt Versatz höchstens.
    const gesetzt = (SCHNAPPEN + 3 * VERSATZ) * schlag;
    const namensschlaege = Math.ceil((gesetzt + RUHE) / schlag);
    const periode = vorlauf + namensschlaege * schlag;
    const ruhe = { von: vorlauf + gesetzt, bis: periode };

    return {
      periode,
      ruhe,
      standbild: (ruhe.von + ruhe.bis) / 2,
      baue: ({ feld: f, umriss, name, worte, sprache }) => {
        const { versal } = umriss.masse;
        const W = f.w + 2 * f.x;
        const mitBreite = umriss.hatBreite;
        const ruheBreite = mitBreite ? RUHEBREITE : umriss.normal.breite;
        const ruheStaerke = mitBreite ? FETT : RUHESTAERKE;

        // Achsenwerte der Zeile, die gerade gemalt wird. Feste Funktionen, damit je Bild nichts angelegt wird.
        let b = ruheBreite;
        let g = ruheStaerke;
        const jedeBreite: Verlauf = () => b;
        const jedeStaerke: Verlauf = () => g;
        /** `e` ist der Rest des Wegs: 1 beim Hereinkommen, 0 in Ruhe, unter 0 beim Überschwingen. */
        const stelle = (e: number) => {
          const u = e >= 0 ? Math.min(1, e) : Math.max(-1, NACHDRUCK * e);
          if (mitBreite) b = u >= 0 ? ruheBreite + (1 - ruheBreite) * u : ruheBreite * (1 + u);
          else g = u >= 0 ? ruheStaerke + (FETT - ruheStaerke) * u : ruheStaerke * (1 + 0.6 * u);
        };

        const wuerfel = zufall(20261224);
        /** Setzt Texte untereinander: Jede Zeile füllt die Breite, alle sind gleich stark in die Höhe gestreckt. */
        const setze = (texte: readonly string[]): Zeile[] => {
          stelle(0);
          const zeilen = texte.map((text) => setzeText(umriss, text)).filter((satz) => satz.zeichen.some((z) => z.p)).map((satz): Zeile => {
            const n = satz.zeichen.length;
            const zeile: Zeile = {
              satz, formen: satz.zeichen.map((z) => mischeZeichen(z, 0, 0)), x: new Float32Array(n), links: 0, rechts: 0, s: 0, oben: 0, hoehe: 0,
              start: Float32Array.from({ length: n }, () => wuerfel()), seite: Float32Array.from({ length: n }, () => wuerfel()),
            };
            ordne(zeile, jedeBreite, jedeStaerke);
            zeile.s = f.w / (zeile.rechts - zeile.links);
            zeile.hoehe = (1 + 2 * RUND) * versal * zeile.s;
            return zeile;
          });
          if (!zeilen.length) return zeilen;
          const luft = zeilen.slice(1).map((zeile, i) => LUFT * Math.min(zeile.hoehe, zeilen[i].hoehe));
          const natur = zeilen.reduce((summe, zeile) => summe + zeile.hoehe, 0);
          const lueften = (zug: number) => luft.reduce((summe, wert) => summe + wert * Math.min(zug, 1.6), 0);
          // So weit strecken, wie der Regler erlaubt und das Feld hoch ist.
          let zug = Math.min(strecke, f.h / natur);
          zug = Math.min(zug, (f.h - lueften(zug)) / natur);
          let oben = f.y + OBEN * (f.h - natur * zug - lueften(zug));
          zeilen.forEach((zeile, i) => {
            zeile.hoehe *= zug;
            zeile.oben = oben;
            oben += zeile.hoehe + (luft[i] ?? 0) * Math.min(zug, 1.6);
          });
          return zeilen;
        };

        // Die Karte kann eigene Stichworte haben. Dann gilt die Kür nur, wo das Wort der Liste noch dabei ist.
        const eigene = worte.length ? worte : stichworte;
        let von = 0;
        const blaetter: Blatt[] = plaetze.map(({ stelle: nr, art, schlaege }, i) => {
          const dabei = worte.length === 0 || worte.includes(stichworte[nr]);
          const wort = dabei ? stichworte[nr] : eigene[i % eigene.length];
          const blatt: Blatt = { art: dabei ? art : 'schlag', von, dauer: schlaege * schlag, zeilen: setze([versalien(umriss, wort, sprache)]), name: false, wort };
          von += blatt.dauer;
          return blatt;
        });
        blaetter.push({ art: 'schlag', von, dauer: periode - von, zeilen: setze(namenszeilen(versalien(umriss, name, sprache))), name: true, wort: name });

        /** Rest des Wegs für ein Blatt, `seit` Sekunden nach seinem Schnitt. */
        const restweg = (art: Art, seit: number, dauer: number): number => {
          if (art === 'bremst') return (1 - Math.min(1, seit / (BREMSWEG * dauer))) ** 4;
          if (art === 'haelt') return 1 - Math.min(1, seit / (AUFSCHLAG * schlag)) ** 2;
          if (art === 'rieselt') return 0;
          return 1 - schnappe(seit / (SCHNAPPEN * schlag), schwung);
        };

        const male = (ctx: Ctx, zeile: Zeile, e: number, falle: ((i: number) => number) | null) => {
          stelle(e);
          ordne(zeile, jedeBreite, jedeStaerke);
          const { formen } = zeile;
          const breite = zeile.rechts - zeile.links;
          const luecken = formen.length - 1;
          const h = zeile.hoehe / (1 + 2 * RUND);
          const grund = zeile.oben + zeile.hoehe - RUND * h;
          // Beim Hereinkommen behalten die Zeichen ihre Form: Was zur Überbreite fehlt, füllt die Laufweite.
          // Beim Überschwingen geben sie in der Breite nach.
          let ziel = f.w * (e >= 0 ? 1 + (UEBERBREIT - 1) * e : 1 + e);
          let sx = zeile.s;
          let spur = 0;
          if (e >= 0 && luecken > 0) {
            ziel = Math.max(ziel, breite * sx);
            spur = (ziel / sx - breite) / luecken;
          } else {
            sx = ziel / breite;
          }
          const links = W / 2 - ziel / 2;
          let form = formen[0];
          let an = 0;
          let tiefer = 0;
          const ab = (gx: number, gy: number): [number, number] => [an + gx * sx, grund + tiefer - h * passeEin(form, versal, gy)];
          ctx.beginPath();
          for (let i = 0; i < formen.length; i++) {
            form = formen[i];
            if (!form.p) continue;
            tiefer = 0;
            an = links + (zeile.x[i] + i * spur - zeile.links) * sx;
            if (falle) {
              const weg = falle(i);
              if (!(weg > 0)) continue;
              // Von oberhalb des Bildes bis an den Platz, weich gelandet. Unterwegs pendelt das Zeichen.
              const landung = 1 - (1 - Math.min(1, weg)) ** 3;
              tiefer = -(1 - landung) * (zeile.oben + zeile.hoehe);
              an += Math.sin(landung * Math.PI * 2 + zeile.seite[i] * 6.283) * (1 - landung) * PENDEL * W;
            }
            pfad(ctx, form, ab);
          }
          ctx.fill();
        };

        const kuer = blaetter.filter(({ art, zeilen }) => art !== 'schlag' && zeilen.length).map(({ wort }) => wort);
        return {
          befund: `${plaetze.length} Wörter und der Name, Runde ${periode.toFixed(1).replace('.', ',')} s, Schlag ${Math.round(schlag * 1000)} ms, Achse: ${mitBreite ? 'Breite' : 'Stärke und Laufweite'}${kuer.length ? `, Kür: ${kuer.join(', ')}` : ''}`,
          zeichne: (ctx, a) => {
            const zeit = ((a.t % periode) + periode) % periode;
            let blatt = blaetter[blaetter.length - 1];
            for (const kandidat of blaetter) {
              if (zeit < kandidat.von + kandidat.dauer) {
                blatt = kandidat;
                break;
              }
            }
            const seit = zeit - blatt.von;
            ctx.fillStyle = blatt.name ? a.farben.akzent : a.farben.schrift;
            blatt.zeilen.forEach((zeile, nr) => {
              if (blatt.art === 'rieselt') {
                const spanne = FALL * blatt.dauer;
                male(ctx, zeile, 0, (i) => (seit - zeile.start[i] * STREUUNG * blatt.dauer) / spanne + 0.02);
                return;
              }
              male(ctx, zeile, restweg(blatt.art, seit - (blatt.name ? nr * VERSATZ * schlag : 0), blatt.dauer), null);
            });
          },
        };
      },
    };
  },
};
