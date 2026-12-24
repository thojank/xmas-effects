// Schwerkraft (Baustein `kugel`): Buchstaben in einem Kreis. Ein Windstoß wirbelt sie auf, sie purzeln, dann steigt ein
// Satz Buchstaben auf und stellt sich zum Namen, der Rest bleibt darunter liegen. Wer fliegt, wird leicht und fein, wer
// liegt oder steht, schwer und fett. Der einzige Effekt mit Gedächtnis: Zustand ändert sich nur in `rechne`.

import {
  kantenVon, laengeVon, mischeZeichen, pfad, setzeText, versalien,
  type Feld, type Form, type Umriss, type Umrisszeichen,
} from '../umriss';
import { PERIODE, teileName, verbindeTeile, weich, zufall, type Augenblick, type Ctx, type Effekt } from './vertrag';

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

const SAAT = 7;
const TEILSCHRITTE = 2;
/** So oft löst jeder Teilschritt die Überschneidungen auf. Weniger, und der Haufen sackt in sich zusammen. */
const DURCHGAENGE = 4;
/** Luft zwischen liegenden Buchstaben in Bildpunkten. */
const FUGE = 2;
/** Liegen zwei Mitten näher, stecken die Buchstaben ineinander. Anteil der beiden Umkreise. */
const VERKEILT = 0.2;
/** Zufällige Plätze je Buchstabe beim Aufschütten. */
const VERSUCHE = 40;
const HOECHSTENS_ZEILEN = 4;
const BREITENSTUFEN = 6;
/** Schmaler als so viele Schriftgrößen je Zeichen wird der Name nicht, fett liefen seine Innenräume sonst zu. */
const SCHMALSTES_ZEICHEN = 0.43;
const STRICH = 2;
/** Luft zwischen Kreislinie und Name sowie zwischen seinen Zeilen, als Anteil des Radius. */
const LUFT = 0.045;
/** Der Name reicht höchstens so weit unter die Kreismitte, als Anteil des Radius. Darunter liegt der Rest. */
const NAMENSRAND = 0.36;
/** So viel des Raums unter dem Namen füllen die übrigen Buchstaben. */
const FUELLUNG = 0.5;
const HOECHSTENS_UEBRIGE = 30;
const KLEINSTE_SCHRIFT = 20;
/** Darunter gilt mindestens die normale Stärke. */
const KLEINE_SCHRIFT = 24;
/** Reihen von Scheiben, aus denen ein Zeichen für den Zusammenstoß besteht. */
const REIHEN = 4;
/** Fallbeschleunigung in Radien je Sekunde im Quadrat. */
const SCHWERE = 5.5;
/** Was je Teilschritt von Tempo und Drall bleibt. */
const DAEMPFUNG = 0.994;
const DREHDAEMPFUNG = 0.975;
/** So viel Stärke verliert ein Buchstabe im Flug, und ab diesem Tempo in Radien je Sekunde ist es so weit. */
const LEICHTER = 0.9;
const FLUGTEMPO = 2.2;

type Scheibe = { x: number; y: number };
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
/** Namenszeile mit Maßstab und Oberkante relativ zur Kreismitte. */
type Zeilenlage = { zeile: Namenszeile; massstab: number; y: number };

/** Namensteile, höchstens vier. Darüber hinaus rücken die kürzesten Nachbarn zusammen. */
function namenszeilen(name: string): string[] {
  const teile = teileName(name);
  while (teile.length > HOECHSTENS_ZEILEN) {
    const laengen = teile.slice(1).map((teil, i) => teil.length + teile[i].length);
    const stelle = laengen.indexOf(Math.min(...laengen));
    teile.splice(stelle, 2, verbindeTeile(teile.slice(stelle, stelle + 2)));
  }
  return teile;
}

function messeZeile(u: Umriss, text: string, breite: number): Namenszeile {
  const satz = setzeText(u, versalien(u, text));
  const weit = () => breite;
  const fett = () => 1;
  const kaesten = satz.zeichen.map((vorlage, i) => ({
    vorlage,
    form: mischeZeichen(vorlage, breite, 1),
    x: laengeVon({ umriss: u, zeichen: satz.zeichen.slice(0, i), paare: satz.paare.slice(0, i) }, 1000, weit, fett),
  }));
  return { kaesten: kaesten.filter(({ form }) => form.p), ...kantenVon(satz, weit, fett) };
}

