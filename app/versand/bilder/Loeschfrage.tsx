'use client';

import { useEffect, useId, useRef } from 'react';
import Link from 'next/link';
import type { Bildkarte } from './nutzung';

/** Fragt nach, bevor ein Bild verschwindet, das auf Karten steht. Steht nur da, solange gefragt wird. */
export default function Loeschfrage({ name, karten, onLoeschen, onSchliessen }: {
  name: string;
  karten: readonly Bildkarte[];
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
          <p>{karten.length === 1 ? 'Das Bild steht auf der Karte von:' : `Das Bild steht auf ${karten.length} Karten:`}</p>
          <ul>{karten.map((karte) => <li key={karte.id}><Link href={`/versand/${karte.id}`} prefetch={false}>{karte.name}</Link></li>)}</ul>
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
