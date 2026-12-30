// Feuerwerk (Baustein `feuerwerk`): Der Name platzt in Strahlen auseinander. Zwei kleine Raketen, dann eine große, die
// über das Bild hinausreicht. Jeder zweite Strahl ist fein, und jedes Zeichen füllt seinen Sektor, wird also nach außen größer.

import { mischeZeichen, setzeText, versalien, type Form, type Umriss } from '../umriss';
import { breitenVon, zeichneZeichen } from './satz';
import { ragtHinaus, teileName, weich, type Ctx, type Effekt } from './vertrag';

const PERIODE = 8;

/** Feld der Vorlage `docs/entwuerfe-je-anlass.html`. Alle festen Maße unten gelten für diese Größe und wachsen mit. */
const VORLAGE = { w: 362, h: 678 };
/**
 * `x` ist ein Anteil der Bildbreite, `y` des Feldes. `platzt` und `dauer` in Sekunden, `winkel` und `dreht` (je Sekunde)
 * im Bogenmaß. Die letzte ist die große: Sie reicht bis in die Ecken des Bildes, `radius` gibt nur ihre Mitte vor.
 */
const RAKETEN = [
  { x: 0.244, y: 0.223, radius: 150, platzt: 0.7, dauer: 3, winkel: 0.1, dreht: 0, gross: false },
  { x: 0.795, y: 0.717, radius: 170, platzt: 1.5, dauer: 2.9, winkel: 0.3, dreht: 0, gross: false },
  { x: 0.5, y: 0.473, radius: 480, platzt: 2.7, dauer: 5.3, winkel: 0.05, dreht: 0.012, gross: true },
] as const;
const RUHE = { von: 4, bis: 6.4 };

const STEIGT = 0.9;
const PUNKT = 16;
const PLATZT = 1.3;
/** Vor dem Ende, in Sekunden: ab hier sinkt eine Rakete, ab hier verglüht sie. Danach der Weg in px je Sekunde im Quadrat. */
const SINKT = 1.6;
const VERGLUEHT = 1.5;
const FALL = 70;

/** Strahlen je Buchstabe, die Hälfte davon fett. */
const JE_BUCHSTABE = 1.15;
const FETTE = { mindestens: 6, hoechstens: 15 };
/** Die kleinen Raketen haben höchstens so viele. Mehr Zeichen wären dort zu klein zum Lesen und kosteten die meiste Zeit. */
const FETTE_KLEIN = 10;
/** So viele fette Strahlen hat die große Rakete höchstens, wenn ein langer Name sonst nicht ganz ins Bild passt. */
const FETTE_NOTFALLS = 60;
/**
 * `innen`: Die Strahlen beginnen bei diesem Anteil des Radius. `fuellt`: Anteil des Sektors, den die Versalhöhe füllt.
 * Ein langer Name beginnt weiter innen und bekommt mehr Luft zum Nachbarstrahl. Das spart Strahlen, und er bleibt lesbar.
 */
const SATZ = { kurz: { innen: 0.16, fuellt: 0.9 }, lang: { innen: 0.12, fuellt: 0.72 } } as const;
/** Ab so vielen Buchstaben gilt ein Name von vornherein als lang. Kürzere erst, wenn sie sonst nicht ins Bild passen. */
const LANG_AB = 13;
/** Quer ist die kürzere Seite der Maßstab. Größer rücken die Raketen dort wieder zusammen und bleiben lesbar. */
const QUER_GROESSER = 1.5;
/** Mehr als diesen Anteil des Sektors füllt auch ein Umlaut nicht, sonst verschmölzen seine Punkte mit dem Nachbarstrahl. */
const HOECHSTENS = 0.9;
/** Die feinen Strahlen enden früher als die fetten. */
const FEINE_ENDEN = 0.84;
/** Abstand der Zeichen in Zeichenbreiten. */
const ABSTAND = 1.04;
/** Öfter steht der Name in keinem Strahl. */
const WIEDERHOLT = 2;
/** Unter dieser Schriftgröße steht nichts feiner als normal, bis zur doppelten läuft die Stärke auf haarfein aus. */
const KLEIN = 24;
/** Auf dieser Strecke über der Fußkante verschwindet ein Zeichen, in px. */
const AUSLAUF = 12;
/** So weit bleibt ein Name, der ganz zu lesen ist, von den Bildkanten weg. */
const LUFT = 4;

type Glied = {
  form: Form;
  /** Das Zeichen an seinem Platz im Strahl, der nach rechts zeigt. Hepta Slab hat so viele Punkte, dass der Weg durch sie je Bild zu lange dauerte. */
  weg: Path2D;
  /** Sein Ursprung im selben Strahl in px. `s` sind px je Einheit des Gevierts. */
  x: number;
  y: number;
  s: number;
};
type Strahl = readonly Glied[];
/** Wie eine Rakete ihre Strahlen setzt: Lage auf der Breitenachse, Zahl der fetten Strahlen, Anfang in px, Füllung des Sektors. */
type Anordnung = { breite: number; fette: number; innen: number; fuellt: number };
type Kasten = { links: number; rechts: number; oben: number; unten: number };

