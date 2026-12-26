// Schwerkraft (Baustein `kugel`): Das Plakatfeld ist das Gefäß. Buchstaben fallen an seinen unteren Rand, ein Windstoß
// wirbelt sie durch das ganze Feld, dann steigt ein Satz Buchstaben auf und stellt sich oben groß zum Namen, der Rest
// bleibt unten liegen. Wer fliegt, wird leicht und fein, wer liegt oder steht, schwer und fett. Der einzige Effekt mit
// Gedächtnis: Zustand ändert sich nur in `rechne`.
//
// Gerechnet wird um die Mitte des Felds. Längen der Bewegung zählen in `einheit`, der halben kurzen Seite.

import type { Sprache } from '@/lib/sprache';
import {
  kantenVon, laengeVon, mischeZeichen, pfad, setzeText, versalien,
  type Form, type Umriss, type Umrisszeichen,
} from '../umriss';
import { PERIODE, namenszeilen, weich, zufall, type Augenblick, type Ctx, type Effekt } from './vertrag';

/** Ab hier sammelt sich der Name, gezählt ab Beginn der Runde. */
const SAMMELN = 2.8;
/** So lange nach dem Rühren oder Schütteln bleibt alles in Bewegung. */
const NACHWIRKEN = 1.3;
/** Flugzeit eines Buchstabens an seinen Platz und Versatz bis zum letzten Buchstaben. */
const FLUG = 0.9;
const VERSATZ = 0.5;
/** Die übrigen Buchstaben kommen in diesem Zeitraum nach Sammelbeginn zur Ruhe und stehen dann ganz still. */
const BERUHIGEN = { von: 1.3, bis: 1.78 };
/** So lange drückt die Unterkante des Namens die übrigen Buchstaben nach unten. */
const DECKE = 0.8;
/** Im Ruhepunkt steht der Name bis kurz vor dem nächsten Windstoß. */
const RUHE = { von: 4.6, bis: 8.8 };
/** Zweiter Windstoß derselben Runde, nur bei voller Unruhe. */
const ZWEITER_STOSS = 1.2;

/** So weit pendelt die Richtung der Schwere, im Bogenmaß. Auf dem flachen Boden rutscht sonst alles in eine Ecke. */
const NEIGUNG = 0.3;

const SAAT = 7;
const TEILSCHRITTE = 2;
/** So oft löst jeder Teilschritt die Überschneidungen auf. Weniger, und der Haufen sackt in sich zusammen. */
const DURCHGAENGE = 4;
/** Luft zwischen liegenden Buchstaben in Bildpunkten. */
const FUGE = 2;
/** Liegen zwei Mitten näher, stecken die Buchstaben ineinander. Anteil der beiden Umkreise. */
const VERKEILT = 0.2;
/** Zufällige Plätze je Buchstabe beim Verteilen. */
const VERSUCHE = 40;
const BREITENSTUFEN = 6;
/** Schmaler als so viele Schriftgrößen je Zeichen wird der Name nicht, fett liefen seine Innenräume sonst zu. */
const SCHMALSTES_ZEICHEN = 0.43;
/** Luft zwischen den Zeilen des Namens und unter ihm, als Anteil der Einheit. */
const LUFT = 0.045;
/** Der Name belegt höchstens so viel der Feldhöhe. Darunter liegt der Rest. */
const NAMENSANTEIL = 0.5;
/** So viel des Raums unter dem Namen füllen die übrigen Buchstaben. */
const FUELLUNG = 0.4;
const HOECHSTENS_UEBRIGE = 30;
/** Die übrigen Buchstaben sind höchstens so groß wie die kleinste Zeile des Namens und höchstens so hoch, als Anteil der Feldbreite. */
const UEBRIGE = { zumNamen: 1, zurBreite: 0.2 };
/**
 * Richtungen, in denen die Ausdehnung eines Zeichens vermessen ist. Scheiben decken Ecken und feine Serifen nicht
 * ab, am Boden zählt deshalb die Form selbst: Nichts reicht unter die Fußkante.
 */
