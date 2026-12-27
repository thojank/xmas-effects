'use client';

import { useEffect, useId, useRef } from 'react';
import Link from 'next/link';
import { nurKarten, type Bildstelle } from './nutzung';

function ueberschrift(stellen: readonly Bildstelle[]): string {
  if (nurKarten(stellen)) return stellen.length === 1 ? 'Das Bild steht auf der Karte von:' : `Das Bild steht auf ${stellen.length} Karten:`;
  return stellen.length === 1 ? 'Das Bild steht in der Grundgestaltung von:' : `Das Bild steht an ${stellen.length} Stellen:`;
}

/** Fragt nach, bevor ein Bild verschwindet, das jemand nutzt. Steht nur da, solange gefragt wird. */
export default function Loeschfrage({ name, stellen, onLoeschen, onSchliessen }: {
  name: string;
  stellen: readonly Bildstelle[];
  onLoeschen: () => void;
  onSchliessen: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  // `showModal` fängt den Fokus ein. `close` gibt ihn an den Knopf zurück, deshalb nie einfach abbauen.
  useEffect(() => { dialog.current?.showModal(); }, []);

  return (
    <dialog ref={dialog} className="lesen" aria-labelledby={`${id}-titel`} aria-describedby={`${id}-text`} onClose={onSchliessen}>
      <div className="lesen-blatt">
        <h2 id={`${id}-titel`}>„{name}“ löschen?</h2>
        <div id={`${id}-text`} className="loeschfrage-text">
          <p>{ueberschrift(stellen)}</p>
          <ul>
            {stellen.map(({ schluessel, art, name: wo, pfad }) => (
              <li key={schluessel}><Link href={pfad} prefetch={false}>{wo}</Link>{art === 'aussendung' && stellen.length > 1 && ' (Grundgestaltung)'}</li>
            ))}
          </ul>
          <p>Dort stehen dann volle Buchstaben ohne Bild. Das Bild lässt sich nicht zurückholen.</p>
        </div>
        <div className="tasten">
          <button type="button" className="taste" onClick={() => dialog.current?.close()}>Behalten</button>
          <button type="button" className="taste haupt" onClick={() => { dialog.current?.close(); onLoeschen(); }}>Trotzdem löschen</button>
        </div>
      </div>
    </dialog>
  );
}
