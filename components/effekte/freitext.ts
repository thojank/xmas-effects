// Freitext (Bausteine `text1` bis `text3`): die Zeilen, die Thorsten geschrieben hat, als Plakat. Jede Zeile füllt die
// Breite und bekommt daraus ihre Größe. Umbrochen wird nichts.
//
// Reichen die Zeilen nicht bis zum Fuß, folgt der ganze Text noch einmal, fein und fett im Wechsel. Lange Zeilen sind
// niedrig, in die Höhe gezerrt wären sie nicht mehr zu lesen. Oben steht der Text immer fett, dort beginnt das Lesen.
//
// Zwischen zwei Ruhepunkten läuft eine Welle durch jede Zeile: Wo sie steht, werden die Buchstaben breit und fett, davor
// und dahinter schmal und fein. Die Zeile bleibt dabei immer von Rand zu Rand und behält ihre Höhe.

import { lageAufAchse, schriftZu } from '@/lib/schriften';
import { kantenVon, laengeVon, mischeZeichen, pfad, setzeText, type Feld, type Umriss, type Umrisszeichen } from '../umriss';
import { PERIODE, phase, type Ctx, type Effekt } from './vertrag';

const RUHE = { von: 3.2, bis: 6 };
const DAUER = PERIODE - RUHE.bis + RUHE.von;

/** Luft zwischen zwei Zeilen als Anteil der Höhe der oberen, dazu ein fester Teil in px. */
const LUFT = { anteil: 0.07, fest: 4 };
/** Zusätzliche Luft vor jeder Wiederholung in px, damit der Text als Ganzes zu erkennen bleibt. */
const LUFT_BLOCK = 7;
/** Die Streckung, auf die gezielt wird. Etwas höher als breit wirkt wie Holzschrift. */
const STRECKUNG = 1.15;
const HOECHSTENS_WIEDERHOLT = 12;
/** So viel Verzerrung muss eine Wiederholung sparen, damit sie sich lohnt. */
const JE_WIEDERHOLUNG = 0.03;
/** Im Querformat wäre eine kurze Zeile höher als das Feld. Dann steht sie mehrfach nebeneinander. */
const HOECHSTENS_NEBENEINANDER = 6;
/** Unter dieser Höhe in px wird keine Zeile feiner als normal. */
const FEIN_AB = 24;
/** Schmal und zugleich ganz fett laufen die Innenräume zu. */
const FETT = { schmal: 0.78, breit: 1 };
/** Ausschlag der Welle auf beiden Achsen. */
const WELLE = { breite: 0.75, staerke: 0.6 };

type Zeile = { text: string; breite: number; staerke: number; feld: Feld };
type Kante = { oben: number; unten: number; weite: number };

/** Kanten einer Zeile in Einheiten des Gevierts. Oben und unten gelten für jeden Stand der Welle. */
function kanten(u: Umriss, text: string, breite: number, staerke: number): Kante {
  const satz = setzeText(u, text);
  const { links, rechts } = kantenVon(satz, () => breite, () => staerke);
  const staende = [[breite, staerke], [0, 0], [0, 1], [1, 0], [1, 1]].map(([b, s]) => kantenVon(satz, () => b, () => s));
  return {
    oben: Math.max(...staende.map((k) => k.oben)), unten: Math.min(...staende.map((k) => k.unten)), weite: Math.max(1, rechts - links),
  };
}

/** Ordnet die Zeilen im Feld an. Gesucht sind Schriftbreite und Zahl der Wiederholungen mit der kleinsten Verzerrung. */
function staple(u: Umriss, texte: readonly string[], feld: Feld): Zeile[] {
  let beste: Zeile[] = [];
  let bester = Infinity;
  const quer = feld.w > feld.h;
  for (const breite of u.hatBreite ? [0, 0.25, 0.5, 0.75, 1] : [0]) {
    const fett = u.hatBreite ? FETT.schmal + (FETT.breit - FETT.schmal) * breite : FETT.breit;
    const stile = [{ breite, staerke: fett }, { breite: Math.min(1, breite + 0.2), staerke: Math.min(0.25, u.normal.staerke) }];
    const bloecke = stile.map((stil) => texte.map((zeile) => {
      const { oben, unten, weite } = kanten(u, zeile, stil.breite, stil.staerke);
      const hoehe = ((oben - unten) / weite) * feld.w;
      const anzahl = quer ? Math.max(1, Math.min(HOECHSTENS_NEBENEINANDER, Math.round((hoehe * texte.length) / feld.h))) : 1;
      if (anzahl === 1) return { ...stil, text: zeile, hoehe };
      const text = Array.from({ length: anzahl }, () => zeile).join('  ');
      const mehrfach = kanten(u, text, stil.breite, stil.staerke);
      return { ...stil, text, hoehe: ((mehrfach.oben - mehrfach.unten) / mehrfach.weite) * feld.w };
    }));
    for (let anzahl = 1; anzahl <= HOECHSTENS_WIEDERHOLT; anzahl++) {
      const zeilen = Array.from({ length: anzahl }, (_, i) => bloecke[i % 2]).flat();
      const summe = zeilen.reduce((h, zeile, i) => h + zeile.hoehe * (i < zeilen.length - 1 ? 1 + LUFT.anteil : 1), 0);
      const streckung = Math.max(0.01, (feld.h - LUFT.fest * (zeilen.length - 1) - LUFT_BLOCK * (anzahl - 1)) / summe);
      const abweichung = Math.abs(Math.log(streckung / STRECKUNG)) + JE_WIEDERHOLUNG * (anzahl - 1);
      if (abweichung < bester) {
        bester = abweichung;
        let y = feld.y;
        beste = zeilen.map(({ text, hoehe, ...stil }, i) => {
          const h = Math.max(1, hoehe * streckung);
          const lage = { ...stil, text, feld: { x: feld.x, y, w: feld.w, h } };
          y += h * (1 + LUFT.anteil) + LUFT.fest + ((i + 1) % texte.length === 0 ? LUFT_BLOCK : 0);
          return lage;
        });
      }
      if (streckung < STRECKUNG) break;
    }
  }
  return beste;
}

