// Kugel (Baustein `worte`): eine Kugel aus Schrift. Zeilen laufen als Breitenkreise um sie herum, der Name um den
// Äquator. Jeder Punkt jedes Zeichens liegt auf der Kugel, deshalb wölbt sich die Schrift. Gezeichnet wird nur die
// vordere Hälfte. Zeilen und Wörter belegen eigene Flächen der Kugel und können sich dort nicht überlappen.

import { STANDARD_WORTE } from '@/lib/karte';
import {
  kantenVon, laengeVon, mischeZeichen, pfad, setzeText, versalien,
  type Feld, type Form, type Satz, type Umriss, type Umrisszeichen,
} from '../umriss';
import { PERIODE, teileName, verbindeTeile, weich, type Ctx, type Effekt } from './vertrag';

const RUHE = { von: 3.2, bis: 5.8 };
/** Abstand des Auges von der Mitte in Kugelradien. Nah genug, dass die Mitte sich deutlich vorwölbt. */
const AUGE = 2;
/** Tiefe des sichtbaren Rands, von der Mitte zum Auge gemessen. Dahinter liegt die Rückseite. */
const RANDTIEFE = 1 / AUGE;
/** Bis zu dieser geografischen Breite reichen die Zeilen, knapp vor dem sichtbaren Rand bei 60 Grad. */
const POLNAEHE = 0.96;
/** Weiter reicht ein Namensteil nach keiner Seite, sonst verkürzt sich sein Ende zu stark. */
const HOECHSTWINKEL = 0.62;
/** Das Muster steht zweimal auf der Kugel. Eine halbe Umdrehung je Schleife genügt dann und bleibt ruhig genug. */
const HAELFTE = Math.PI;
const HOECHSTENS_NAMENSZEILEN = 4;
/** Höchster Anteil der sichtbaren Höhe, den der Name einnimmt. */
const NAMENSANTEIL = 0.6;
/** Breite des Namens als Anteil der Feldbreite, voll und für den Fall, dass er dann öfter herumpasst. */
const NAMENSBREITE = [0.97, 0.9] as const;
/** Höhe, die eine Zeile mit Stichworten anstrebt, im Bogenmaß. */
const ZEILENHOEHE = 0.29;
/** Luft zwischen zwei Zeilen und zwischen zwei Wörtern in Schriftgrößen. */
const LUFT = 0.09;
const WORTABSTAND = 0.32;
/** So weit darf eine Zeile mit Stichworten sperren, bevor die Wortabstände wachsen. */
const HOECHSTSPERRUNG = 0.2;
const BREITENSTUFEN = 8;
/** Schmaler als so viele Schriftgrößen je Zeichen wird der Name nicht, fett liefen seine Innenräume sonst zu. */
const SCHMALSTES_ZEICHEN = 0.43;
const GENUG_WORTE = 6;
/** Darunter gilt mindestens die normale Stärke. */
const KLEINE_SCHRIFT = 24;
/** So lang darf eine gerade Kante in Einheiten des Gevierts sein, bevor sie beim Wölben knickt. */
const KANTE = 160;
/** Deckkraft am sichtbaren Rand. */
const FERN = 0.28;

/** Ein Wort in Versalien, gemessen in seiner kräftigsten Fassung. Längen in Schriftgrößen. */
type Wort = { satz: Satz; breite: number; laenge: number; oben: number; unten: number };

type Zeichen = {
  vorlage: Umrisszeichen;
  form: Form;
  /** Geografische Länge der Zeichenmitte im Ruhepunkt. */
  laenge: number;
};

type Zeile = {
  name: boolean;
  zeichen: readonly Zeichen[];
  /** Geografische Breite der Grundlinie. */
  basis: number;
  /** Bogenmaß je Einheit des Gevierts, nach oben und in Richtung der Zeile. */
  hoch: number;
  quer: number;
  /** Breitenachse. */
  breite: number;
  /** Normale Stärke der Schrift, feiner wird kleine Schrift nicht. */
  normal: number;
};

/** Maßstab der Abbildung: Bildpunkte je Radius in der Ebene durch die Kugelmitte, mal Augenabstand. */
type Sicht = { cx: number; cy: number; brennweite: number };

