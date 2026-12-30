// Zeichenkern der Karte: lädt vorab gerechnete Umrisse, mischt sie zwischen den Achsenpunkten und setzt sie
// genau in ein Feld. Canvas 2D kann freie Achsen variabler Schriften nicht ansprechen, deshalb Pfade statt fillText.
// Zerlegt und nachgeschlagen wird nur in setzeText. Je Bild läuft nur, was geänderte Achsenwerte erzwingen.

import { feinsteLage } from '@/lib/schriften';
import type { Sprache } from '@/lib/sprache';
import { UMRISSDATEIEN } from '@/lib/umrissdateien';

type Ctx = CanvasRenderingContext2D;

/** `feinste` ist die Lage auf der Stärkenachse, unter die nicht gemischt wird, siehe `Schrift.feinste`. */
type Stuetzen = { breite: readonly number[]; staerke: readonly number[]; feinste: number };

type Umrissteil = {
  schrift: string;
  einheit: 1000;
  breite: number[];
  staerke: number[];
  normal: { breite: number; staerke: number };
  masse: { versal: number; klein: number; ober: number; unter: number };
  eszett: boolean;
  zeichen: Record<string, { p: string; b: number[]; k: number[][] }>;
};

/** Inhalt einer Datei unter /umrisse. Der erweiterten Datei fehlt `kern`. */
export type UmrissDatei = Umrissteil & { kern: { links: string[]; rechts: string[]; werte: number[][] } };

/** Ein Zeichen mit absoluten Koordinaten und Laufweite je Achsenpunkt. */
export type Umrisszeichen = {
  p: string;
  b: readonly number[];
  k: readonly Float32Array[];
  stuetzen: Stuetzen;
};

export type Feld = { x: number; y: number; w: number; h: number };

export type Umriss = {
  schrift: string;
  hatBreite: boolean;
  normal: { breite: number; staerke: number };
  masse: UmrissDatei['masse'];
  zeichen: ReadonlyMap<string, Umrisszeichen>;
  /** Wie in der Datei, aber mit absoluten Werten an jedem Achsenpunkt. */
  kern: UmrissDatei['kern'];
};

/** Gemischtes Zeichen in Einheiten des Gevierts. x0..y1 sind die sichtbaren Kanten, b ist die Laufweite. */
export type Form = { p: string; k: Float32Array; x0: number; x1: number; y0: number; y1: number; b: number };

/** Achsenwert 0..1 für Zeichen i. */
type Verlauf = (i: number) => number;

/** `paare[i]` ist die Stelle des Abstands zwischen Zeichen i und i + 1 in `kern.werte`, −1 ohne Abstand. */
export type Satz = { umriss: Umriss; zeichen: readonly Umrisszeichen[]; paare: readonly number[] };

/** Sichtbare Kanten einer gesetzten Zeile in Einheiten des Gevierts, y nach oben, Grundlinie bei 0. */
export type Kanten = { links: number; rechts: number; oben: number; unten: number };

/**
 * Lage einer Bahn: Maßstab in px je Einheit, dazu die linke Kante (gedreht) oder die Grundlinie (waagerecht).
 * `ab` rückt den Anfang in Leserichtung um so viele px ein, ohne Angabe beginnt die Bahn am Feldrand.
 */
export type Bahnlage = { s: number; an: number; ab?: number };

/** Lage eines Zeichens auf der Grundlinie. `winkel` im Bogenmaß, wie bei ctx.rotate. */
export type Ort = { x: number; y: number; winkel: number; sx?: number; sy?: number; deckkraft?: number };

const GEVIERT = 1000;
/** Kleinster Abstand waagerechter Zeilen in Schriftgrößen der unteren Zeile. */
const ZEILENABSTAND = 0.85;
/** Luft zwischen Unterlänge und Umlautpunkt darunter, ebenfalls in Schriftgrößen der unteren Zeile. */
const ZEILENLUFT = 0.05;

// ---------------------------------------------------------------- Datei prüfen

const ZAHLEN_JE_BEFEHL: Readonly<Record<string, number>> = { M: 2, L: 2, Q: 4, C: 6, Z: 0 };

function istObjekt(wert: unknown): wert is Record<string, unknown> {
  return typeof wert === 'object' && wert !== null && !Array.isArray(wert);
}

function istZahlenliste(wert: unknown, laenge?: number): wert is number[] {
  return Array.isArray(wert) && (laenge === undefined || wert.length === laenge) && wert.every(Number.isFinite);
}

function istTextliste(wert: unknown): wert is string[] {
  return Array.isArray(wert) && wert.every((eintrag) => typeof eintrag === 'string');
}

