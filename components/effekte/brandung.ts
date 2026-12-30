// Brandung (Baustein `brandung`): Der Ort läuft in Zeilen über das ganze Bild, hinten klein, vorn groß, abwechselnd nach
// rechts und nach links. Die Welle geht durch die Stärke der Buchstaben, nicht durch ihre Form.
//
// Jede Zeile wandert je Runde um genau eine Wiederholung, deshalb hat die Schleife keine Naht. Die größte holt den Weg
// ungleichmäßig: Um das Standbild herum steht sie fast, danach holt sie auf.

import {
  kaestenVon, kantenVon, mischeZeichen, setzeText, versalien, type Form, type Umriss, type Umrisszeichen,
} from '../umriss';
import { breitenVon, feinsteLesbare, zeichneZeichen } from './satz';
import { phase, type Effekt } from './vertrag';

const RUNDE = 10;
const STAND = 3;

const ZEILEN = 9;
/** Höhe der hintersten Zeile als Anteil der vordersten. Dazwischen wächst sie im Quadrat, das gibt die Tiefe. */
const HINTEN = 14 / 132;
/** Quer reicht die Höhe nicht für neun Zeilen. Es fallen so viele weg, bis die hinterste so hoch ist, in px. */
const MINDESTENS = 9;
const WENIGSTE_ZEILEN = 4;

/** Alles in Versalhöhen der Zeile: Ausschlag nach oben und unten, Luft darüber hinaus, Lücke zwischen zwei Wörtern. */
const HUB = 0.1;
const LUFT = 0.02;
const LUECKE = 0.42;

/** Bogenmaß der Welle über die Bildbreite, Umläufe je Runde und Versatz von Zeile zu Zeile. */
const WELLE = 5.2;
const UMLAEUFE = 2;
const VERSATZ = 0.9;

/** Dünner wird kein Stamm, in px. Hinten sind die Zeilen so klein, dass die feinste Stärke mancher Schrift verblasst. */
const DUENNSTER_STAMM = 1;

/** Zwei Schwingungen: Die erste bremst um das Standbild, die zweite macht das Fenster ruhiger und das Aufholen flacher. */
const BREMSE = [0.79, 0.2] as const;

/** Weg der größten Zeile in Wiederholungen. Steigt stetig, je Runde um genau 1, von 1,95 bis 4,05 nur um 0,025. */
function gebremst(t: number): number {
  const winkel = phase(t - STAND, RUNDE);
  return (t - STAND) / RUNDE - (BREMSE[0] * Math.sin(winkel) + (BREMSE[1] / 2) * Math.sin(2 * winkel)) / (2 * Math.PI);
}

const gleichmaessig = (t: number) => (t - STAND) / RUNDE;

/** Ein Buchstabe des Ortes in Versalhöhen: Mitte ab Wortanfang und größter Abstand der Tinte von ihr. */
type Zeichen = { zeichen: Umrisszeichen; form: Form; mitte: number; halb: number };
/** Der Ort, wie er sich wiederholt. `laenge` zählt die Lücke danach mit, `weite` nicht. */
type Wort = { zeichen: readonly Zeichen[]; laenge: number; weite: number; ueber: number; unter: number };

/** Misst fett: So breit ist jeder Platz, und er bleibt es, wenn die Welle den Buchstaben dünner macht. */
function vermiss(u: Umriss, text: string, breite: number, versal: number): Wort {
  const satz = setzeText(u, text);
  const je = (staerke: number) => [() => breite, () => staerke] as const;
  const staerken = [0, 0.5, 1].map(je);
  const kaesten = staerken.map((achsen) => kaestenVon(satz, ...achsen));
  const kanten = staerken.map((achsen) => kantenVon(satz, ...achsen));
  const fett = kaesten[kaesten.length - 1];
  const zeichen: Zeichen[] = [];
  let laenge = 0;
  // Zwischen zwei Wörtern dieselbe Lücke wie zwischen zwei Wiederholungen, gleich in welcher Schrift.
  let versatz = 0;
  satz.zeichen.forEach((z, i) => {
    const form = mischeZeichen(z, breite, 1);
    if (z.p) {
      const halb = Math.max(...kaesten.map((kasten) => Math.max(-kasten[i].x0, kasten[i].x1))) / versal;
      zeichen.push({ zeichen: z, form, mitte: fett[i].mitte / versal + versatz, halb });
    } else {
      versatz += LUECKE - form.b / versal;
    }
    laenge = (fett[i].mitte + form.b / 2) / versal + versatz;
  });
  return {
    zeichen, laenge: laenge + LUECKE, weite: laenge,
    ueber: Math.max(...kanten.map(({ oben }) => oben)) / versal - 1,
    unter: -Math.min(...kanten.map(({ unten }) => unten)) / versal,
  };
}