/** Größte Breite im Bogenmaß, die auf `halb` Bildpunkte neben der Mitte passt, bei geografischer Breite `lat`. */
function winkelFuer(halb: number, brennweite: number, lat: number): number {
  const [c, q] = [Math.cos(lat), halb / brennweite];
  // Aus q = c sin / (AUGE - c cos), nach dem Winkel aufgelöst.
  const wert = (q * AUGE) / (c * Math.hypot(1, q));
  return Math.min(HOECHSTWINKEL, wert < 1 ? Math.asin(wert) - Math.atan(q) : HOECHSTWINKEL);
}

/** Geografische Breite, die genau über der Mitte `hoehe` Bildpunkte hoch erscheint. */
const breiteFuer = (hoehe: number, brennweite: number) => {
  const q = hoehe / brennweite;
  const wert = (q * AUGE) / Math.hypot(1, q);
  return Math.min(POLNAEHE, wert < 1 ? Math.asin(wert) - Math.atan(q) : POLNAEHE);
};

function messeWort(u: Umriss, text: string, breite: number): Wort {
  const satz = setzeText(u, versalien(u, text));
  const kanten = kantenVon(satz, () => breite, () => 1);
  return {
    satz,
    breite,
    laenge: laengeVon(satz, 1, () => breite, () => 1),
    oben: kanten.oben / 1000,
    unten: kanten.unten / 1000,
  };
}

/**
 * Unterteilt gerade Kanten an allen Achsenpunkten gleich oft. So geht das Verfeinern einmal in `baue`,
 * `verfeinere` müsste nach jedem Mischen laufen.
 */
function verfeinereVorlage({ p, b, k, stuetzen }: Umrisszeichen): Umrisszeichen {
  const laengste = (von: number, bis: number) => (
    Math.max(...k.map((stufe) => Math.hypot(stufe[bis] - stufe[von], stufe[bis + 1] - stufe[von + 1])))
  );
  let neu = '';
  const stellen: { von: number; bis: number; anteil: number }[] = [];
  const kante = (von: number, bis: number, mitEnde: boolean) => {
    const teile = Math.max(1, Math.ceil(laengste(von, bis) / KANTE));
    for (let i = 1; i < teile + (mitEnde ? 1 : 0); i++) {
      neu += 'L';
      stellen.push({ von, bis, anteil: i / teile });
    }
  };
  let n = 0;
  let start = 0;
  for (const befehl of p) {
    if (befehl === 'L') {
      kante(n - 2, n, true);
      n += 2;
      continue;
    }
    if (befehl === 'Z') kante(n - 2, start, false);
    if (befehl === 'M') start = n;
    neu += befehl;
    const zahlen = { M: 2, Q: 4, C: 6 }[befehl] ?? 0;
    for (let i = 0; i < zahlen; i += 2) stellen.push({ von: n + i, bis: n + i, anteil: 0 });
    n += zahlen;
  }
  const fein = k.map((stufe) => Float32Array.from(stellen.flatMap(({ von, bis, anteil }) => (
    [stufe[von] + (stufe[bis] - stufe[von]) * anteil, stufe[von + 1] + (stufe[bis + 1] - stufe[von + 1]) * anteil]
  ))));
  return { p: neu, b, k: fein, stuetzen };
}

/** Namensteile, höchstens vier. Darüber hinaus rücken die kürzesten Nachbarn zusammen. */
function namenszeilen(name: string): string[] {
  const teile = teileName(name);
  while (teile.length > HOECHSTENS_NAMENSZEILEN) {
    const laengen = teile.slice(1).map((teil, i) => teil.length + teile[i].length);
    const stelle = laengen.indexOf(Math.min(...laengen));
    teile.splice(stelle, 2, verbindeTeile(teile.slice(stelle, stelle + 2)));
  }
  return teile;
}