function hatZahlen(wert: unknown, namen: readonly string[]): boolean {
  return istObjekt(wert) && namen.every((name) => Number.isFinite(wert[name]));
}

/** Stützstellen steigen von 0 bis 1, ohne Achse gibt es nur die 0. */
function istStuetzliste(wert: unknown): wert is number[] {
  if (!istZahlenliste(wert) || wert[0] !== 0) return false;
  return wert.length === 1 || (wert[wert.length - 1] === 1 && wert.every((stelle, i) => i === 0 || stelle > wert[i - 1]));
}

function istZeichen(wert: unknown, punkte: number): boolean {
  if (!istObjekt(wert) || typeof wert.p !== 'string') return false;
  let zahlen = 0;
  for (const befehl of wert.p) zahlen += ZAHLEN_JE_BEFEHL[befehl] ?? Number.NaN;
  return istZahlenliste(wert.b, punkte) && Array.isArray(wert.k) && wert.k.length === punkte
    && wert.k.every((stufe) => istZahlenliste(stufe, zahlen));
}

function istUmrissteil(wert: unknown): wert is Umrissteil {
  if (!istObjekt(wert) || typeof wert.schrift !== 'string' || wert.einheit !== GEVIERT) return false;
  if (!istStuetzliste(wert.breite) || !istStuetzliste(wert.staerke) || typeof wert.eszett !== 'boolean') return false;
  if (!hatZahlen(wert.normal, ['breite', 'staerke']) || !hatZahlen(wert.masse, ['versal', 'klein', 'ober', 'unter'])) return false;
  const punkte = wert.breite.length * wert.staerke.length;
  return istObjekt(wert.zeichen) && Object.values(wert.zeichen).every((zeichen) => istZeichen(zeichen, punkte));
}

function istUmrissDatei(wert: unknown): wert is UmrissDatei {
  if (!istUmrissteil(wert) || !('kern' in wert) || !istObjekt(wert.kern)) return false;
  const { links, rechts, werte } = wert.kern;
  if (!istTextliste(links) || !istTextliste(rechts) || !Array.isArray(werte)) return false;
  const paare = links.length * rechts.length;
  return werte.length === wert.breite.length * wert.staerke.length && werte.every((stufe) => istZahlenliste(stufe, paare));
}

// ---------------------------------------------------------------- Laden

/** Rechnet die gespeicherten Differenzen in absolute Koordinaten zurück. */
function entpackeStufen(k: readonly number[][]): Float32Array[] {
  const stufen: Float32Array[] = [];
  for (const schritte of k) {
    const absolut = Float32Array.from(schritte);
    for (let i = 2; i < absolut.length; i++) absolut[i] += absolut[i - 2];
    if (stufen.length) for (let i = 0; i < absolut.length; i++) absolut[i] += stufen[0][i];
    stufen.push(absolut);
  }
  return stufen;
}

function entpackeZeichen(teil: Umrissteil): [string, Umrisszeichen][] {
  const stuetzen = { breite: teil.breite, staerke: teil.staerke, feinste: feinsteLage(teil.schrift) };
  return Object.entries(teil.zeichen).map(([name, { p, b, k }]) => [name, { p, b, k: entpackeStufen(k), stuetzen }]);
}

function entpackeDatei(datei: UmrissDatei): Umriss {
  const { links, rechts, werte } = datei.kern;
  return {
    schrift: datei.schrift,
    hatBreite: datei.breite.length > 1,
    normal: datei.normal,
    masse: datei.masse,
    zeichen: new Map(entpackeZeichen(datei)),
    kern: { links, rechts, werte: werte.map((stufe, n) => (n === 0 ? stufe : stufe.map((wert, i) => wert + werte[0][i]))) },
  };
}

/** Holt den Inhalt einer Datei unter /umrisse. `null` heißt: nicht da oder nicht lesbar. */
export type Holer = (adresse: string) => Promise<unknown>;

const holeJson: Holer = async (adresse) => {
  try {
    const antwort = await fetch(adresse);
    return antwort.ok ? await antwort.json() : null;
  } catch {
    return null;
  }
};

async function ladeGrundsatz(schrift: string, adresse: string, hole: Holer): Promise<Umriss | null> {
  const inhalt = await hole(adresse);
  return istUmrissDatei(inhalt) && inhalt.schrift === schrift ? entpackeDatei(inhalt) : null;
}

