// Kerzen (Baustein `kerzen`): Der Name brennt ab, seine Buchstaben werden dünner und wachsen nach. Darunter der Gruß.
//
// Bewegt wird nur die Stärke der Buchstaben, Größe und Platz stammen aus der fetten Form. Wie alt jemand wird, verrät das
// Plakat nicht: Es brennt eine Kerze je Buchstabe, nie eine je Jahr.

import { versalien, type Feld, type Umriss } from '../umriss';
import { KOMMA, zeichneFlamme } from './komma';
import { formAuf, setzeBlock, zeichneSatz, type Block } from './satz';
import { PERIODE, namenszeilen, nurZeichenbares, phase, verbindeTeile, weich, zufall, type Effekt } from './vertrag';

/** Feldhöhe der Vorlage `docs/entwuerfe-je-anlass.html`. Alle Maße in px gelten für sie und wachsen mit. */
const VORLAGE = 678;
/** Platz über der ersten Zeile. */
const FLAMMENPLATZ = 96;
/** Abstand der Zeilen. Quer klebten sie ohne die Untergrenze aneinander, sie gilt in echten px. */
const LUFT = { px: 9, mindestens: 6 };

const RUHE = { von: 0, bis: 2.2 };
/** Zeiten in Sekunden, jeweils von und bis. */
const BRENNT = [RUHE.bis, 5.9] as const;
const WIND = [5.6, 6] as const;
const WAECHST = [7, 8.4] as const;
/** Die Flammen gehen der Reihe nach aus und an: Beginn der ersten, Verzug bis zur letzten, Dauer je Flamme. */
const AUS = { ab: 6, verzug: 0.5, dauer: 0.28 };
const AN = { ab: 8, verzug: 0.6, dauer: 0.3 };

/** So stark bleibt ein abgebrannter Buchstabe, jeder ein wenig anders. */
const REST = { mindestens: 0.02, streut: 0.12 };

/** Quer ist das Feld flach, die Flammen wären dort nur noch Punkte. */
const QUER_GROESSER = 1.7;
/** Höhe einer Flamme: folgt der Breite ihres Buchstabens, bis zur Grenze. `ueber` ist der Abstand zu ihm. */
const FLAMME = { jeBreite: 1.35, dazu: 16, hoechstens: 62, ueber: 8 };
/** Flackern: `runden` je Schleife, ganze Zahlen, sonst spränge die Naht. `winkel` im Bogenmaß. */
const FLACKERN = [{ runden: 13, versatz: 2.1, winkel: 0.14 }, { runden: 22, versatz: 1, winkel: 0.08 }] as const;
const STRECKT = 0.4;
const WINDWINKEL = 0.9;
/**
 * Ohne Akzentfarbe sähen die Flammen wie Anführungszeichen über dem Namen aus. Dann glimmt ein blasser Mantel um einen
 * vollen Kern, der so viel kleiner ist und um so viel höher sitzt, beides als Anteil der Flammenhöhe.
 */
const MANTEL = 0.45;
const KERN = { groesse: 0.56, hebt: 0.05 };

/** Zusammen höchstens so viele Zeichen, dann rücken zwei Namensteile in eine Zeile. */
const KURZ = 7;
/** Füllt eine andere Aufteilung mindestens so viel vom besten Block, gewinnt die frühere in der Liste. */
const FAST_GLEICH = 0.98;
/** Ohne Gruß steht der Name an der Fußkante. Feine Formen reichen etwas tiefer als die fette. */
const FUELLT_OHNE_GRUSS = 0.985;

const zwischen = (t: number, [von, bis]: readonly [number, number]) => weich((t - von) / (bis - von));

/** Kurze Teile teilen sich eine Zeile, wie in der Vorlage. Ein „J.“ allein wäre sonst der größte Buchstabe des Plakats. */
function fasseKurze(teile: readonly string[]): string[] {
  return teile.reduce<string[]>((zeilen, teil) => {
    const vorige = zeilen[zeilen.length - 1];
    const zusammen = vorige && !vorige.endsWith('-') ? `${vorige} ${teil}` : '';
    return zusammen && zusammen.length <= KURZ ? [...zeilen.slice(0, -1), zusammen] : [...zeilen, teil];
  }, []);
}

/** Der Name in seinen Zeilen, dann schrittweise in weniger: Die beiden kürzesten Nachbarn rücken zusammen. */
function namensstufen(name: string): string[][] {
  const stufen = [fasseKurze(namenszeilen(name))];
  for (let jetzt = stufen[0]; jetzt.length > 1; jetzt = stufen[stufen.length - 1]) {
    const laengen = jetzt.slice(1).map((zeile, i) => zeile.length + jetzt[i].length);
    const stelle = laengen.indexOf(Math.min(...laengen));
    stufen.push([...jetzt.slice(0, stelle), verbindeTeile(jetzt.slice(stelle, stelle + 2)), ...jetzt.slice(stelle + 2)]);
  }
  return stufen;
}

