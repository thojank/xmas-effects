// Register der Stationen und der eine Zeichenweg, den Karte, Vorschau und Musterbogen teilen.
//
// Reihenfolge beim Aufrufer: `ladeUmriss` → `richteLeinwand` → `plakatFeld` → `bauePlakat` (neu bei Station, Größe,
// Name, Stichworten und Schrift) → je Bild `zeichneBild`. Neue Farben brauchen kein neues Plakat.

import { istFreitext, type Freitext } from '@/lib/freitext';
import { ALTERSPLAKATE, UMSPRINGER, type BausteinId, type KartenDaten } from '@/lib/karte';
import { brandung } from './effekte/brandung';
import { countdown } from './effekte/countdown';
import { baueErsatz } from './effekte/ersatz';
import { echo } from './effekte/echo';
import type { Bildwahl, FensterZeichner, Foto } from './effekte/fenster';
import { feuerwerk } from './effekte/feuerwerk';
import { freitext } from './effekte/freitext';
import { funken } from './effekte/funken';
import { goldregen } from './effekte/goldregen';
import { horizont } from './effekte/horizont';
import { kerzen } from './effekte/kerzen';
import { kreis } from './effekte/kreis';
import { kugel } from './effekte/kugel';
import { linien } from './effekte/linien';
import { monate } from './effekte/monate';
import { auftakt, schluss } from './effekte/quergelesen';
import { ringe } from './effekte/ringe';
import type { Schnee } from './effekte/schnee';
import { schwerkraft } from './effekte/schwerkraft';
import { spirale } from './effekte/spirale';
import { sterne } from './effekte/sterne';
import { textbaum } from './effekte/textbaum';
import { jahr, jahrFein, jahrGegensatz } from './effekte/umspringer';
import { nurZeichenbares, zweistellig, type Augenblick, type Ctx, type Effekt, type Vorgabe, type Zeichner } from './effekte/vertrag';
import { zaehlwerk } from './effekte/zaehlwerk';
import { zahlen } from './effekte/zahlen';
import { zusammenfinden } from './effekte/zusammenfinden';
import { zwischen } from './effekte/zwischen';
import type { Fensterkern } from './fensterplatz';
import type { Feld, Umriss } from './umriss';

export { ladeErsatzschrift } from './effekte/ersatz';
export { baueSchnee, type Schnee } from './effekte/schnee';
export type { Augenblick, Zeiger } from './effekte/vertrag';

/** Rand links, rechts und oben in px. */
export const RAND = 20;
/** Abstand zwischen Plakat und Fuß in px. */
const ABSTAND_FUSS = 18;
const SCHRITT = 1 / 60;

// Achtung, Verwechslungsgefahr: Gespeicherte Karten verweisen auf die IDs aus Runde 1, Dateien und Anzeigenamen sind
// neu. `kugel` war die Schneekugel und ist heute die Schwerkraft. Die heutige Kugel hat die ID `worte`.
// Der Typ verlangt jede ID aus BAUSTEINE, ein neuer Baustein ohne Effekt fällt also beim Bauen auf. Nur `fenster` fehlt
// mit Absicht: Stünde es hier, lüde jede Karte seinen Code, auch ohne Bild. Es kommt über `fensterplatz.ts`.
const REGISTER: Readonly<Record<'auftakt' | 'schluss' | Exclude<BausteinId, 'fenster'>, Effekt>> = {
  auftakt,
  schluss,
  kugel: schwerkraft,
  worte: kugel,
  kranz: kreis,
  baum: textbaum,
  echo,
  finden: zusammenfinden,
  zahlen,
  text1: freitext,
  text2: freitext,
  text3: freitext,
  jahr,
  'jahr-fein': jahrFein,
  'jahr-gegensatz': jahrGegensatz,
  sterne,
  zwischen,
  monate,
  goldregen,
  funken,
  feuerwerk,
  countdown,
  kerzen,
  ringe,
  spirale,
  linien,
  // Der Effekt lädt mit jeder Karte, nur seine Umrisse kommen bei Bedarf, siehe `ziffernplatz.ts`.
  zaehlwerk,
  horizont,
  brandung,
};

