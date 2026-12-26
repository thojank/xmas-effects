// Die zwei Szenen der Prüfseite `/versand/labor/unschaerfe`. Sie sind Experimente wie alle anderen, stehen aber
// nicht im Register des Labors: Sie zeigen die Wege, nicht eine Idee.

import { namenszeilen, weich as sanft } from '../../effekte/vertrag';
import { versalien } from '../../umriss';
import { setzeZeilen } from '../satz';
import { zahl, type Experiment } from '../vertrag';

const RUHE = 2.4;
/** Lage der Zeilen auf der Stärkeachse. */
const STAERKE = 0.8;
/** Anteil eines Schritts, in dem die Schärfe fährt. */
const FAHRT = 0.55;
const SCHWUNG = 1.6;

/** Fährt von 0 nach 1 und schießt dabei über 1 hinaus. */
function schnappe(x: number): number {
  const c = Math.max(0, Math.min(1, x)) - 1;
  return 1 + (SCHWUNG + 1) * c * c * c + SCHWUNG * c * c;
}

/** Eine Zeile scharf, die Nachbarn zunehmend unscharf, die Schärfe wandert in Schritten und hält auf dem Namen. */
export const schaerfeprobe: Experiment = {
  id: 'schaerfe',
  name: 'Schärfe wandert',
  punkt: 'T3',
  satz: 'Eine Zeile ist scharf, zwei darüber und darunter werden zunehmend unscharf. Die Schärfe wandert und hält auf dem Namen.',
  weich: true,
  regler: [
    { id: 'radius', name: 'Größte Unschärfe', min: 2, max: 32, schritt: 1, standard: 14, einheit: 'px' },
    { id: 'schritt', name: 'Dauer je Schritt', min: 0.4, max: 2, schritt: 0.1, standard: 0.9, einheit: 's' },
    { id: 'wuchs', name: 'Unscharfes wird größer', min: 0, max: 0.2, schritt: 0.01, standard: 0.04 },
  ],
  effekt: (werte, { gruss, weich }) => {
    const radius = zahl(werte, 'radius');
    const schritt = zahl(werte, 'schritt');
    const wuchs = zahl(werte, 'wuchs');
    return {
      // Vorläufig, die Zahl der Schritte hängt an der Zahl der Zeilen. `baue` rechnet mit denselben Formeln.
      periode: 5 * schritt + RUHE,
      ruhe: { von: (4 + FAHRT) * schritt, bis: 5 * schritt + RUHE },
      standbild: (4 + FAHRT) * schritt + RUHE / 2,
      baue: ({ feld, umriss, name, worte, sprache }) => {
        const namen = namenszeilen(versalien(umriss, name, sprache));
        const texte = [...gruss.map((zeile) => versalien(umriss, zeile, sprache)), ...namen, ...worte.slice(0, 2).map((wort) => versalien(umriss, wort, sprache))];
        // Unten bleibt Platz für den weichen Rand der letzten Zeile, damit die Fußkante nichts anschneidet.
        const zeilen = setzeZeilen(umriss, texte, { ...feld, h: feld.h - 2.2 * radius }, STAERKE);
        const erster = gruss.length;
        const letzter = erster + namen.length - 1;
        const flaechen = zeilen.map((zeile) => weich.flaeche(zeile.breite, zeile.hoehe, (ctx) => zeile.male(ctx, 0, 0), radius));
        // Fünf Halte: unter dem Namen, ganz unten, ganz oben, über dem Namen, der Name. Bei wenigen Zeilen fallen Halte zusammen.
        const ende = zeilen.length - 1;
        const halte: [number, number][] = [
          [erster, letzter], [Math.min(ende, letzter + 1), Math.min(ende, letzter + 1)], [ende, ende], [0, 0],
          [Math.max(0, erster - 1), Math.max(0, erster - 1)], [erster, letzter],
        ];
        const periode = 5 * schritt + RUHE;
        return {
          befund: `${zeilen.length} Flächen, größte ${Math.round(Math.max(...zeilen.map((zeile) => zeile.hoehe)))} px hoch`,
          zeichne: (ctx, a) => {
            const zeit = ((a.t % periode) + periode) % periode;
            const nr = Math.min(4, Math.floor(zeit / schritt));
            const zug = zeit >= 5 * schritt ? 1 : schnappe((zeit - nr * schritt) / (FAHRT * schritt));
            const von = halte[nr][0] + (halte[nr + 1][0] - halte[nr][0]) * zug;
            const bis = halte[nr][1] + (halte[nr + 1][1] - halte[nr][1]) * zug;
            weich.beginne(ctx);
            zeilen.forEach((zeile, i) => {
              const fern = Math.min(1, Math.max(0, von - i, i - bis) / 2);
              flaechen[i].zeige({
                x: zeile.x + zeile.breite / 2,
                y: zeile.y + zeile.hoehe / 2,
                farbe: i >= erster && i <= letzter ? a.farben.akzent : a.farben.schrift,
                radius: radius * fern,
                alpha: 1 - 0.3 * fern,
                massstab: 1 + wuchs * fern,
              });
            });
            weich.beende();
          },
        };
      },
    };
  },
};

