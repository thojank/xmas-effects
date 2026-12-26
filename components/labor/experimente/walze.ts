// Walze (T6, Tiefe): Name, Gruß und Stichworte liegen als Zeilen auf einer liegenden Walze. Die Zeile vorn ist groß
// und scharf. Nach hinten werden die Zeilen kleiner, gestaucht, blasser und unscharf. Die Walze dreht in Schritten:
// Jede Zeile rastet vorn ein, schießt dabei leicht über und bleibt kurz stehen. Am Ruhepunkt steht der Name vorn.
//
// Die Walze muss nicht geschlossen sein. Der Winkel von Zeile zu Zeile ist die Krümmung, unabhängig von der Zahl
// der Zeilen. Zu sehen ist nur die vordere Hälfte: Am Horizont ist eine Zeile auf nichts gestaucht und ganz blass,
// deshalb taucht keine auf und keine springt, wenn sie hinten von einem Ende zum anderen wechselt.
//
// Jede Zeile ist eine weiche Fläche und füllt die Breite, soweit ihr Platz auf der Walze es zulässt. Alles läuft
// über `hilfen.weich`, direkt gezeichnet wird nichts: So ist das Bild auf jedem Weg dasselbe.

import { namenszeilen, verbindeTeile, weich as sanft } from '../../effekte/vertrag';
import { versalien, type Umriss } from '../../umriss';
import { setzeZeilen, type Zeile } from '../satz';
import { zahl, type Experiment } from '../vertrag';

const RUHE = 2.4;
/** Lage der Zeilen auf der Stärkeachse. Fett genug, damit auch die weichen Zeilen hinten Masse behalten. */
const STAERKE = 0.8;
/** Anteil eines Schritts, in dem die Walze dreht. Den Rest steht sie. */
const FAHRT = 0.7;
/** Wie weit die Walze über die Raste hinausdreht, bevor sie zurückfedert. */
const SCHWUNG = 1.5;
/** Die Walze hat Masse: Sie läuft an, bevor sie in die Raste schlägt. */
const ANLAUF = 1.5;
/** Nähe der Kamera: Um diesen Anteil ist die Zeile am Horizont weiter weg als die vorn. */
const TIEFE = 0.5;
/** Anteil des Platzes zwischen zwei Rasten, den die vordere Zeile höchstens füllt. */
const FUELLUNG = 0.8;
/** Mitte der Walze als Anteil der Feldhöhe, etwas über der rechnerischen Mitte. */
const MITTE = 0.48;
/** Ab diesem Anteil des Wegs zum Horizont ist die Unschärfe voll. */
const WEICH_AB = 0.62;
/** Ohne geschlossene Walze endet das Band hinten. Über so viele Rasten vor dem Ende wird eine Zeile unsichtbar. */
const AUSLAUF = 0.6;
/** Ein Umbruch am Bindestrich zählt wie eine um diesen Anteil kleinere Schrift: Zwischen Wörtern bricht es sich besser. */
const AM_STRICH = 0.8;
const VIERTEL = Math.PI / 2;

/** Dreht von 0 nach 1 und schießt dabei über 1 hinaus. */
function schnappe(x: number): number {
  const c = Math.max(0, Math.min(1, x)) ** ANLAUF - 1;
  return 1 + (SCHWUNG + 1) * c * c * c + SCHWUNG * c * c;
}

/** Maßstab einer Zeile beim Winkel `w` gegenüber der vorderen. */
const nah = (w: number) => 1 / (1 + TIEFE * (1 - Math.cos(w)));

/** Alle Arten, Namensteile der Reihe nach auf Zeilen zu verteilen. Bei höchstens vier Teilen sind das acht. */
function teilungen(teile: readonly string[]): string[][] {
  const arten: string[][] = [];
  for (let schnitte = 0; schnitte < 2 ** Math.max(0, teile.length - 1); schnitte++) {
    const zeilen: string[][] = [[]];
    teile.forEach((teil, i) => {
      zeilen[zeilen.length - 1].push(teil);
      if (i < teile.length - 1 && schnitte & (1 << i)) zeilen.push([]);
    });
    arten.push(zeilen.map(verbindeTeile));
  }
  return arten;
}

/** Der Name als Block in einem Platz der Höhe `hoehe`: die Teilung, bei der die kleinste Zeile am größten bleibt. */
function setzeNamen(umriss: Umriss, name: string, breite: number, hoehe: number): Zeile[] {
  let beste: Zeile[] = [];
  let groesste = 0;
  for (const texte of teilungen(namenszeilen(name))) {
    const zeilen = setzeZeilen(umriss, texte, { x: 0, y: 0, w: breite, h: hoehe }, STAERKE);
    const striche = texte.filter((text) => text.endsWith('-')).length;
    const wert = Math.min(...zeilen.map((zeile) => zeile.groesse)) * AM_STRICH ** striche;
    // Bei Gleichstand gewinnt die Teilung mit weniger Zeilen, sie kommt zuerst.
    if (zeilen.length && wert > groesste * 1.02) {
      beste = zeilen;
      groesste = wert;
    }
  }
  return beste;
}

type Platz = { zeige: (lage: { x: number; y: number; farbe: string; radius: number; alpha: number; massstab: number; massstabY: number }) => void; name: boolean };

