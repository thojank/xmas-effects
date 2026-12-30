// Zwölf Monate (Baustein `monate`): Der aktive Monat füllt die Breite und ist fett, die anderen stehen klein und fein.
// Er wandert einmal durchs Jahr, vom Dezember geht es ohne Naht zurück zum Januar.
//
// Die Spalte ist in jedem Bild gleich hoch: Wächst ein Monat, rücken die anderen zusammen. So läuft unten nichts hinaus.

import {
  kantenVon, mischeZeichen, setzeText, versalien, zeichneQuer, type Bahnlage, type Feld, type Form, type Satz, type Umriss,
} from '../umriss';
import { breitenVon } from './satz';
import { weich, type Effekt } from './vertrag';

const RUNDE = 12;
/** Bis hierher steht der Januar. Den Rest der Runde teilen sich die zwölf Wechsel. */
const WECHSEL_AB = 1.95;
/** Anteil eines Monats, in dem sich etwas bewegt. Davor und danach steht er kurz. */
const BEWEGT = { ab: 0.2, bis: 0.8 };
/** Wie schnell die Größe zu den Nachbarn hin abfällt. */
const STREUUNG = 0.42;

/** Höher wird der aktive Monat nie, als Anteil der Spalte. Sonst drückte ein kurzer wie „MAI“ die anderen zusammen. */
const HOECHSTENS_HOCH = 0.42;
/** Die kleinen bleiben knapp unter der Größe, in der der längste Monat die Breite füllt. */
const HOECHSTENS_KLEIN = 0.98;
/** Abstand der Zeilen und Luft um Umlautpunkte und Unterlängen, in Versalhöhen. */
const ABSTAND = 0.24;
const LUFT = 0.06;

/** Kleiner darf die Versalhöhe der kleinen Monate nicht werden, in px. Vorher stehen sie in zwei Spalten. */
const MINDESTENS = 9;
/** Zwischenraum der Spalten als Anteil der Feldbreite. */
const ZWISCHENRAUM = 0.06;
/** In zwei Spalten sind die kleinen nur 10 bis 20 px hoch, haarfein verschwänden sie. Anteil an der normalen Stärke der Schrift. */
const FEIN_IN_SPALTEN = 0.5;
/** Dünner wird der Stamm der kleinen Monate nicht, in px. Anybody und Hepta Slab beginnen so fein, dass sie bei wenig Kontrast verblassen. */
const DUENNSTER_STAMM = 1;

const FEIN = 0;
const FETT = 1;

/** Ein Monat. `gross` ist sein größter Maßstab in px je Einheit, `ueber` und `unter` ragen aus der Versalhöhe, in Versalhöhen. */
type Monat = { satz: Satz; gross: number; ueber: number; unter: number };
type Spalte = { x: number; monate: readonly Monat[]; ab: number };

const summeVon = (werte: readonly number[]) => werte.reduce((summe, wert) => summe + wert, 0);

/** Teilt die Monate auf und misst sie fett, denn nur fett füllt einer die Breite. */
function setzeSpalten(texte: readonly string[], u: Umriss, feld: Feld, breite: number, versal: number, anzahl: number): Spalte[] {
  const weite = (feld.w * (1 - ZWISCHENRAUM * (anzahl - 1))) / anzahl;
  const monate = texte.map((text): Monat => {
    const satz = setzeText(u, text);
    const [fein, fett] = [FEIN, FETT].map((staerke) => kantenVon(satz, () => breite, () => staerke));
    return {
      satz,
      gross: Math.min(weite / (fett.rechts - fett.links), (HOECHSTENS_HOCH * feld.h) / versal),
      ueber: Math.max(fein.oben, fett.oben) / versal - 1,
      unter: -Math.min(fein.unten, fett.unten) / versal,
    };
  });
  const jeSpalte = Math.ceil(monate.length / anzahl);
  return Array.from({ length: anzahl }, (_, i) => ({
    x: i * (weite + ZWISCHENRAUM * feld.w), ab: i * jeSpalte, monate: monate.slice(i * jeSpalte, (i + 1) * jeSpalte),
  }));
}

