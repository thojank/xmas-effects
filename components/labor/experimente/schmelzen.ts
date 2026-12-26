// Schmelzen (T8, Überblendung): Der Gruß zerfließt zu einer Masse und zieht sich zum Namen zusammen, später
// zurück. Dazwischen liegt kein Schnitt und kein Durchblenden zweier Bilder: Beide Formen werden weich, ihre
// Dichten mischen sich, eine harte Schwelle macht daraus wieder eine Form (`hilfen.weich.schmelze`).
//
// Der Gang hat zwei Stufen mit Anschlag: Erst verläuft die Form zäh und bleibt als Masse kurz stehen, dann
// schnappt sie in die neue Form und hält hart an.
//
// Scharfe Enden: Die Schmelze rechnet auf dem Weg `stufen` bei Dichte 1, das Ruhebild wäre dagegen sichtbar
// schärfer. Deshalb steht an beiden Enden die Form direkt aus den Umrissen im Bild, und die Schmelze wird kurz
// vor dem Ende darüber ausgeblendet. Am Ruhepunkt ist nur der Umriss zu sehen, auf jedem Weg gleich scharf.
//
// Für die Übergänge zwischen Szenen der Karte: `baueUebergang` kennt weder Gruß noch Name. Anfangs- und Endbild
// kommen als zwei `Male` von außen, der Übergang selbst hängt nur an `k`.

import { namenszeilen, weich as sanft, type Ctx } from '../../effekte/vertrag';
import { versalien } from '../../umriss';
import { setzeZeilen, type Zeile } from '../satz';
import type { Male, Weichzeichner } from '../unschaerfe/vertrag';
import { mischeFarbe, zahl, type Experiment } from '../vertrag';

/** Lage der Zeilen auf der Stärkeachse. Fette Formen tragen das Zerfließen, feine Striche gingen in der Masse unter. */
const STAERKE = 0.8;
/** So lange steht der Gruß am Anfang der Runde, in Sekunden. */
const GRUSSHALT = 0.9;
/** Anteil des Übergangs, in dem die alte Form verläuft. Im Rest schnappt die Masse in die neue Form. */
const VERLAUF = 0.58;
/** Wie hart die Masse in die neue Form schnappt: Hochzahl der Beschleunigung, 1 wäre gleichmäßig. */
const SCHNAPP = 2.6;
/** Schwelle der Masse in der Mitte (dick) und kurz vor den Enden (schlanker): Die Masse zieht sich zusammen. Höher als 0,45 verschwänden kleine Zeilen eines langen Namens, bevor sie scharf werden. */
const SCHWELLE_MITTE = 0.38;
const SCHWELLE_ENDE = 0.45;
/** Ab diesem Abstand von einem Ende (in `k`) kommt die scharfe Form aus den Umrissen dazu, ab `NAH_VOLL` deckt sie ganz. */
const NAH_AB = 0.14;
const NAH_VOLL = 0.05;
/** Wo die Fläche im Feld steht, als Anteil des freien Raums über ihr: etwas über der Mitte, der optischen Mitte. */
const MITTE = 0.42;
/** Platz unter der Fläche in Radien, damit auch die verlaufende Masse über der Fußkante bleibt. */
const FUSSLUFT = 1.1;

/** Der Gang von 0 nach 1: erst zäh verlaufen und stehen bleiben, dann schnappen und hart anhalten. */
function gang(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x < VERLAUF) return 0.5 * sanft(x / VERLAUF);
  return 0.5 + 0.5 * ((x - VERLAUF) / (1 - VERLAUF)) ** SCHNAPP;
}

export type Uebergangslage = {
  /** Linke obere Ecke der Fläche im Bild, logische Pixel. */
  x: number;
  y: number;
  /** 0 ist das Anfangsbild, 1 das Endbild. An beiden Enden steht die Form scharf aus `von` und `nach`. */
  k: number;
  /** 0 bis 1, wie weit die Formen unterwegs zerfließen. */
  zaehigkeit: number;
  /** Farbe am Anfang und am Ende, dazwischen ihre Mischung. */
  farbeVon: string;
  farbeNach: string;
};

export type Uebergang = { breite: number; hoehe: number; zeichne: (ctx: Ctx, lage: Uebergangslage) => void };

/**
 * Schmelzender Übergang zwischen zwei Bildern, die von außen kommen. `von` und `nach` zeichnen deckend in
 * (0, 0) bis (breite, hoehe), in der Farbe, die `ctx.fillStyle` gerade hat. Gehört nach `baue`.
 * `zeichne` ruft `weich.beginne` und `weich.beende` selbst: Wer weitere Flächen zeigt, tut das davor oder danach.
 */