export const walze: Experiment = {
  id: 'walze',
  name: 'Walze',
  punkt: 'T6',
  satz: 'Name, Gruß und Stichworte auf einer liegenden Walze. Sie dreht in Schritten, jede Zeile rastet vorn scharf ein, hinten wird die Schrift klein, blass und weich.',
  weich: true,
  regler: [
    { id: 'zeilen', name: 'Zahl der Zeilen', min: 5, max: 12, schritt: 1, standard: 8 },
    { id: 'kruemmung', name: 'Krümmung', min: 16, max: 60, schritt: 2, standard: 22, einheit: '° je Zeile' },
    { id: 'unschaerfe', name: 'Stärke der Unschärfe', min: 0, max: 24, schritt: 1, standard: 10, einheit: 'px' },
    { id: 'schritt', name: 'Dauer je Schritt', min: 0.5, max: 2, schritt: 0.1, standard: 0.9, einheit: 's' },
  ],
  effekt: (werte, { gruss, weich }) => {
    const anzahl = zahl(werte, 'zeilen');
    const raste = (zahl(werte, 'kruemmung') * Math.PI) / 180;
    const unschaerfe = zahl(werte, 'unschaerfe');
    const schritt = zahl(werte, 'schritt');
    const periode = anzahl * schritt + RUHE;
    const ruhe = { von: (anzahl - 1 + FAHRT) * schritt, bis: periode };

    return {
      periode,
      ruhe,
      standbild: (ruhe.von + ruhe.bis) / 2,
      baue: ({ feld: f, umriss, name, worte, sprache }) => {
        const W = f.w + 2 * f.x;
        const mitte = f.y + MITTE * f.h;

        // Höhe der vorderen Zeile je Radius: so, dass sie die Nachbarn in ihren Rasten nicht berührt.
        const nachbar = nah(raste);
        const jeRadius = (FUELLUNG * 2 * Math.sin(raste) * nachbar) / (1 + Math.cos(raste) * nachbar);
        // Tiefster Punkt einer Zeile auf ihrem Weg nach hinten, je Radius. Daraus folgt der Radius, der ins Feld passt.
        let tiefster = 0;
        for (let grad = 0; grad <= 90; grad++) {
          const w = (grad * Math.PI) / 180;
          tiefster = Math.max(tiefster, nah(w) * (Math.sin(w) + (jeRadius / 2) * Math.cos(w)));
        }
        // Unten bleibt Platz für den weichen Rand, damit die Fußkante nichts anschneidet.
        const radius = Math.max(1, (f.y + f.h - mitte - 1.3 * unschaerfe - 2) / tiefster);
        const hoechstens = jeRadius * radius;

        // Die Plätze der Walze: vorn der Name, davor (also darüber) der Gruß, dahinter die Stichworte.
        const fuell = worte.length ? worte : gruss;
        const texte: (string | null)[] = Array.from({ length: anzahl }, (_, i) => {
          if (i === 0) return null;
          const vomEnde = anzahl - i;
          return versalien(umriss, vomEnde <= gruss.length ? gruss[gruss.length - vomEnde] : fuell[(i - 1) % fuell.length], sprache);
        });
        // Mehr Unschärfe als diese gibt es an der Fläche nicht. Hinten sind die Zeilen verkleinert, das braucht Vorrat.
        const groesster = Math.max(0.5, 1.6 * unschaerfe);
        const plaetze: (Platz | null)[] = texte.map((text) => {
          const zeilen = text === null
            ? setzeNamen(umriss, versalien(umriss, name, sprache), f.w, hoechstens)
            : setzeZeilen(umriss, [text], { x: 0, y: 0, w: f.w, h: hoechstens }, STAERKE);
          if (!zeilen.length) return null;
          const breite = Math.max(...zeilen.map((zeile) => zeile.breite));
          const hoehe = Math.max(...zeilen.map((zeile) => zeile.y + zeile.hoehe));
          const flaeche = weich.flaeche(breite, hoehe, (ctx) => {
            for (const zeile of zeilen) zeile.male(ctx, 0, zeile.y);
          }, groesster);
          return { zeige: flaeche.zeige, name: text === null };
        });

        // Endet das Band vor dem Horizont, läuft es dort weich aus.
        const ende = (anzahl * raste) / 2;
        const grenze = Math.min(VIERTEL, ende);
        const winkel = new Float32Array(anzahl);
        const folge = Array.from({ length: anzahl }, (_, i) => i);

        return {
          befund: `${anzahl} Zeilen, Walze ${Math.round(2 * radius)} px, vorn höchstens ${Math.round(hoechstens)} px hoch`,
          zeichne: (ctx, a) => {
            const zeit = ((a.t % periode) + periode) % periode;
            const nr = Math.min(anzahl - 1, Math.floor(zeit / schritt));
            const lage = nr + (zeit >= anzahl * schritt ? 1 : schnappe((zeit - nr * schritt) / (FAHRT * schritt)));
            for (let i = 0; i < anzahl; i++) {
              // Abstand zur vorderen Raste auf dem kürzeren Weg um das Band.
              const d = (((i - lage) % anzahl) + anzahl * 1.5) % anzahl - anzahl / 2;
              winkel[i] = d * raste;
            }
            // Von hinten nach vorn, damit die vordere Zeile über ihren Nachbarn liegt.
            folge.sort((x, y) => Math.abs(winkel[y]) - Math.abs(winkel[x]));
            weich.beginne(ctx);
            for (const i of folge) {
              const platz = plaetze[i];
              const w = winkel[i];
              const weite = Math.abs(w);
              if (!platz || weite >= grenze) continue;
              const fern = weite / VIERTEL;
              const massstab = nah(w);
              const auslauf = ende < VIERTEL ? sanft((ende - weite) / (AUSLAUF * raste)) : 1;
              platz.zeige({
                x: W / 2,
                y: mitte + radius * Math.sin(w) * massstab,
                farbe: platz.name ? a.farben.akzent : a.farben.schrift,
                radius: unschaerfe * Math.min(1, fern / WEICH_AB) ** 1.3,
                alpha: (1 - fern) * auslauf,
                massstab,
                massstabY: massstab * Math.cos(w),
              });
            }
            weich.beende();
          },
        };
      },
    };
  },
};