const RICHTUNGEN = 32;
/** Zuschlag, weil zwischen zwei Richtungen die größere gilt, und Luft zur Fußkante in px. */
const ZWISCHEN_RICHTUNGEN = 1 / Math.cos(Math.PI / RICHTUNGEN);
const BODENLUFT = 1;
const KLEINSTE_SCHRIFT = 20;
/** Darunter gilt mindestens die normale Stärke. */
const KLEINE_SCHRIFT = 24;
/** Reihen von Scheiben, aus denen ein Zeichen für den Zusammenstoß besteht. */
const REIHEN = 4;
/** Fallbeschleunigung in Einheiten je Sekunde im Quadrat. */
const SCHWERE = 5.5;
/** Was je Teilschritt von Tempo und Drall bleibt. */
const DAEMPFUNG = 0.994;
const DREHDAEMPFUNG = 0.975;
/** So viel Stärke verliert ein Buchstabe im Flug, und ab diesem Tempo in Einheiten je Sekunde ist es so weit. */
const LEICHTER = 0.9;
const FLUGTEMPO = 2.2;

type Scheibe = { x: number; y: number };
/** Halbe Breite und halbe Höhe des Felds. */
type Halb = { b: number; h: number };
type Pose = { x: number; y: number; winkel: number };

type Koerper = Pose & {
  vx: number;
  vy: number;
  drall: number;
  /** Lage vor dem laufenden Teilschritt, daraus folgt die Geschwindigkeit. */
  alt: Pose;
  vorlage: Umrisszeichen;
  form: Form;
  massstab: number;
  /** Mitte der sichtbaren Höhe im fetten Schnitt, in Einheiten des Gevierts. Bleibt fest, damit Zeilen Linie halten. */
  mitteY: number;
  staerke: number;
  scheiben: readonly Scheibe[];
  /** Die Scheiben gedreht, relativ zur Mitte des Körpers. Stimmt nach `richteScheiben`. */
  gedreht: Scheibe[];
  scheibenradius: number;
  /** Ausdehnung der Form ab ihrer Mitte je Richtung, in Einheiten des Gevierts. Siehe `RICHTUNGEN`. */
  ausdehnung: Float32Array;
  umkreis: number;
  masse: number;
  traegheit: number;
  /** Platz im Namen, `null` bei den übrigen Buchstaben. */
  platz: { x: number; y: number; versatz: number } | null;
  /** Lage und Stärke beim Abflug. */
  abflug: Pose & { staerke: number };
};

type Zeichenkasten = { vorlage: Umrisszeichen; form: Form; x: number };
type Namenszeile = { kaesten: Zeichenkasten[]; links: number; rechts: number; oben: number; unten: number };
/** Namenszeile mit Maßstab und Oberkante relativ zur Feldmitte. */
type Zeilenlage = { zeile: Namenszeile; massstab: number; y: number };

function messeZeile(u: Umriss, text: string, breite: number, sprache: Sprache): Namenszeile {
  const satz = setzeText(u, versalien(u, text, sprache));
  const weit = () => breite;
  const fett = () => 1;
  const kaesten = satz.zeichen.map((vorlage, i) => ({
    vorlage,
    form: mischeZeichen(vorlage, breite, 1),
    x: laengeVon({ umriss: u, zeichen: satz.zeichen.slice(0, i), paare: satz.paare.slice(0, i) }, 1000, weit, fett),
  }));
  return { kaesten: kaesten.filter(({ form }) => form.p), ...kantenVon(satz, weit, fett) };
}

/**
 * Der Name oben im Feld: jede Zeile über die volle Breite, linksbündig. Wird der Stapel höher als `NAMENSANTEIL`,
 * schrumpfen alle Zeilen gemeinsam. Schriften mit Breitenachse dürfen schmaler und damit höher werden.
 */
