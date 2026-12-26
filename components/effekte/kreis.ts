// Kreis (Baustein `kranz`): gegenläufige Textringe um eine Mitte, nach außen wachsend und am Bildrand angeschnitten.
// Die Stärke hängt am Ort im Kreis: Wer umläuft, schwillt an und ab. Der Namensring ist oben am kräftigsten, seine
// Nachbarn sind es unten. So steht der Name im Ruhepunkt fett zwischen feinen Zeilen.
// Zum Fuß hin ist nichts angeschnitten: Im Hochformat steht ein ganzer Ring genau auf der Fußkante, größere Ringe
// zeigen nur ihren oberen Bogen und verlassen das Bild an den Seiten.

import type { Sprache } from '@/lib/sprache';
import { fuelle } from '@/lib/woerterbuch';
import { kantenVon, laengeVon, setzeText, versalien, zeichneAufBahn, type Feld, type Satz, type Umriss } from '../umriss';
import { PERIODE, weich, type Ctx, type Effekt } from './vertrag';

const RUHE = { von: 3.2, bis: 5.8 };
const VOLL = 2 * Math.PI;
/** Weiter reicht der Name nach keiner Seite, sonst kippen seine äußeren Zeichen. In halben Ringen liegt dort der Fuß. */
const HOECHSTWINKEL = { ganz: (84 * Math.PI) / 180, halb: (62 * Math.PI) / 180 };
const HOECHSTENS_WIEDERHOLT = 9;
/** Größte Schrift der übrigen Ringe als Anteil des Radius. */
const HOECHSTGROESSE = 0.75;
const BREITENSTUFEN = 6;
/** Schmaler als so viele Schriftgrößen je Zeichen wird der Name nicht, fett liefen seine Innenräume sonst zu. */
const SCHMALSTES_ZEICHEN = 0.43;
/** Luft zwischen zwei Ringen als Anteil des Radius. */
const LUFT = 0.04;
/** Kleinere Ringe entfallen, die Mitte bleibt dann offen. */
const KLEINSTE_SCHRIFT = 12.5;
/** Bis zu dieser Größe gilt mindestens die normale Stärke, erst ab der zweiten darf Schrift hauchfein werden. */
const KLEINE_SCHRIFT = 32;
const GROSSE_SCHRIFT = 100;
const HAUCHFEIN = 0.05;
/** Halbe Breite eines Zeichens und Strecke des Auslaufs vor dem Fuß, beide in Schriftgrößen. */
const HALBE_ZEICHENBREITE = 0.4;
const AUSLAUF = 0.1;
/** Stützstellen der Tabelle, die Anteile des Textes in Winkel umrechnet. */
const STELLEN = 120;

/** Achsenwert je Höhe im Kreis: 1 ist ganz oben, 0 ganz unten. */
type Verlauf = (hoehe: number) => number;

/** Feinste Stärke, die bei einer Schriftgröße noch klar steht. */
function feinste(u: Umriss, groesse: number): number {
  const klein = Math.max(0, Math.min(1, (GROSSE_SCHRIFT - groesse) / (GROSSE_SCHRIFT - KLEINE_SCHRIFT)));
  return HAUCHFEIN + (u.normal.staerke - HAUCHFEIN) * klein;
}

/** Ein Ring vom Radius 1. Alle Längen wachsen mit dem Radius, die Winkel bleiben. */
type Ring = {
  satz: Satz;
  breite: Verlauf;
  staerke: Verlauf;
  /** Schriftgröße. */
  groesse: number;
  /** Äußerster und innerster Rand der Zeichen. */
  aussen: number;
  innen: number;
  /** Anteil des Textes vom Scheitel bis zu `STELLEN + 1` gleichmäßig verteilten Winkeln. */
  wege: readonly number[];
  /** Mitte jedes Zeichens als Anteil des Textes. */
  mitten: readonly number[];
  /** Weg je Schleife als Anteil des Umfangs: eine Wiederholung, im Uhrzeigersinn positiv. */
  weg: number;
};

