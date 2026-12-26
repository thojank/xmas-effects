// Register der Stationen und der eine Zeichenweg, den Karte, Vorschau und Musterbogen teilen.
//
// Reihenfolge beim Aufrufer: `ladeUmriss` → `richteLeinwand` → `plakatFeld` → `bauePlakat` (neu bei Station, Größe,
// Name, Stichworten und Schrift) → je Bild `zeichneBild`. Neue Farben brauchen kein neues Plakat.

import type { BAUSTEINE } from '@/lib/karte';
import { baueErsatz } from './effekte/ersatz';
import { echo } from './effekte/echo';
import { kreis } from './effekte/kreis';
import { kugel } from './effekte/kugel';
import { auftakt, schluss } from './effekte/quergelesen';
import type { Schnee } from './effekte/schnee';
import { schwerkraft } from './effekte/schwerkraft';
import { textbaum } from './effekte/textbaum';
import { nurZeichenbares, type Augenblick, type Ctx, type Effekt, type Vorgabe, type Zeichner } from './effekte/vertrag';
import { zusammenfinden } from './effekte/zusammenfinden';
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
// Der Typ verlangt jede ID aus BAUSTEINE, ein neuer Baustein ohne Effekt fällt also beim Bauen auf.
const REGISTER: Readonly<Record<'auftakt' | 'schluss' | (typeof BAUSTEINE)[number]['id'], Effekt>> = {
  auftakt,
  schluss,
  kugel: schwerkraft,
  worte: kugel,
  kranz: kreis,
  baum: textbaum,
  echo,
  finden: zusammenfinden,
};

/** Alle Stationen mit Plakat. `anschreiben` hat keines. */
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

export type Plakat = { feld: Feld } & Omit<Effekt, 'baue'> & Zeichner;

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
export type PlakatVorgabe = Omit<Vorgabe, 'umriss'> & { umriss: Umriss | null };

/**
 * Baut das Plakat einer Station, `null` für `anschreiben` und Unbekanntes. Ohne Umrisse, oder wenn die Schrift kein
 * Zeichen des Textes kennt, entsteht das Ersatzplakat. Es bleibt leer, bis seine Schrift da ist, siehe `ladeErsatzschrift`.
 */
export function bauePlakat(station: string, v: PlakatVorgabe): Plakat | null {
  if (!Object.hasOwn(EFFEKTE, station)) return null;
  const { baue, ...zeiten } = EFFEKTE[station];
  const { feld, umriss } = v;
  const name = umriss ? nurZeichenbares(umriss, v.name) : '';
  const absender = umriss ? nurZeichenbares(umriss, v.absender) : '';
  if (!umriss || !(station === 'schluss' ? absender : name)) {
    const ersatz = baueErsatz(station === 'schluss' ? v.absender : v.name, feld);
    return { feld, ...zeiten, ...(station === 'schluss' ? weicheImGanzen(ersatz, feld) : ersatz) };
  }
  const worte = v.worte.map((wort) => nurZeichenbares(umriss, wort)).filter(Boolean);
  const zeichner = baue({ feld, umriss, name, worte, absender, sprache: v.sprache });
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
