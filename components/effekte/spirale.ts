// Lebensspirale (Baustein `spirale`): Alle Jahre von der Geburt bis zum gefeierten Jahr, von innen nach außen und von fein
// bis fett. Die Bahn ist ein Kreis, der in die längere Richtung des Feldes gestreckt ist.

import { mischeZeichen, setzeText, type Form, type Umriss } from '../umriss';
import { zeichneZeichen } from './satz';
import { weich, type Ctx, type Effekt } from './vertrag';

const PERIODE = 14;
/** Sekunden. Bis `STEHT` schreibt sich die Spirale, ab `GEHT` nimmt sie sich bis zum Ende der Runde zurück. */
const STEHT = 4.2;
const GEHT = 13;
/** Umläufe je Sekunde. Das läuft in 14 s nicht rund auf und fällt nur deshalb nicht auf, weil an der Naht nichts steht. */
const DREHT = 0.012;

/** Alle Maße der Bahn gelten für diesen äußeren Radius, wie in `docs/entwuerfe-je-anlass.html`, und wachsen mit. */
const AUSSEN = 181;
/** Innerer Radius. Wenige Jahre füllen nur einen Umlauf und stehen besser etwas weiter außen. */
const INNEN = { wenige: 70, viele: 40 };
const VIELE_AB = 12;
/** So viel endet die Bahn vor dem Feld, in der längeren Richtung. */
const LUFT = 6;
/** Abstand zweier Umläufe. Gesucht wird der größte, bei dem alle Jahre auf die Bahn passen. */
const REIHE = { hoechstens: 80, schritt: 0.25 };
/**
 * Anteil der Reihe, den die Null hoch ist, und höchstens alle Ziffern zusammen. In Playfair reichen 6 und 9 weit über
 * die Null hinaus und stießen sonst an den nächsten Umlauf.
 */
const FUELLT = 0.72;
const HOECHSTENS = 0.88;
/** Luft nach jeder Ziffer in Ziffernhöhen, Lücke zwischen zwei Jahren in Breiten der Null. */
const ABSTAND = 0.07;
const LUECKE = 0.62;
/** Hier beginnt das Geburtsjahr, als Anteil eines Umlaufs. */
const ANFANG = 0.25;

/** Alle Schriften stehen in der Mitte ihrer Breitenachse. */
const BREITE = 0.5;
/** So viele Stufen hat die Stärke. Je Ziffer und Stufe entsteht nur ein Pfad. */
const STUFEN = 24;
/** Jeder zehnte Geburtstag ist um diesen Teil des Restes kräftiger als seine Nachbarn. Das Geburtsjahr selbst bleibt fein. */
const ZEHNTES = 0.6;
/**
 * Deckkraft aller anderen Jahre, vom Geburtsjahr bis heute. Das hebt die hervorgehobenen auch ohne Akzent ab. Feine
 * Ziffern wirken von selbst blasser und bekommen deshalb mehr davon.
 */
const LEISE = { fein: 0.9, fett: 0.72 };
/** Dünner als so viele px wird kein Stamm, außer er ist es auch in der normalen Stärke. */
const DUENNSTER_STAMM = 0.9;

const PUNKTE_JE_BEFEHL: Readonly<Record<string, number>> = { M: 1, L: 1, Q: 2, C: 3 };

type Ziffer = {
  /** Die Ziffer in px, mittig um 0/0. Ein fertiger Pfad, weil es über 500 sind und Hepta Slab sehr viele Punkte hat. */
  weg: Path2D;
  radius: number;
  /** Lage auf der Bahn, in Umläufen ab dem Anfang. */
  lage: number;
  /** Neigung gegen die Bahn: Die Spirale läuft nach außen, die Zeile steigt mit. */
  neigung: number;
  deckkraft: number;
  letztes: boolean;
};
type Ort = { x: number; y: number; winkel: number };