function setzeNamen(u: Umriss, name: string, halb: Halb, luft: number, sprache: Sprache): { zeilen: Zeilenlage[]; breite: number; unterkante: number } {
  const teile = namenszeilen(name);
  const fugen = luft * (teile.length - 1);
  let beste = { zeilen: [] as Zeilenlage[], breite: u.normal.breite, unterkante: -halb.h };
  let groesste = 0;
  for (let stufe = 0; stufe <= (u.hatBreite ? BREITENSTUFEN : 0); stufe++) {
    const breite = u.normal.breite * (1 - stufe / BREITENSTUFEN);
    const gemessen = teile.map((teil) => messeZeile(u, teil, breite, sprache));
    const zuSchmal = gemessen.some(({ kaesten, links, rechts }) => (
      rechts - links < 1000 * SCHMALSTES_ZEICHEN * kaesten.length
    ));
    if (stufe && zuSchmal) break;
    const voll = gemessen.map(({ links, rechts }) => (2 * halb.b) / Math.max(1, rechts - links));
    const hoch = gemessen.reduce((summe, { oben, unten }, i) => summe + voll[i] * (oben - unten), 0);
    const anteil = Math.min(1, Math.max(0, NAMENSANTEIL * 2 * halb.h - fugen) / Math.max(1, hoch));
    let y = -halb.h;
    const zeilen = gemessen.map((zeile, i) => {
      const lage = { zeile, massstab: voll[i] * anteil, y };
      y += lage.massstab * (zeile.oben - zeile.unten) + luft;
      return lage;
    });
    // Fläche der Schrift, und die kleinste Zeile zählt mit, sonst gewinnt eine riesige neben einer winzigen.
    const flaeche = zeilen.reduce((summe, { zeile, massstab }) => (
      summe + massstab ** 2 * (zeile.oben - zeile.unten) * (zeile.rechts - zeile.links)
    ), 0);
    const wert = flaeche * Math.sqrt(Math.min(...zeilen.map(({ massstab }) => massstab)));
    if (wert > groesste) [groesste, beste] = [wert, { zeilen, breite, unterkante: y - luft }];
  }
  return beste;
}

// ---------------------------------------------------------------- Körper

/** Ob ein Punkt in der Form liegt, nach Umlaufzahl. Kurven gelten dafür als Sehnen über ihren Kontrollpunkt. */
function liegtIn({ p, k }: Form, px: number, py: number): boolean {
  let umlauf = 0;
  let n = 0;
  let [x, y, startX, startY] = [0, 0, 0, 0];
  const kante = (bisX: number, bisY: number) => {
    if ((y > py) !== (bisY > py) && px < x + ((py - y) * (bisX - x)) / (bisY - y)) umlauf += bisY > y ? 1 : -1;
    [x, y] = [bisX, bisY];
  };
  for (const befehl of p) {
    if (befehl === 'M') {
      [x, y, startX, startY] = [k[n], k[n + 1], k[n], k[n + 1]];
      n += 2;
    } else if (befehl === 'Z') {
      kante(startX, startY);
    } else {
      const punkte = { L: 1, Q: 2, C: 3 }[befehl] ?? 0;
      for (let i = 0; i < punkte; i++) kante(k[n + 2 * i], k[n + 2 * i + 1]);
      n += 2 * punkte;
    }
  }
  return umlauf !== 0;
}

/** Bedeckt die Tinte eines Zeichens mit Scheiben. So greifen L und A ineinander, statt sich als Kreise abzustoßen. */
function baueScheiben(form: Form): { scheiben: Scheibe[]; radius: number; ausdehnung: Float32Array } {
  const [breit, hoch] = [form.x1 - form.x0, form.y1 - form.y0];
  const radius = Math.max(hoch, breit / 3) / (2 * REIHEN);
  const teile = (laenge: number) => Math.max(1, Math.round(laenge / (2 * radius)));
  const [spalten, reihen] = [teile(breit), teile(hoch)];
  const stelle = (i: number, anzahl: number, laenge: number) => (
    anzahl > 1 ? -laenge / 2 + radius + (i * (laenge - 2 * radius)) / (anzahl - 1) : 0
  );
  const alle = Array.from({ length: spalten * reihen }, (_, i) => (
    { x: stelle(i % spalten, spalten, breit), y: stelle(Math.floor(i / spalten), reihen, hoch) }
  ));
  const [mx, my] = [(form.x0 + form.x1) / 2, (form.y0 + form.y1) / 2];
  const scheiben = alle.filter(({ x, y }) => {
    let treffer = 0;
    for (let i = 0; i < 25; i++) {
      const [dx, dy] = [((i % 5) - 2) * 0.35 * radius, (Math.floor(i / 5) - 2) * 0.35 * radius];
      if (liegtIn(form, mx + x + dx, my - y + dy)) treffer++;
    }
    return treffer >= 2;
  });
  // Kontrollpunkte liegen außerhalb der Kurve oder auf ihr, die Ausdehnung ist damit nie zu klein.
  const ausdehnung = new Float32Array(RICHTUNGEN);
  for (let richtung = 0; richtung < RICHTUNGEN; richtung++) {
    const [cos, sin] = [Math.cos((2 * Math.PI * richtung) / RICHTUNGEN), Math.sin((2 * Math.PI * richtung) / RICHTUNGEN)];
    for (let i = 0; i < form.k.length; i += 2) {
      ausdehnung[richtung] = Math.max(ausdehnung[richtung], (form.k[i] - mx) * cos + (my - form.k[i + 1]) * sin);
    }
  }
  return { scheiben: scheiben.length ? scheiben : alle, radius, ausdehnung };
}

