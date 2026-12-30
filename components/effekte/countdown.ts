// Countdown (Baustein `countdown`): Fünf Ziffern in fünf Schriften, jede schwillt von fein zu fett. Danach stehen Gruß
// und Name da und werden Buchstabe für Buchstabe kräftig.
//
// Bewegt wird nur die Stärke. Größe und Platz jeder Ziffer und jedes Buchstabens stammen aus der fetten Form und stehen
// ab `baue` fest.

import { mischeZeichen, versalien, type Feld, type Umriss } from '../umriss';
import { COUNTDOWNZIFFERN } from './countdownziffern';
import { setzeBlock, zeichneSatz, zeichneZeichen, type Block } from './satz';
import { namenszeilen, nurZeichenbares, verbindeTeile, weich, type Effekt } from './vertrag';

const PERIODE = 9.5;
const RUHE = { von: 6.9, bis: 9 };

/** Sekunden je Ziffer. Schneller würde aus dem Wechsel ein Blinken. */
const TAKT = 0.85;
/** Anteil des Takts, in dem eine Ziffer schwillt. Danach steht sie kurz fett. */
const SCHWILLT = 0.75;

const TEXT_AB = TAKT * COUNTDOWNZIFFERN.length;
/** Ein Buchstabe wird in `dauer` kräftig, jede Zeile und jedes Zeichen beginnt um so viel später. */
const WAECHST = { dauer: 0.7, jeZeile: 0.16, jeZeichen: 0.04 };

/** Abstand der Zeilen bei der Feldhöhe der Vorlage `docs/entwuerfe-je-anlass.html`, wächst und schrumpft mit. */
const LUFT = { px: 10, hoehe: 678, mindestens: 6 };
/** Um diesen Faktor muss die Schrift größer werden, damit Zeilen zusammenrücken, die sonst einzeln stünden. */
const LOHNT = 1.1;
/** Die kleinste Zeile bleibt mindestens so hoch, gemessen an der besten Aufteilung. Sonst schrumpfte ein langer Name zur Fußnote. */
const LESBAR = 0.8;
/** Höchster Anteil der Feldhöhe. Feine Formen reichen etwas tiefer als die fette, und unter der Fußkante darf nichts stehen. */
const FUELLT = 0.985;

type Ziffer = { form: ReturnType<typeof mischeZeichen>; s: number; mitte: number; grund: number };

/** Größe und Grundlinie aus der fetten Form, damit die Ziffer beim Schwellen nicht wandert. */
function setzeZiffern(feld: Feld): Ziffer[] {
  return COUNTDOWNZIFFERN.map((zeichen) => {
    const form = mischeZeichen(zeichen, 0, 1);
    const hoehe = form.y1 - form.y0;
    const s = Math.min(feld.w / (form.x1 - form.x0), (feld.h * FUELLT) / hoehe);
    return { form, s, mitte: feld.x + feld.w / 2, grund: feld.y + (feld.h - hoehe * s) / 2 + form.y1 * s };
  });
}

/** Dieselben Zeilen, dann schrittweise weniger: Die beiden kürzesten Nachbarn rücken zusammen. */
function zusammengerueckt(zeilen: readonly string[]): string[][] {
  const stufen = [[...zeilen]];
  for (let jetzt = stufen[0]; jetzt.length > 1; jetzt = stufen[stufen.length - 1]) {
    const laengen = jetzt.slice(1).map((zeile, i) => zeile.length + jetzt[i].length);
    const stelle = laengen.indexOf(Math.min(...laengen));
    stufen.push([...jetzt.slice(0, stelle), verbindeTeile(jetzt.slice(stelle, stelle + 2)), ...jetzt.slice(stelle + 2)]);
  }
  return stufen;
}

const flaeche = (block: Block) => block.zeilen.reduce((summe, { zeile }) => summe + zeile.w * zeile.h, 0);
const kleinste = (block: Block) => Math.min(...block.zeilen.map(({ zeile }) => zeile.h));

/** Gruß über Name. Ist die Höhe knapp, etwa quer oder bei einem langen Namen, stehen Teile nebeneinander. */
function setzeZeilen(u: Umriss, gruss: readonly string[], name: readonly string[], feld: Feld): { block: Block; grusszeilen: number } {
  const luft = Math.max(LUFT.mindestens, (LUFT.px * feld.h) / LUFT.hoehe);
  const saetze = zusammengerueckt(gruss).flatMap((oben) => zusammengerueckt(name).map((unten) => ({
    block: setzeBlock(u, [...oben, ...unten], feld.w, feld.h * FUELLT, { luft }),
    grusszeilen: oben.length,
  })));
  const hoehe = LESBAR * Math.max(...saetze.map(({ block }) => kleinste(block)));
  return saetze.filter(({ block }) => kleinste(block) >= hoehe)
    .reduce((beste, satz) => (flaeche(satz.block) > flaeche(beste.block) * LOHNT ? satz : beste));
}

export const countdown: Effekt = {
  periode: PERIODE,
  standbild: 7,
  ruhe: RUHE,
  baue: ({ feld, umriss, name, sprache, grusswort }) => {
    const gross = (text: string) => versalien(umriss, nurZeichenbares(umriss, text), sprache);
    const ziffern = setzeZiffern(feld);
    const gruss = grusswort.zeilen.map(gross).filter(Boolean);
    const { block, grusszeilen } = setzeZeilen(umriss, gruss, namenszeilen(gross(name)), feld);
    const oben = feld.y + (feld.h - block.h) / 2;

    // Bei vielen Zeichen rücken die Einsätze zusammen: Zu Beginn des Ruhefensters ist auch das letzte kräftig.
    const letztes = Math.max(...block.zeilen.map(({ zeile }, j) => j * WAECHST.jeZeile + (zeile.plaetze.length - 1) * WAECHST.jeZeichen));
    const eng = Math.min(1, (RUHE.von - TEXT_AB - WAECHST.dauer) / Math.max(1e-9, letztes));

    return {
      zeichne: (ctx, a) => {
        const t = a.t % PERIODE;
        const nummer = Math.floor(t / TAKT);
        if (nummer < ziffern.length) {
          const { form, s, mitte, grund } = ziffern[nummer];
          mischeZeichen(COUNTDOWNZIFFERN[nummer], 0, weich((t / TAKT - nummer) / SCHWILLT), form);
          ctx.fillStyle = a.farben.schrift;
          ctx.beginPath();
          zeichneZeichen(ctx, form, s, mitte - ((form.x0 + form.x1) / 2) * s, grund);
          ctx.fill();
          return;
        }
        const rest = 1 - weich((t - RUHE.bis) / (PERIODE - RUHE.bis));
        block.zeilen.forEach(({ zeile, y }, j) => {
          ctx.fillStyle = j < grusszeilen ? a.farben.akzent : a.farben.schrift;
          zeichneSatz(ctx, zeile, feld.x, oben + y, (i) => {
            const seit = t - TEXT_AB - (j * WAECHST.jeZeile + i * WAECHST.jeZeichen) * eng;
            return weich(seit / WAECHST.dauer) * rest;
          });
        });
      },
    };
  },
};
