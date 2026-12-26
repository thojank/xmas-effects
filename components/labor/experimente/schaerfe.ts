// Schärfe (T7, teilweise Unschärfe): Ein Plakat aus Gruß und Name, jede Zeile füllt die Breite. Die Schärfe wandert
// wie beim Scharfstellen einer Kamera von Zeile zu Zeile. Was nicht scharf ist, wird weich, etwas größer und blasser.
// Der Gruß hängt an der Oberkante, der Name steht auf der Fußkante: Bleibt Höhe übrig, liegt sie dazwischen.
//
// Eine Runde: vom Namen zur Zeile darüber, zur ersten Zeile, dann ganz aus dem Plakat hinaus (alles ist weich und
// groß), zuletzt mit einem Zug zurück auf den Namen. Dabei fährt die Schärfe über ihr Ziel hinaus und kommt zurück,
// wie ein Objektiv, das seinen Punkt sucht. Am Ruhepunkt ist der Name scharf. Der Gruß bleibt je nach Wahl leicht
// weich oder wird ebenfalls scharf.
//
// Jede Zeile ist eine weiche Fläche. Alles läuft über `hilfen.weich`, direkt gezeichnet wird nichts.

import { namenszeilen, verbindeTeile } from '../../effekte/vertrag';
import { versalien, type Feld, type Umriss } from '../../umriss';
import { setzeZeilen, type Zeile } from '../satz';
import { wahl, zahl, type Experiment } from '../vertrag';

const RUHE = 2.4;
/** Lage der Zeilen auf der Stärkeachse. */
const STAERKE = 0.8;
/** Halte je Runde außer dem Ruhepunkt: Zeile über dem Namen, erste Zeile, außerhalb. Der vierte Schritt führt zurück. */
const SCHRITTE = 4;
/** Dauer eines Schritts bei Tempo 1. */
const SCHRITT = 1.2;
/** Anteil eines Schritts, in dem die Schärfe fährt. */
const FAHRT = 0.7;
/** Wie weit die Schärfe über ihr Ziel hinausfährt, bevor sie zurückkommt. */
const SCHWUNG = 1.4;
/** Die Schärfe fährt langsam an, anders als eine Raste: Ein Objektiv hat Masse. */
const ANLAUF = 1.6;
/** Um diesen Anteil ist eine ganz unscharfe Zeile größer. */
const WUCHS = 0.06;
/** Um diesen Anteil ist eine ganz unscharfe Zeile blasser. */
const BLASS = 0.25;
/** Anteil der vollen Unschärfe, den der Gruß am Ruhepunkt in der Fassung „leicht weich“ behält. */
const LEICHT = 0.14;
/** Ein Umbruch am Bindestrich zählt wie eine um diesen Anteil kleinere Schrift: Zwischen Wörtern bricht es sich besser. */
const AM_STRICH = 0.8;

/** Fährt von 0 nach 1, erst langsam, dann über 1 hinaus und zurück. */
function stelleScharf(x: number): number {
  const c = Math.max(0, Math.min(1, x)) ** ANLAUF - 1;
  return 1 + (SCHWUNG + 1) * c * c * c + SCHWUNG * c * c;
}

/** Alle Arten, Namensteile der Reihe nach auf Zeilen zu verteilen. Bei höchstens vier Teilen sind das acht. */
function teilungen(teile: readonly string[]): string[][] {
  const arten: string[][] = [];
  for (let schnitte = 0; schnitte < 2 ** Math.max(0, teile.length - 1); schnitte++) {
    const zeilen: string[][] = [[]];
    teile.forEach((teil, i) => {
      zeilen[zeilen.length - 1].push(teil);
      if (i < teile.length - 1 && schnitte & (1 << i)) zeilen.push([]);
    });
    arten.push(zeilen.map(verbindeTeile));
  }
  return arten;
}

/**
 * Setzt Gruß und Namen als Plakat. Von allen Teilungen des Namens gilt die, bei der seine kleinste Zeile am größten
 * bleibt: Viele kurze Zeilen machen den Block zu hoch, dann schrumpft alles, eine einzige lange Zeile wird winzig.
 */
function setzePlakat(umriss: Umriss, gruss: readonly string[], name: string, raum: Feld): { zeilen: Zeile[]; erster: number } {
  let beste = { zeilen: [] as Zeile[], erster: 0 };
  let groesste = 0;
  for (const texte of teilungen(namenszeilen(name))) {
    const zeilen = setzeZeilen(umriss, [...gruss, ...texte], raum, STAERKE);
    // Der Name ist immer zeichenbar. Fehlt eine Zeile, dann eine des Grußes.
    const erster = zeilen.length - texte.length;
    const striche = texte.filter((text) => text.endsWith('-')).length;
    const wert = Math.min(...zeilen.slice(Math.max(0, erster)).map((zeile) => zeile.groesse)) * AM_STRICH ** striche;
    // Bei Gleichstand gewinnt die Teilung mit weniger Zeilen, sie kommt zuerst.
    if (erster >= 0 && wert > groesste * 1.02) {
      beste = { zeilen, erster };
      groesste = wert;
    }
  }
  return beste;
}