/** So weit reicht die Form eines Körpers in seiner Lage unter seine Mitte, in px. */
function tiefe(k: Koerper): number {
  // Ein Punkt (dx, dy) der Form liegt gedreht um dx · sin + dy · cos unter der Mitte: die Richtung 90° − Winkel.
  const stelle = ((Math.PI / 2 - k.winkel) / (2 * Math.PI)) * RICHTUNGEN;
  const i = ((Math.floor(stelle) % RICHTUNGEN) + RICHTUNGEN) % RICHTUNGEN;
  return Math.max(k.ausdehnung[i], k.ausdehnung[(i + 1) % RICHTUNGEN]) * ZWISCHEN_RICHTUNGEN * k.massstab;
}

/** Scheiben je Zeichen. Ein Zeichen kommt im Haufen oft vor, und das Abtasten seiner Form ist der teure Teil. */
type Scheibenvorrat = Map<Umrisszeichen, ReturnType<typeof baueScheiben>>;

/** `fett` ist das Zeichen in der Breite des Haufens und in voller Stärke, je Vorlage also immer dieselbe Form. */
function baueKoerper(vorlage: Umrisszeichen, fett: Form, massstab: number, platz: Koerper['platz'], vorrat: Scheibenvorrat): Koerper {
  const { scheiben, radius, ausdehnung } = vorrat.get(vorlage) ?? baueScheiben(fett);
  vorrat.set(vorlage, { scheiben, radius, ausdehnung });
  const [breit, hoch] = [(fett.x1 - fett.x0) * massstab, (fett.y1 - fett.y0) * massstab];
  const masse = breit * hoch;
  const pose = { x: 0, y: 0, winkel: 0 };
  return {
    ...pose,
    vx: 0,
    vy: 0,
    drall: 0,
    alt: { ...pose },
    vorlage,
    form: { ...fett, k: Float32Array.from(fett.k) },
    massstab,
    mitteY: (fett.y0 + fett.y1) / 2,
    staerke: 1,
    scheiben: scheiben.map(({ x, y }) => ({ x: x * massstab, y: y * massstab })),
    gedreht: scheiben.map(() => ({ x: 0, y: 0 })),
    scheibenradius: radius * massstab,
    ausdehnung,
    umkreis: Math.max(...scheiben.map(({ x, y }) => Math.hypot(x, y) + radius)) * massstab,
    masse,
    traegheit: (masse * (breit * breit + hoch * hoch)) / 12,
    platz,
    abflug: { ...pose, staerke: 1 },
  };
}

/** `normal` ist die normale Stärke der Schrift, `unterkante` die des Namens. */
type Haufen = { koerper: Koerper[]; halb: Halb; einheit: number; breite: number; normal: number; unterkante: number };

/** Ein Satz Buchstaben für den Namen, dazu kleinere Kopien, die den Raum darunter füllen. Mitte des Felds ist 0, 0. */
function baueHaufen(u: Umriss, name: string, halb: Halb, sprache: Sprache): Haufen {
  const einheit = Math.min(halb.b, halb.h);
  const { zeilen, breite, unterkante } = setzeNamen(u, name, halb, LUFT * einheit, sprache);
  const anzahl = zeilen.reduce((summe, { zeile }) => summe + zeile.kaesten.length, 0);
  let nummer = 0;
  const vorrat: Scheibenvorrat = new Map();
  const imNamen = zeilen.flatMap(({ zeile, massstab, y }) => zeile.kaesten.map(({ vorlage, form, x }) => (
    baueKoerper(vorlage, form, massstab, {
      x: -halb.b + (x + (form.x0 + form.x1) / 2 - zeile.links) * massstab,
      y: y + (zeile.oben - (form.y0 + form.y1) / 2) * massstab,
      versatz: (VERSATZ * nummer++) / anzahl,
    }, vorrat)
  )));

  const flaeche = imNamen.reduce((summe, k) => summe + k.masse / k.massstab ** 2, 0);
  const raum = 2 * halb.b * Math.max(0, halb.h - unterkante - LUFT * einheit) * FUELLUNG;
  const hoechste = Math.min(
    Math.min(...zeilen.map(({ massstab }) => massstab)) * UEBRIGE.zumNamen,
    (UEBRIGE.zurBreite * 2 * halb.b) / u.masse.versal,
  );
  let uebrige = 0;
  let massstab = Infinity;
  while (uebrige < HOECHSTENS_UEBRIGE && massstab > hoechste) {
    uebrige++;
    massstab = Math.sqrt(raum / ((flaeche * uebrige) / anzahl));
  }
  massstab = Math.max(KLEINSTE_SCHRIFT / 1000, Math.min(massstab, hoechste));
  const kopien = Array.from({ length: uebrige }, (_, i) => {
    const { vorlage } = imNamen[i % anzahl];
    return baueKoerper(vorlage, mischeZeichen(vorlage, breite, 1), massstab, null, vorrat);
  });
  return { koerper: [...imNamen, ...kopien], halb, einheit, breite, normal: u.normal.staerke, unterkante };
}

