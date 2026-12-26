// Zahlen (Baustein `zahlen`): ein Plakat aus Ziffern. Die große Zahl steht oben, darunter laufen die übrigen Zeilen,
// jede auf die volle Breite eingepasst. Reicht das nicht bis zum Fuß, folgt die große Zahl noch einmal, kleiner und
// mehrfach nebeneinander. Die anderen Zeilen stehen nur einmal da, sonst verlöre sich die große Zahl in ihnen.
//
// Zwischen zwei Ruhepunkten zählt jede Ziffer einmal bis zu sich selbst weiter. Die nächste drückt die alte dabei
// zusammen, bis sie die Zeile allein füllt. So ist zu jeder Zeit jede Ziffer ganz da, auch über der Fußkante, und
// keine Zeile hat ein Loch. Was keine Ziffer ist, bleibt stehen und atmet nur in der Stärke.
//
// Im Querformat steht die große Zahl links, die Zeilen stehen rechts daneben.

import { lageAufAchse, schriftZu } from '@/lib/schriften';
import { kantenVon, laengeVon, mischeZeichen, pfad, setzeText, type Feld, type Form, type Umriss, type Umrisszeichen } from '../umriss';
import { PERIODE, phase, weich, type Ctx, type Effekt } from './vertrag';

const RUHE = { von: 3.2, bis: 6 };
const DAUER = PERIODE - RUHE.bis + RUHE.von;
const ZIFFERN = '0123456789';

/** Luft zwischen zwei Zeilen als Anteil der Höhe der oberen, dazu ein fester Teil in px. */
const LUFT = { anteil: 0.06, fest: 3 };
/** Die Streckung, auf die die Zeilenzahl zielt, und die Grenzen. Etwas höher als breit wirkt wie Holzschrift. */
const STRECKUNG = { ziel: 1.12, hoechste: 1.6 };
/** Höher als dieser Anteil der großen Zahl wird keine Zeile. Vorher steht ihr Text mehrfach nebeneinander. */
const HOECHSTENS = 0.62;
/** Kleinste Schriftgröße einer wiederholten Zeile in px. Die gewählten Zeilen selbst stehen immer da. */
const KLEINSTE = 15;
const HOECHSTENS_ZEILEN = 24;
/** So viel Verzerrung darf eine Wiederholung sparen, damit sie sich lohnt. */
const JE_WIEDERHOLUNG = 0.05;
const HOECHSTENS_NEBENEINANDER = 6;
/** Darunter wird keine Zeile feiner als normal, unter der Höhe keine dünner als diese Stärke der Schrift. */
const FEIN_AB = 24;
const NIEDRIG = { hoehe: 30, staerke: 300 };
/** Schmal und zugleich ganz fett laufen die Innenräume von 6, 8 und 9 zu. */
const FETT = { schmal: 0.8, breit: 1 };
/** Anteil der Breite für die große Zahl, wenn die Zeilen im Querformat daneben stehen, und die Lücke in px. */
const QUER = { anteil: 0.56, luecke: 28 };
/** Luft zwischen der alten und der nächsten Ziffer in px. */
const FUGE = 1.5;
/** Unter diesem Anteil der Zeilenhöhe ist eine Ziffer nur noch ein Strich und fällt weg. */
const KLEINSTER_TEIL = 0.05;

type Zeile = {
  text: string;
  breite: number;
  staerke: number;
  feld: Feld;
};

/** Oberste und unterste Kante, zwischen denen eine Zeile bleibt, was immer ihre Ziffern zeigen. */
function hoeheVon(u: Umriss, text: string, breite: number, staerke: number): { oben: number; unten: number } {
  const eigene = kantenVon(setzeText(u, text), () => breite, () => staerke);
  if (!/\d/.test(text)) return eigene;
  // Mediävalziffern haben Ober- und Unterlängen. Gezählt wird durch alle, also zählen hier auch alle.
  const alle = kantenVon(setzeText(u, ZIFFERN), () => breite, () => staerke);
  return { oben: Math.max(eigene.oben, alle.oben), unten: Math.min(eigene.unten, alle.unten) };
}