async function ladeErweitert(grundsatz: Umriss, adresse: string, hole: Holer): Promise<Umriss | null> {
  const inhalt = await hole(adresse);
  if (!istUmrissteil(inhalt) || inhalt.schrift !== grundsatz.schrift) return null;
  return { ...grundsatz, zeichen: new Map([...entpackeZeichen(inhalt), ...grundsatz.zeichen]) };
}

const geladen = new Map<string, Promise<Umriss | null>>();

/** Merkt sich nur Erfolge, damit ein neuer Versuch nach einem Netzfehler möglich bleibt. */
async function ladeEinmal(adresse: string, lade: () => Promise<Umriss | null>): Promise<Umriss | null> {
  const laufend = geladen.get(adresse) ?? lade();
  geladen.set(adresse, laufend);
  const umriss = await laufend;
  if (!umriss && geladen.get(adresse) === laufend) geladen.delete(adresse);
  return umriss;
}

/**
 * Lädt die Umrisse einer Schrift, die erweiterte Datei nur, wenn ein Zeichen aus `texte` im Grundsatz fehlt.
 * Großbuchstaben zählen mit, weil Effekte in Versalien setzen: ÿ liegt im Grundsatz, Ÿ nicht. Geprüft wird mit
 * den deutschen Versalien, sie sind die Obermenge: Nur dort kommt das ẞ dazu.
 * `hole` ist im Browser der Abruf über das Netz. Der Server liest die Dateien selbst, siehe `lib/vorschaubild.tsx`.
 */
export async function ladeUmriss(schrift: string, texte: readonly string[], hole: Holer = holeJson): Promise<Umriss | null> {
  if (!Object.hasOwn(UMRISSDATEIEN, schrift)) return null;
  const adressen = UMRISSDATEIEN[schrift];
  const grundsatz = await ladeEinmal(adressen.grundsatz, () => ladeGrundsatz(schrift, adressen.grundsatz, hole));
  if (!grundsatz) return null;
  const fehlt = texte.some((text) => zerlege(text + versalien(grundsatz, text, 'de')).some((z) => !grundsatz.zeichen.has(z)));
  if (!fehlt) return grundsatz;
  return (await ladeEinmal(adressen.erweitert, () => ladeErweitert(grundsatz, adressen.erweitert, hole))) ?? grundsatz;
}

// ---------------------------------------------------------------- Text zerlegen

/** Buchstaben, die Unicode nicht in Grundbuchstabe und Akzent zerlegt. */
const OHNE_ZERLEGUNG: Readonly<Record<string, string>> = { Ł: 'L', ł: 'l', Đ: 'D', đ: 'd', Ħ: 'H', ħ: 'h', ı: 'i', ẞ: 'SS' };

/** Geschützte und schmale Leerzeichen zählen als Leerzeichen, sonst klebten die Wörter zusammen. */
function zerlege(text: string): string[] {
  return Array.from(text.normalize('NFC').replace(/\s/g, ' '));
}

/**
 * Schreibt groß. Aus ß wird das große ẞ nur im Deutschen und nur, wenn die Schrift es hat, sonst SS.
 * Englisch und Spanisch kennen das ẞ nicht, „Strauß“ steht dort als STRAUSS.
 */
export function versalien(u: Umriss, text: string, sprache: Sprache): string {
  return text.normalize('NFC').replace(/ß/g, sprache === 'de' && u.zeichen.has('ẞ') ? 'ẞ' : 'SS').toUpperCase();
}

/** Das Zeichen selbst oder sein Ersatz. Leer, wenn nichts Lesbares übrig bleibt. */
export function findeZeichen(u: Umriss, zeichen: string): string[] {
  if (u.zeichen.has(zeichen)) return [zeichen];
  const grundbuchstabe = Array.from(zeichen.normalize('NFD'))[0];
  if (u.zeichen.has(grundbuchstabe)) return [grundbuchstabe];
  return Array.from(OHNE_ZERLEGUNG[zeichen] ?? '').filter((z) => u.zeichen.has(z));
}

function findePaar({ links, rechts }: Umriss['kern'], a: string, b: string): number {
  const zeile = links.findIndex((klasse) => klasse.includes(a));
  const spalte = rechts.findIndex((klasse) => klasse.includes(b));
  return zeile < 0 || spalte < 0 ? -1 : zeile * rechts.length + spalte;
}

/** Zerlegt einen Text und schlägt alles nach, was ein Bild braucht. Gehört nach `baue`, nicht in jedes Bild. */
export function setzeText(u: Umriss, text: string): Satz {
  const namen = zerlege(text).flatMap((z) => findeZeichen(u, z));
  return {
    umriss: u,
    zeichen: namen.flatMap((name) => u.zeichen.get(name) ?? []),
    paare: namen.slice(1).map((name, i) => findePaar(u.kern, namen[i], name)),
  };
}