/** Der Gruß zerfließt und zieht sich zum Namen zusammen: Unschärfe plus harte Schwelle, ohne Durchblenden. */
export const schmelzprobe: Experiment = {
  id: 'schmelze',
  name: 'Schmelzen',
  punkt: 'T3',
  satz: 'Der Gruß zerfließt zum Namen und zurück: Unschärfe plus harte Schwelle zwischen zwei Formen, kein Durchblenden.',
  weich: true,
  regler: [
    { id: 'zaehigkeit', name: 'Zähigkeit', min: 0, max: 1, schritt: 0.05, standard: 0.7 },
    { id: 'dauer', name: 'Dauer des Übergangs', min: 0.5, max: 4, schritt: 0.1, standard: 1.6, einheit: 's' },
    { id: 'radius', name: 'Größte Unschärfe', min: 4, max: 32, schritt: 1, standard: 16, einheit: 'px' },
  ],
  effekt: (werte, { gruss, weich }) => {
    const zaehigkeit = zahl(werte, 'zaehigkeit');
    const dauer = zahl(werte, 'dauer');
    const radius = zahl(werte, 'radius');
    /** So lange steht der Gruß am Anfang der Runde. */
    const halt = 1;
    const periode = halt + 2 * dauer + RUHE;
    const ruhe = { von: halt + dauer, bis: halt + dauer + RUHE };
    return {
      periode,
      ruhe,
      standbild: (ruhe.von + ruhe.bis) / 2,
      baue: ({ feld, umriss, name, sprache }) => {
        const raum = { x: 0, y: 0, w: feld.w, h: feld.h };
        const a = setzeZeilen(umriss, gruss.map((zeile) => versalien(umriss, zeile, sprache)), raum, STAERKE);
        const b = setzeZeilen(umriss, namenszeilen(versalien(umriss, name, sprache)), raum, STAERKE);
        const unten = (zeilen: typeof a) => Math.max(0, ...zeilen.map((zeile) => zeile.y + zeile.hoehe));
        const hoehe = Math.max(1, unten(a), unten(b));
        // Beide Formen stehen mittig in derselben Fläche, die kleinere rückt nach unten.
        const male = (zeilen: typeof a) => (ctx: CanvasRenderingContext2D) => {
          const ab = (hoehe - unten(zeilen)) / 2;
          for (const zeile of zeilen) zeile.male(ctx, zeile.x, zeile.y + ab);
        };
        const form = weich.schmelze(feld.w, hoehe, male(a), male(b), radius);
        return {
          befund: `Fläche ${Math.round(feld.w)} × ${Math.round(hoehe)} px`,
          zeichne: (ctx, augenblick) => {
            const zeit = ((augenblick.t % periode) + periode) % periode;
            const hin = sanft((zeit - halt) / dauer);
            const her = sanft((zeit - ruhe.bis) / dauer);
            weich.beginne(ctx);
            form.zeige({
              x: feld.x + feld.w / 2,
              y: feld.y + Math.min(feld.h, hoehe) / 2 + Math.max(0, (feld.h - hoehe) * 0.4),
              farbe: augenblick.farben.schrift,
              k: zeit < ruhe.bis ? hin : 1 - her,
              zaehigkeit,
            });
            weich.beende();
          },
        };
      },
    };
  },
};

export const PRUEFSZENEN: readonly Experiment[] = [schaerfeprobe, schmelzprobe];