/** Höhe der Zeile je px Breite, unverzerrt. */
function verhaeltnis(u: Umriss, { text, breite, staerke }: Pick<Zeile, 'text' | 'breite' | 'staerke'>): number {
  const { links, rechts } = kantenVon(setzeText(u, text), () => breite, () => staerke);
  const { oben, unten } = hoeheVon(u, text, breite, staerke);
  return (oben - unten) / Math.max(1, rechts - links);
}

const nebeneinander = (text: string, anzahl: number) => Array.from({ length: anzahl }, () => text).join('  ');

/** Stapelt Texte in ein Feld, den ersten als größten. Gesucht sind Zeilenzahl und Schriftbreite mit der kleinsten Verzerrung. */
function staple(u: Umriss, texte: readonly string[], feld: Feld): Zeile[] {
  let beste: Zeile[] = [];
  let bester = Infinity;
  for (const breite of u.hatBreite ? [0, 0.25, 0.5, 0.75, 1] : [0]) {
    const fett = u.hatBreite ? FETT.schmal + (FETT.breit - FETT.schmal) * breite : FETT.breit;
    const zeilen: Omit<Zeile, 'feld'>[] = [];
    const hoehen: number[] = [];
    const ergaenze = (nummer: number): boolean => {
      const runde = Math.max(0, nummer - texte.length + 1);
      const text = texte[nummer] ?? texte[0];
      // Fette und feine Zeilen im Wechsel, die große Zahl ist immer fett.
      const zeile = nummer % 2 ? { breite: Math.min(1, breite + 0.25), staerke: Math.min(0.3, u.normal.staerke) } : { breite, staerke: fett };
      for (let anzahl = 1 + runde; anzahl <= HOECHSTENS_NEBENEINANDER; anzahl++) {
        const entwurf = { ...zeile, text: nebeneinander(text, anzahl) };
        const hoehe = verhaeltnis(u, entwurf) * feld.w;
        if (nummer && hoehe > HOECHSTENS * hoehen[0] && anzahl < HOECHSTENS_NEBENEINANDER) continue;
        const groesse = (1000 * hoehe) / Math.max(1, u.masse.versal);
        if (runde && groesse < KLEINSTE) return false;
        zeilen.push(entwurf);
        hoehen.push(hoehe);
        return true;
      }
      return false;
    };
    for (let nummer = 0; nummer < HOECHSTENS_ZEILEN && ergaenze(nummer); nummer++) {
      if (nummer < texte.length - 1) continue;
      const summe = hoehen.reduce((a, b) => a + b, 0);
      // Die letzte Zeile hat keine Luft unter sich.
      const luft = LUFT.anteil * (summe - hoehen[hoehen.length - 1]);
      const streckung = (feld.h - LUFT.fest * (hoehen.length - 1)) / (summe + luft);
      const abweichung = Math.abs(Math.log(Math.max(0.01, streckung) / STRECKUNG.ziel)) + (streckung > STRECKUNG.hoechste ? 1 : 0)
        + JE_WIEDERHOLUNG * (nummer - texte.length + 1);
      if (abweichung < bester) {
        bester = abweichung;
        let y = feld.y;
        beste = zeilen.map((zeile, i) => {
          const h = Math.max(1, hoehen[i] * Math.max(0.01, streckung));
          const lage = { ...zeile, feld: { x: feld.x, y, w: feld.w, h } };
          y += h * (1 + LUFT.anteil) + LUFT.fest;
          return lage;
        });
      }
      // Jede weitere Zeile staucht nur noch mehr.
      if (streckung < STRECKUNG.ziel) break;
    }
  }
  return beste;
}

type Stelle = {
  zeichen: Umrisszeichen;
  /** Die zehn Ziffern ab der eigenen, nur bei Ziffern. */
  folge: readonly Umrisszeichen[] | null;
  kern: number;
  ab: number;
  dauer: number;
  lfd: number;
};
type Band = Zeile & { stellen: Stelle[]; oben: number; unten: number; kleinsteStaerke: number };