/**
 * `versatz` ist die Drehung im Ruhepunkt als Anteil des Textes. `bogen` heißt: Der Ring reicht unter die Fußkante,
 * gezeichnet wird nur, was über der Mitte liegt.
 */
type Lage = { ring: Ring; radius: number; versatz: number; akzent: boolean; bogen?: boolean };

/** Höhe eines Winkels im Kreis. 0 ist oben, es geht im Uhrzeigersinn. */
const hoeheBei = (winkel: number) => (1 + Math.cos(winkel)) / 2;

/** Winkel, an dem ein Anteil des Textes steht. Kräftige Zeichen brauchen mehr Bogen, deshalb die Tabelle. */
function winkelZu(wege: readonly number[], anteil: number): number {
  const runden = Math.floor(anteil);
  const rest = anteil - runden;
  let von = 0;
  let bis = STELLEN;
  while (bis - von > 1) {
    const mitte = (von + bis) >> 1;
    if (wege[mitte] <= rest) von = mitte;
    else bis = mitte;
  }
  return VOLL * (runden + (von + (rest - wege[von]) / (wege[bis] - wege[von])) / STELLEN);
}

/** Die ersten `anzahl` Zeichen eines Satzes. */
const anfangVon = ({ umriss, zeichen, paare }: Satz, anzahl: number): Satz => (
  { umriss, zeichen: zeichen.slice(0, anzahl), paare: paare.slice(0, anzahl) }
);

function baueRing(u: Umriss, text: string, wiederholt: number, breite: Verlauf, staerke: Verlauf): Ring {
  const satz = setzeText(u, text.repeat(wiederholt));
  const wege = [0];
  for (let i = 0; i < STELLEN; i++) {
    const hoehe = hoeheBei((VOLL * (i + 0.5)) / STELLEN);
    wege.push(wege[i] + 1 / laengeVon(satz, 1, () => breite(hoehe), () => staerke(hoehe)));
  }
  const summe = wege[STELLEN];
  const groesse = (summe * VOLL) / STELLEN;
  const laenge = (anzahl: number) => laengeVon(anfangVon(satz, anzahl), 1, () => breite(0.5), () => staerke(0.5));
  const enden = satz.zeichen.map((_, i) => laenge(i + 1) / laenge(satz.zeichen.length));
  // Oben und unten im Kreis sind die Zeichen verschieden kräftig und damit verschieden hoch.
  const kanten = [0, 1].map((hoehe) => kantenVon(satz, () => breite(hoehe), () => staerke(hoehe)));
  return {
    satz,
    breite,
    staerke,
    groesse,
    aussen: 1 + (Math.max(...kanten.map((k) => k.oben)) * groesse) / 1000,
    innen: 1 + (Math.min(...kanten.map((k) => k.unten)) * groesse) / 1000,
    wege: wege.map((weg) => weg / summe),
    mitten: enden.map((ende, i) => (ende + (enden[i - 1] ?? 0)) / 2),
    weg: 1 / wiederholt,
  };
}

/** Achsenwerte und Maßstab eines Rings, der um `drehung` Anteile des Textes verdreht ist. */
function stelleRing(ring: Ring, drehung: number) {
  const hoehen = ring.mitten.map((mitte) => hoeheBei(winkelZu(ring.wege, drehung + mitte)));
  const breite = (i: number) => ring.breite(hoehen[i]);
  const staerke = (i: number) => ring.staerke(hoehen[i]);
  return {
    breite,
    staerke,
    anfang: winkelZu(ring.wege, drehung),
    // Die Tabelle rechnet mit dem mittleren Zeichen. Der Rest verteilt sich hier, damit der Ring sich genau schließt.
    jeEinheit: VOLL / laengeVon(ring.satz, 1, breite, staerke),
  };
}

