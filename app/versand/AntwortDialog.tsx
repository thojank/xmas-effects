'use client';

import { useEffect, useId, useRef } from 'react';
import { zeitenVon, type Zeile } from './zeilen';

export default function AntwortDialog({ zeile, onSchliessen }: { zeile: Zeile | null; onSchliessen: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titel = useId();
  const aussenGedrueckt = useRef(false);
  const offen = zeile !== null;

  // `showModal` fängt den Fokus ein und gibt ihn beim Schließen an die Antwort zurück.
  useEffect(() => {
    if (offen) dialog.current?.showModal();
    else dialog.current?.close();
  }, [offen]);

  const zeit = zeile && zeitenVon(zeile).antwort;
  return (
    // Der Dialog selbst hat keinen Innenabstand. Ein Klick, der ihn direkt trifft, liegt also daneben. Auch das
    // Drücken muss daneben beginnen, sonst schlösse das Markieren von Text, das über den Rand hinausgeht.
    <dialog
      ref={dialog}
      className="lesen"
      aria-labelledby={titel}
      onClose={onSchliessen}
      onPointerDown={(ev) => { aussenGedrueckt.current = ev.target === ev.currentTarget; }}
      onClick={(ev) => { if (aussenGedrueckt.current && ev.target === ev.currentTarget) ev.currentTarget.close(); }}
    >
      {zeile && (
        <div className="lesen-blatt">
          <h2 id={titel}>{zeile.e.name}</h2>
          {zeit && <span className="wann">{zeit}</span>}
          <blockquote>{zeile.antwort.text}</blockquote>
          <button type="button" className="taste" onClick={() => dialog.current?.close()}>Schließen</button>
        </div>
      )}
    </dialog>
  );
}