// ---------------------------------------------------------------- Bewegung

function richteScheiben(k: Koerper): void {
  const [cos, sin] = [Math.cos(k.winkel), Math.sin(k.winkel)];
  k.scheiben.forEach(({ x, y }, i) => {
    k.gedreht[i].x = x * cos - y * sin;
    k.gedreht[i].y = x * sin + y * cos;
  });
}

/** Summe der Korrekturen eines Paars. Einmal angelegt, weil sie je Paar und Teilschritt gebraucht wird. */
const schub = { x: 0, y: 0, winkelA: 0, winkelB: 0, zahl: 0 };

/** Schiebt zwei Körper auseinander, im Verhältnis ihrer Massen und mit dem Drall, der aus der Berührung folgt. */
function trenne(a: Koerper, b: Koerper): void {
  const [mx, my] = [b.x - a.x, b.y - a.y];
  const reichweite = a.umkreis + b.umkreis;
  if (mx * mx + my * my >= reichweite * reichweite) return;
  const mitten = Math.hypot(mx, my);
  if (mitten > 0 && mitten < reichweite * VERKEILT) {
    // Ineinander geraten, etwa beim Rühren mitten im Flug: Die Scheiben drücken dann nach allen Seiten und heben sich
    // auf. Ein sanfter Schub der Mitten löst das über einige Bilder.
    const weg = (reichweite * VERKEILT - mitten) * 0.1;
    a.x -= (mx / mitten) * weg;
    a.y -= (my / mitten) * weg;
    b.x += (mx / mitten) * weg;
    b.y += (my / mitten) * weg;
    return;
  }
  const abstand = a.scheibenradius + b.scheibenradius + FUGE;
  schub.x = schub.y = schub.winkelA = schub.winkelB = schub.zahl = 0;
  for (const i of a.gedreht) {
    for (const j of b.gedreht) {
      const dx = mx + j.x - i.x;
      const dy = my + j.y - i.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= abstand * abstand || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      const hebelA = i.x * ny - i.y * nx;
      const hebelB = j.x * ny - j.y * nx;
      const druck = (abstand - d)
        / (1 / a.masse + 1 / b.masse + (hebelA * hebelA) / a.traegheit + (hebelB * hebelB) / b.traegheit);
      schub.x += nx * druck;
      schub.y += ny * druck;
      schub.winkelA -= (hebelA * druck) / a.traegheit;
      schub.winkelB += (hebelB * druck) / b.traegheit;
      schub.zahl++;
    }
  }
  if (!schub.zahl) return;
  const { x, y, winkelA, winkelB, zahl } = schub;
  a.x -= x / a.masse / zahl;
  a.y -= y / a.masse / zahl;
  a.winkel += winkelA / zahl;
  b.x += x / b.masse / zahl;
  b.y += y / b.masse / zahl;
  b.winkel += winkelB / zahl;
  richteScheiben(a);
  richteScheiben(b);
}

/** Schiebt einen Körper an einer Scheibe um `tiefe` gegen die Richtung `nx`, `ny` zurück, mit dem Drall, der daraus folgt. */
function schiebe(k: Koerper, { x, y }: Scheibe, nx: number, ny: number, tiefe: number): void {
  const hebel = x * ny - y * nx;
  const druck = tiefe / (1 / k.masse + (hebel * hebel) / k.traegheit);
  k.x -= (nx * druck) / k.masse;
  k.y -= (ny * druck) / k.masse;
  k.winkel -= (hebel * druck) / k.traegheit;
}

