// Der Name als Plakat des Auftakts, in SVG-Pfaden. Gemeinsamer Zeichenweg der Linkvorschau (`lib/vorschaubild.tsx`)
// und der Miniaturen (`lib/miniatur.ts`). Er kommt aus denselben Umrissdaten, mit denen die Karte zeichnet, und läuft
// durch denselben Effekt.
// Eigene Datei, damit die Miniaturen weder `next/og` noch die Kleinschrift der Linkvorschau mitladen.

import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { auftakt } from '@/components/effekte/quergelesen';
import { nurZeichenbares, type Ctx } from '@/components/effekte/vertrag';
import { ladeUmriss, type Feld, type Holer } from '@/components/umriss';
import type { Grusswort } from './anlass';
import type { Look } from './karte';
import type { Sprache } from './sprache';

export type Pfad = { d: string; deckkraft: number };

/** Dateien unter `public`. `next.config.mjs` nennt sie für jede Route, die zeichnet, sonst fehlen sie auf Vercel. */
const ausPublic: Holer = async (adresse) => {
  try {
    return JSON.parse(await readFile(join(process.cwd(), 'public', adresse), 'utf8'));
  } catch {
    // `null` heißt für `ladeUmriss`: nicht da. Der Aufrufer zeigt dann den Namen in einer Ersatzschrift.
    return null;
  }
};

/**
 * Nimmt die Zeichenbefehle eines Effekts auf und gibt sie als SVG-Pfade zurück, je `fill` einen.
 * `stellen` sind die Nachkommastellen der Koordinaten.
 */
function schreiber(stellen: number) {
  const zehner = 10 ** stellen;
  const runde = (zahl: number) => Math.round(zahl * zehner) / zehner;
  const pfade: Pfad[] = [];
  let d = '';
  const ctx = {
    fillStyle: '',
    globalAlpha: 1,
    beginPath: () => { d = ''; },
    moveTo: (x: number, y: number) => { d += `M${runde(x)} ${runde(y)}`; },
    lineTo: (x: number, y: number) => { d += `L${runde(x)} ${runde(y)}`; },
    quadraticCurveTo: (ax: number, ay: number, x: number, y: number) => { d += `Q${runde(ax)} ${runde(ay)} ${runde(x)} ${runde(y)}`; },
    bezierCurveTo: (ax: number, ay: number, bx: number, by: number, x: number, y: number) => {
      d += `C${runde(ax)} ${runde(ay)} ${runde(bx)} ${runde(by)} ${runde(x)} ${runde(y)}`;
    },
    closePath: () => { d += 'Z'; },
    fill: () => { if (d) pfade.push({ d, deckkraft: ctx.globalAlpha }); },
  };
  return { ctx: ctx as unknown as Ctx, pfade };
}

/** Der Auftakt setzt nur den Namen. */
const OHNE_GRUSS: Grusswort = { ganz: '', zeilen: [], jahr: '' };

/**
 * Der Name als Auftakt im Standbild, eingepasst in `feld`. `null` heißt: Die Schrift kennt kein Zeichen des Namens.
 * Der Auftakt setzt den Namen, wie er geschrieben ist. Die Sprache reist nur mit, weil jeder Effekt sie bekommt.
 */
export async function namensplakat(name: string, look: Look, a: { feld: Feld; stellen: number; sprache: Sprache }): Promise<Pfad[] | null> {
  const umriss = await ladeUmriss(look.schrift, [name], ausPublic);
  const sichtbar = umriss ? nurZeichenbares(umriss, name) : '';
  if (!umriss || !sichtbar) return null;
  const { ctx, pfade } = schreiber(a.stellen);
  const plakat = auftakt.baue({ feld: a.feld, umriss, name: sichtbar, worte: [], absender: '', sprache: a.sprache, grusswort: OHNE_GRUSS, ersatzworte: [], zahlen: [], zeilen: [] });
  plakat.zeichne(ctx, {
    t: auftakt.standbild,
    dt: 0,
    ruhig: true,
    unruhe: 0,
    farben: look.farben,
    zeiger: { x: 0, y: 0, vx: 0, vy: 0, aktiv: false },
    stoss: { x: 0, y: 0 },
  });
  return pfade;
}