function baueBand(u: Umriss, zeile: Zeile, nummer: number, ziffern: readonly Umrisszeichen[]): Band {
  const { text, breite, feld } = zeile;
  const klein = (1000 * feld.h) / u.masse.versal < FEIN_AB;
  const niedrig = feld.h < NIEDRIG.hoehe;
  const kleinsteStaerke = Math.max(klein ? u.normal.staerke : 0, niedrig ? lageAufAchse(schriftZu(u.schrift).achsen.staerke, NIEDRIG.staerke) : 0);
  const staerke = Math.max(zeile.staerke, kleinsteStaerke);
  const satz = setzeText(u, text);
  const zeichen = Array.from(text.normalize('NFC').replace(/\s/g, ' '));
  // Nur wenn jedes Zeichen genau eine Form hat, passt die Stelle im Text zur Stelle im Satz.
  const einsZuEins = zeichen.length === satz.zeichen.length;
  const laenge = (s: typeof satz) => laengeVon(s, 1000, () => breite, () => staerke);
  const stellen = satz.zeichen.map((z, i): Stelle => {
    const ziffer = einsZuEins ? ZIFFERN.indexOf(zeichen[i]) : -1;
    const naechstes = satz.zeichen[i + 1];
    const kern = naechstes
      ? laenge({ umriss: u, zeichen: [z, naechstes], paare: [satz.paare[i]] }) - mischeZeichen(z, breite, staerke).b - mischeZeichen(naechstes, breite, staerke).b
      : 0;
    // Von links nach rechts und von oben nach unten versetzt. Der Ruhepunkt beginnt erst, wenn alle stehen.
    const ab = Math.min(1.1, 0.07 * i + 0.13 * nummer);
    return {
      zeichen: z, kern, ab, lfd: i + 3 * nummer,
      dauer: DAUER - ab - Math.max(0, 0.9 - 0.06 * i - 0.1 * nummer),
      folge: ziffer >= 0 && ziffern.length === 10 ? Array.from({ length: 10 }, (_, n) => ziffern[(ziffer + n) % 10]) : null,
    };
  });
  return { ...zeile, staerke, stellen, kleinsteStaerke, ...hoeheVon(u, text, breite, staerke) };
}

/** Eine Form, die von `von` bis `bis` in der Höhe der Zeile steht, beides in Einheiten des Gevierts. */
type Teil = { form: Form; von: number; bis: number };