/** Alle Stationen mit Plakat außer „Fenster“, siehe `effektZu`. `anschreiben` hat keines. */
export const EFFEKTE: Readonly<Record<string, Effekt>> = REGISTER;

/** So viel seiner Höhe behält das Schlussplakat mindestens, wenn es dem Rückkanal Platz macht. */
export const KLEINSTES_PLAKAT = 0.5;

/** Feld des Plakats über einem Fuß der gemessenen Höhe `fuss`. Nie leer, damit kein Effekt durch null teilt. */
export function plakatFeld(W: number, H: number, fuss: number): Feld {
  return { x: RAND, y: RAND, w: Math.max(1, W - 2 * RAND), h: Math.max(1, H - fuss - RAND - ABSTAND_FUSS) };
}

/**
 * Stellt Puffer und Transformation ein, danach gelten logische Pixel. `massstab` ist angezeigte durch logische
 * Breite, für die Karte 1. Nur bei neuer Größe aufrufen, eine neue Puffergröße leert die Leinwand.
 */
export function richteLeinwand(cv: HTMLCanvasElement, W: number, H: number, massstab = 1): Ctx | null {
  const dichte = Math.min(window.devicePixelRatio || 1, 2) * massstab;
  const breite = Math.round(W * dichte);
  const hoehe = Math.round(H * dichte);
  if (cv.width !== breite) cv.width = breite;
  if (cv.height !== hoehe) cv.height = hoehe;
  const ctx = cv.getContext('2d');
  ctx?.setTransform(dichte, 0, 0, dichte, 0, 0);
  return ctx;
}

/** Nur „Fenster“ kennt `zeige`, siehe „Spätes Bild“ in `vertrag.ts`. */
type Plakatzeichner = Zeichner & Partial<Pick<FensterZeichner, 'zeige'>>;
export type Plakat = { feld: Feld } & Omit<Effekt, 'baue'> & Plakatzeichner;

/**
 * Ausweichen für ein Schlussplakat, das es nicht selbst kann, etwa das Ersatzplakat: Es wird als Ganzes kleiner,
 * von der oberen linken Ecke des Feldes aus.
 */
function weicheImGanzen(z: Zeichner, feld: Feld): Zeichner {
  let [von, nach, anteil] = [feld.h, feld.h, 1];
  const hoehe = () => von + (nach - von) * anteil;
  return {
    ...z,
    weiche: (ziel, weg) => {
      if (ziel !== nach) [von, nach] = [hoehe(), ziel];
      anteil = weg;
    },
    zeichne: (ctx, a) => {
      const k = hoehe() / feld.h;
      if (k >= 1) {
        z.zeichne(ctx, a);
        return;
      }
      ctx.save();
      ctx.translate(feld.x, feld.y);
      ctx.scale(k, k);
      ctx.translate(-feld.x, -feld.y);
      z.zeichne(ctx, a);
      ctx.restore();
    },
  };
}

/** Alles, was die Plakate einer Karte an Text zeigen können. Welche Stationen `auftakt` statt `name` zeigen, steht in `MIT_AUFTAKT`. */
export type Plakattexte = Omit<Vorgabe, 'feld' | 'umriss' | 'zeilen' | 'fremdziffern'> & { auftakt: string; freitext: Freitext };
/** `fremdziffern` zählt nur an der Station „Zählwerk“. Fehlen sie dort, entsteht das Ersatzplakat. */
export type PlakatVorgabe = Plakattexte & Pick<Vorgabe, 'fremdziffern'> & { feld: Feld; umriss: Umriss | null };
/** Was nur „Fenster“ braucht. Ohne `kern` oder `foto` stehen die Buchstaben voll. */
export type Fenstervorgabe = { kern: Fensterkern | null; wahl: Bildwahl; foto: Foto | null };