/**
 * Platz, den ein Monat über oder unter seiner Versalhöhe braucht. Zwischen zwei kleinen teilen sich Umlautpunkte und
 * Unterlängen den ganzen Abstand, neben einem großen gibt der kleine Nachbar fast nichts dazu.
 */
function platzFuer(ragt: number, anteil: number): number {
  const eigen = ABSTAND * (1 - anteil / 2);
  return ABSTAND / 2 + Math.max(0, ragt + LUFT - eigen);
}

type Verteilung = {
  /** Setzt alle Lagen für die Ausdehnung jedes Monats, 0 klein bis 1 aktiv. */
  verteile: (ausdehnung: readonly number[]) => void;
  lagen: readonly Required<Bahnlage>[];
  spalten: readonly Spalte[];
};

function baueVerteilung(spalten: readonly Spalte[], { y: oben, h }: Feld, versal: number): Verteilung {
  const alle = spalten.flatMap(({ monate }) => monate);
  const lagen = alle.map(() => ({ s: 0, an: 0, ab: 0 }));
  const hoechstens = HOECHSTENS_KLEIN * Math.min(...alle.map(({ gross }) => gross));
  const plaetze = alle.map(() => ({ ueber: 0, unter: 0 }));

  const verteile = (ausdehnung: readonly number[]) => {
    let klein = hoechstens;
    for (const { monate, ab } of spalten) {
      let grosse = 0;
      let kleine = 0;
      monate.forEach(({ gross, ueber, unter }, i) => {
        const anteil = ausdehnung[ab + i];
        const platz = plaetze[ab + i];
        platz.ueber = i ? platzFuer(ueber, anteil) : 0;
        // Unter dem letzten beginnt der Fuß: kein Abstand, aber die Rundung muss noch darüber enden.
        platz.unter = i < monate.length - 1 ? platzFuer(unter, anteil) : Math.max(0, unter);
        const zeile = (platz.ueber + 1 + platz.unter) * versal;
        grosse += anteil * gross * zeile;
        kleine += (1 - anteil) * zeile;
      });
      klein = Math.min(klein, (h - grosse) / kleine);
    }
    for (const { x, monate, ab } of spalten) {
      const hoehen = monate.map(({ gross }, i) => {
        const [lage, platz, anteil] = [lagen[ab + i], plaetze[ab + i], ausdehnung[ab + i]];
        lage.s = anteil * gross + (1 - anteil) * klein;
        return (platz.ueber + 1 + platz.unter) * versal * lage.s;
      });
      const frei = (h - summeVon(hoehen)) / (monate.length - 1);
      let y = oben;
      hoehen.forEach((hoehe, i) => {
        const lage = lagen[ab + i];
        lage.ab = x;
        lage.an = y + (plaetze[ab + i].ueber + 1) * versal * lage.s;
        y += hoehe + frei;
      });
    }
  };
  return { verteile, lagen, spalten };
}

/** Ausdehnung jedes Monats, wenn der aktive an `stelle` steht. Dazwischen teilen sich zwei Nachbarn die Größe. */
function verteileAusdehnung(ausdehnung: number[], stelle: number): void {
  const anzahl = ausdehnung.length;
  for (let i = 0; i < anzahl; i++) {
    const abstand = Math.abs(i - stelle);
    // Über die Naht gemessen: Der Januar wächst schon, während der Dezember noch schrumpft.
    const naechster = Math.min(abstand, anzahl - abstand);
    ausdehnung[i] = Math.exp((-naechster * naechster) / STREUUNG);
  }
}

/** Die kleinste Versalhöhe im Lauf der Runde in px. Gemessen auch auf halbem Weg, dort sind zwei Monate groß. */
function kleinste({ verteile, lagen }: Verteilung, versal: number): number {
  const ausdehnung = lagen.map(() => 0);
  let kleinster = Infinity;
  for (let stelle = 0; stelle < lagen.length; stelle += 0.5) {
    verteileAusdehnung(ausdehnung, stelle);
    verteile(ausdehnung);
    for (const { s } of lagen) kleinster = Math.min(kleinster, s * versal);
  }
  return kleinster;
}