export const schaerfe: Experiment = {
  id: 'schaerfe',
  name: 'Schärfe',
  punkt: 'T7',
  satz: 'Ein Plakat aus Gruß und Name. Die Schärfe wandert wie bei einer Kamera von Zeile zu Zeile, fährt über ihr Ziel hinaus und findet den Namen.',
  weich: true,
  regler: [
    { id: 'radius', name: 'Größte Unschärfe', min: 2, max: 32, schritt: 1, standard: 16, einheit: 'px' },
    { id: 'tempo', name: 'Tempo', min: 0.5, max: 2, schritt: 0.05, standard: 1 },
    { id: 'zone', name: 'Breite der scharfen Zone', min: 0.5, max: 4, schritt: 0.25, standard: 1.5, einheit: 'Zeilen' },
  ],
  wahlen: [
    { id: 'ruhe', name: 'Gruß am Ruhepunkt', standard: 'weich', werte: [{ wert: 'weich', name: 'leicht weich' }, { wert: 'scharf', name: 'scharf' }] },
  ],
  effekt: (werte, { gruss, weich }) => {
    const radius = zahl(werte, 'radius');
    const schritt = SCHRITT / zahl(werte, 'tempo');
    const zone = zahl(werte, 'zone');
    const allesScharf = wahl(werte, 'ruhe') === 'scharf';
    const periode = SCHRITTE * schritt + RUHE;
    const ruhe = { von: (SCHRITTE - 1 + FAHRT) * schritt, bis: periode };

    return {
      periode,
      ruhe,
      standbild: (ruhe.von + ruhe.bis) / 2,
      baue: ({ feld: f, umriss, name, sprache }) => {
        // Unten bleibt Platz für den weichen, vergrößerten Rand der letzten Zeile, damit die Fußkante nichts anschneidet.
        const raum = { ...f, h: Math.max(1, f.h - 2.4 * radius - 6) };
        const { zeilen, erster } = setzePlakat(umriss, gruss.map((zeile) => versalien(umriss, zeile, sprache)), versalien(umriss, name, sprache), raum);
        if (!zeilen.length) return { zeichne: () => undefined };
        const letzter = zeilen.length - 1;
        const flaechen = zeilen.map((zeile) => weich.flaeche(zeile.breite, zeile.hoehe, (ctx) => zeile.male(ctx, 0, 0), radius));
        // Freie Höhe liegt zwischen Gruß und Name, nicht unter dem Block. Ein geschrumpfter Block steht mittig.
        const frei = Math.max(0, raum.h - (zeilen[letzter].y + zeilen[letzter].hoehe - f.y));
        const mitteX = f.x + f.w / 2;

        // Die scharfe Spanne je Halt, von Zeile bis Zeile. Außerhalb liegt sie so weit vor dem Plakat, dass alles weich ist.
        const heim: readonly [number, number] = [allesScharf ? 0 : erster, letzter];
        const davor = Math.max(0, erster - 1);
        const halte: readonly (readonly [number, number])[] = [heim, [davor, davor], [0, 0], [-zone, -zone], heim];

        return {
          befund: `${zeilen.length} Zeilen, Name ${Math.round(Math.min(...zeilen.slice(erster).map((zeile) => zeile.groesse)))} bis ${Math.round(Math.max(...zeilen.slice(erster).map((zeile) => zeile.groesse)))} px`,
          zeichne: (ctx, a) => {
            const zeit = ((a.t % periode) + periode) % periode;
            const nr = Math.min(SCHRITTE - 1, Math.floor(zeit / schritt));
            const zug = zeit >= SCHRITTE * schritt ? 1 : stelleScharf((zeit - nr * schritt) / (FAHRT * schritt));
            const von = halte[nr][0] + (halte[nr + 1][0] - halte[nr][0]) * zug;
            const bis = halte[nr][1] + (halte[nr + 1][1] - halte[nr][1]) * zug;
            // Wie nah die Schärfe am Ruhepunkt ist. Dort bleibt der Gruß nur leicht weich.
            const daheim = Math.min(1, Math.max(0, nr === 0 ? 1 - zug : nr === SCHRITTE - 1 ? zug : 0));
            const rest = 1 - (1 - LEICHT) * daheim;
            weich.beginne(ctx);
            zeilen.forEach((zeile, i) => {
              const fern = Math.min(1, Math.max(0, von - i, i - bis) / zone) * rest;
              flaechen[i].zeige({
                x: mitteX,
                y: zeile.y + zeile.hoehe / 2 + (i >= erster ? frei : 0),
                farbe: i >= erster ? a.farben.akzent : a.farben.schrift,
                radius: radius * fern,
                alpha: 1 - BLASS * fern,
                massstab: 1 + WUCHS * fern,
              });
            });
            weich.beende();
          },
        };
      },
    };
  },
};