/**
 * Hält einen Körper im Feld und unter `decke`, der Unterkante des Namens. Der Boden ist die Fußkante: Dort zählt
 * zuletzt die Form selbst, und sie geht der Decke vor, falls der Raum unter dem Namen einmal zu knapp ist.
 */
function begrenze(k: Koerper, { b, h }: Halb, decke: number): void {
  const seite = b - k.scheibenradius - FUGE;
  const boden = h - k.scheibenradius - FUGE;
  const oben = Math.max(decke, -h) + k.scheibenradius;
  let zuHoch = 0;
  for (const scheibe of k.gedreht) {
    const [px, py] = [k.x + scheibe.x, k.y + scheibe.y];
    if (px > seite) schiebe(k, scheibe, 1, 0, px - seite);
    else if (px < -seite) schiebe(k, scheibe, -1, 0, -seite - px);
    if (py > boden) schiebe(k, scheibe, 0, 1, py - boden);
    zuHoch = Math.max(zuHoch, oben - py);
  }
  k.y = Math.min(k.y + zuHoch, h - BODENLUFT - tiefe(k));
  richteScheiben(k);
}

/** Kürzester Weg von einem Winkel zur aufrechten Lage. */
const aufrecht = (winkel: number) => 2 * Math.PI * Math.round(winkel / (2 * Math.PI));

type Lauf = {
  haufen: Haufen;
  wuerfel: () => number;
  /** Eigene Uhr. Sie folgt `t` und läuft auch weiter, wenn `t` bei reduzierter Bewegung steht. */
  uhr: number;
  letztesT: number;
  runde: number;
  zweiterStossUm: number;
  /** Frühester Beginn des Sammelns. */
  sammelnAb: number;
  /** Beginn des laufenden Sammelns, `null` solange alle frei sind. */
  sammeltSeit: number | null;
  zeiger: { x: number; y: number };
};

/** Ein Teilschritt der freien Körper. `kraft` beschleunigt, danach werden Überschneidungen aufgelöst. */
function bewege(koerper: readonly Koerper[], h: number, { halb, einheit }: Haufen, decke: number, kraft: (k: Koerper) => void): void {
  for (const k of koerper) {
    kraft(k);
    k.alt.x = k.x;
    k.alt.y = k.y;
    k.alt.winkel = k.winkel;
    k.x += k.vx * h;
    k.y += k.vy * h;
    k.winkel += k.drall * h;
    richteScheiben(k);
  }
  for (let durchgang = 0; durchgang < DURCHGAENGE; durchgang++) {
    for (let i = 0; i < koerper.length; i++) {
      for (let j = i + 1; j < koerper.length; j++) trenne(koerper[i], koerper[j]);
    }
    for (const k of koerper) begrenze(k, halb, decke);
  }
  const hoechstens = 9 * einheit;
  const begrenzt = (wert: number, grenze: number) => Math.max(-grenze, Math.min(grenze, wert));
  for (const k of koerper) {
    k.vx = begrenzt(((k.x - k.alt.x) / h) * DAEMPFUNG, hoechstens);
    k.vy = begrenzt(((k.y - k.alt.y) / h) * DAEMPFUNG, hoechstens);
    k.drall = begrenzt(((k.winkel - k.alt.winkel) / h) * DREHDAEMPFUNG, 14);
  }
}

/**
 * Verteilt alle Körper über das Feld. Von dort fallen sie in den ersten Bildern sichtbar an den unteren Rand.
 * Vorgerechnet wird nichts: Ein liegender Haufen kostete beim Betreten der Szene spürbar Zeit.
 */
function verteile({ koerper, halb }: Haufen, wuerfel: () => number): void {
  koerper.forEach((k, i) => {
    // Der freieste von vielen zufälligen Plätzen. Steckte einer im anderen, käme er nicht mehr heraus.
    let bester = { x: 0, y: 0, luft: -Infinity };
    const [weit, hoch] = [Math.max(0, halb.b - k.umkreis), Math.max(0, halb.h - k.umkreis)];
    for (let versuch = 0; versuch < VERSUCHE; versuch++) {
      const [x, y] = [(2 * wuerfel() - 1) * weit, (2 * wuerfel() - 1) * hoch];
      const luft = Math.min(...koerper.slice(0, i).map((b) => Math.hypot(b.x - x, b.y - y) - b.umkreis - k.umkreis), 0);
      if (luft > bester.luft) bester = { x, y, luft };
    }
    k.x = bester.x;
    k.winkel = (wuerfel() - 0.5) * 2 * Math.PI;
    // Der Umkreis folgt den Scheiben. Akzente und Serifen ragen darüber hinaus, auch im ersten Bild.
    k.y = Math.min(bester.y, halb.h - BODENLUFT - tiefe(k));
    richteScheiben(k);
  });
}

