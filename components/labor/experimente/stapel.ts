// Stapel (T5, Extreme): Der Name steht zwölf- bis sechzehnmal untereinander, jede Zeile füllt die Breite. Eine Welle
// läuft von oben nach unten durch den Stapel: Wo sie ist, schnappt die Zeile hoch und die Schrift fährt ans schmale
// Ende ihrer Achse, die übrigen Zeilen werden flach und breit. Am Ruhepunkt sind alle Zeilen gleich.
//
// Zweite Fassung auf derselben Kachel („Verlauf“): Die Zeilen bleiben gleich hoch, die Breite ändert sich innerhalb
// der Zeile, links breit und rechts schmal, und der Verlauf wandert in Stufen durch die Zeile.
//
// Wie eine Zeile die Breite füllt
// - Die Höhe der Zeile bestimmt die Lage auf der Achse: hoch ist schmal, flach ist breit. Mit Breitenachse fährt
//   die Breite, die Stärke steht. Ohne Breitenachse fährt die Stärke: hoch ist leicht, flach ist fett.
// - Was dann zur Breite fehlt, füllt die Laufweite, sobald die Zeichen sonst mehr als `WEIT` in die Breite gezogen
//   würden. Das trifft kurze Namen und flache Zeilen.
// - Der Rest ist Streckung, mit Absicht sichtbar: Lange Namen stehen hoch und eng. Umlautpunkte und Unterlängen
//   bekommen über `passeEin` einen Streifen in der Zeile, damit keine Zeile die nächste berührt.

import { kaestenVon, mischeZeichen, pfad, setzeText, versalien, type Form, type Satz } from '../../umriss';
import { passeEin, weich, type Ctx } from '../../effekte/vertrag';
import { wahl, zahl, type Experiment } from '../vertrag';

/** Der Ruhepunkt am Ende jeder Runde in Sekunden. Die Welle bekommt den Rest der Runde. */
const RUHE = 2.4;
/** Anteil der Welle, den der Ausschlag einer einzelnen Zeile dauert. Der Rest ist Versatz von Zeile zu Zeile. */
const PULS = 0.42;
/** Anteil des Ausschlags, in dem die Zeile hochschnappt. Danach sinkt sie zurück. */
const ANSTIEG = 0.3;
/** Wie weit die Zeile beim Hochschnappen über ihr Ziel schießt. */
const SCHWUNG = 1.9;
/** Wie weit sie beim Zurücksinken unter die Ruhehöhe taucht. */
const TAUCHEN = 0.22;
/** Die höchste Zeile ist bei vollem Hub so viel mal höher als eine ruhende, bevor der Stapel auf die Höhe gerechnet wird. */
const HOECHSTE = 6;
/** Ab dieser Höhe, in Ruhehöhen, steht die Achse am schmalen Ende, ab jener am breiten. */
const HOCH = 2.1;
const FLACH = 0.74;
/** Abstand zweier Zeilen als Anteil der Ruhehöhe. */
const LUFT = 0.15;
/** Runde Zeichen ragen so weit über Versalhöhe und Grundlinie, als Anteil der Versalhöhe. Die Zeile hält den Platz frei. */
const RUND = 0.06;
/**
 * So weit dürfen Zeichen in die Breite gezogen werden, bevor die Laufweite den Rest füllt. Kurze Namen dürfen mehr:
 * Sonst stünden drei Zeichen als drei Spalten da und niemand läse sie als Wort.
 */
const WEIT = 1.3;
const WEIT_KURZ = 2.2;
/** Ab so vielen Zeichen gilt `WEIT`, je Zeichen weniger kommt `WEIT_JE` dazu. */
const KURZ_BIS = 8;
const WEIT_JE = 0.18;
/** Ruhelage auf der Breitenachse, höchstens. Darüber bliebe kein Weg zum breiten Ende. */
const RUHEBREITE = 0.6;
/** Stärke bei Schriften ohne Breitenachse: Die Welle fährt von hier ans leichte und ans fette Ende. */
const LEICHT = 0.05;