/** Baut eine Zeile, die sich nach einer halben Umdrehung wiederholt. Das erste Wort steht im Ruhepunkt vorn. */
function baueZeile(u: Umriss, worte: readonly Wort[], groesse: number, basis: number, mitte: number, name: boolean): Zeile {
  const quer = groesse / Math.cos(mitte);
  const belegt = worte.reduce((summe, wort) => summe + wort.laenge, 0);
  const frei = HAELFTE / quer - belegt;
  const anzahl = worte.reduce((summe, wort) => summe + wort.satz.zeichen.length, 0);
  // Der Name behält seine Laufweite. Stichworte sperren etwas, sonst stünden in kurzen Zeilen Löcher.
  const sperrung = name ? 0 : Math.max(0, Math.min(HOECHSTSPERRUNG, (frei - WORTABSTAND * worte.length) / anzahl));
  const luecke = (frei - sperrung * anzahl) / worte.length;
  const zeichen: Zeichen[] = [];
  let weg = -(worte[0].laenge + sperrung * (worte[0].satz.zeichen.length - 1)) / 2;
  for (const { satz, breite, laenge } of worte) {
    satz.zeichen.forEach((vorlage, i) => {
      const bis = (anzahl: number) => laengeVon(
        { umriss: u, zeichen: satz.zeichen.slice(0, anzahl), paare: satz.paare.slice(0, anzahl) }, 1, () => breite, () => 1,
      );
      const form = mischeZeichen(vorlage, breite, 1);
      if (!form.p) return;
      const fein = verfeinereVorlage(vorlage);
      const ort = (weg + bis(i) + i * sperrung + form.b / 2000) * quer;
      for (const haelfte of [0, HAELFTE]) {
        zeichen.push({ vorlage: fein, form: mischeZeichen(fein, breite, 1), laenge: ort + haelfte });
      }
    });
    weg += laenge + sperrung * satz.zeichen.length + luecke;
  }
  return { name, zeichen, basis, hoch: groesse / 1000, quer: quer / 1000, breite: worte[0].breite, normal: u.normal.staerke };
}

/** Lage der Namenszeilen um den Äquator, jede auf `halb` Bildpunkte neben der Mitte eingepasst. */
function setzeNamen(worte: readonly Wort[], halb: number, brennweite: number, grenze: number, abstand: number) {
  let groessen = worte.map(() => 0);
  let basen = worte.map(() => 0);
  let hoehe = 0;
  // Breite und Lage hängen voneinander ab: Weiter oben ist mehr Bogen für dieselbe Strecke im Bild nötig.
  for (let i = 0; i < 6; i++) {
    groessen = worte.map((wort, n) => (
      (2 * winkelFuer(halb, brennweite, basen[n]) * Math.cos(basen[n])) / wort.laenge
    ));
    const summe = () => worte.reduce((s, wort, n) => s + groessen[n] * (wort.oben - wort.unten + (n ? LUFT : 0)), 0);
    const zuviel = Math.min(1, (2 * grenze * NAMENSANTEIL) / summe());
    groessen = groessen.map((groesse) => groesse * zuviel);
    hoehe = summe();
    let oben = hoehe / 2;
    basen = worte.map((wort, n) => {
      const basis = oben - wort.oben * groessen[n];
      oben = basis + (wort.unten - LUFT) * groessen[n];
      return basis;
    });
  }
  const mitten = worte.map((wort, n) => basen[n] + ((wort.oben + wort.unten) / 2) * groessen[n]);
  // Alle Teile gleich oft, damit sie rundum untereinander stehen.
  const wieOft = Math.max(1, Math.min(...worte.map((wort, n) => (
    Math.floor((HAELFTE * Math.cos(mitten[n])) / (groessen[n] * (wort.laenge + abstand)))
  ))));
  return { groessen, basen, mitten, hoehe, wieOft };
}

function baueNamen(
  u: Umriss, name: string, feld: Feld, brennweite: number, grenze: number,
): { zeilen: Zeile[]; hoehe: number } {
  const teile = namenszeilen(name);
  let worte: Wort[] = [];
  // Im Querformat sind die Wiederholungen neben dem Namen zu sehen und brauchen Abstand, im Hochformat liegen sie draußen.
  const abstand = feld.w > feld.h ? WORTABSTAND * 1.5 : WORTABSTAND / 2;
  const setze = (anteil: number) => setzeNamen(worte, (feld.w / 2) * anteil, brennweite, grenze, abstand);
  // Gerade so schmal, dass der Name die Mitte trägt.
  for (let stufe = 0; stufe <= (u.hatBreite ? BREITENSTUFEN : 0); stufe++) {
    const schmaler = teile.map((teil) => messeWort(u, teil, u.normal.breite * (1 - stufe / BREITENSTUFEN)));
    if (stufe && schmaler.some(({ laenge, satz }) => laenge < SCHMALSTES_ZEICHEN * satz.zeichen.length)) break;
    worte = schmaler;
    if (setze(NAMENSBREITE[0]).hoehe >= 2 * grenze * NAMENSANTEIL * 0.7) break;
  }
  // Etwas kleiner passt der Name oft einmal mehr herum. Das schließt die Lücke, die sonst beim Drehen vorbeizöge.
  const [voll, kleiner] = NAMENSBREITE.map(setze);
  const { groessen, basen, mitten, hoehe, wieOft } = kleiner.wieOft > voll.wieOft ? kleiner : voll;
  const zeilen = worte.map((wort, i) => (
    baueZeile(u, Array.from({ length: wieOft }, () => wort), groessen[i], basen[i], mitten[i], true)
  ));
  return { zeilen, hoehe };
}