/** Schnell los, sanft ankommen. */
const ausrollen = (x: number) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 3;

/** Schreibt die Kanten eines Zeichens, das um 0/0 gedreht im Bild steht, in `ziel`. */
function messe({ form, x, y, s }: Glied, winkel: number, ziel: Kasten): void {
  const [cos, sin] = [Math.cos(winkel), Math.sin(winkel)];
  const [x0, x1] = [x + form.x0 * s, x + form.x1 * s];
  const [y0, y1] = [y - form.y1 * s, y - form.y0 * s];
  ziel.links = Math.min(cos * x0, cos * x1) + Math.min(-sin * y0, -sin * y1);
  ziel.rechts = Math.max(cos * x0, cos * x1) + Math.max(-sin * y0, -sin * y1);
  ziel.oben = Math.min(sin * x0, sin * x1) + Math.min(cos * y0, cos * y1);
  ziel.unten = Math.max(sin * x0, sin * x1) + Math.max(cos * y0, cos * y1);
}

/** Setzt Strahlen aus den Buchstaben des Namens. Gemischt wird hier, je Bild bleiben alle Formen gleich. */
function strahlensetzer(u: Umriss, name: string) {
  const zerlege = (text: string) => setzeText(u, text).zeichen.filter((z) => z.p);
  const sichtbar = zerlege(name);
  // Feine Strahlen beginnen mit dem zweiten Teil des Namens. Stünden bei langen Namen überall dieselben Buchstaben
  // nebeneinander, läse man Ringe statt Strahlen.
  const teile = teileName(name);
  const versatz = teile.length > 1 ? zerlege(teile[0]).length : 0;
  // Umlautpunkte und Unterlängen gehören mit in den Sektor.
  const ragt = sichtbar.map((z) => mischeZeichen(z, u.normal.breite, 1)).filter((form) => ragtHinaus(form, u.masse.versal));
  const oben = Math.max(u.masse.versal, ...ragt.map(({ y1 }) => y1));
  const unten = Math.min(0, ...ragt.map(({ y0 }) => y0));
  const setze = ({ breite, fette, innen, fuellt }: Anordnung, aussen: number, fein: boolean): Strahl => {
    const strahl: Glied[] = [];
    // px je Einheit des Gevierts, wenn die Mitte der Tinte im Abstand 1 läge.
    const steigung = 2 * Math.tan(Math.PI / (2 * fette)) * Math.min(fuellt / u.masse.versal, HOECHSTENS / (oben - unten));
    let r = innen;
    for (let j = 0; r < aussen && j < sichtbar.length * WIEDERHOLT; j++) {
      const z = sichtbar[(j + (fein ? versatz : 0)) % sichtbar.length];
      const fett = mischeZeichen(z, breite, 1);
      // Das Zeichen ist so hoch wie der Sektor in seiner Mitte, nicht an seinem Anfang.
      const s = r * steigung * (1 + (fett.b * steigung) / 2);
      const staerke = u.normal.staerke * (1 - weich((s * 1000) / KLEIN - 1));
      const form = fein ? mischeZeichen(z, breite, staerke) : fett;
      const [x, y] = [r + ((fett.b - form.b) / 2) * s, ((oben + unten) / 2) * s];
      const weg = new Path2D();
      // `zeichneZeichen` ruft nur Befehle auf, die auch Path2D kennt.
      zeichneZeichen(weg as unknown as Ctx, form, s, x, y);
      strahl.push({ form, weg, x, y, s });
      r += fett.b * s * ABSTAND;
    }
    return strahl;
  };
  return { laenge: sichtbar.length, setze };
}