// ---------------------------------------------------------------- Mischen

/** Begrenzt auf 0..1, auch NaN wird 0. */
const klemme = (wert: number) => (wert > 0 ? Math.min(1, wert) : 0);

// Ergebnis von stelleMischung: vier Achsenpunkte und ihre Gewichte. Einmal angelegt, weil es je Zeichen und
// Bild gebraucht wird. Wer mischt, stellt es unmittelbar davor ein.
const mischung = { a: 0, b: 0, c: 0, d: 0, ga: 1, gb: 0, gc: 0, gd: 0 };

function untereStelle(stellen: readonly number[], wert: number): number {
  let i = 0;
  while (i < stellen.length - 2 && wert >= stellen[i + 1]) i++;
  return i;
}

function stelleMischung({ breite: breiten, staerke: staerken, feinste }: Stuetzen, breite: number, staerke: number): void {
  const w = klemme(breite);
  // Hier und nicht in den Effekten: So gilt die Grenze auch für Laufweite und Kerning, und kein Effekt kann sie vergessen.
  const g = Math.max(feinste, klemme(staerke));
  const i = untereStelle(breiten, w);
  const j = untereStelle(staerken, g);
  const i2 = Math.min(i + 1, breiten.length - 1);
  const j2 = Math.min(j + 1, staerken.length - 1);
  const u = i2 > i ? (w - breiten[i]) / (breiten[i2] - breiten[i]) : 0;
  const v = j2 > j ? (g - staerken[j]) / (staerken[j2] - staerken[j]) : 0;
  const n = staerken.length;
  mischung.a = i * n + j;
  mischung.b = i2 * n + j;
  mischung.c = i * n + j2;
  mischung.d = i2 * n + j2;
  mischung.ga = (1 - u) * (1 - v);
  mischung.gb = u * (1 - v);
  mischung.gc = (1 - u) * v;
  mischung.gd = u * v;
}

function mischeWert(stufen: readonly ArrayLike<number>[], stelle: number): number {
  const { a, b, c, d, ga, gb, gc, gd } = mischung;
  return stufen[a][stelle] * ga + stufen[b][stelle] * gb + stufen[c][stelle] * gc + stufen[d][stelle] * gd;
}

function mischeLaufweite({ b, stuetzen }: Umrisszeichen, breite: number, staerke: number): number {
  stelleMischung(stuetzen, breite, staerke);
  return b[mischung.a] * mischung.ga + b[mischung.b] * mischung.gb + b[mischung.c] * mischung.gc + b[mischung.d] * mischung.gd;
}

function neueForm(zeichen: Umrisszeichen): Form {
  return { p: zeichen.p, k: new Float32Array(zeichen.k[0].length), x0: 0, x1: 0, y0: 0, y1: 0, b: 0 };
}

/**
 * Mischt ein Zeichen für Achsenwerte 0..1. Ohne Breitenachse bleibt `breite` ohne Wirkung.
 * `ziel` ist eine frühere Form desselben Zeichens. Sie wird überschrieben, das spart in der Schleife Speicher.
 */
export function mischeZeichen(zeichen: Umrisszeichen, breite: number, staerke: number, ziel: Form = neueForm(zeichen)): Form {
  ziel.b = mischeLaufweite(zeichen, breite, staerke);
  const { a, b, c, d, ga, gb, gc, gd } = mischung;
  const [ka, kb, kc, kd] = [zeichen.k[a], zeichen.k[b], zeichen.k[c], zeichen.k[d]];
  const { k } = ziel;
  for (let i = 0; i < k.length; i++) k[i] = ka[i] * ga + kb[i] * gb + kc[i] * gc + kd[i] * gd;
  vermesse(ziel);
  return ziel;
}

function dehneX(form: Form, x: number): void {
  if (x < form.x0) form.x0 = x;
  if (x > form.x1) form.x1 = x;
}

function dehneY(form: Form, y: number): void {
  if (y < form.y0) form.y0 = y;
  if (y > form.y1) form.y1 = y;
}

/** Wendepunkt einer quadratischen Kurve. Nur aufrufen, wenn der Kontrollpunkt außerhalb beider Enden liegt. */
function scheitel(von: number, kontrolle: number, bis: number): number {
  const t = (von - kontrolle) / (von - 2 * kontrolle + bis);
  return (1 - t) * (1 - t) * von + 2 * t * (1 - t) * kontrolle + t * t * bis;
}

