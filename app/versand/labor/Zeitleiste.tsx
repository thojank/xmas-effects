'use client';

import type { ReactNode } from 'react';
import { FORMATE, formatName, type Stand } from '../muster/stand';

/** Ruhepunkt, festes Bild und Format für alle Kacheln einer Laborseite. */
export default function Zeitleiste({ bogen, ruhig, aendere, children }: {
  bogen: Stand;
  ruhig: boolean;
  aendere: (teil: Partial<Stand>) => void;
  children?: ReactNode;
}) {
  const { t, format } = bogen;
  return (
    <div className="muster-zeit">
      {ruhig && t === null
        ? <p>Dein Gerät wünscht weniger Bewegung. Alle Kacheln zeigen ihr Standbild.</p>
        : (
          <button type="button" className="taste" onClick={() => aendere({ t: t === null ? 'ruhe' : null })}>
            {t === null ? 'Ruhepunkt' : 'Bewegung starten'}
          </button>
        )}
      {typeof t === 'number' && <p>Festes Bild bei t = {String(t).replace('.', ',')}</p>}
      <div className="chips" role="group" aria-label="Größe der Karte in Pixeln">
        {FORMATE.map((wahl) => (
          <button key={wahl.name} type="button" className="chip" aria-pressed={formatName(wahl) === formatName(format)} onClick={() => aendere({ format: { b: wahl.b, h: wahl.h } })}>{wahl.name}</button>
        ))}
      </div>
      {children}
    </div>
  );
}