/** Reiht Zeilen ab `y` in einem Kreis vom Radius `r` untereinander, jede so groß, wie die Sehne an ihrer Stelle erlaubt. */
function stapele(zeilen: readonly Namenszeile[], r: number, y: number, luft: number): Zeilenlage[] {
  let oben = y;
  return zeilen.map((zeile) => {
    const je = { breit: zeile.rechts - zeile.links, hoch: zeile.oben - zeile.unten };
    let [klein, gross] = [0, (2 * r) / je.breit];
    for (let i = 0; i < 24; i++) {
      const s = (klein + gross) / 2;
      const weitester = Math.max(Math.abs(oben), Math.abs(oben + s * je.hoch));
      if (weitester < r && s * je.breit <= 2 * Math.sqrt(r * r - weitester * weitester)) klein = s;
      else gross = s;
    }
    const lage = { zeile, massstab: klein, y: oben };
    oben += klein * je.hoch + luft;
    return lage;
  });
}

/** Der Name so groß wie möglich im oberen Teil des Kreises. Schriften mit Breitenachse dürfen dafür schmaler werden. */
function setzeNamen(u: Umriss, name: string, radius: number): { zeilen: Zeilenlage[]; breite: number; unterkante: number } {
  const teile = namenszeilen(name);
  const r = radius * (1 - LUFT);
  const unterkante = ({ zeile, massstab, y }: Zeilenlage) => y + massstab * (zeile.oben - zeile.unten);
  let beste = { zeilen: [] as Zeilenlage[], breite: u.normal.breite, unterkante: 0 };
  let groesste = 0;
  for (let stufe = 0; stufe <= (u.hatBreite ? BREITENSTUFEN : 0); stufe++) {
    const breite = u.normal.breite * (1 - stufe / BREITENSTUFEN);
    const gemessen = teile.map((teil) => messeZeile(u, teil, breite));
    const zuSchmal = gemessen.some(({ kaesten, links, rechts }) => (
      rechts - links < 1000 * SCHMALSTES_ZEICHEN * kaesten.length
    ));
    if (stufe && zuSchmal) break;
    for (let y = -0.96; y < NAMENSRAND; y += 0.02) {
      const zeilen = stapele(gemessen, r, y * radius, LUFT * radius);
      const unten = unterkante(zeilen[zeilen.length - 1]);
      if (unten > NAMENSRAND * radius) continue;
      // Fläche der Schrift, und die kleinste Zeile zählt mit, sonst gewinnt eine riesige neben einer winzigen.
      const flaeche = zeilen.reduce((summe, { zeile, massstab }) => (
        summe + massstab ** 2 * (zeile.oben - zeile.unten) * (zeile.rechts - zeile.links)
      ), 0);
      const wert = flaeche * Math.sqrt(Math.min(...zeilen.map(({ massstab }) => massstab)));
      if (wert > groesste) [groesste, beste] = [wert, { zeilen, breite, unterkante: unten }];
    }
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
function baueScheiben(form: Form): { scheiben: Scheibe[]; radius: number } {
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
  return { scheiben: scheiben.length ? scheiben : alle, radius };
}

function baueKoerper(vorlage: Umrisszeichen, fett: Form, massstab: number, platz: Koerper['platz']): Koerper {
  const { scheiben, radius } = baueScheiben(fett);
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
    umkreis: Math.max(...scheiben.map(({ x, y }) => Math.hypot(x, y) + radius)) * massstab,
    masse,
    traegheit: (masse * (breit * breit + hoch * hoch)) / 12,
    platz,
    abflug: { ...pose, staerke: 1 },
  };
}

/** Fläche des Kreises unterhalb von `y`. */
function flaecheUnter(y: number, radius: number): number {
  const h = Math.max(-1, Math.min(1, y / radius));
  return radius * radius * (Math.acos(h) - h * Math.sqrt(1 - h * h));
}

/** `normal` ist die normale Stärke der Schrift. */
type Haufen = { koerper: Koerper[]; radius: number; breite: number; normal: number; unterkante: number };

/** Ein Satz Buchstaben für den Namen, dazu kleinere Kopien, die den Raum darunter füllen. Mitte des Kreises ist 0, 0. */
function baueHaufen(u: Umriss, name: string, radius: number): Haufen {
  const { zeilen, breite, unterkante } = setzeNamen(u, name, radius);
  const anzahl = zeilen.reduce((summe, { zeile }) => summe + zeile.kaesten.length, 0);
  let nummer = 0;
  const imNamen = zeilen.flatMap(({ zeile, massstab, y }) => zeile.kaesten.map(({ vorlage, form, x }) => (
    baueKoerper(vorlage, form, massstab, {
      x: (x + (form.x0 + form.x1) / 2 - (zeile.links + zeile.rechts) / 2) * massstab,
      y: y + (zeile.oben - (form.y0 + form.y1) / 2) * massstab,
      versatz: (VERSATZ * nummer++) / anzahl,
    })
  )));

  const flaeche = imNamen.reduce((summe, k) => summe + k.masse / k.massstab ** 2, 0);
  const raum = flaecheUnter(unterkante + LUFT * radius, radius) * FUELLUNG;
  const hoechste = Math.min(...zeilen.map(({ massstab }) => massstab)) * 0.8;
  let uebrige = 0;
  let massstab = Infinity;
  while (uebrige < HOECHSTENS_UEBRIGE && massstab > hoechste) {
    uebrige++;
    massstab = Math.sqrt(raum / ((flaeche * uebrige) / anzahl));
  }
  massstab = Math.max(KLEINSTE_SCHRIFT / 1000, Math.min(massstab, hoechste));
  const kopien = Array.from({ length: uebrige }, (_, i) => {
    const { vorlage } = imNamen[i % anzahl];
    return baueKoerper(vorlage, mischeZeichen(vorlage, breite, 1), massstab, null);
  });
  return { koerper: [...imNamen, ...kopien], radius, breite, normal: u.normal.staerke, unterkante };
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

/** Hält einen Körper im Kreis und unter `decke`, der Unterkante des Namens. */
function begrenze(k: Koerper, radius: number, decke: number): void {
  const innen = radius - k.scheibenradius - FUGE;
  let zuHoch = 0;
  for (const { x, y } of k.gedreht) {
    const [px, py] = [k.x + x, k.y + y];
    const d = Math.hypot(px, py);
    if (d > innen) {
      const [nx, ny] = [px / d, py / d];
      const hebel = x * ny - y * nx;
      const druck = (d - innen) / (1 / k.masse + (hebel * hebel) / k.traegheit);
      k.x -= (nx * druck) / k.masse;
      k.y -= (ny * druck) / k.masse;
      k.winkel -= (hebel * druck) / k.traegheit;
    }
    zuHoch = Math.max(zuHoch, decke - py + k.scheibenradius);
  }
  k.y += zuHoch;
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
function bewege(koerper: readonly Koerper[], h: number, radius: number, decke: number, kraft: (k: Koerper) => void): void {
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
    for (const k of koerper) begrenze(k, radius, decke);
  }
  const hoechstens = 9 * radius;
  const begrenzt = (wert: number, grenze: number) => Math.max(-grenze, Math.min(grenze, wert));
  for (const k of koerper) {
    k.vx = begrenzt(((k.x - k.alt.x) / h) * DAEMPFUNG, hoechstens);
    k.vy = begrenzt(((k.y - k.alt.y) / h) * DAEMPFUNG, hoechstens);
    k.drall = begrenzt(((k.winkel - k.alt.winkel) / h) * DREHDAEMPFUNG, 14);
  }
}

/** Verteilt alle Körper im Kreis und lässt sie fallen. Das erste Bild zeigt den liegenden Haufen. */
function schuetteAuf({ koerper, radius }: Haufen, wuerfel: () => number): void {
  koerper.forEach((k, i) => {
    // Der freieste von vielen zufälligen Plätzen. Steckte einer im anderen, käme er nicht mehr heraus.
    let bester = { x: 0, y: 0, luft: -Infinity };
    for (let versuch = 0; versuch < VERSUCHE; versuch++) {
      const winkel = wuerfel() * 2 * Math.PI;
      const abstand = Math.sqrt(wuerfel()) * Math.max(0, radius - k.umkreis);
      const [x, y] = [Math.cos(winkel) * abstand, Math.sin(winkel) * abstand];
      const luft = Math.min(...koerper.slice(0, i).map((b) => Math.hypot(b.x - x, b.y - y) - b.umkreis - k.umkreis), 0);
      if (luft > bester.luft) bester = { x, y, luft };
    }
    k.x = bester.x;
    k.y = bester.y;
    k.winkel = (wuerfel() - 0.5) * 2 * Math.PI;
  });
  const h = 1 / 120;
  for (let i = 0; i < 220; i++) {
    bewege(koerper, h, radius, -Infinity, (k) => {
      k.vy += SCHWERE * radius * h;
    });
  }
}

function stosse({ haufen: { koerper, radius }, wuerfel }: Lauf, staerke: number): void {
  for (const k of koerper) {
    k.vx += (wuerfel() - 0.5) * radius * 8 * staerke;
    k.vy -= (0.25 + 0.75 * wuerfel()) * radius * 6 * staerke;
    k.drall += (wuerfel() - 0.5) * 24 * staerke;
  }
}

/** Löst den Namen auf. Gesammelt wird frühestens nach `pause` wieder. */
function loese(lauf: Lauf, pause: number): void {
  lauf.sammeltSeit = null;
  lauf.sammelnAb = Math.max(lauf.sammelnAb, lauf.uhr + pause);
}

/** Windstöße, Schütteln und Rühren. Wer nur auf dem Bild ruht, stört nicht, erst Bewegung im Kreis. */
function stoere(lauf: Lauf, a: Augenblick, ruehrtBei: { x: number; y: number }): void {
  const { haufen: { koerper, radius }, wuerfel } = lauf;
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
      k.vx += a.stoss.x * radius * (0.6 + wuerfel() * 0.8);
      k.vy += a.stoss.y * radius * (0.6 + wuerfel() * 0.8);
    }
  }
  const weg = Math.hypot(a.zeiger.x - lauf.zeiger.x, a.zeiger.y - lauf.zeiger.y);
  if (a.zeiger.aktiv && weg > 0.5 && Math.hypot(ruehrtBei.x, ruehrtBei.y) < radius) loese(lauf, NACHWIRKEN);
  lauf.zeiger = { x: a.zeiger.x, y: a.zeiger.y };
}