/** Dicke des Stamms auf halber Höhe in Einheiten des Gevierts. Gedacht für das I, dort trifft die Höhe nur ihn. */
function stammVon({ p, k, y0, y1 }: Form): number {
  const hoehe = (y0 + y1) / 2;
  const kreuzt: number[] = [];
  let n = 0;
  for (const kontur of p.split('Z')) {
    const punkte = Array.from(kontur).reduce((summe, befehl) => summe + (PUNKTE_JE_BEFEHL[befehl] ?? 0), 0);
    for (let i = 0; i < punkte; i++) {
      const a = 2 * (n + i);
      const b = 2 * (n + ((i + 1) % punkte));
      if (k[a + 1] < hoehe === k[b + 1] < hoehe) continue;
      kreuzt.push(k[a] + ((hoehe - k[a + 1]) / (k[b + 1] - k[a + 1])) * (k[b] - k[a]));
    }
    n += punkte;
  }
  return kreuzt.length ? Math.max(...kreuzt) - Math.min(...kreuzt) : 0;
}

/** Die feinste Stärke, deren Stamm bei `s` px je Einheit noch klar steht, höchstens die normale der Schrift. */
function feinsteLesbare(u: Umriss, s: number): number {
  const [stamm] = setzeText(u, 'I').zeichen;
  let staerke = 0;
  while (stamm && staerke < u.normal.staerke && stammVon(mischeZeichen(stamm, BREITE, staerke)) * s < DUENNSTER_STAMM) staerke += 0.02;
  return Math.min(staerke, u.normal.staerke);
}

/**
 * Ort auf der gestreckten Bahn um 0/0, im Uhrzeigersinn ab der linken oberen Ecke der Geraden. `gerade` ist die halbe Länge
 * der senkrechten Stücke, `u` zählt Umläufe.
 */
function setzeOrt(ziel: Ort, u: number, radius: number, gerade: number): void {
  const bogen = Math.PI * radius;
  let weg = (u % 1) * 2 * (bogen + 2 * gerade);
  // Die zweite Hälfte ist die erste, um 180 Grad gedreht.
  const seite = weg < bogen + 2 * gerade ? 1 : -1;
  if (seite < 0) weg -= bogen + 2 * gerade;
  if (weg < bogen) {
    const w = weg / radius;
    ziel.x = -Math.cos(w) * radius * seite;
    ziel.y = (-gerade - Math.sin(w) * radius) * seite;
    ziel.winkel = w - Math.PI / 2;
  } else {
    ziel.x = radius * seite;
    ziel.y = (weg - bogen - gerade) * seite;
    ziel.winkel = Math.PI / 2;
  }
  if (seite < 0) ziel.winkel += Math.PI;
}

