'use client';

import { useEffect, useId, useRef } from 'react';
import Link from 'next/link';
import { NUR_ALTE_TABELLE } from './angaben';
import { nurKarten, type Bildstelle } from './nutzung';

function ueberschrift(stellen: readonly Bildstelle[] | null): string {
  if (!stellen) return 'Welche Karten das Bild nutzen, war beim Laden nicht zu lesen. Vor dem Löschen prüft es der Server noch einmal.';
  if (!stellen.length) return 'Das Bild steht auf keiner Karte und in keiner Grundgestaltung.';
  if (nurKarten(stellen)) return stellen.length === 1 ? 'Das Bild steht auf der Karte von:' : `Das Bild steht auf ${stellen.length} Karten:`;
  return stellen.length === 1 ? 'Das Bild steht in der Grundgestaltung von:' : `Das Bild steht an ${stellen.length} Stellen:`;
}

/** Fragt nach, bevor ein Bild verschwindet. Im alten Datenmodell nur, wenn es jemand nutzt. Steht nur da, solange gefragt wird. */
export default function Loeschfrage({ name, stellen, neuesModell, onLoeschen, onSchliessen }: {
  name: string;
  /** `null` heißt: Die Tabelle war nicht zu lesen. */
  stellen: readonly Bildstelle[] | null;
  neuesModell: boolean;
  onLoeschen: () => void;
  onSchliessen: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const genutzt = stellen !== null && stellen.length > 0;

  // `showModal` fängt den Fokus ein. `close` gibt ihn an den Knopf zurück, deshalb nie einfach abbauen.
  useEffect(() => { dialog.current?.showModal(); }, []);

  return (
    <dialog ref={dialog} className="lesen" aria-labelledby={`${id}-titel`} aria-describedby={`${id}-text`} onClose={onSchliessen}>
      <div className="lesen-blatt">
        <h2 id={`${id}-titel`}>„{name}“ löschen?</h2>
        <div id={`${id}-text`} className="loeschfrage-text">
          <p>{ueberschrift(stellen)}</p>
          {genutzt && (
            <ul>
              {stellen.map(({ schluessel, art, name: wo, pfad }) => (
                <li key={schluessel}><Link href={pfad} prefetch={false}>{wo}</Link>{art === 'aussendung' && stellen.length > 1 && ' (Grundgestaltung)'}</li>
              ))}
            </ul>
          )}
          <p>{genutzt && 'Dort stehen dann volle Buchstaben ohne Bild. '}Das Bild lässt sich nicht zurückholen.</p>
          {neuesModell && <p>{NUR_ALTE_TABELLE}</p>}
        </div>
        <div className="tasten">
          <button type="button" className="taste" onClick={() => dialog.current?.close()}>Behalten</button>
          <button type="button" className="taste haupt" onClick={() => { dialog.current?.close(); onLoeschen(); }}>{genutzt ? 'Trotzdem löschen' : 'Löschen'}</button>
        </div>
      </div>
    </dialog>
  );
}