export function plakattexte({ name, auftakt, worte, absender, sprache, grusswort, ersatzworte, zahlen: ziffern, freitext: seiten, jahr: begruesst, monate: monatsnamen, alter }: KartenDaten): Plakattexte {
  return {
    // Vom Mac kopierte Namen tragen Akzente oft als eigenes Zeichen.
    name: name.normalize('NFC'), auftakt: auftakt.normalize('NFC'),
    worte, absender: absender.gross, sprache, grusswort, ersatzworte, zahlen: ziffern, freitext: seiten,
    ...(begruesst !== undefined && { jahr: begruesst }),
    ...(monatsnamen && { monate: monatsnamen }),
    ...(alter && { alter }),
  };
}

/** Die Texte, deren Zeichen `ladeUmriss` kennen muss. Fehlt eines im Grundsatz, lädt es den erweiterten Satz nach. */
export function texteZumLaden({ name, auftakt, absender, worte, grusswort, zahlen: ziffern, freitext: seiten, jahr: begruesst, monate: monatsnamen = [], alter }: Plakattexte): string[] {
  // Beim Wechsel ist auch das Jahr davor zu sehen.
  const jahre = begruesst === undefined ? [] : [String(begruesst - 1), String(begruesst)];
  // Auf dem Weg von eins bis zum Alter und durch alle Jahre kann jede Ziffer vorkommen.
  const alleZiffern = alter ? ['0123456789'] : [];
  return [name, auftakt, absender, ...worte, grusswort.ganz, ...ziffern, ...Object.values(seiten).flat(), ...jahre, ...monatsnamen, ...alleZiffern];
}

/** Stationen, in denen dasselbe steht wie groß im Auftakt, beim Urlaub also der Ort oder die Region. */
const MIT_AUFTAKT: readonly string[] = ['auftakt', 'fenster', 'horizont', 'brandung'] satisfies ('auftakt' | BausteinId)[];
const zeigtAuftakt = (station: string) => MIT_AUFTAKT.includes(station);

/** Der Text, ohne den eine Station nichts zu zeigen hat. */
function haupttext(station: string, v: Plakattexte): string {
  if (station === 'schluss') return v.absender;
  if (zeigtAuftakt(station)) return v.auftakt;
  if (istFreitext(station)) return v.freitext[station]?.join(' ') ?? '';
  // Plakate ohne Namen. Sie erscheinen auch dann, wenn die Schrift vom Namen kein Zeichen kennt.
  if (UMSPRINGER.includes(station)) return String(v.jahr ?? '');
  if (station === 'zwischen') return v.jahr === undefined ? '' : [v.jahr - 1, v.jahr].map(zweistellig).join(' ');
  if (station === 'monate') return v.monate?.[0] ?? '';
  if (ALTERSPLAKATE.includes(station)) return String(v.alter?.alter ?? '');
  if (station === 'sterne') return v.grusswort.zeilen.join(' ');
  return station === 'zahlen' ? v.zahlen[0] ?? '' : v.name;
}

/** Der Effekt einer Station. Ohne seinen Zeichenkern leiht sich „Fenster“ den Auftakt, der ist immer schon geladen. */
function effektZu(station: string, fenster: Fenstervorgabe | null): Effekt | null {
  if (station !== 'fenster') return Object.hasOwn(EFFEKTE, station) ? EFFEKTE[station] : null;
  if (!fenster?.kern) return auftakt;
  const { kern: { FENSTER, baueFenster }, wahl, foto } = fenster;
  return {
    ...FENSTER,
    baue: (v) => {
      const zeichner = baueFenster(v, wahl);
      if (foto) zeichner.zeige(foto, true);
      return zeichner;
    },
  };
}