/** Fassung „Verlauf“: Der Verlauf rückt in so vielen Stufen um zwei Zeilenbreiten weiter. */
const STUFEN = 4;
const WEG = 2;
/** Anteil einer Stufe, in dem der Verlauf fährt. Den Rest steht er. */
const FAHRT = 0.55;
/** Jede Zeile ist um diesen Anteil der Breite gegen die darüber versetzt. */
const SCHRAEGE = 0.07;
/** Anteil der Welle für das Ein- und Ausblenden des Verlaufs. */
const BLENDE = 0.14;
/** Zusätzliche Dehnung je Zeichen am breiten und am schmalen Ende, bei vollem Hub. */
const DEHNUNG = 0.5;

type Verlauf = (i: number) => number;

/** Eine Zeile: der Satz, je Zeichen eine Form zum Überschreiben und der Nullpunkt in Einheiten des Gevierts. */
type Zeile = { satz: Satz; formen: Form[]; x: Float32Array; links: number; rechts: number };

/** Fährt von 0 nach 1 und schießt dabei über 1 hinaus. */
function schnappe(x: number): number {
  const c = Math.max(0, Math.min(1, x)) - 1;
  return 1 + (SCHWUNG + 1) * c * c * c + SCHWUNG * c * c;
}

/** Ausschlag einer Zeile: schnappt hoch, sinkt weich zurück und taucht kurz unter die Ruhe. Außerhalb 0. */
function puls(x: number): number {
  if (!(x > 0 && x < 1)) return 0;
  if (x < ANSTIEG) return schnappe(x / ANSTIEG);
  const ab = (x - ANSTIEG) / (1 - ANSTIEG);
  return 1 - weich(ab) - TAUCHEN * Math.sin(Math.PI * ab) ** 2 * ab;
}

/** Dreieck mit der Periode 2: bei 0 breit (+1), bei 1 schmal (−1). */
function dreieck(x: number): number {
  return 2 * Math.abs((((x % 2) + 2) % 2) - 1) - 1;
}

/** Lage auf einer Achse: −1 ist ihr unteres Ende, 0 die Ruhelage, +1 ihr oberes Ende. */
function lage(u: number, ruhe: number, unten = 0): number {
  return u < 0 ? ruhe + (ruhe - unten) * Math.max(-1, u) : ruhe + (1 - ruhe) * Math.min(1, u);
}

/**
 * Mischt alle Zeichen und reiht sie mit Kerning auf. `dehnung` zieht einzelne Zeichen in die Breite.
 * Danach stehen in `zeile` die Nullpunkte und die sichtbaren Kanten.
 */
function ordne(zeile: Zeile, breite: Verlauf, staerke: Verlauf, dehnung: Verlauf | null): void {
  const { satz, formen, x } = zeile;
  const kaesten = kaestenVon(satz, breite, staerke);
  for (let i = 0; i < formen.length; i++) mischeZeichen(satz.zeichen[i], breite(i), staerke(i), formen[i]);
  zeile.links = Infinity;
  zeile.rechts = -Infinity;
  let lauf = 0;
  for (let i = 0; i < formen.length; i++) {
    const form = formen[i];
    const z = dehnung ? dehnung(i) : 1;
    x[i] = lauf;
    if (form.p) {
      zeile.links = Math.min(zeile.links, lauf + form.x0 * z);
      zeile.rechts = Math.max(zeile.rechts, lauf + form.x1 * z);
    }
    if (i + 1 < formen.length) {
      // Der Abstand zum nächsten Zeichen samt Kerning, wie `umriss.ts` ihn gesetzt hat.
      const kern = kaesten[i + 1].mitte - formen[i + 1].b / 2 - (kaesten[i].mitte - form.b / 2) - form.b;
      lauf += form.b * z + kern * (z + (dehnung ? dehnung(i + 1) : 1)) / 2;
    }
  }
}

/**
 * Malt eine geordnete Zeile genau in ihren Kasten: Sie füllt die Breite `w` und die Höhe `hoehe`. Die Zeichen
 * werden dafür höchstens `weit`-fach in die Breite gezogen, den Rest füllt die Laufweite.
 */
