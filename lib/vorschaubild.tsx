// Vorschaubild für Messenger: das erste Plakat der Karte, in ihren Farben und ihrer Schrift.
// `next/og` liest keine variablen WOFF2-Schriften. Der Name kommt deshalb als SVG-Pfad aus `lib/namensplakat.ts`.

import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import type { Feld } from '@/components/umriss';
import type { Look } from './karte';
import { namensplakat } from './namensplakat';
import { absenderTeile } from './text';

export const BILDGROESSE = { width: 1200, height: 630 };
export const BILDTEXT = 'Frohe Weihnachten';

const RAND = 48;
/** Größe der kleinen Zeile in px. WhatsApp zeigt das Bild etwa 300 bis 500 px breit, dann bleiben 10 bis 17 px. */
const KLEIN = 40;
/** Abstand zwischen Plakat und kleiner Zeile. */
const LUFT = 34;
const PLAKAT: Feld = { x: RAND, y: RAND, w: BILDGROESSE.width - 2 * RAND, h: BILDGROESSE.height - 2 * RAND - KLEIN - LUFT };

const SCHRIFTORDNER = join(process.cwd(), 'node_modules/@fontsource/instrument-serif/files');
// Einmal je Serverprozess gelesen. Nur WOFF: `next/og` kennt kein WOFF2.
const kleinschrift = Promise.all(
  ['latin', 'latin-ext'].map((satz) => readFile(join(SCHRIFTORDNER, `instrument-serif-${satz}-400-normal.woff`))),
);

/** Das Bild für eine Karte. Ohne Umrisse steht der Name in der Kleinschrift, damit nie ein leeres Bild entsteht. */
export async function vorschaubild(name: string, look: Look): Promise<ImageResponse> {
  const { grund, schrift } = look.farben;
  const [pfade, [latin, erweitert]] = await Promise.all([namensplakat(name, look, { feld: PLAKAT, stellen: 1 }).catch(() => null), kleinschrift]);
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