/** Maßstab der Flammen samt ihrem Platz. */
const flammenmass = (feld: Feld) => (feld.h / VORLAGE) * (feld.w > feld.h ? QUER_GROESSER : 1);

/** Name über Gruß. Wie viele Zeilen es werden, entscheidet die Fläche: Quer stehen Teile deshalb nebeneinander. */
function setzeZeilen(u: Umriss, name: string, gruss: readonly string[], feld: Feld): { block: Block; namenszahl: number } {
  const luft = Math.max(LUFT.mindestens, LUFT.px * (feld.h / VORLAGE));
  const hoehe = (feld.h - FLAMMENPLATZ * flammenmass(feld)) * (gruss.length ? 1 : FUELLT_OHNE_GRUSS);
  const gruesse = gruss.length > 1 ? [[gruss.join(' ')], gruss] : [gruss];
  const saetze = namensstufen(name).flatMap((oben) => gruesse.map((unten) => ({
    block: setzeBlock(u, [...oben, ...unten], feld.w, hoehe, { luft }),
    namenszahl: oben.length,
  })));
  const flaeche = ({ block }: { block: Block }) => block.w * block.h;
  const beste = Math.max(...saetze.map(flaeche));
  return saetze.find((satz) => flaeche(satz) >= beste * FAST_GLEICH) ?? saetze[0];
}

export const kerzen: Effekt = {
  periode: PERIODE,
  standbild: 1.2,
  ruhe: RUHE,
  baue: ({ feld, umriss, name, sprache, grusswort }) => {
    const gross = (text: string) => versalien(umriss, nurZeichenbares(umriss, text), sprache);
    const { block, namenszahl } = setzeZeilen(umriss, gross(name), grusswort.zeilen.map(gross).filter(Boolean), feld);
    const k = flammenmass(feld);
    const x = feld.x + (feld.w - block.w) / 2;
    const oben = feld.y + feld.h * (block.zeilen.length > namenszahl ? 1 : FUELLT_OHNE_GRUSS) - block.h;
    const wuerfel = zufall(9);
    const reste = block.zeilen.slice(0, namenszahl).map(({ zeile }) => zeile.plaetze.map(() => REST.mindestens + REST.streut * wuerfel()));

    const komma = new Path2D(KOMMA);
    const { zeile: erste } = block.zeilen[0];
    const flammen = erste.plaetze.flatMap((platz, i) => {
      // Bindestrich, Punkt und Leerzeichen sind keine Kerzen.
      if (!platz.zeichen.p || !/[\p{L}\p{N}&]/u.test(platz.name)) return [];
      return [{
        i,
        x: x + platz.mitte,
        // Auf dem eigenen Buchstaben: Neben einem Umlaut schwebte die Flamme sonst.
        y: oben + erste.grund - formAuf(erste, i).y1 * erste.s - FLAMME.ueber * k,
        hoehe: Math.min(FLAMME.hoechstens * k, platz.w * FLAMME.jeBreite + FLAMME.dazu * k),
        reihe: i / erste.plaetze.length,
      }];
    });

    return {
      zeichne: (ctx, a) => {
        const t = a.t % PERIODE;
        const verbrannt = zwischen(t, BRENNT) * (1 - zwischen(t, WAECHST));
        ctx.fillStyle = a.farben.schrift;
        block.zeilen.forEach(({ zeile, y }, j) => {
          zeichneSatz(ctx, zeile, x, oben + y, j < namenszahl ? (i) => 1 + (reste[j][i] - 1) * verbrannt : undefined);
        });

        ctx.fillStyle = a.farben.akzent;
        const einfarbig = a.farben.akzent === a.farben.schrift;
        const winkel = phase(t);
        for (const flamme of flammen) {
          const aus = AUS.ab + flamme.reihe * AUS.verzug;
          const an = AN.ab + flamme.reihe * AN.verzug;
          const brennt = 1 - weich((t - aus) / AUS.dauer) + weich((t - an) / AN.dauer);
          if (brennt <= 0) continue;
          const flackern = FLACKERN.reduce((summe, f) => summe + Math.sin(winkel * f.runden + flamme.i * f.versatz) * f.winkel, 0);
          // Der Wind bläst sie aus. Die neuen Flammen stehen wieder still.
          const wind = t < an ? zwischen(t, WIND) * WINDWINKEL : 0;
          const hoehe = flamme.hoehe * brennt * (1 + flackern * STRECKT);
          ctx.globalAlpha = einfarbig ? MANTEL : 1;
          zeichneFlamme(ctx, komma, flamme.x, flamme.y, hoehe, flackern + wind);
          ctx.globalAlpha = 1;
          if (einfarbig) zeichneFlamme(ctx, komma, flamme.x, flamme.y - hoehe * KERN.hebt, hoehe * KERN.groesse, flackern + wind);
        }
      },
    };
  },
};