/** Versalhöhen der Zeilen von hinten nach vorn. Zusammen mit ihrem Abstand füllen sie `hoehe`. */
function staffle(anzahl: number, hinten: number, hoehe: number, abstand: number): number[] {
  const anteile = Array.from({ length: anzahl }, (_, i) => hinten + (1 - hinten) * (i / (anzahl - 1)) ** 2);
  const summe = anteile.reduce((a, b) => a + b, 0) * abstand;
  return anteile.map((anteil) => (anteil * hoehe) / summe);
}

/** `cap` ist die Versalhöhe in px, `grund` die Grundlinie in der Mitte des Ausschlags, `bei` der Wortanfang im Standbild. */
type Reihe = {
  cap: number; grund: number; bei: number; richtung: 1 | -1; versatz: number; fein: number; vorn: boolean;
  weg: (t: number) => number;
};

export const brandung: Effekt = {
  periode: RUNDE,
  standbild: STAND,
  ruhe: { von: 1.95, bis: 4.05 },
  baue: ({ feld, umriss, name, sprache }) => {
    const bild = feld.w + 2 * feld.x;
    const breiten = breitenVon(umriss);
    const breite = breiten[Math.floor(breiten.length / 2)];
    const versal = kantenVon(setzeText(umriss, 'H'), () => breite, () => 1).oben;
    const wort = vermiss(umriss, versalien(umriss, name, sprache), breite, versal);

    // Umlautpunkte und Unterlängen brauchen mehr Abstand, sonst liefe eine Zeile in die nächste oder in den Fuß.
    const oben = 1 + HUB + Math.max(LUFT, wort.ueber);
    const unten = HUB + Math.max(LUFT, wort.unter);
    const hoehen = (anzahl: number, hinten = HINTEN) => staffle(anzahl, hinten, feld.h, oben + unten);

    let anzahl = ZEILEN;
    while (feld.w > feld.h && anzahl > WENIGSTE_ZEILEN && hoehen(anzahl)[0] < MINDESTENS) anzahl--;
    let hinten = HINTEN;
    // Ein sehr langer Ort passte sonst in keine Zeile ganz.
    while (hoehen(anzahl, hinten)[0] * wort.weite > feld.w) hinten *= 0.95;
    const caps = hoehen(anzahl, hinten);

    // Im Standbild zeigt die größte Zeile, in die der Ort ganz passt, ihn in der Mitte. Ist er für die vorderste zu lang,
    // steht dort wenigstens sein Anfang. Die übrigen beginnen bei 0 s alle am linken Rand und laufen auseinander.
    const ganz = caps.findLastIndex((cap) => cap * wort.weite <= feld.w);
    let y = feld.y;
    const reihen = caps.map((cap, i): Reihe => {
      const vorn = i === anzahl - 1;
      // Von vorn gezählt, damit die größte auch bei weniger Zeilen nach rechts läuft und den Akzent trägt.
      const richtung = (anzahl - 1 - i) % 2 ? -1 : 1;
      const grund = y + oben * cap;
      y += (oben + unten) * cap;
      const mittig = (bild - cap * wort.weite) / 2;
      const versetzt = (richtung * STAND * cap * wort.laenge) / RUNDE;
      return {
        cap, grund, richtung, versatz: i * VERSATZ, vorn,
        bei: i === ganz ? mittig : vorn ? feld.x : versetzt,
        fein: feinsteLesbare(umriss, breite, cap / versal, DUENNSTER_STAMM),
        weg: vorn ? gebremst : gleichmaessig,
      };
    });

    return {
      zeichne: (ctx, a) => {
        const t = a.t % RUNDE;
        for (const { cap, grund, bei, richtung, versatz, fein, vorn, weg } of reihen) {
          const laenge = wort.laenge * cap;
          const stelle = bei + richtung * weg(t) * laenge;
          const welle = versatz - richtung * UMLAEUFE * phase(t, RUNDE);
          ctx.fillStyle = richtung > 0 ? a.farben.akzent : a.farben.schrift;
          ctx.beginPath();
          // Eine Wiederholung früher und später als nötig: Was herausfällt, entscheidet erst der einzelne Buchstabe.
          for (let x = stelle - (Math.floor(stelle / laenge) + 2) * laenge; x < bild + laenge; x += laenge) {
            for (const { zeichen, form, mitte, halb } of wort.zeichen) {
              const m = x + mitte * cap;
              if (m + halb * cap < 0 || m - halb * cap > bild) continue;
              const s = Math.sin((m / bild) * WELLE + welle);
              mischeZeichen(zeichen, breite, fein + (1 - fein) * (0.5 + 0.5 * s), form);
              const px = cap / versal;
              zeichneZeichen(ctx, form, px, m - (form.b / 2) * px, grund - s * HUB * cap);
            }
          }
          ctx.fill();
        }
      },
    };
  },
};