type Stelle = { zeichen: Umrisszeichen; kern: number; ort: number };
type Band = Zeile & Omit<Kante, 'weite'> & { stellen: Stelle[]; kleinste: number };

function baueBand(u: Umriss, zeile: Zeile): Band {
  const { text, breite, feld } = zeile;
  const kleinste = feld.h < FEIN_AB ? u.normal.staerke : lageAufAchse(schriftZu(u.schrift).achsen.staerke, 200);
  const staerke = Math.max(zeile.staerke, kleinste);
  const satz = setzeText(u, text);
  const { zeichen } = satz;
  const laufweite = (z: Umrisszeichen) => mischeZeichen(z, breite, staerke).b;
  const stellen = zeichen.map((z, i): Stelle => {
    const naechstes = zeichen[i + 1];
    const paar = naechstes ? laengeVon({ umriss: u, zeichen: [z, naechstes], paare: [satz.paare[i]] }, 1000, () => breite, () => staerke) : 0;
    return { zeichen: z, ort: i / Math.max(6, zeichen.length), kern: naechstes ? paar - laufweite(z) - laufweite(naechstes) : 0 };
  });
  const { oben, unten } = kanten(u, text, breite, staerke);
  return { ...zeile, staerke, kleinste, stellen, oben, unten };
}

const klemme = (x: number, von = 0) => Math.max(von, Math.min(1, x));

export const freitext: Effekt = {
  periode: PERIODE,
  standbild: (RUHE.von + RUHE.bis) / 2,
  ruhe: RUHE,
  baue: ({ feld, umriss, zeilen }) => {
    const baender = staple(umriss, zeilen, feld).map((zeile) => baueBand(umriss, zeile));

    const zeichneBand = (ctx: Ctx, { stellen, feld: f, oben, unten, breite, staerke, kleinste }: Band, nummer: number, p: number, regung: number) => {
      // Jede zweite Zeile läuft in die Gegenrichtung, sonst kippte das ganze Plakat zu einer Seite.
      const richtung = nummer % 2 ? 1 : -1;
      const formen = stellen.map(({ zeichen, ort }) => {
        const welle = regung ? regung * Math.sin(2 * p + richtung * 2 * Math.PI * ort + 0.9 * nummer) : 0;
        return mischeZeichen(zeichen, klemme(breite + WELLE.breite * welle), klemme(staerke + WELLE.staerke * welle, kleinste));
      });
      const letzte = formen[formen.length - 1];
      if (!letzte) return;
      const weite = formen.reduce((summe, form, i) => summe + form.b + stellen[i].kern, 0) - formen[0].x0 - (letzte.b - letzte.x1);
      const sx = f.w / Math.max(1, weite);
      const sy = f.h / Math.max(1, oben - unten);
      let x = f.x - formen[0].x0 * sx;
      formen.forEach((form, i) => {
        const links = x;
        if (form.p) pfad(ctx, form, (gx, gy) => [links + gx * sx, f.y + (oben - gy) * sy]);
        x += (form.b + stellen[i].kern) * sx;
      });
    };

    return {
      zeichne: (ctx, a) => {
        // Seit dem Ende des letzten Ruhepunkts. Ab `DAUER` steht alles.
        const zeit = ((a.t % PERIODE) - RUHE.bis + PERIODE) % PERIODE;
        const regung = zeit >= DAUER ? 0 : Math.sin((Math.PI * zeit) / DAUER) ** 2;
        ctx.fillStyle = a.farben.schrift;
        ctx.beginPath();
        baender.forEach((band, i) => zeichneBand(ctx, band, i, phase(a.t), regung));
        ctx.fill();
      },
    };
  },
};
