// Goldregen (Baustein `goldregen`): Der Name läuft als Leuchtspur auf Fallkurven, oben haarfein, unten fett. Eine Rakete
// steigt auf, die Spuren wachsen aus ihr heraus, stehen still und fallen dann verglühend herab.

import { mischeZeichen, setzeText, versalien, type Form } from '../umriss';
import { zeichneZeichen } from './satz';
import { PERIODE, weich, zufall, type Effekt } from './vertrag';

/** Feld der Vorlage `docs/entwuerfe-je-anlass.html`. Alle festen Maße unten gelten für diese Größe und wachsen mit. */
const VORLAGE = { w: 362, h: 678 };
/** Höhe der Explosion ab der Oberkante des Feldes. */
const MITTE = 191;
const PUNKT = 12;

/** Sekunden. Vor `faellt` bewegt sich nichts, sonst wäre das Ruhefenster zu kurz. */
const PLATZT = 0.8;
const STEHT = 2.7;
const FAELLT = 4.8;
/** So lange wüchsen die Spuren, wenn sie bei `STEHT` nicht schon an der Fußkante wären. */
const WAECHST = 2.6;
const VERGLUEHT = { von: 5.4, bis: 8.6 };
/** Fallweg am Ende einer Spur in px je Sekunde im Quadrat. */
const FALL = 7;

const SPUREN = 20;
/** Gewählt, weil sich die Spuren damit wenig überdecken und viele Namen frei stehen. */
const SAAT = 105;
/** Startgeschwindigkeit der geraden und ungeraden Spuren, dazu bis zu einem Zehntel Zufall. */
const TEMPO = { gerade: 300, ungerade: 215, zufall: 0.1 };
const QUER = 0.72;
const HOCH = 0.82;
const AUFTRIEB = 60;
const BREMST = 2.3;
const SCHWERE = 455;

/** Lage auf der Spur: Sie beginnt bei `AB` und endet bei 1. */
const AB = 0.045;
/** Schriftgröße am Anfang und ihr Zuwachs bis zum Ende. Kleineres als `mindestens` entfällt. */
const GROESSE = { anfang: 11, zuwachs: 17, mindestens: 11 };
/** Luft zwischen zwei Zeichen, in Einheiten des Gevierts. */
const LUFT = 70;
/** Gemessen wird bei dieser Stärke, der Platz eines Zeichens hängt also nicht von seiner Lage auf der Spur ab. */
const MESSSTAERKE = 0.8;
/** So viele Stufen hat die Stärke. Je Zeichen und Stufe wird nur einmal gemischt. */
const STUFEN = 16;
/** Alle Schriften stehen in der Mitte ihrer Breitenachse. */
const BREITE = 0.5;
/** Weiter innen sind die Zeichen zu blass, um den Namen dort zu lesen. */
const LESBAR_AB = 0.1;
/** Auf dieser Strecke über der Fußkante verglüht ein Zeichen, in Schriftgrößen. */
const AUSLAUF = 1.6;

type Glied = {
  form: Form;
  /** Lage auf der Spur, 0 bis 1. */
  lage: number;
  /** px je Einheit des Gevierts. */
  s: number;
  x: number;
  y: number;
  winkel: number;
  /** Unterste sichtbare Stelle in px. */
  unten: number;
  auslauf: number;
  /** Versatz des Funkelns im Bogenmaß. */
  funkelt: number;
};

/** Schnell los, sanft ankommen. */
const ausrollen = (x: number) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 3;

/** Weg von der Grundlinie bis zur untersten Stelle eines gedrehten Zeichens, in Einheiten des Gevierts. */
function reichtHinab({ x0, x1, y0, y1 }: Form, winkel: number): number {
  const [cos, sin] = [Math.cos(winkel), Math.sin(winkel)];
  return Math.max(sin * x0, sin * x1) + Math.max(-cos * y0, -cos * y1);
}