/** Wählt aufeinanderfolgende Stichworte, die eine halbe Zeile möglichst genau in der Zielgröße füllen. */
function waehleWorte(vorrat: readonly Wort[], benutzt: Map<Wort, number>, platz: number, ziel: number): Wort[] {
  let beste: Wort[] = [vorrat[0]];
  let kleinste = Infinity;
  // Bei genug Stichworten steht keines zweimal in einer Folge. Wenige dürfen sich wiederholen, bis die Zeile voll ist.
  const hoechstens = vorrat.length >= GENUG_WORTE ? vorrat.length : 12;
  for (let ab = 0; ab < vorrat.length; ab++) {
    const folge: Wort[] = [];
    let laenge = 0;
    while (folge.length < hoechstens && laenge * ziel < platz * 1.6) {
      const wort = vorrat[(ab + folge.length) % vorrat.length];
      folge.push(wort);
      laenge += wort.laenge + WORTABSTAND;
      const abweichung = Math.abs(Math.log(platz / laenge / ziel));
      const wiederholt = folge.reduce((summe, w) => summe + (benutzt.get(w) ?? 0), 0) / folge.length;
      if (abweichung + wiederholt * 0.5 < kleinste) {
        kleinste = abweichung + wiederholt * 0.5;
        beste = [...folge];
      }
    }
  }
  for (const wort of beste) benutzt.set(wort, (benutzt.get(wort) ?? 0) + 1);
  return beste;
}

function baueStichworte(u: Umriss, texte: readonly string[], rand: number, grenze: number): Zeile[] {
  const vorrat = texte.map((text) => messeWort(u, text, u.normal.breite)).filter((wort) => wort.laenge > 0);
  if (!vorrat.length) return [];
  const anzahl = Math.max(1, Math.round((grenze - rand) / ZEILENHOEHE));
  const zeilenhoehe = (grenze - rand) / anzahl;
  const ziel = zeilenhoehe / (u.masse.versal / 1000 + LUFT);
  const benutzt = new Map<Wort, number>();
  const wahl = Array.from({ length: anzahl }, (_, i) => {
    const mitte = rand + (i + 0.5) * zeilenhoehe;
    return [1, -1].map((seite) => ({ seite, worte: waehleWorte(vorrat, benutzt, HAELFTE * Math.cos(mitte), ziel) }));
  }).flat();
  return [1, -1].flatMap((seite) => {
    const zeilen = wahl.filter((zeile) => zeile.seite === seite).map(({ worte }, i) => {
      const laenge = worte.reduce((summe, wort) => summe + wort.laenge + WORTABSTAND, 0);
      return {
        worte,
        groesse: (HAELFTE * Math.cos(rand + (i + 0.5) * zeilenhoehe)) / laenge,
        oben: Math.max(...worte.map((wort) => wort.oben)),
        unten: Math.min(...worte.map((wort) => wort.unten)),
      };
    });
    const summe = zeilen.reduce((s, zeile) => s + zeile.groesse * (zeile.oben - zeile.unten + LUFT), 0);
    const passend = Math.min(1, (grenze - rand) / summe);
    let kante = rand;
    return zeilen.map(({ worte, groesse: voll, oben, unten }) => {
      const groesse = voll * passend;
      const hoehe = groesse * (oben - unten);
      const mitte = kante + LUFT * groesse + hoehe / 2;
      const basis = seite * mitte - ((oben + unten) / 2) * groesse;
      kante += LUFT * groesse + hoehe;
      return baueZeile(u, worte, groesse, basis, mitte, false);
    });
  });
}