/**
 * `auslaufVor` gibt es nur im Querformat: die Kante zum Fuß, vor der sich die Zeichen halber Ringe auflösen.
 * Im Hochformat liegen ganze Ringe über dem Fuß, und von einem `bogen` entfällt alles unter der Mitte.
 */
function zeichneRing(ctx: Ctx, { ring, radius, bogen }: Lage, drehung: number, cx: number, cy: number, auslaufVor: number | null): void {
  const { breite, staerke, anfang, jeEinheit } = stelleRing(ring, drehung);
  const groesse = ring.groesse * radius;
  const aussen = ring.aussen * radius;
  zeichneAufBahn(ctx, ring.satz, {
    groesse,
    breite,
    staerke,
    ort: (weg) => {
      const winkel = anfang + (weg / groesse) * jeEinheit;
      const [quer, hoch] = [Math.sin(winkel), Math.cos(winkel)];
      const neben = Math.abs(quer) * radius - groesse;
      if (neben > cx || (bogen && hoch <= 0)) return null;
      if (auslaufVor === null) return { x: cx + quer * radius, y: cy - hoch * radius, winkel };
      if (cy - hoch * radius > auslaufVor + groesse) return null;
      const tiefster = cy - hoch * (hoch < 0 ? aussen : radius) + Math.abs(quer) * groesse * HALBE_ZEICHENBREITE;
      const deckkraft = weich((auslaufVor - tiefster) / (groesse * AUSLAUF));
      return { x: cx + quer * radius, y: cy - hoch * radius, winkel, deckkraft };
    },
  });
}

/** Halbe Breite des breitesten Zeichens in Schriftgrößen, in der Stärke und Breite ganz unten im Kreis. */
function halbeBreiteIn({ satz, breite, staerke }: Ring): number {
  let breitestes = 0;
  satz.zeichen.forEach((zeichen, i) => {
    const { links, rechts } = kantenVon(anfangVon({ ...satz, zeichen: [zeichen], paare: [satz.paare[i]] }, 1), () => breite(0), () => staerke(0));
    breitestes = Math.max(breitestes, rechts - links);
  });
  return breitestes / 2000;
}

/** Dreht die ersten `anzahl` Zeichen mit ihrer Mitte an den Scheitel. `halb` ist ihr Winkel nach jeder Seite. */
function zentriere(ring: Ring, anzahl: number): { versatz: number; halb: number } {
  const anfang = anfangVon(ring.satz, anzahl);
  let versatz = 0;
  let halb = 0;
  for (let i = 0; i < 12; i++) {
    const lage = stelleRing(ring, versatz);
    halb = (laengeVon(anfang, 1, lage.breite, lage.staerke) * lage.jeEinheit) / 2;
    versatz -= (lage.anfang + halb) / VOLL;
  }
  return { versatz, halb };
}

type Namensring = { ring: Ring; versatz: number; radius: number };

/** Ob das äußerste Zeichen des Namens über der Fußlinie eines halben Rings steht, ohne Auslauf. Rechnet mit Radius 1. */
function stehtFrei(groesse: number, halb: number): boolean {
  // Ein schmales Zeichen sitzt am weitesten außen, seine Mitte also nah am Ende des Namens.
  const mitte = Math.max(0, halb - 0.15 * groesse);
  return Math.cos(mitte) - Math.sin(mitte) * HALBE_ZEICHENBREITE * groesse > 2 * AUSLAUF * groesse;
}

/**
 * Der Namensring in der größten Schrift, bei der ein Name ganz in den oberen Bogen passt. `breit` und `hoch` begrenzen
 * den Bogen von der Mitte aus. Schriften mit Breitenachse dürfen dafür schmaler werden.
 */