function stosse({ haufen: { koerper, einheit }, wuerfel }: Lauf, staerke: number): void {
  for (const k of koerper) {
    k.vx += (wuerfel() - 0.5) * einheit * 8 * staerke;
    k.vy -= (0.25 + 0.75 * wuerfel()) * einheit * 6 * staerke;
    k.drall += (wuerfel() - 0.5) * 24 * staerke;
  }
}

/** Löst den Namen auf. Gesammelt wird frühestens nach `pause` wieder. */
function loese(lauf: Lauf, pause: number): void {
  lauf.sammeltSeit = null;
  lauf.sammelnAb = Math.max(lauf.sammelnAb, lauf.uhr + pause);
}

/** Windstöße, Schütteln und Rühren. Wer nur auf dem Bild ruht, stört nicht, erst Bewegung im Feld. */
function stoere(lauf: Lauf, a: Augenblick, ruehrtBei: { x: number; y: number }): void {
  const { haufen: { koerper, halb, einheit }, wuerfel } = lauf;
  const runde = Math.floor(lauf.uhr / PERIODE);
  if (runde !== lauf.runde) {
    lauf.runde = runde;
    if (!a.ruhig && a.unruhe > 0) {
      const beginn = runde * PERIODE;
      loese(lauf, 0);
      lauf.sammelnAb = beginn + SAMMELN;
      stosse(lauf, a.unruhe);
      if (a.unruhe >= 1) lauf.zweiterStossUm = beginn + ZWEITER_STOSS;
    }
  }
  if (lauf.uhr >= lauf.zweiterStossUm) {
    lauf.zweiterStossUm = Infinity;
    if (lauf.sammeltSeit === null) stosse(lauf, 0.7 * a.unruhe);
  }
  if (a.stoss.x || a.stoss.y) {
    loese(lauf, NACHWIRKEN);
    for (const k of koerper) {
      k.vx += a.stoss.x * einheit * (0.6 + wuerfel() * 0.8);
      k.vy += a.stoss.y * einheit * (0.6 + wuerfel() * 0.8);
    }
  }
  const weg = Math.hypot(a.zeiger.x - lauf.zeiger.x, a.zeiger.y - lauf.zeiger.y);
  if (a.zeiger.aktiv && weg > 0.5 && Math.abs(ruehrtBei.x) < halb.b && Math.abs(ruehrtBei.y) < halb.h) loese(lauf, NACHWIRKEN);
  lauf.zeiger = { x: a.zeiger.x, y: a.zeiger.y };
}

/** Führt die Buchstaben des Namens auf ihre Plätze. Eine feste Bahn statt einer Feder, damit er sicher ankommt. */
function fuehre(koerper: readonly Koerper[], seit: number, dt: number, boden: number): void {
  for (const k of koerper) {
    if (!k.platz) continue;
    const weg = weich((seit - k.platz.versatz) / FLUG);
    k.winkel = k.abflug.winkel + (aufrecht(k.abflug.winkel) - k.abflug.winkel) * weg;
    const x = k.abflug.x + (k.platz.x - k.abflug.x) * weg;
    // Wer sich am Boden aufrichtet, dreht dabei keine Ecke unter die Fußkante.
    const y = Math.min(k.abflug.y + (k.platz.y - k.abflug.y) * weg, boden - BODENLUFT - tiefe(k));
    [k.vx, k.vy, k.drall] = [(x - k.x) / dt, (y - k.y) / dt, 0];
    [k.x, k.y] = [x, y];
    // Unterwegs so fein wie im freien Flug, am Platz ganz fett.
    const flug = Math.sin(Math.PI * weg);
    k.staerke = (k.abflug.staerke + (1 - k.abflug.staerke) * weg) * (1 - LEICHTER * flug);
  }
}

function beginneSammeln(lauf: Lauf): void {
  lauf.sammeltSeit = lauf.uhr;
  for (const k of lauf.haufen.koerper) k.abflug = { x: k.x, y: k.y, winkel: k.winkel, staerke: k.staerke };
}