/** Führt die Buchstaben des Namens auf ihre Plätze. Eine feste Bahn statt einer Feder, damit er sicher ankommt. */
function fuehre(koerper: readonly Koerper[], seit: number, dt: number): void {
  for (const k of koerper) {
    if (!k.platz) continue;
    const weg = weich((seit - k.platz.versatz) / FLUG);
    const [x, y] = [k.abflug.x + (k.platz.x - k.abflug.x) * weg, k.abflug.y + (k.platz.y - k.abflug.y) * weg];
    [k.vx, k.vy, k.drall] = [(x - k.x) / dt, (y - k.y) / dt, 0];
    [k.x, k.y] = [x, y];
    k.winkel = k.abflug.winkel + (aufrecht(k.abflug.winkel) - k.abflug.winkel) * weg;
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
  const { koerper, radius, unterkante } = lauf.haufen;
  lauf.uhr += Math.max(a.dt, a.t - lauf.letztesT);
  lauf.letztesT = a.t;
  const zeiger = { x: a.zeiger.x - cx, y: a.zeiger.y - cy };
  stoere(lauf, a, zeiger);
  if (lauf.sammeltSeit === null && lauf.uhr >= lauf.sammelnAb) beginneSammeln(lauf);

  const seit = lauf.sammeltSeit === null ? null : lauf.uhr - lauf.sammeltSeit;
  // Die Zeit der freien Buchstaben läuft aus, bis im Ruhepunkt nichts mehr nachrutscht.
  const fluss = seit === null ? 1 : 1 - weich((seit - BERUHIGEN.von) / (BERUHIGEN.bis - BERUHIGEN.von));
  if (seit !== null) fuehre(koerper, seit, a.dt);
  if (fluss === 0) return;

  const freie = seit === null ? koerper : koerper.filter(({ platz }) => !platz);
  const decke = seit === null ? -Infinity : -radius + (unterkante + LUFT * radius + radius) * weich(seit / DECKE);
  const neigung = 0.55 * Math.sin(lauf.uhr * 0.45);
  const h = (a.dt * fluss) / TEILSCHRITTE;
  const reichweite = radius * 0.34;
  for (let i = 0; i < TEILSCHRITTE; i++) {
    bewege(freie, h, radius, decke, (k) => {
      k.vx += Math.sin(neigung) * SCHWERE * radius * h;
      k.vy += Math.cos(neigung) * SCHWERE * radius * h;
      if (!a.zeiger.aktiv) return;
      const [dx, dy] = [k.x - zeiger.x, k.y - zeiger.y];
      const d = Math.hypot(dx, dy) || 1;
      if (d >= reichweite) return;
      const druck = (1 - d / reichweite) * radius * 40;
      k.vx += ((dx / d) * druck + a.zeiger.vx * 6) * h;
      k.vy += ((dy / d) * druck + a.zeiger.vy * 6) * h;
    });
  }
  for (const k of freie) {
    const ziel = 1 - LEICHTER * weich(Math.hypot(k.vx, k.vy) / (FLUGTEMPO * radius));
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

/** Im Hochformat liegt der Kreis unten im Feld, dort, wohin alles fällt. Die freie Fläche darüber ist gewollt. */
function kreisIn(feld: Feld): { cx: number; cy: number; radius: number } {
  const radius = Math.min(feld.w, feld.h) / 2;
  return { cx: feld.x + feld.w / 2, cy: feld.y + feld.h - radius, radius };
}

export const schwerkraft: Effekt = {
  periode: null,
  standbild: (RUHE.von + RUHE.bis) / 2,
  ruhe: RUHE,
  baue: ({ feld, umriss, name }) => {
    const { cx, cy, radius } = kreisIn(feld);
    const haufen = baueHaufen(umriss, name, Math.max(1, radius - STRICH));
    const wuerfel = zufall(SAAT);
    schuetteAuf(haufen, wuerfel);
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
        ctx.lineWidth = STRICH;
        ctx.strokeStyle = a.farben.schrift;
        ctx.beginPath();
        ctx.arc(cx, cy, radius - STRICH / 2, 0, 2 * Math.PI);
        ctx.stroke();
      },
    };
  },
};