function baueNamensring(u: Umriss, name: string, sprache: Sprache, breit: number, hoch: number, art: 'ganz' | 'halb'): Namensring {
  const text = versalien(u, name, sprache);
  const satz = setzeText(u, text);
  const anzahl = satz.zeichen.length;
  const setze = (breite: number, wiederholt: number, fein: number) => {
    const ring = baueRing(u, `${text} · `, wiederholt, () => breite, (hoehe) => fein + (1 - fein) * hoehe);
    const { versatz, halb } = zentriere(ring, anzahl);
    const radius = Math.min(breit / Math.sin(Math.min(halb, Math.PI / 2)), hoch) / ring.aussen;
    return { ring, versatz, radius, halb, groesse: ring.groesse * radius };
  };
  let wahl = { breite: 0, wiederholt: 1, groesse: 0 };
  for (let stufe = 0; stufe <= (u.hatBreite ? BREITENSTUFEN : 0); stufe++) {
    const breite = u.normal.breite * (1 - stufe / BREITENSTUFEN);
    if (stufe && laengeVon(satz, 1, () => breite, () => 1) < SCHMALSTES_ZEICHEN * anzahl) break;
    // Weniger Wiederholungen heißt größere Schrift. Die erste, die in den Bogen passt, ist also die beste.
    for (let wiederholt = 1; wiederholt <= HOECHSTENS_WIEDERHOLT; wiederholt++) {
      const { ring, halb, groesse } = setze(breite, wiederholt, HAUCHFEIN);
      const passt = halb <= HOECHSTWINKEL[art] && (art === 'ganz' || stehtFrei(ring.groesse, halb));
      if (!passt && wiederholt < HOECHSTENS_WIEDERHOLT) continue;
      if (groesse > wahl.groesse) wahl = { breite, wiederholt, groesse };
      break;
    }
  }
  return setze(wahl.breite, wahl.wiederholt, feinste(u, wahl.groesse));
}

/** Alle Ringe, dazu die Höhe ihrer gemeinsamen Mitte. */
function baueRinge(u: Umriss, name: string, texte: readonly [string, string], feld: Feld, sprache: Sprache): { cy: number; ringe: Lage[] } {
  const quer = feld.w > feld.h;
  const unten = feld.y + feld.h;
  const mitte = baueNamensring(u, name, sprache, feld.w / 2, quer ? feld.h : feld.h / 2, quer ? 'halb' : 'ganz');
  const ringe: Lage[] = [{ ...mitte, akzent: true }];
  const schmal = u.hatBreite ? u.normal.breite * 0.5 : 0;
  const weit = (1 + u.normal.breite) / 2;
  const nachbar = (nummer: number, radius: number): Ring => {
    const text = `${versalien(u, texte[nummer % 2], sprache)} · `;
    const breite: Verlauf = (hoehe) => weit + (schmal - weit) * hoehe;
    // Gegenphase zum Namensring: oben fein, unten kräftig.
    const setze = (wieOft: number, fein: number) => baueRing(u, text, wieOft, breite, (hoehe) => 1 + (fein - 1) * hoehe);
    // Einmal herum, nur ein sehr kurzes Stichwort wiederholt sich. Sonst sprengte es den Kreis.
    const einmal = setze(1, HAUCHFEIN).groesse;
    const wieOft = Math.ceil(einmal / HOECHSTGROESSE);
    return setze(wieOft, feinste(u, (einmal / wieOft) * radius));
  };
  const ordne = (nummer: number, ring: Ring, radius: number, richtung: 1 | -1) => {
    ringe.push({ ring: { ...ring, weg: ring.weg * richtung }, radius, versatz: nummer * 0.31, akzent: false });
  };

  // Im Querformat geht die Mitte auf die Fußlinie, halbe Ringe werden dort doppelt so groß wie ganze.
  let cy = quer ? unten : feld.y + feld.h / 2;
  // Tiefster Punkt eines Rings unter seiner Mitte. Ein Zeichen steht mit seinen Ecken tiefer als der Ring, ein
  // breites W oder M weiter als die meisten: Gerechnet wird mit dem breitesten Zeichen des Rings.
  const tiefe = (lage: Lage) => Math.hypot(lage.ring.aussen, lage.ring.groesse * halbeBreiteIn(lage.ring)) * lage.radius + 1;
  const weiteste = Math.hypot(feld.x + feld.w / 2, unten);
  let rand = mitte.radius * mitte.ring.aussen;
  for (let nummer = 0; nummer === 0 || rand < weiteste; nummer++) {
    const ring = nachbar(nummer, rand);
    const radius = (rand * (1 + LUFT)) / ring.innen;
    ordne(nummer, ring, radius, nummer % 2 ? 1 : -1);
    rand = radius * ring.aussen;
  }
  if (!quer) {
    // Einer der Ringe steht genau auf der Fußkante: der, mit dem die Mitte der Feldmitte am nächsten bleibt.
    // Der Namensring selbst geht immer, sein Radius ist höchstens die halbe Feldhöhe.
    const oberste = feld.y + tiefe(ringe[0]);
    let stehend = 0;
    ringe.forEach((lage, nummer) => {
      const mitteDann = unten - tiefe(lage);
      if (mitteDann >= oberste && Math.abs(mitteDann - cy) < Math.abs(unten - tiefe(ringe[stehend]) - cy)) stehend = nummer;
    });
    cy = unten - tiefe(ringe[stehend]);
    // Größere Ringe kämen von der Seite zurück ins Bild und träfen den Fuß. Von ihnen bleibt der obere Bogen.
    // Er muss das Bild an den Seiten verlassen: Liegt sein innerer Rand auf Höhe der Mitte noch im Bild, endete
    // er dort sichtbar, und der Ring entfällt.
    const halbeBreite = feld.x + feld.w / 2;
    const aussen = ringe.splice(stehend + 1).filter((lage) => lage.ring.innen * lage.radius > halbeBreite + 2);
    ringe.push(...aussen.map((lage) => ({ ...lage, bogen: true })));
  }
  rand = mitte.radius * mitte.ring.innen;
  for (let nummer = 1; ; nummer++) {
    const ring = nachbar(nummer, rand);
    const radius = (rand * (1 - LUFT)) / ring.aussen;
    if (ring.groesse * radius < KLEINSTE_SCHRIFT) return { cy, ringe };
    ordne(nummer, ring, radius, nummer % 2 ? -1 : 1);
    rand = radius * ring.innen;
  }
}