function maleZeile(ctx: Ctx, zeile: Zeile, versal: number, x: number, w: number, oben: number, hoehe: number, weit: number, dehnung: Verlauf | null): void {
  const { formen } = zeile;
  const breite = zeile.rechts - zeile.links;
  if (!(breite > 0) || !(hoehe > 0)) return;
  const h = hoehe / (1 + 2 * RUND);
  const sy = h / versal;
  const luecken = formen.length - 1;
  let sx = w / breite;
  let spur = 0;
  if (sx > sy * weit && luecken > 0) {
    sx = sy * weit;
    spur = (w / sx - breite) / luecken;
  }
  const grund = oben + hoehe - RUND * h;
  let form = formen[0];
  let an = 0;
  let zug = sx;
  const ab = (gx: number, gy: number): [number, number] => [an + gx * zug, grund - h * passeEin(form, versal, gy)];
  ctx.beginPath();
  for (let i = 0; i < formen.length; i++) {
    form = formen[i];
    if (!form.p) continue;
    zug = sx * (dehnung ? dehnung(i) : 1);
    an = x + (zeile.x[i] + i * spur - zeile.links) * sx;
    pfad(ctx, form, ab);
  }
  ctx.fill();
}

export const stapel: Experiment = {
  id: 'stapel',
  name: 'Stapel',
  punkt: 'T5',
  satz: 'Der Name vielfach untereinander, jede Zeile füllt die Breite. Eine Welle schnappt Zeile für Zeile hoch und schmal, die anderen werden flach und breit.',
  regler: [
    { id: 'zeilen', name: 'Zeilenzahl', min: 12, max: 16, schritt: 1, standard: 14 },
    { id: 'hub', name: 'Hub', min: 0.2, max: 1, schritt: 0.05, standard: 0.7 },
    { id: 'runde', name: 'Dauer der Runde', min: 4, max: 9, schritt: 0.1, standard: 5.4, einheit: 's' },
    { id: 'staerke', name: 'Stärke in Ruhe', min: 0.2, max: 1, schritt: 0.05, standard: 0.7 },
  ],
  wahlen: [
    { id: 'fassung', name: 'Fassung', werte: [{ wert: 'welle', name: 'Welle durch die Zeilen' }, { wert: 'verlauf', name: 'Verlauf in der Zeile' }], standard: 'welle' },
  ],
  effekt: (werte) => {
    const anzahl = zahl(werte, 'zeilen');
    const hub = zahl(werte, 'hub');
    const periode = zahl(werte, 'runde');
    const fett = zahl(werte, 'staerke');
    const inZeile = wahl(werte, 'fassung') === 'verlauf';
    const welle = periode - RUHE;
    const ruhe = { von: welle, bis: periode };
    const dauer = PULS * welle;
    const steigung = Math.log(1 + (HOECHSTE - 1) * hub);

    return {
      periode,
      ruhe,
      standbild: (ruhe.von + ruhe.bis) / 2,
      baue: ({ feld: f, umriss, name, sprache }) => {
        const { versal } = umriss.masse;
        const satz = setzeText(umriss, versalien(umriss, name, sprache));
        const zeile: Zeile = { satz, formen: satz.zeichen.map((z) => mischeZeichen(z, 0, 0)), x: new Float32Array(satz.zeichen.length), links: 0, rechts: 0 };
        if (!zeile.formen.some((form) => form.p)) return { zeichne: () => undefined };

        const mitBreite = umriss.hatBreite;
        const ruheBreite = mitBreite ? Math.min(umriss.normal.breite, RUHEBREITE) : umriss.normal.breite;
        const luft = (LUFT * f.h) / anzahl;
        const frei = f.h - luft * (anzahl - 1);
        const ruhehoehe = frei / anzahl;
        // Unter 24 px Versalhöhe mindestens die normale Stärke, sonst reißen die Haarstriche ab.
        const stark = (hoehe: number, wert: number) => (hoehe / (1 + 2 * RUND) < 24 ? Math.max(wert, umriss.normal.staerke) : wert);

        // Achsenwerte der Zeile, die gerade gemalt wird. Feste Funktionen, damit je Bild nichts angelegt wird.
        let b = ruheBreite;
        let g = fett;
        const jedeBreite: Verlauf = () => b;
        const jedeStaerke: Verlauf = () => g;
        const stelle = (u: number, hoehe: number) => {
          b = mitBreite ? lage(u, ruheBreite) : ruheBreite;
          g = stark(hoehe, mitBreite ? fett : lage(u, fett, LEICHT));
        };

        // Fassung „Verlauf“: Auslenkung je Zeichen, von −1 (schmal) bis +1 (breit).
        const n = zeile.formen.length;
        const weit = Math.min(WEIT_KURZ, WEIT + Math.max(0, KURZ_BIS - n) * WEIT_JE);
        const auslenkung = new Float32Array(n);
        const breiteJe: Verlauf = (i) => (mitBreite ? lage(auslenkung[i], ruheBreite) : ruheBreite);
        const staerkeJe: Verlauf = (i) => stark(ruhehoehe, mitBreite ? fett : lage(auslenkung[i], fett, LEICHT));
        const dehnungJe: Verlauf = (i) => Math.exp(DEHNUNG * hub * auslenkung[i]);

        const faktoren = new Float32Array(anzahl);
        stelle(0, ruhehoehe);
        ordne(zeile, jedeBreite, jedeStaerke, null);
        const breiteRuhe = zeile.rechts - zeile.links;
        const bedarf = (f.w / breiteRuhe) / (ruhehoehe / (1 + 2 * RUND) / versal);
        const zugRuhe = Math.min(weit, bedarf);
        const achse = mitBreite ? 'Breite' : 'Stärke und Laufweite';

        return {
          befund: `${anzahl} Zeilen je ${Math.round(ruhehoehe)} px, Achse: ${achse}, in Ruhe ${zugRuhe >= 1 ? 'Breite' : 'Höhe'} × ${(zugRuhe >= 1 ? zugRuhe : 1 / zugRuhe).toFixed(2).replace('.', ',')}${bedarf > weit ? ', gesperrt' : ''}`,
          zeichne: (ctx, a) => {
            const zeit = ((a.t % periode) + periode) % periode;
            ctx.fillStyle = a.farben.schrift;

            if (inZeile) {
              const blende = zeit >= welle ? 0 : weich(zeit / (BLENDE * welle)) * (1 - weich((zeit - (1 - BLENDE) * welle) / (BLENDE * welle)));
              const stufe = welle / STUFEN;
              const nr = Math.min(STUFEN - 1, Math.floor(zeit / stufe));
              const schub = zeit >= welle ? STUFEN : nr + schnappe((zeit - nr * stufe) / (FAHRT * stufe));
              for (let zeilenNr = 0; zeilenNr < anzahl; zeilenNr++) {
                const versatz = (schub * WEG) / STUFEN + SCHRAEGE * zeilenNr;
                for (let i = 0; i < n; i++) auslenkung[i] = blende * dreieck((n > 1 ? i / (n - 1) : 0) - versatz);
                ordne(zeile, breiteJe, staerkeJe, dehnungJe);
                maleZeile(ctx, zeile, versal, f.x, f.w, f.y + zeilenNr * (ruhehoehe + luft), ruhehoehe, weit, dehnungJe);
              }
              return;
            }

            let summe = 0;
            for (let i = 0; i < anzahl; i++) {
              const start = anzahl > 1 ? (i / (anzahl - 1)) * (welle - dauer) : 0;
              faktoren[i] = Math.exp(steigung * puls((zeit - start) / dauer));
              summe += faktoren[i];
            }
            let oben = f.y;
            for (let i = 0; i < anzahl; i++) {
              const hoehe = (frei * faktoren[i]) / summe;
              const anteil = hoehe / ruhehoehe;
              const u = anteil >= 1 ? -(anteil - 1) / (HOCH - 1) : (1 - anteil) / (1 - FLACH);
              stelle(u, hoehe);
              ordne(zeile, jedeBreite, jedeStaerke, null);
              maleZeile(ctx, zeile, versal, f.x, f.w, oben, hoehe, weit, null);
              oben += hoehe + luft;
            }
          },
        };
      },
    };
  },
};