export function baueUebergang(weich: Weichzeichner, breite: number, hoehe: number, von: Male, nach: Male, radius: number): Uebergang {
  const schmelze = weich.schmelze(breite, hoehe, von, nach, radius);
  return {
    breite,
    hoehe,
    zeichne: (ctx, { x, y, k: roh, zaehigkeit, farbeVon, farbeNach }) => {
      const k = Math.min(1, Math.max(0, roh));
      const farbe = mischeFarbe(farbeVon, farbeNach, k);
      const nah = Math.min(k, 1 - k);
      // Die scharfe Form liegt unter der Schmelze. Sie kommt, solange die Masse sie noch fast ganz bedeckt.
      const scharf = 1 - sanft((nah - NAH_VOLL) / (NAH_AB - NAH_VOLL));
      if (scharf > 0) {
        const vorher = ctx.globalAlpha;
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = vorher * scharf;
        ctx.fillStyle = farbe;
        (k < 0.5 ? von : nach)(ctx);
        ctx.restore();
        ctx.globalAlpha = vorher;
      }
      // Erst wenn die scharfe Form ganz deckt, geht die Masse darüber weg. So wird das Bild nie dünner.
      const masse = sanft(nah / NAH_VOLL);
      if (masse <= 0) return;
      weich.beginne(ctx);
      schmelze.zeige({
        x: x + breite / 2,
        y: y + hoehe / 2,
        farbe,
        k,
        zaehigkeit,
        alpha: masse,
        schwelle: SCHWELLE_MITTE + (SCHWELLE_ENDE - SCHWELLE_MITTE) * sanft((Math.abs(2 * k - 1) - 0.2) / 0.8),
      });
      weich.beende();
    },
  };
}

/** Malt einen Block von Zeilen mittig in eine Fläche. */
function maleBlock(zeilen: readonly Zeile[], breite: number, hoehe: number): Male {
  const unten = Math.max(0, ...zeilen.map((zeile) => zeile.y + zeile.hoehe));
  const ab = (hoehe - unten) / 2;
  return (ctx) => {
    // Ein geschrumpfter Block ist schmaler als das Feld. Er steht dann mittig, nicht am linken Rand.
    for (const zeile of zeilen) zeile.male(ctx, (breite - zeile.breite) / 2, zeile.y + ab);
  };
}

export const schmelzen: Experiment = {
  id: 'schmelzen',
  name: 'Schmelzen',
  punkt: 'T8',
  satz: 'Der Gruß zerfließt zu einer Masse und schnappt zum Namen zusammen, ohne Schnitt und ohne Durchblenden.',
  weich: true,
  regler: [
    { id: 'zaehigkeit', name: 'Zähigkeit', min: 0.2, max: 1, schritt: 0.05, standard: 0.75 },
    { id: 'dauer', name: 'Dauer des Übergangs', min: 0.6, max: 4, schritt: 0.1, standard: 1.8, einheit: 's' },
    { id: 'halt', name: 'Haltezeit', min: 2.1, max: 6, schritt: 0.1, standard: 2.4, einheit: 's' },
    { id: 'radius', name: 'Weite des Fließens', min: 6, max: 28, schritt: 1, standard: 14, einheit: 'px' },
  ],
  effekt: (werte, { gruss, weich }) => {
    const zaehigkeit = zahl(werte, 'zaehigkeit');
    const dauer = zahl(werte, 'dauer');
    const halt = zahl(werte, 'halt');
    const radius = zahl(werte, 'radius');
    const periode = GRUSSHALT + 2 * dauer + halt;
    const ruhe = { von: GRUSSHALT + dauer, bis: GRUSSHALT + dauer + halt };
    return {
      periode,
      ruhe,
      standbild: (ruhe.von + ruhe.bis) / 2,
      baue: ({ feld, umriss, name, sprache }) => {
        const raum = { x: 0, y: 0, w: feld.w, h: Math.max(1, feld.h - FUSSLUFT * radius) };
        const grusszeilen = setzeZeilen(umriss, gruss.map((zeile) => versalien(umriss, zeile, sprache)), raum, STAERKE);
        const namen = setzeZeilen(umriss, namenszeilen(versalien(umriss, name, sprache)), raum, STAERKE);
        const unten = (zeilen: readonly Zeile[]) => Math.max(0, ...zeilen.map((zeile) => zeile.y + zeile.hoehe));
        const hoehe = Math.max(1, unten(grusszeilen), unten(namen));
        const form = baueUebergang(weich, feld.w, hoehe, maleBlock(grusszeilen, feld.w, hoehe), maleBlock(namen, feld.w, hoehe), radius);
        const oben = feld.y + Math.max(0, raum.h - hoehe) * MITTE;
        return {
          befund: `Fläche ${Math.round(feld.w)} × ${Math.round(hoehe)} px, Gruß ${grusszeilen.length} Zeilen, Name ${namen.length}`,
          zeichne: (ctx, a) => {
            const zeit = ((a.t % periode) + periode) % periode;
            const k = zeit < ruhe.von ? gang((zeit - GRUSSHALT) / dauer) : 1 - gang((zeit - ruhe.bis) / dauer);
            form.zeichne(ctx, { x: feld.x, y: oben, k, zaehigkeit, farbeVon: a.farben.schrift, farbeNach: a.farben.akzent });
          },
        };
      },
    };
  },
};
