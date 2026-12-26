'use client';

import { useId } from 'react';
import type { CSSProperties } from 'react';
// Je Schrift die Paketdatei mit allen Achsen, die das Plakat nutzt. Nur hier geladen, die Karte braucht sie nicht.
import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/anybody/wdth.css';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/schibsted-grotesk/wght.css';
// Dieses Paket gibt seine CSS-Dateien nur ohne Endung frei.
import '@fontsource-variable/big-shoulders-display/wght';
import '@fontsource-variable/unbounded/wght.css';
import '@fontsource-variable/fraunces/standard.css';
import '@fontsource-variable/playfair/standard.css';
import '@fontsource-variable/newsreader/opsz.css';
import '@fontsource-variable/cinzel/wght.css';
import '@fontsource-variable/roboto-slab/wght.css';
import '@fontsource-variable/hepta-slab/wght.css';
import '@fontsource-variable/pixelify-sans/wght.css';
import { SCHRIFTEN, type Schrift } from '@/lib/schriften';

const PROBE = 'Äpfel, Öl, Übermut, Straße, Zoë & René 24.12.';

/** Schriftgröße des Musters in Prozent der Listenbreite. Schmale Schriften vertragen mehr, breite weniger. */
const GROESSEN: Record<string, number> = { anybody: 9, 'big-shoulders-display': 12, unbounded: 7.6, cinzel: 8.6, 'hepta-slab': 8.4 };
const GROESSE = 9.3;
/** Bis zu dieser Länge gilt die volle Größe („Familie Müller“), längere Namen werden kleiner. */
const VOLLE_LAENGE = 14;

function musterStil({ id, familie, achsen: { breite, staerke } }: Schrift, laenge: number) {
  const spanne = staerke.max - staerke.min;
  return {
    '--familie': `'${familie}'`,
    '--groesse': (GROESSEN[id] ?? GROESSE) * Math.min(1, VOLLE_LAENGE / laenge),
    '--breite-schmal': breite?.min ?? 100,
    '--breite-mitte': breite ? (breite.min + breite.max) / 2 : 100,
    '--breite-weit': breite?.max ?? 100,
    '--staerke-fett': staerke.max,
    '--staerke-mitte': staerke.min + spanne * 0.86,
    '--staerke-leicht': staerke.min + spanne * 0.1,
    '--staerke-fein': staerke.min + spanne * 0.05,
  } as CSSProperties;
}

export default function Schriftwahl({ name, schrift, aendere }: { name: string; schrift: string; aendere: (id: string) => void }) {
  const gruppe = useId();
  const laenge = Math.max(1, Array.from(name).length);
  return (
    <div className="schriftwahl">
      <fieldset>
        <legend>Schrift</legend>
        <p>Eine Schrift für alle Bilder dieser Karte.</p>
        {SCHRIFTEN.map((s) => (
          <label key={s.id} style={musterStil(s, laenge)}>
            <input
              type="radio"
              name={gruppe}
              value={s.id}
              checked={s.id === schrift}
              aria-labelledby={`${gruppe}-${s.id}`}
              aria-describedby={`${gruppe}-${s.id}-text`}
              onChange={() => aendere(s.id)}
            />
            <span className="schriftmuster" aria-hidden="true">{name}</span>
            <span className="schriftinfo">
              <b id={`${gruppe}-${s.id}`}>{s.name}</b>
              <span id={`${gruppe}-${s.id}-text`}><span>{s.text}</span> <span>{s.beweglich}</span></span>
            </span>
            <span className="schriftprobe" aria-hidden="true">{PROBE}</span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}