/**
 * Baut das Plakat einer Station, `null` für `anschreiben` und Unbekanntes. Ohne Umrisse, oder wenn die Schrift kein
 * Zeichen des Textes kennt, entsteht das Ersatzplakat, ebenso beim Zählwerk ohne seine Ziffern. Es bleibt leer, bis seine
 * Schrift da ist, siehe `ladeErsatzschrift`.
 * `fenster` zählt nur an der Station „Fenster“.
 */
export function bauePlakat(station: string, v: PlakatVorgabe, fenster: Fenstervorgabe | null = null): Plakat | null {
  const effekt = effektZu(station, fenster);
  if (!effekt) return null;
  const { baue, ...zeiten } = effekt;
  const { feld, umriss, auftakt: gross, freitext: seiten, ...texte } = v;
  const text = haupttext(station, v);
  const sichtbar = umriss ? nurZeichenbares(umriss, text) : '';
  if (!umriss || !sichtbar || (station === 'zaehlwerk' && !v.fremdziffern)) {
    const ersatz = baueErsatz(text, feld);
    return { feld, ...zeiten, ...(station === 'schluss' ? weicheImGanzen(ersatz, feld) : ersatz) };
  }
  const zeichenbar = (teile: readonly string[]) => teile.map((teil) => nurZeichenbares(umriss, teil)).filter(Boolean);
  const zeichner: Plakatzeichner = baue({
    ...texte,
    feld,
    umriss,
    name: nurZeichenbares(umriss, zeigtAuftakt(station) ? gross : v.name),
    absender: nurZeichenbares(umriss, v.absender),
    worte: zeichenbar(v.worte),
    zahlen: zeichenbar(v.zahlen),
    zeilen: istFreitext(station) ? zeichenbar(seiten[station] ?? []) : [],
  });
  return { feld, ...zeiten, ...(station === 'schluss' && !zeichner.weiche ? weicheImGanzen(zeichner, feld) : zeichner) };
}

/** Ein Schritt Physik. Ein Stoß wirkt genau einmal, auch wenn der Effekt keine Physik hat. */
function rechneWeiter(p: Plakat, a: Augenblick): void {
  p.rechne?.(a);
  a.stoss.x = 0;
  a.stoss.y = 0;
}

/** Rechnet ein frisch gebautes Plakat in festen Schritten von t = 0 bis `bis`. Ohne Physik geschieht nichts. */
export function spuleVor(p: Plakat, a: Augenblick, bis: number): void {
  if (!p.rechne) return;
  const schritte = Math.round(bis / SCHRITT);
  for (let i = 1; i <= schritte; i++) rechneWeiter(p, { ...a, t: i * SCHRITT, dt: SCHRITT });
}

/**
 * Zeichnet ein ganzes Bild: Grund, Schnee, Plakat. `a.ruhig` heißt reduzierte Bewegung, dann gilt `standbild` statt
 * `a.t`, und Schnee steht. Ein festes Bild zu einem anderen Zeitpunkt braucht `ruhig: false` und `dt: 0`.
 */
export function zeichneBild(ctx: Ctx, b: {
  W: number; H: number; plakat: Plakat | null; schnee: Schnee | null; schneeZeit: number; a: Augenblick;
}): void {
  const { W, H, plakat, a } = b;
  ctx.fillStyle = a.farben.grund;
  ctx.fillRect(0, 0, W, H);
  b.schnee?.zeichne(ctx, { ...a, t: b.schneeZeit });
  if (!plakat) return;
  const jetzt = a.ruhig ? { ...a, t: plakat.standbild } : a;
  if (a.dt > 0) rechneWeiter(plakat, jetzt);
  ctx.save();
  // Nur der Fuß bleibt frei. Oben, links und rechts darf ein Plakat bis an den Bildrand reichen.
  ctx.beginPath();
  ctx.rect(0, 0, W, plakat.feld.y + plakat.feld.h);
  ctx.clip();
  plakat.zeichne(ctx, jetzt);
  ctx.restore();
}