const PUNKTE_JE_BEFEHL: Readonly<Record<string, number>> = { M: 1, L: 1, Q: 2, C: 3 };

/** Dicke des Stamms auf halber Höhe. Gedacht für das I, dort trifft die Höhe nur ihn und nicht die Serifen. */
function stammVon({ p, k, y0, y1 }: Form): number {
  const hoehe = (y0 + y1) / 2;
  let [links, rechts] = [Infinity, -Infinity];
  let n = 0;
  for (const kontur of p.split('Z')) {
    const punkte = [...kontur].reduce((summe, befehl) => summe + (PUNKTE_JE_BEFEHL[befehl] ?? 0), 0);
    for (let i = 0; i < punkte; i++) {
      const a = n + 2 * i;
      const b = n + 2 * ((i + 1) % punkte);
      if (k[a + 1] < hoehe === k[b + 1] < hoehe) continue;
      const x = k[a] + ((hoehe - k[a + 1]) / (k[b + 1] - k[a + 1])) * (k[b] - k[a]);
      links = Math.min(links, x);
      rechts = Math.max(rechts, x);
    }
    n += 2 * punkte;
  }
  return Math.max(0, rechts - links);
}

/** Die feinste Stärke, deren Stamm in dieser Versalhöhe noch klar steht, höchstens die normale der Schrift. */
function feinsteLesbare(u: Umriss, breite: number, versal: number, hoehe: number): number {
  const [i] = setzeText(u, 'I').zeichen;
  const { staerke: normal } = u.normal;
  for (let staerke = FEIN; i && staerke < normal; staerke += 0.02) {
    if ((stammVon(mischeZeichen(i, breite, staerke)) * hoehe) / versal >= DUENNSTER_STAMM) return staerke;
  }
  return normal;
}

export const monate: Effekt = {
  periode: RUNDE,
  standbild: 0.8,
  ruhe: { von: 0, bis: 2.1 },
  baue: ({ feld, umriss, sprache, monate: namen = [] }) => {
    const texte = namen.map((name) => versalien(umriss, name, sprache));
    const breiten = breitenVon(umriss);
    // Hochkant die mittlere Form wie in der Vorlage. Quer begrenzt die Höhe, dort füllt die breiteste mehr.
    const breite = feld.w > feld.h ? breiten[breiten.length - 1] : breiten[Math.floor(breiten.length / 2)];
    const versal = kantenVon(setzeText(umriss, 'H'), () => breite, () => FETT).oben;
    const ordne = (anzahl: number) => baueVerteilung(setzeSpalten(texte, umriss, feld, breite, versal, anzahl), feld, versal);
    const eine = ordne(1);
    const gewaehlt = kleinste(eine, versal) < MINDESTENS ? ordne(2) : eine;
    const { verteile, lagen, spalten } = gewaehlt;
    const fein = Math.max(
      spalten.length > 1 ? FEIN_IN_SPALTEN * umriss.normal.staerke : FEIN,
      feinsteLesbare(umriss, breite, versal, kleinste(gewaehlt, versal)),
    );
    const saetze = spalten.flatMap((spalte) => spalte.monate.map(({ satz }) => satz));
    const ausdehnung = saetze.map(() => 0);

    return {
      zeichne: (ctx, a) => {
        const weg = (Math.max(0, (a.t % RUNDE) - WECHSEL_AB) / (RUNDE - WECHSEL_AB)) * saetze.length;
        const stelle = Math.floor(weg) + weich(((weg % 1) - BEWEGT.ab) / (BEWEGT.bis - BEWEGT.ab));
        verteileAusdehnung(ausdehnung, stelle);
        verteile(ausdehnung);
        ctx.fillStyle = a.farben.schrift;
        zeichneQuer(ctx, saetze, feld, {
          gedreht: false, breite, staerke: (i) => fein + (FETT - fein) * ausdehnung[i], stelle: () => lagen,
        });
      },
    };
  },
};