/** Ersatz ohne Stichworte, `vorlage` trägt den Platzhalter `{jahr}`. Ab Juli zählt das kommende Jahr. */
function jahreszeile(vorlage: string): string {
  const heute = new Date();
  return fuelle(vorlage, { jahr: heute.getFullYear() + (heute.getMonth() >= 6 ? 1 : 0) });
}

export const kreis: Effekt = {
  periode: PERIODE,
  standbild: (RUHE.von + RUHE.bis) / 2,
  ruhe: RUHE,
  baue: ({ feld, umriss, name, worte, sprache, grusswort, ersatzworte }) => {
    // Nicht jeder Anlass hat eine Jahreszeile. Dann laufen dessen Stichworte.
    const zweite = worte.join(' · ') || (grusswort.jahr ? jahreszeile(grusswort.jahr) : ersatzworte.join(' · '));
    const cx = feld.x + feld.w / 2;
    const quer = feld.w > feld.h;
    const { cy, ringe } = baueRinge(umriss, name, [grusswort.ganz, zweite], feld, sprache);
    return {
      zeichne: (ctx, a) => {
        // Vom Ende des Ruhepunkts bis zu seinem nächsten Anfang, über die Naht der Schleife hinweg.
        const seit = ((a.t % PERIODE) - RUHE.bis + PERIODE) % PERIODE;
        const gedreht = weich(seit / (PERIODE - (RUHE.bis - RUHE.von)));
        for (const lage of ringe) {
          ctx.fillStyle = lage.akzent ? a.farben.akzent : a.farben.schrift;
          zeichneRing(ctx, lage, lage.versatz + (gedreht % 1) * lage.ring.weg, cx, cy, quer ? feld.y + feld.h : null);
        }
      },
    };
  },
};