export const feuerwerk: Effekt = {
  periode: PERIODE,
  standbild: 4.6,
  ruhe: RUHE,
  baue: ({ feld, umriss, name, sprache }) => {
    const { laenge, setze } = strahlensetzer(umriss, versalien(umriss, name, sprache));
    const k = Math.min(feld.w / VORLAGE.w, feld.h / VORLAGE.h);
    const breite = feld.w + 2 * feld.x;
    const kante = feld.y + feld.h;
    const massstab = k * (feld.w > feld.h ? QUER_GROESSER : 1);
    const punkt = (PUNKT / 2) * massstab;
    const auslauf = AUSLAUF * k;
    const kasten: Kasten = { links: 0, rechts: 0, oben: 0, unten: 0 };
    const fetteNachFormel = Math.round(Math.max(FETTE.mindestens, Math.min(FETTE.hoechstens, laenge * JE_BUCHSTABE)));
    const stufen = breitenVon(umriss);
    const mittel = stufen.length >> 1;
    // Nur eine Stufe schmaler: Ganz schmal und fett laufen die Buchstaben von Anybody zu.
    const schmal = Math.max(0, mittel - 1);

    const raketen = RAKETEN.map(({ x, y, radius, winkel, dreht, gross, ...zeiten }) => {
      const mitte = { x: x * breite, y: feld.y + y * feld.h };
      const aussen = gross ? Math.hypot(Math.max(mitte.x, breite - mitte.x), Math.max(mitte.y, kante - mitte.y)) : radius * massstab;
      const nach = (t: number) => winkel + t * dreht;

      /** Ob der Name in diesem Strahl während des ganzen Ruhefensters frei von allen Kanten steht. */
      const stehtGanz = (strahl: Strahl, richtung: number) => strahl.length >= laenge && [RUHE.von, RUHE.bis].every((t) => (
        strahl.slice(0, laenge).every((glied) => {
          messe(glied, richtung + nach(t), kasten);
          return mitte.x + kasten.links > LUFT && mitte.x + kasten.rechts < breite - LUFT
            && mitte.y + kasten.oben > LUFT && mitte.y + kasten.unten < kante - auslauf;
        })));

      let fette = gross ? fetteNachFormel + 1 : Math.min(FETTE_KLEIN, fetteNachFormel);
      let stufe = mittel;
      let satz: { innen: number; fuellt: number } = laenge < LANG_AB ? SATZ.kurz : SATZ.lang;
      const anordnung = (): Anordnung => ({ breite: stufen[stufe], fette, innen: satz.innen * radius * massstab, fuellt: satz.fuellt });
      if (gross) {
        const passt = () => {
          const strahl = setze(anordnung(), aussen, false);
          return Array.from({ length: fette }, (_, i) => (i * 2 * Math.PI) / fette).some((richtung) => stehtGanz(strahl, richtung));
        };
        // Der Name muss in einem fetten Strahl ganz im Bild stehen. Mehr Strahlen machen die Zeichen niedriger, zu viele
        // sehen aber aus wie Ringe. Deshalb kommt dazwischen erst der Satz für lange Namen und dann eine schmalere Form.
        while (!passt() && fette < FETTE_NOTFALLS) {
          if (fette <= FETTE.hoechstens) fette++;
          else if (satz !== SATZ.lang) satz = SATZ.lang;
          else if (stufe > schmal) stufe--;
          else fette++;
        }
      }
      const fett = setze(anordnung(), aussen, false);
      const fein = setze(anordnung(), aussen * FEINE_ENDEN, true);
      return { ...zeiten, mitte, nach, strahlen: Array.from({ length: 2 * fette }, (_, i) => ({ strahl: i % 2 ? fein : fett, richtung: (i * Math.PI) / fette })) };
    });

    return {
      zeichne: (ctx, a) => {
        const t = a.t % PERIODE;
        ctx.fillStyle = a.farben.schrift;
        for (const { mitte, platzt, dauer, nach, strahlen } of raketen) {
          const seit = t - platzt;
          // Die erste steigt kürzer. Sonst stünde sie an der Naht der Schleife schon im Bild.
          const steigt = Math.min(STEIGT, platzt);
          if (seit < -steigt || seit >= dauer) continue;
          if (seit < 0) {
            // Beginnt im Feld und blendet ein. Unter der Fußkante darf nichts stehen, auch nichts Kommendes.
            const weg = 1 + seit / steigt;
            const start = kante - punkt;
            ctx.globalAlpha = weich(weg * 3);
            ctx.beginPath();
            ctx.arc(mitte.x, start + (mitte.y - start) * ausrollen(weg), punkt, 0, 2 * Math.PI);
            ctx.fill();
            continue;
          }
          const offen = ausrollen(seit / PLATZT);
          const glut = 1 - weich((seit - dauer + VERGLUEHT) / VERGLUEHT);
          const y = mitte.y + FALL * k * Math.max(0, seit - dauer + SINKT) ** 2;
          if (offen <= 0 || glut <= 0) continue;
          for (const { strahl, richtung } of strahlen) {
            const winkel = richtung + nach(t);
            ctx.save();
            ctx.translate(mitte.x, y);
            ctx.rotate(winkel);
            ctx.scale(offen, offen);
            for (const glied of strahl) {
              messe(glied, winkel, kasten);
              const unten = y + kasten.unten * offen;
              // Je ganzes Zeichen, nie halb. Oben und seitlich schneidet der Bildrand.
              if (unten >= kante || y + kasten.unten * offen < 0 || mitte.x + kasten.rechts * offen < 0 || mitte.x + kasten.links * offen > breite) continue;
              ctx.globalAlpha = glut * weich((kante - unten) / auslauf);
              ctx.fill(glied.weg);
            }
            ctx.restore();
          }
        }
        ctx.globalAlpha = 1;
      },
    };
  },
};