/** Äußerste Werte einer kubischen Kurve in einer Richtung. */
function dehneKubisch(form: Form, dehne: (form: Form, wert: number) => void, p: number, q: number, r: number, s: number): void {
  const a = s - 3 * r + 3 * q - p;
  const b = 2 * (r - 2 * q + p);
  const c = q - p;
  const wurzel = Math.sqrt(Math.max(0, b * b - 4 * a * c));
  const stellen = Math.abs(a) < 1e-6 ? [-c / b] : [(-b + wurzel) / (2 * a), (-b - wurzel) / (2 * a)];
  for (const t of stellen) {
    if (t > 0 && t < 1) dehne(form, (1 - t) ** 3 * p + 3 * t * (1 - t) ** 2 * q + 3 * t * t * (1 - t) * r + t ** 3 * s);
  }
}

/** Setzt die sichtbaren Kanten. Kontrollpunkte zählen nicht, sie liegen oft außerhalb der Kurve. */
function vermesse(form: Form): void {
  const { p, k } = form;
  if (!k.length) {
    form.x0 = form.x1 = form.y0 = form.y1 = 0;
    return;
  }
  form.x0 = form.x1 = k[0];
  form.y0 = form.y1 = k[1];
  let n = 0;
  for (let i = 0; i < p.length; i++) {
    const befehl = p[i];
    const zahlen = ZAHLEN_JE_BEFEHL[befehl];
    if (zahlen === 0) continue;
    const ende = n + zahlen - 2;
    dehneX(form, k[ende]);
    dehneY(form, k[ende + 1]);
    if (befehl === 'Q') {
      if (k[n] < form.x0 || k[n] > form.x1) dehneX(form, scheitel(k[n - 2], k[n], k[n + 2]));
      if (k[n + 1] < form.y0 || k[n + 1] > form.y1) dehneY(form, scheitel(k[n - 1], k[n + 1], k[n + 3]));
    } else if (befehl === 'C') {
      dehneKubisch(form, dehneX, k[n - 2], k[n], k[n + 2], k[n + 4]);
      dehneKubisch(form, dehneY, k[n - 1], k[n + 1], k[n + 3], k[n + 5]);
    }
    n += zahlen;
  }
}

// ---------------------------------------------------------------- Pfade

/** Hängt die Form über eine freie Abbildung an den laufenden Pfad. Vor dem Biegen `verfeinere` aufrufen. */
export function pfad(ctx: Ctx, form: Form, ab: (x: number, y: number) => readonly [number, number]): void {
  const { p, k } = form;
  let n = 0;
  // Läuft je Bild über Tausende Punkte. Die Paare einzeln zu lesen ist deutlich schneller, als sie auszubreiten.
  for (let i = 0; i < p.length; i++) {
    const befehl = p[i];
    if (befehl === 'Z') {
      ctx.closePath();
      continue;
    }
    const a = ab(k[n], k[n + 1]);
    if (befehl === 'M') ctx.moveTo(a[0], a[1]);
    else if (befehl === 'L') ctx.lineTo(a[0], a[1]);
    else {
      const b = ab(k[n + 2], k[n + 3]);
      if (befehl === 'Q') {
        ctx.quadraticCurveTo(a[0], a[1], b[0], b[1]);
      } else {
        const c = ab(k[n + 4], k[n + 5]);
        ctx.bezierCurveTo(a[0], a[1], b[0], b[1], c[0], c[1]);
      }
    }
    n += ZAHLEN_JE_BEFEHL[befehl];
  }
}

/** Wie `pfad`, aber als Matrix in der Reihenfolge von ctx.transform. Spart das Zahlenpaar je Punkt. */
export function pfadMitMatrix(ctx: Ctx, form: Form, a: number, b: number, c: number, d: number, e: number, f: number): void {
  const { p, k } = form;
  const x = (n: number) => a * k[n] + c * k[n + 1] + e;
  const y = (n: number) => b * k[n] + d * k[n + 1] + f;
  let n = 0;
  for (let i = 0; i < p.length; i++) {
    const befehl = p[i];
    if (befehl === 'M') ctx.moveTo(x(n), y(n));
    else if (befehl === 'L') ctx.lineTo(x(n), y(n));
    else if (befehl === 'Q') ctx.quadraticCurveTo(x(n), y(n), x(n + 2), y(n + 2));
    else if (befehl === 'C') ctx.bezierCurveTo(x(n), y(n), x(n + 2), y(n + 2), x(n + 4), y(n + 4));
    else ctx.closePath();
    n += ZAHLEN_JE_BEFEHL[befehl];
  }
}

