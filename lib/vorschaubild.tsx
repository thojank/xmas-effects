// Vorschaubild für Messenger: das erste Plakat der Karte, in ihren Farben und ihrer Schrift.
// `next/og` liest keine variablen WOFF2-Schriften. Der Name kommt deshalb als SVG-Pfad aus denselben Umrissdaten,
// mit denen die Karte zeichnet, und läuft durch denselben Effekt wie der Auftakt.

import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { auftakt } from '@/components/effekte/quergelesen';
import { nurZeichenbares, type Ctx } from '@/components/effekte/vertrag';
import { ladeUmriss, type Feld, type Holer } from '@/components/umriss';
import type { Look } from './karte';
import { absenderTeile } from './text';

export const BILDGROESSE = { width: 1200, height: 630 };
export const BILDTEXT = 'Frohe Weihnachten';

const RAND = 48;
/** Größe der kleinen Zeile in px. WhatsApp zeigt das Bild etwa 300 bis 500 px breit, dann bleiben 10 bis 17 px. */
const KLEIN = 40;
/** Abstand zwischen Plakat und kleiner Zeile. */
const LUFT = 34;
const PLAKAT: Feld = { x: RAND, y: RAND, w: BILDGROESSE.width - 2 * RAND, h: BILDGROESSE.height - 2 * RAND - KLEIN - LUFT };

/** Dateien unter `public`. `next.config.mjs` nennt sie für das Vorschaubild, sonst fehlen sie auf Vercel. */
const ausPublic: Holer = async (adresse) => {
  try {
    return JSON.parse(await readFile(join(process.cwd(), 'public', adresse), 'utf8'));
  } catch {
    return null;
  }
};

const SCHRIFTORDNER = join(process.cwd(), 'node_modules/@fontsource/instrument-serif/files');
// Einmal je Serverprozess gelesen. Nur WOFF: `next/og` kennt kein WOFF2.
const kleinschrift = Promise.all(
  ['latin', 'latin-ext'].map((satz) => readFile(join(SCHRIFTORDNER, `instrument-serif-${satz}-400-normal.woff`))),
);

const runde = (zahl: number) => Math.round(zahl * 10) / 10;

/** Nimmt die Zeichenbefehle eines Effekts auf und gibt sie als SVG-Pfade zurück, je `fill` einen. */
function schreiber() {
  const pfade: { d: string; deckkraft: number }[] = [];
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

/** Der Name als Auftakt im Querformat. `null` heißt: Die Schrift kennt kein Zeichen des Namens. */
async function namensplakat(name: string, look: Look) {
  const umriss = await ladeUmriss(look.schrift, [name], ausPublic);
  const sichtbar = umriss ? nurZeichenbares(umriss, name) : '';
  if (!umriss || !sichtbar) return null;
  const { ctx, pfade } = schreiber();
  const plakat = auftakt.baue({ feld: PLAKAT, umriss, name: sichtbar, worte: [], absender: '' });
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

/** Das Bild für eine Karte. Ohne Umrisse steht der Name in der Kleinschrift, damit nie ein leeres Bild entsteht. */
export async function vorschaubild(name: string, look: Look): Promise<ImageResponse> {
  const { grund, schrift } = look.farben;
  const [pfade, [latin, erweitert]] = await Promise.all([namensplakat(name, look).catch(() => null), kleinschrift]);
  const { width, height } = BILDGROESSE;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: grund, color: schrift }}>
        {pfade ? (
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', left: 0, top: 0 }}>
            {pfade.map((pfad, i) => (
              <path key={i} d={pfad.d} fill={schrift} fillOpacity={pfad.deckkraft} />
            ))}
          </svg>
        ) : (
          <div style={{ position: 'absolute', left: RAND, top: RAND, width: PLAKAT.w, fontSize: 200, lineHeight: 1 }}>{name}</div>
        )}
        <div style={{ position: 'absolute', left: RAND, bottom: RAND - 8, fontSize: KLEIN, lineHeight: 1.2 }}>
          {`${BILDTEXT} · ${absenderTeile().gross}`}
        </div>
      </div>
    ),
    {
      ...BILDGROESSE,
      fonts: [
        { name: 'Instrument Serif', data: latin, weight: 400, style: 'normal' },
        { name: 'Instrument Serif', data: erweitert, weight: 400, style: 'normal' },
      ],
    },
  );
}
