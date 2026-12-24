// Echo (Baustein `echo`): der Name über die volle Breite, immer wieder untereinander. Eine Welle läuft durch die Höhe.
// Wo sie steht, ist die Zeile hoch, fett und deckend, mit dem Abstand wird das Echo flacher, feiner und blasser.

import { kantenVon, laengeVon, mischeZeichen, pfad, setzeText, versalien, type Form, type Satz, type Umrisszeichen } from '../umriss';
import { PERIODE, teileName, weich, type Effekt } from './vertrag';

const RUHE = { von: 3, bis: 6 };
/** Wie hoch die kräftigste Wiederholung höchstens wird, als Anteil des Feldes. Quer ist weniger Höhe da. */
const GROESSTER_ANTEIL = { hoch: 0.34, quer: 0.42 };
/** Stärkste senkrechte Streckung der kräftigsten Zeile gegenüber der gezeichneten Schrift. */
const STRECKUNG = 2.2;
/** Höhe des Nachbarn im Verhältnis zur Zeile davor. */
const ABKLINGEN = 0.52;
/** Flachste Zeile in px. */
const FLACHSTE = 14;
/** Um so viele Wiederholungen eilt das letzte Zeichen einer Zeile dem ersten voraus. */
const SCHRAEGE = 0.8;
/** Unter dieser Schriftgröße in px wird keine Zeile feiner als normal. */
const FEIN_AB = 24;
const LUFT = { anteil: 0.07, fest: 1.5 };
/** Wo die Welle hält, als Anteil der Wiederholungen: etwas über der Mitte. */
const HALT = 0.42;

/** Anteil der Zeilenhöhe für alles über der Versalhöhe und unter der Grundlinie. */
const RAGT_OBEN = 0.17;
const RAGT_UNTEN = 0.12;

/** So weit bleibt die unterste Grundlinie vom Rand weg, als Anteil der Zeilenhöhe: Runde Zeichen reichen tiefer. */
const UEBERHANG = 0.02;

type Zeichen = { zeichen: Umrisszeichen; form: Form; kern: number; ragt: boolean };

/**
 * Höhe eines Punktes in der Zeile, 0 bis 1. Umlautpunkte und Unterlängen bekommen einen schmalen Streifen, der
 * Buchstabe behält den Rest. So stoßen sie nie an die Nachbarzeile, und das Ü sieht nicht aus wie ein kleines ü.
 */
function passeEin({ y0, y1 }: Form, versal: number, y: number): number {
  const fuss = y0 < -0.06 * versal ? RAGT_UNTEN : 0;
  const kopf = y1 > 1.06 * versal ? 1 - RAGT_OBEN : 1;
  if (y < 0) return fuss ? fuss * (1 - y / y0) : y / versal;
  if (y > versal) return kopf < 1 ? kopf + ((1 - kopf) * (y - versal)) / (y1 - versal) : y / versal;
  return fuss + ((kopf - fuss) * y) / versal;
}

function baueZeichen(satz: Satz, breite: number): Zeichen[] {
  const { umriss: u } = satz;
  const laenge = (zeichen: Umrisszeichen[], paare: number[]) => laengeVon({ umriss: u, zeichen, paare }, 1000, () => breite, () => 1);
  return satz.zeichen.map((zeichen, i) => {
    const form = mischeZeichen(zeichen, breite, 1);
    const naechstes = satz.zeichen[i + 1];
    const kern = naechstes ? laenge([zeichen, naechstes], [satz.paare[i]]) - laenge([zeichen], []) - laenge([naechstes], []) : 0;
    return { zeichen, form, kern, ragt: form.y1 > 1.06 * u.masse.versal || form.y0 < -0.06 * u.masse.versal };
  });
}