export const zahlen: Effekt = {
  periode: PERIODE,
  standbild: (RUHE.von + RUHE.bis) / 2,
  ruhe: RUHE,
  baue: ({ feld, umriss, zahlen: texte }) => {
    const [gross, ...zeilen] = texte;
    const nebenan = feld.w > feld.h && zeilen.length > 0;
    const links = nebenan ? { ...feld, w: QUER.anteil * feld.w - QUER.luecke / 2 } : feld;
    const rechts = { ...feld, x: feld.x + QUER.anteil * feld.w + QUER.luecke / 2, w: (1 - QUER.anteil) * feld.w - QUER.luecke / 2 };
    const stapel = nebenan ? [...staple(umriss, [gross], links), ...staple(umriss, zeilen, rechts)] : staple(umriss, texte, feld);
    const ziffern = setzeText(umriss, ZIFFERN).zeichen;
    const baender = stapel.map((zeile, i) => baueBand(umriss, zeile, i, ziffern));

    /** Eine Stelle zur Zeit `zeit` nach dem Ruhepunkt: eine Form, oder zwei, wenn gerade eine Ziffer die nächste ablöst. */
    const stelle = ({ breite, staerke, kleinsteStaerke }: Band, s: Stelle, zeit: number, p: number, regung: number) => {
      const lauf = s.folge ? Math.max(0, Math.min(1, (zeit - s.ab) / s.dauer)) : 0;
      const stand = lauf < 1 ? 10 * weich(lauf) : 0;
      const schritt = Math.floor(stand);
      // Jede Ziffer steht einen Augenblick, bevor die nächste kommt.
      const anteil = s.folge ? weich((stand - schritt - 0.2) / 0.6) : 0;
      const atem = s.folge ? staerke : staerke + regung * 0.3 * (0.5 * Math.sin(2 * p - 0.7 * s.lfd) - 0.5);
      const setze = (zeichen: Umrisszeichen, teil: number) =>
        mischeZeichen(zeichen, breite, Math.max(kleinsteStaerke, Math.min(1, Math.max(0, atem - 0.55 * (1 - teil)))));
      const alt = setze(s.folge ? s.folge[schritt % 10] : s.zeichen, 1 - anteil);
      if (!s.folge || anteil <= 0) return { teile: [{ form: alt, von: alt.y0, bis: alt.y1 }], b: alt.b, x0: alt.x0, x1: alt.x1 };
      const neu = setze(s.folge[(schritt + 1) % 10], anteil);
      const zwischen = (a: number, b: number) => a + (b - a) * anteil;
      const [unten, oben] = [zwischen(alt.y0, neu.y0), zwischen(alt.y1, neu.y1)];
      const grenze = unten + (oben - unten) * (1 - anteil);
      return {
        teile: [{ form: alt, von: unten, bis: grenze }, { form: neu, von: grenze, bis: oben }],
        b: zwischen(alt.b, neu.b), x0: zwischen(alt.x0, neu.x0), x1: zwischen(alt.x1, neu.x1),
      };
    };

    const zeichneBand = (ctx: Ctx, band: Band, zeit: number, p: number, regung: number) => {
      const { stellen, feld: f, oben, unten } = band;
      const formen = stellen.map((s) => stelle(band, s, zeit, p, regung));
      const letzte = formen[formen.length - 1];
      if (!letzte) return;
      const weite = formen.reduce((summe, form, i) => summe + form.b + stellen[i].kern, 0) - formen[0].x0 - (letzte.b - letzte.x1);
      // Schmale Ziffern machen die Zeile kürzer. Sie wird so weit gezogen, dass sie immer von Rand zu Rand steht.
      const sx = f.w / Math.max(1, weite);
      const sy = f.h / Math.max(1, oben - unten);
      let x = f.x - formen[0].x0 * sx;
      formen.forEach(({ teile, b, x0, x1 }, i) => {
        for (const { form, von, bis } of teile as Teil[]) {
          const allein = teile.length === 1;
          if (!form.p || (!allein && bis - von < KLEINSTER_TEIL * (oben - unten))) continue;
          const fuge = allein ? 0 : FUGE / 2 / sy;
          const [unterkante, oberkante] = [von + fuge, bis - fuge];
          // Allein steht die Ziffer in ihrer eigenen Form. Zu zweit teilen sich beide die Breite ihrer Stelle.
          const dehne = allein ? 1 : (x1 - x0) / Math.max(1, form.x1 - form.x0);
          const hoch = (oberkante - unterkante) / Math.max(1, form.y1 - form.y0);
          pfad(ctx, form, (gx, gy) => [
            x + (allein ? gx : x0 + (gx - form.x0) * dehne) * sx,
            f.y + (oben - (unterkante + (gy - form.y0) * (allein ? 1 : hoch))) * sy,
          ]);
        }
        x += (b + stellen[i].kern) * sx;
      });
    };

    return {
      zeichne: (ctx, a) => {
        // Seit dem Ende des letzten Ruhepunkts. Ab `DAUER` steht alles.
        const zeit = ((a.t % PERIODE) - RUHE.bis + PERIODE) % PERIODE;
        const inRuhe = zeit >= DAUER;
        const regung = inRuhe ? 0 : Math.sin((Math.PI * zeit) / DAUER) ** 2;
        ctx.fillStyle = a.farben.schrift;
        ctx.beginPath();
        for (const band of baender) zeichneBand(ctx, band, inRuhe ? DAUER : zeit, phase(a.t), regung);
        ctx.fill();
      },
    };
  },
};