/** Unterteilt gerade Kanten über `laenge` Einheiten, auch die schließende. Sonst knicken sie beim Biegen. */
export function verfeinere(form: Form, laenge: number): Form {
  if (!(laenge > 0)) return form;
  let p = '';
  const k: number[] = [];
  let n = 0;
  let [startX, startY, x, y] = [0, 0, 0, 0];
  const teileKante = (bisX: number, bisY: number) => {
    const teile = Math.ceil(Math.hypot(bisX - x, bisY - y) / laenge);
    for (let i = 1; i < teile; i++) {
      p += 'L';
      k.push(x + ((bisX - x) * i) / teile, y + ((bisY - y) * i) / teile);
    }
  };
  for (const befehl of form.p) {
    const zahlen = ZAHLEN_JE_BEFEHL[befehl];
    if (befehl === 'Z') {
      teileKante(startX, startY);
      [x, y] = [startX, startY];
    } else {
      const ende = n + zahlen - 2;
      if (befehl === 'L') teileKante(form.k[ende], form.k[ende + 1]);
      [x, y] = [form.k[ende], form.k[ende + 1]];
      if (befehl === 'M') [startX, startY] = [x, y];
    }
    p += befehl;
    for (let i = 0; i < zahlen; i++) k.push(form.k[n + i]);
    n += zahlen;
  }
  return { ...form, p, k: Float32Array.from(k) };
}

// ---------------------------------------------------------------- Zeilen setzen

/** Eine gemischte Zeile in Einheiten des Gevierts. `x` sind die Nullpunkte der Zeichen. */
type Zeile = Kanten & { formen: Form[]; x: number[] };

// Formen werden je Satz einmal angelegt und in jedem Bild überschrieben. Der zweite Schlüssel ist die Nummer
// der Bahn, damit derselbe Satz in zwei Bahnen eines Bildes stehen kann.
const zeilen = new WeakMap<Satz, Zeile[]>();

function zeileFuer(satz: Satz, nummer = 0): Zeile {
  const vorrat = zeilen.get(satz) ?? [];
  zeilen.set(satz, vorrat);
  vorrat[nummer] ??= { formen: satz.zeichen.map(neueForm), x: satz.zeichen.map(() => 0), links: 0, rechts: 0, oben: 0, unten: 0 };
  return vorrat[nummer];
}

/** Abstand zwischen Zeichen i und i + 1. Haben beide eigene Achsenwerte, gilt die Mitte. */
function kerning({ umriss, zeichen, paare }: Satz, i: number, breite: Verlauf, staerke: Verlauf): number {
  const stelle = paare[i] ?? -1;
  if (stelle < 0) return 0;
  stelleMischung(zeichen[i].stuetzen, (klemme(breite(i)) + klemme(breite(i + 1))) / 2, (klemme(staerke(i)) + klemme(staerke(i + 1))) / 2);
  return mischeWert(umriss.kern.werte, stelle);
}

/** Mischt alle Zeichen und reiht sie mit Laufweite und Kerning auf. Leerzeichen haben keine sichtbare Kante. */
function setzeZeile(satz: Satz, nummer: number, breite: Verlauf, staerke: Verlauf): Zeile {
  const zeile = zeileFuer(satz, nummer);
  zeile.links = zeile.unten = Infinity;
  zeile.rechts = zeile.oben = -Infinity;
  let x = 0;
  satz.zeichen.forEach((zeichen, i) => {
    const form = mischeZeichen(zeichen, breite(i), staerke(i), zeile.formen[i]);
    zeile.x[i] = x;
    if (form.p) {
      zeile.links = Math.min(zeile.links, x + form.x0);
      zeile.rechts = Math.max(zeile.rechts, x + form.x1);
      zeile.unten = Math.min(zeile.unten, form.y0);
      zeile.oben = Math.max(zeile.oben, form.y1);
    }
    x += form.b + kerning(satz, i, breite, staerke);
  });
  return zeile;
}

/**
 * Füllt das Feld genau aus, jedes Zeichen seine Zelle, ohne Kerning. Das streckt die Zeichen sichtbar, mit Absicht.
 * `zelle` gewichtet die Zellbreiten, sonst gilt die sichtbare Breite, bei Leerzeichen die Laufweite.
 */