function rechneWeiter(lauf: Lauf, a: Augenblick, cx: number, cy: number): void {
  const { koerper, halb, einheit, unterkante } = lauf.haufen;
  lauf.uhr += Math.max(a.dt, a.t - lauf.letztesT);
  lauf.letztesT = a.t;
  const zeiger = { x: a.zeiger.x - cx, y: a.zeiger.y - cy };
  stoere(lauf, a, zeiger);
  if (lauf.sammeltSeit === null && lauf.uhr >= lauf.sammelnAb) beginneSammeln(lauf);

  const seit = lauf.sammeltSeit === null ? null : lauf.uhr - lauf.sammeltSeit;
  // Die Zeit der freien Buchstaben läuft aus, bis im Ruhepunkt nichts mehr nachrutscht.
  const fluss = seit === null ? 1 : 1 - weich((seit - BERUHIGEN.von) / (BERUHIGEN.bis - BERUHIGEN.von));
  if (seit !== null) fuehre(koerper, seit, a.dt, halb.h);
  if (fluss === 0) return;

  const freie = seit === null ? koerper : koerper.filter(({ platz }) => !platz);
  const decke = seit === null ? -Infinity : -halb.h + (unterkante + LUFT * einheit + halb.h) * weich(seit / DECKE);
  const neigung = NEIGUNG * Math.sin(lauf.uhr * 0.45);
  const h = (a.dt * fluss) / TEILSCHRITTE;
  const reichweite = einheit * 0.34;
  for (let i = 0; i < TEILSCHRITTE; i++) {
    bewege(freie, h, lauf.haufen, decke, (k) => {
      k.vx += Math.sin(neigung) * SCHWERE * einheit * h;
      k.vy += Math.cos(neigung) * SCHWERE * einheit * h;
      if (!a.zeiger.aktiv) return;
      const [dx, dy] = [k.x - zeiger.x, k.y - zeiger.y];
      const d = Math.hypot(dx, dy) || 1;
      if (d >= reichweite) return;
      const druck = (1 - d / reichweite) * einheit * 40;
      k.vx += ((dx / d) * druck + a.zeiger.vx * 6) * h;
      k.vy += ((dy / d) * druck + a.zeiger.vy * 6) * h;
    });
  }
  for (const k of freie) {
    const ziel = 1 - LEICHTER * weich(Math.hypot(k.vx, k.vy) / (FLUGTEMPO * einheit));
    k.staerke += (ziel - k.staerke) * Math.min(1, a.dt * 9) * fluss;
  }
}

function zeichneKoerper(ctx: Ctx, k: Koerper, { breite, normal }: Haufen, cx: number, cy: number): void {
  const mindest = k.massstab * 1000 < KLEINE_SCHRIFT ? normal : 0;
  const form = mischeZeichen(k.vorlage, breite, Math.max(mindest, k.staerke), k.form);
  const mitteX = (form.x0 + form.x1) / 2;
  const [cos, sin] = [Math.cos(k.winkel) * k.massstab, Math.sin(k.winkel) * k.massstab];
  ctx.beginPath();
  pfad(ctx, form, (x, y) => {
    const [dx, dy] = [x - mitteX, k.mitteY - y];
    return [cx + k.x + dx * cos - dy * sin, cy + k.y + dx * sin + dy * cos];
  });
  ctx.fill();
}

export const schwerkraft: Effekt = {
  periode: null,
  standbild: (RUHE.von + RUHE.bis) / 2,
  ruhe: RUHE,
  baue: ({ feld, umriss, name, sprache }) => {
    const [cx, cy] = [feld.x + feld.w / 2, feld.y + feld.h / 2];
    const haufen = baueHaufen(umriss, name, { b: feld.w / 2, h: feld.h / 2 }, sprache);
    const wuerfel = zufall(SAAT);
    verteile(haufen, wuerfel);
    const lauf: Lauf = {
      haufen,
      wuerfel,
      uhr: 0,
      letztesT: 0,
      runde: -1,
      zweiterStossUm: Infinity,
      sammelnAb: SAMMELN,
      sammeltSeit: null,
      zeiger: { x: 0, y: 0 },
    };
    return {
      rechne: (a) => rechneWeiter(lauf, a, cx, cy),
      zeichne: (ctx, a) => {
        ctx.fillStyle = a.farben.schrift;
        for (const k of haufen.koerper) zeichneKoerper(ctx, k, haufen, cx, cy);
      },
    };
  },
};