export const spirale: Effekt = {
  periode: PERIODE,
  standbild: 5,
  ruhe: { von: STEHT, bis: GEHT },
  baue: ({ feld, umriss, alter }) => {
    if (!alter) return { zeichne: () => {} };
    const jahre = alter.alter;
    const quer = feld.w > feld.h;
    const aussen = Math.min(feld.w, feld.h) / 2;
    const k = aussen / AUSSEN;
    const gerade = Math.max(0, Math.max(feld.w, feld.h) / 2 - aussen - LUFT * k);
    const innen = (jahre < VIELE_AB ? INNEN.wenige : INNEN.viele) * k;
    const mitte = { x: feld.x + feld.w / 2, y: feld.y + feld.h / 2 };

    // Gemessen wird fett, eine feinere Ziffer steht mittig auf demselben Platz.
    const ziffern = Array.from('0123456789', (z) => setzeText(umriss, z).zeichen[0]);
    const fett = ziffern.map((z) => mischeZeichen(z, BREITE, 1));
    const [{ b: breiteNull, y0, y1 }] = fett;
    const hoehe = y1 - y0;
    const [oben, unten] = [Math.max(...fett.map((form) => form.y1)), Math.min(...fett.map((form) => form.y0))];
    const jeReihe = Math.min(FUELLT / hoehe, HOECHSTENS / (oben - unten));
    const plaetze = Array.from({ length: jahre + 1 }, (_, i) => (
      Array.from(String(alter.jahr - jahre + i), (z) => ({ ziffer: Number(z), platz: fett[Number(z)].b + ABSTAND * hoehe, i }))
    ));

    /** Legt alle Jahre auf eine Spirale mit diesem Abstand der Umläufe. `null`, wenn sie nicht ins Feld passen. */
    const lege = (reihe: number) => {
      const s = reihe * jeReihe;
      const orte: { ziffer: number; i: number; radius: number; lage: number; neigung: number }[] = [];
      let lage = 0;
      for (const jahr of plaetze) {
        for (const { ziffer, platz, i } of jahr) {
          const radius = innen + reihe / 2 + lage * reihe;
          if (radius + reihe / 2 > aussen) return null;
          const umlauf = 2 * Math.PI * radius + 4 * gerade;
          orte.push({ ziffer, i, radius, lage: lage + (platz * s) / 2 / umlauf, neigung: -Math.atan(reihe / umlauf) });
          lage += (platz * s) / umlauf;
        }
        lage += (breiteNull * LUECKE * s) / (2 * Math.PI * (innen + reihe / 2 + lage * reihe) + 4 * gerade);
      }
      return { s, orte };
    };
    let reihe = REIHE.hoechstens;
    let bahn = lege(reihe * k);
    while (!bahn && reihe > REIHE.schritt) bahn = lege((reihe -= REIHE.schritt) * k);
    if (!bahn) return { zeichne: () => {} };

    const { s, orte } = bahn;
    const feinste = feinsteLesbare(umriss, s);
    const wege: Path2D[][] = ziffern.map(() => []);
    const wegVon = (ziffer: number, staerke: number): Path2D => {
      const stufe = Math.round(staerke * STUFEN);
      const fertig = wege[ziffer][stufe];
      if (fertig) return fertig;
      const form = mischeZeichen(ziffern[ziffer], BREITE, stufe / STUFEN);
      const weg = new Path2D();
      // `zeichneZeichen` ruft nur Befehle auf, die auch Path2D kennt.
      zeichneZeichen(weg as unknown as Ctx, form, s, (-form.b / 2) * s, ((oben + unten) / 2) * s);
      return (wege[ziffer][stufe] = weg);
    };
    const reihenfolge = orte.map(({ ziffer, i, radius, lage, neigung }): Ziffer => {
      const letztes = i === jahre;
      const zehntes = i > 0 && i % 10 === 0;
      const anteil = i / jahre;
      const staerke = feinste + (1 - feinste) * anteil;
      return {
        weg: wegVon(ziffer, zehntes ? staerke + (1 - staerke) * ZEHNTES : staerke),
        radius, lage: ANFANG + lage, neigung, letztes, deckkraft: i === 0 || zehntes || letztes ? 1 : LEISE.fein + (LEISE.fett - LEISE.fein) * anteil,
      };
    });
    const ort: Ort = { x: 0, y: 0, winkel: 0 };

    return {
      zeichne: (ctx, a) => {
        const t = a.t % PERIODE;
        // Die vorderste Ziffer blendet ein. So kommen auch wenige Jahre weich, und an der Naht steht wirklich nichts.
        const geschrieben = reihenfolge.length * weich(t / STEHT) * (1 - weich((t - GEHT) / (PERIODE - GEHT)));
        for (let n = 0; n < geschrieben; n++) {
          const { weg, radius, lage, neigung, deckkraft, letztes } = reihenfolge[n];
          setzeOrt(ort, lage + t * DREHT, radius, gerade);
          ctx.fillStyle = letztes ? a.farben.akzent : a.farben.schrift;
          ctx.globalAlpha = deckkraft * Math.min(1, geschrieben - n);
          ctx.save();
          // Quer liegt die Bahn auf der Seite: um 90 Grad nach links gedreht, das Geburtsjahr steht dann oben.
          if (quer) ctx.translate(mitte.x + ort.y, mitte.y - ort.x);
          else ctx.translate(mitte.x + ort.x, mitte.y + ort.y);
          ctx.rotate(ort.winkel + neigung - (quer ? Math.PI / 2 : 0));
          ctx.fill(weg);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      },
    };
  },
};