function zeichneKugelzeile(ctx: Ctx, zeile: Zeile, drehung: number, { cx, cy, brennweite }: Sicht): void {
  const { basis, hoch, quer, breite } = zeile;
  const mitte = Math.cos(basis);
  for (const { vorlage, form, laenge } of zeile.zeichen) {
    const lon = laenge + drehung - 2 * Math.PI * Math.round((laenge + drehung) / (2 * Math.PI));
    const vorn = mitte * Math.cos(lon);
    // 0 am sichtbaren Rand, 1 am nächsten Punkt vorn.
    const naehe = (vorn - RANDTIEFE) / (1 - RANDTIEFE);
    if (naehe <= 0) continue;
    // Beim Namen zählt nur die Drehung. So steht er vorn auch in der obersten von vier Zeilen voll deckend.
    const praesenz = weich((zeile.name ? (Math.cos(lon) - RANDTIEFE) / (1 - RANDTIEFE) : naehe) / 0.6);
    // Im Hochformat liegt gut ein Drittel der Vorderseite neben dem Bild. Zwei Laufweiten Zugabe reichen jeder Form.
    const abstand = (brennweite * (mitte * Math.sin(Math.abs(lon)) - 2 * form.b * quer)) / (AUGE - vorn);
    if (abstand > cx) continue;
    // Der Name ist vorn am kräftigsten, die Stichworte sind es am Rand. So bleibt er zwischen ihnen klar.
    const staerke = zeile.name ? 0.25 + 0.75 * praesenz : 1 - 0.85 * weich(naehe);
    const klein = (hoch * 1000 * brennweite) / (AUGE - vorn) < KLEINE_SCHRIFT;
    mischeZeichen(vorlage, breite, klein ? Math.max(zeile.normal, staerke) : staerke, form);
    ctx.globalAlpha = FERN + (1 - FERN) * praesenz;
    ctx.beginPath();
    const halb = form.b / 2;
    const amRand = naehe < 0.45;
    pfad(ctx, form, (x, y) => {
      const lat = basis + y * hoch;
      const c = Math.cos(lat);
      let winkel = lon + (x - halb) * quer;
      if (amRand) {
        // Hinter dem sichtbaren Rand klappte die Abbildung zurück, dort endet das Zeichen an der Kante.
        const ende = Math.acos(Math.min(1, RANDTIEFE / c));
        winkel = Math.max(-ende, Math.min(ende, winkel));
      }
      const massstab = brennweite / (AUGE - c * Math.cos(winkel));
      return [cx + massstab * c * Math.sin(winkel), cy - massstab * Math.sin(lat)];
    });
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export const kugel: Effekt = {
  periode: PERIODE,
  standbild: (RUHE.von + RUHE.bis) / 2,
  ruhe: RUHE,
  baue: ({ feld, umriss, name, worte }) => {
    // Breiter als das Bild, damit sie es füllt. Oben und unten steht sie ganz im Feld.
    const radius = feld.w > feld.h ? feld.w * 0.52 : Math.min(feld.w * 0.85, feld.h / 2);
    const sicht: Sicht = {
      cx: feld.x + feld.w / 2,
      cy: feld.y + feld.h / 2,
      brennweite: radius * Math.sqrt(AUGE * AUGE - 1),
    };
    const grenze = breiteFuer(feld.h / 2, sicht.brennweite);
    const namen = baueNamen(umriss, name, feld, sicht.brennweite, grenze);
    const rest = baueStichworte(umriss, worte.length ? worte : STANDARD_WORTE, namen.hoehe / 2, grenze);
    const zeilen = [...rest, ...namen.zeilen];
    return {
      zeichne: (ctx, a) => {
        // Vom Ende des Ruhepunkts bis zu seinem nächsten Anfang, über die Naht der Schleife hinweg.
        const seit = ((a.t % PERIODE) - RUHE.bis + PERIODE) % PERIODE;
        const gedreht = weich(seit / (PERIODE - (RUHE.bis - RUHE.von))) % 1;
        for (const zeile of zeilen) {
          ctx.fillStyle = zeile.name ? a.farben.akzent : a.farben.schrift;
          zeichneKugelzeile(ctx, zeile, -gedreht * HAELFTE, sicht);
        }
      },
    };
  },
};