export const goldregen: Effekt = {
  periode: PERIODE,
  standbild: 4.6,
  ruhe: { von: STEHT, bis: FAELLT },
  baue: ({ feld, umriss, name, sprache }) => {
    // Das Leerzeichen am Ende trennt den Namen von seiner Wiederholung.
    const { zeichen } = setzeText(umriss, `${versalien(umriss, name, sprache)} `);
    const plaetze = zeichen.map((z) => mischeZeichen(z, BREITE, MESSSTAERKE).b + LUFT);
    const formen = zeichen.map((): Form[] => []);
    const formVon = (i: number, staerke: number) => {
      const stufe = Math.round(staerke * STUFEN);
      return (formen[i][stufe] ??= mischeZeichen(zeichen[i], BREITE, stufe / STUFEN));
    };

    // Die Kurven füllen das Feld in beiden Richtungen, die Schrift wächst mit seiner Fläche und wird nie verzerrt.
    const [kx, ky] = [feld.w / VORLAGE.w, feld.h / VORLAGE.h];
    const k = Math.sqrt(kx * ky);
    const breite = feld.w + 2 * feld.x;
    const kante = feld.y + feld.h;
    const mitte = { x: breite / 2, y: feld.y + MITTE * ky };
    const punkt = (PUNKT / 2) * k;
    const wuerfel = zufall(SAAT);

    const letztes = zeichen.length - 2;

    /** Eine Spur, die mit dem Zeichen `start` beginnt. `ganz`: Der Name steht darin mindestens einmal frei von allen Kanten. */
    const legeSpur = (vx: number, vy: number, start: number, versatz: number): { glieder: Glied[]; ganz: boolean } => {
      const glieder: Glied[] = [];
      let ganz = false;
      let vollBis = -1;
      for (let lage = AB, n = start; lage < 1; n++) {
        const i = n % zeichen.length;
        const rest = Math.exp(-BREMST * lage);
        const dx = vx * BREMST * rest;
        const dy = vy * BREMST * rest + 2 * SCHWERE * ky * lage;
        const winkel = Math.atan2(dy, dx);
        const groesse = (GROESSE.anfang + GROESSE.zuwachs * lage) * k;
        const s = groesse / 1000;
        const form = formVon(i, Math.max(0, Math.min(1, (lage - 0.12) * 1.35)));
        // Mittig auf der Kurve, nicht mit der Grundlinie darauf: So kippen die Zeichen in engen Bögen nicht heraus.
        const tiefer = (umriss.masse.versal / 2) * s;
        const x = mitte.x + vx * (1 - rest) - Math.sin(winkel) * tiefer;
        const y = mitte.y + vy * (1 - rest) + SCHWERE * ky * lage * lage + Math.cos(winkel) * tiefer;
        const unten = y + reichtHinab(form, winkel) * s;
        const auslauf = groesse * AUSLAUF;
        const gross = groesse >= GROESSE.mindestens;
        if (form.p && gross && unten < kante && x > -groesse && x < breite + groesse) {
          glieder.push({ form, lage, s, x, y, winkel, unten, auslauf, funkelt: n * 1.7 + versatz });
        }
        const frei = gross && lage > LESBAR_AB && unten + auslauf < kante && y > groesse && x > groesse / 2 && x < breite - groesse / 2;
        vollBis = frei && (i === 0 || vollBis === i - 1) ? i : -1;
        ganz ||= vollBis === letztes;
        lage += (plaetze[i] * s) / Math.hypot(dx, dy);
      }
      return { glieder, ganz };
    };

    const glieder = Array.from({ length: SPUREN }, (_, spur) => {
      const richtung = (spur / SPUREN) * 2 * Math.PI + 0.06;
      const tempo = (spur % 2 ? TEMPO.ungerade : TEMPO.gerade) * (1 + TEMPO.zufall * wuerfel());
      const vx = Math.cos(richtung) * tempo * QUER * kx;
      const vy = (Math.sin(richtung) * tempo * HOCH - AUFTRIEB) * ky;
      // Jede Spur beginnt einen Buchstaben später, sonst stünde um die Mitte ein Ring aus lauter gleichen. Passt ein langer
      // Name so nicht ganz auf die Spur, beginnt sie noch später im Namen, bis er passt.
      const erste = legeSpur(vx, vy, spur, spur);
      for (let mehr = 1; mehr < zeichen.length && !erste.ganz; mehr++) {
        const lage = legeSpur(vx, vy, spur + mehr, spur);
        if (lage.ganz) return lage.glieder;
      }
      return erste.glieder;
    }).flat();

    return {
      zeichne: (ctx, a) => {
        const t = a.t % PERIODE;
        ctx.fillStyle = a.farben.schrift;
        if (t < PLATZT) {
          // Beginnt im Feld und blendet ein. Unter der Fußkante darf nichts stehen, auch nichts Kommendes.
          const start = kante - punkt;
          ctx.globalAlpha = weich((t / PLATZT) * 3);
          ctx.beginPath();
          ctx.arc(mitte.x, start + (mitte.y - start) * ausrollen(t / PLATZT), punkt, 0, 2 * Math.PI);
          ctx.fill();
          ctx.globalAlpha = 1;
          return;
        }
        const kopf = ausrollen((t - PLATZT) / WAECHST) / ausrollen((STEHT - PLATZT) / WAECHST);
        const ende = weich((t - VERGLUEHT.von) / (VERGLUEHT.bis - VERGLUEHT.von)) * 2.1;
        const fall = FALL * ky * Math.max(0, t - FAELLT) ** 2;
        for (const { form, lage, s, x, y, winkel, unten, auslauf, funkelt } of glieder) {
          if (lage >= kopf) continue;
          const weg = fall * lage;
          const glut = Math.max(0, Math.min(1, 1.15 - ende + (lage - 0.5) * 1.1)) * (0.55 + 0.45 * lage);
          const deckkraft = glut * (0.8 + 0.2 * Math.sin(t * 9 + funkelt)) * weich((kante - unten - weg) / auslauf);
          if (deckkraft < 0.03) continue;
          ctx.globalAlpha = deckkraft;
          // Jedes Zeichen einzeln: Spuren kreuzen sich, und in einem gemeinsamen Pfad höben sich manche Zeichen auf.
          ctx.beginPath();
          zeichneZeichen(ctx, form, s, x, y + weg, winkel);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      },
    };
  },
};