export const echo: Effekt = {
  periode: PERIODE,
  standbild: 4.5,
  ruhe: RUHE,
  baue: ({ feld, umriss, name }) => {
    const { versal } = umriss.masse;
    const teile = teileName(versalien(umriss, name)).map((teil) => setzeText(umriss, teil));
    const hoch = feld.w <= feld.h;
    // Hoch fehlt Breite, quer Höhe. Die Breitenachse nimmt einen Teil der Streckung ab.
    const breite = hoch ? 0 : 1;
    const natuerlich = teile.map((satz) => {
      const { links, rechts } = kantenVon(satz, () => breite, () => 1);
      return (feld.w * versal) / Math.max(1, rechts - links);
    });
    const summe = natuerlich.reduce((a, b) => a + b, 0);
    const gross = Math.min(STRECKUNG * summe, (hoch ? GROESSTER_ANTEIL.hoch : GROESSTER_ANTEIL.quer) * feld.h) / summe;
    const anteile = natuerlich.map((h) => h * gross);
    const flach = (h: number, d: number) => Math.max(FLACHSTE, h * ABKLINGEN ** d);
    const luft = (h: number) => LUFT.anteil * h + LUFT.fest;
    const hoeheBei = (anzahl: number) => {
      let gesamt = 0;
      for (let i = 0; i < anzahl; i++) {
        const d = Math.min(i, anzahl - i);
        for (const h of anteile) gesamt += flach(h, d) + luft(flach(h, d));
      }
      return gesamt;
    };
    // Etwas zu viel ist erlaubt, je Bild wird der ganze Stapel ohnehin auf die Feldhöhe gebracht.
    let anzahl = 3;
    while (hoeheBei(anzahl + 1) <= 1.15 * feld.h) anzahl++;
    const halt = Math.round((anzahl - 1) * HALT);
    const zeilen = Array.from({ length: anzahl * teile.length }, (_, i) => ({
      gruppe: Math.floor(i / teile.length),
      hoehe: anteile[i % teile.length],
      zeichen: baueZeichen(teile[i % teile.length], breite),
      h: 0,
    }));

    /** Abstand zur Welle in Wiederholungen, im Kreis gezählt: Unten hinaus heißt oben wieder herein. */
    const abstand = (gruppe: number, welle: number) => {
      const d = (((gruppe - welle) % anzahl) + anzahl) % anzahl;
      return Math.min(d, anzahl - d);
    };

    return {
      zeichne: (ctx, a) => {
        // Seit dem Ende des letzten Ruhepunkts, 1 heißt wieder in Ruhe.
        const lauf = (((a.t % PERIODE) - RUHE.bis + PERIODE) % PERIODE) / (PERIODE - RUHE.bis + RUHE.von);
        const inRuhe = lauf >= 1;
        const welle = halt + (inRuhe ? 0 : anzahl * weich(lauf));
        const schraege = inRuhe ? 0 : SCHRAEGE * Math.sin(Math.PI * lauf) ** 2;
        let gesamt = 0;
        for (const zeile of zeilen) {
          zeile.h = flach(zeile.hoehe, abstand(zeile.gruppe, welle));
          gesamt += zeile.h + luft(zeile.h);
        }
        const passend = feld.h / (gesamt - luft(zeilen[0].h) + UEBERHANG * zeilen[zeilen.length - 1].h);
        let y = feld.y;
        zeilen.forEach(({ zeichen, h: roh, gruppe }, nr) => {
          const h = roh * passend;
          y += h + (nr ? luft(roh) * passend : 0);
          const kleinste = (1000 * h) / versal < FEIN_AB ? umriss.normal.staerke : 0;
          // Die Welle erreicht nicht alle Zeichen zugleich, sie läuft schräg durch die Zeile.
          const abstandVon = (i: number) => abstand(gruppe, welle + schraege * (i / Math.max(1, zeichen.length - 1) - 0.5));
          let [links, rechts, x] = [Infinity, -Infinity, 0];
          zeichen.forEach((z, i) => {
            const { form } = z;
            mischeZeichen(z.zeichen, breite, Math.max(kleinste, 1 - 0.5 * abstandVon(i)), form);
            if (form.p) {
              links = Math.min(links, x + form.x0);
              rechts = Math.max(rechts, x + form.x1);
            }
            x += form.b + z.kern;
          });
          const sx = feld.w / Math.max(1, rechts - links);
          x = -links;
          zeichen.forEach(({ form, kern, ragt }, i) => {
            const d = abstandVon(i);
            const xAn = feld.x + x * sx;
            ctx.fillStyle = d < 0.5 ? a.farben.akzent : a.farben.schrift;
            ctx.globalAlpha = 0.18 + 0.82 * Math.exp(-0.9 * Math.max(0, d - 0.5));
            ctx.beginPath();
            pfad(ctx, form, (gx, gy) => [xAn + gx * sx, y - h * (ragt ? passeEin(form, versal, gy) : gy / versal)]);
            ctx.fill();
            x += form.b + kern;
          });
        });
        ctx.globalAlpha = 1;
      },
    };
  },
};