export function zeichneZeile(
  ctx: Ctx,
  satz: Satz,
  feld: Feld,
  a: { breite: Verlauf; staerke: Verlauf; zelle?: Verlauf; luecke?: number },
): void {
  const { formen } = zeileFuer(satz);
  const luecke = a.luecke ?? 0;
  const gewicht = (form: Form, i: number) => Math.max(0, a.zelle ? a.zelle(i) : form.x1 - form.x0 || form.b);
  let summe = 0;
  satz.zeichen.forEach((zeichen, i) => {
    summe += gewicht(mischeZeichen(zeichen, a.breite(i), a.staerke(i), formen[i]), i);
  });
  const frei = feld.w - luecke * (formen.length - 1);
  if (!(summe > 0) || !(frei > 0)) return;
  let x = feld.x;
  ctx.beginPath();
  formen.forEach((form, i) => {
    const w = (gewicht(form, i) * frei) / summe;
    if (form.x1 > form.x0 && form.y1 > form.y0) {
      const sx = w / (form.x1 - form.x0);
      const sy = feld.h / (form.y1 - form.y0);
      pfadMitMatrix(ctx, form, sx, 0, 0, -sy, x - form.x0 * sx, feld.y + feld.h + form.y0 * sy);
    }
    x += w + luecke;
  });
  ctx.fill();
}

/** Bahnen um 90 Grad gedreht, jede über die ganze Höhe. Freier Platz verteilt sich zwischen den Bahnen. */
function stelleGedreht(bahnen: readonly Kanten[], feld: Feld, luecke: number): Bahnlage[] {
  const luecken = bahnen.length - 1;
  const massstaebe = bahnen.map((z) => feld.h / (z.rechts - z.links));
  const quer = bahnen.reduce((summe, z, i) => summe + (z.oben - z.unten) * massstaebe[i], 0);
  const passend = klemme((feld.w - luecke * luecken) / quer);
  const frei = luecken ? (feld.w - quer * passend) / luecken : 0;
  let x = feld.x;
  return bahnen.map((zeile, i) => {
    const lage = { s: massstaebe[i] * passend, an: x };
    x += (zeile.oben - zeile.unten) * lage.s + frei;
    return lage;
  });
}

/** Zeilen untereinander, jede auf die Feldbreite eingepasst. Ist der Block zu hoch, schrumpft er als Ganzes. */
function stelleWaagerecht(bahnen: readonly Kanten[], feld: Feld): Bahnlage[] {
  const massstaebe = bahnen.map((z) => feld.w / (z.rechts - z.links));
  const grundlinien: number[] = [];
  bahnen.forEach((zeile, i) => {
    const s = massstaebe[i];
    if (i === 0) {
      grundlinien.push(zeile.oben * s);
      return;
    }
    // Gemessen an den Kanten der ganzen Zeile, nicht je Zeichen: Sonst spränge die Zeile, wenn sich beim Atmen
    // der Stärke ein Umlaut unter eine Unterlänge schiebt.
    const beruehrung = zeile.oben * s - bahnen[i - 1].unten * massstaebe[i - 1];
    const abstand = Math.max(ZEILENABSTAND * GEVIERT * s, beruehrung + ZEILENLUFT * GEVIERT * s);
    grundlinien.push(grundlinien[i - 1] + abstand);
  });
  const letzte = bahnen.length - 1;
  const hoehe = grundlinien[letzte] - bahnen[letzte].unten * massstaebe[letzte];
  const passend = klemme(feld.h / hoehe);
  return massstaebe.map((s, i) => ({ s: s * passend, an: feld.y + grundlinien[i] * passend }));
}

/**
 * Wo `zeichneQuer` seine Bahnen hinsetzt, ohne zu zeichnen. Die Schriftgröße einer Bahn ist `1000 * s` px.
 * Erwartet nur Bahnen mit sichtbarer Breite.
 */
export function stelleQuer(bahnen: readonly Kanten[], feld: Feld, a: { gedreht: boolean; luecke?: number }): Bahnlage[] {
  return a.gedreht ? stelleGedreht(bahnen, feld, a.luecke ?? 14) : stelleWaagerecht(bahnen, feld);
}

/** Sichtbare Kanten eines Satzes samt Kerning. Ohne sichtbares Zeichen sind alle vier 0. */
export function kantenVon(satz: Satz, breite: Verlauf, staerke: Verlauf): Kanten {
  const { links, rechts, oben, unten } = setzeZeile(satz, 0, breite, staerke);
  return rechts > links ? { links, rechts, oben, unten } : { links: 0, rechts: 0, oben: 0, unten: 0 };
}

/**
 * Setzt je Satz eine Bahn ohne Verzerrung und mit Kerning: gedreht über die ganze Höhe, sonst als waagerechte Zeile.
 * `lfd` zählt die Zeichen über alle Bahnen fort. `luecke` ist der kleinste Abstand gedrehter Bahnen in px,
 * waagerecht ergibt sich der Zeilenabstand aus der Schriftgröße.
 * Mit `stelle` bestimmt der Aufrufer die Lage jeder Bahn selbst, aus den Kanten, wie sie in diesem Bild gemischt
 * sind. Dann muss jede Bahn ein sichtbares Zeichen haben.
 */
export function zeichneQuer(
  ctx: Ctx,
  bahnen: readonly Satz[],
  feld: Feld,
  a: {
    staerke: (bahn: number, lfd: number) => number;
    gedreht: boolean;
    breite?: number;
    luecke?: number;
    stelle?: (kanten: readonly Kanten[]) => readonly Bahnlage[];
  },
): void {
  let anfang = 0;
  const gesetzt = bahnen.map((satz, bahn) => {
    const ab = anfang;
    anfang += satz.zeichen.length;
    return setzeZeile(satz, bahn, () => a.breite ?? satz.umriss.normal.breite, (i) => a.staerke(bahn, ab + i));
  }).filter((zeile) => zeile.rechts > zeile.links);
  if (!gesetzt.length) return;
  const lagen = a.stelle && gesetzt.length === bahnen.length ? a.stelle(gesetzt) : stelleQuer(gesetzt, feld, a);
  gesetzt.forEach((zeile, i) => {
    const { s, an, ab = 0 } = lagen[i];
    ctx.beginPath();
    zeile.formen.forEach((form, n) => {
      const weg = ab + (zeile.x[n] - zeile.links) * s;
      if (a.gedreht) pfadMitMatrix(ctx, form, 0, -s, -s, 0, an + zeile.oben * s, feld.y + feld.h - weg);
      else pfadMitMatrix(ctx, form, s, 0, 0, -s, feld.x + weg, an);
    });
    ctx.fill();
  });
}

/** Setzt Zeichen auf eine freie Bahn. `ort` bekommt die Mitte des Zeichens in px vom Textanfang. */
export function zeichneAufBahn(
  ctx: Ctx,
  satz: Satz,
  a: { groesse: number; breite: Verlauf; staerke: Verlauf; ort: (weg: number, i: number) => Ort | null },
): void {
  const zeile = setzeZeile(satz, 0, a.breite, a.staerke);
  const s = a.groesse / GEVIERT;
  const deckkraft = ctx.globalAlpha;
  zeile.formen.forEach((form, i) => {
    const mitte = form.b / 2;
    const ort = a.ort((zeile.x[i] + mitte) * s, i);
    if (!ort || !form.p) return;
    const cos = Math.cos(ort.winkel);
    const sin = Math.sin(ort.winkel);
    const sx = s * (ort.sx ?? 1);
    const sy = s * (ort.sy ?? 1);
    ctx.globalAlpha = deckkraft * klemme(ort.deckkraft ?? 1);
    // Jedes Zeichen einzeln gefüllt: Ein gespiegeltes Zeichen würde ein anderes im selben Pfad sonst ausstanzen.
    ctx.beginPath();
    pfadMitMatrix(ctx, form, cos * sx, sin * sx, sin * sy, -cos * sy, ort.x - mitte * cos * sx, ort.y - mitte * sin * sx);
    ctx.fill();
  });
  ctx.globalAlpha = deckkraft;
}

/** Ein gesetztes Zeichen: seine Mitte ab Textanfang und seine sichtbaren Kanten um diese Mitte, in Einheiten des Gevierts. */
export type Kasten = { mitte: number; x0: number; x1: number; y0: number; y1: number };

/** Kästen aller Zeichen eines Satzes. `mitte` ist der Weg, den `zeichneAufBahn` an `ort` übergibt, vor dem Maßstab. */
export function kaestenVon(satz: Satz, breite: Verlauf, staerke: Verlauf): Kasten[] {
  const zeile = setzeZeile(satz, 0, breite, staerke);
  return zeile.formen.map((form, i) => {
    const halb = form.b / 2;
    return { mitte: zeile.x[i] + halb, x0: form.x0 - halb, x1: form.x1 - halb, y0: form.y0, y1: form.y1 };
  });
}

/** Länge eines Satzes in px samt Kerning, von Laufweite zu Laufweite. */
export function laengeVon(satz: Satz, groesse: number, breite: Verlauf, staerke: Verlauf): number {
  let summe = 0;
  satz.zeichen.forEach((zeichen, i) => {
    summe += mischeLaufweite(zeichen, breite(i), staerke(i)) + kerning(satz, i, breite, staerke);
  });
  return (summe * groesse) / GEVIERT;
}
