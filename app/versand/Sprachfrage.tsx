'use client';

import { useEffect, useId, useRef } from 'react';
import { sprachName, type Sprache } from '@/lib/sprache';
import type { Zustand } from '@/lib/typen';

/** Ob den Link schon jemand haben kann. Dann fragt die Seite nach, bevor er die Sprache wechselt. */
export const istDraussen = (zustand: Zustand) => zustand !== 'neu' && zustand !== 'kopiert';

export type Sprachfrage = {
  name: string;
  zustand: Zustand;
  sprache: Sprache;
  /** Der Wechsel gilt sofort. Sonst zeigt ihn der Link erst nach „Speichern“ in der Gestaltung. */
  sofort: boolean;
  ja: () => void;
};

/** Fragt nach, bevor eine Karte die Sprache wechselt, die schon verschickt oder geöffnet ist. Steht nur da, solange gefragt wird. */
export default function Sprachdialog({ frage: { name, zustand, sprache, sofort, ja }, onSchliessen }: { frage: Sprachfrage; onSchliessen: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  // `showModal` fängt den Fokus ein. `close` gibt ihn an das Auswahlfeld zurück, deshalb nie einfach abbauen.
  useEffect(() => { dialog.current?.showModal(); }, []);

  return (
    <dialog ref={dialog} className="lesen" aria-labelledby={`${id}-titel`} aria-describedby={`${id}-text`} onClose={onSchliessen}>
      <div className="lesen-blatt">
        <h2 id={`${id}-titel`}>„{name}“ auf {sprachName(sprache)} umstellen?</h2>
        <div id={`${id}-text`} className="loeschfrage-text">
          <p>
            Die Karte ist schon {zustand === 'verschickt' ? 'verschickt' : 'geöffnet'}.{' '}
            {sofort ? 'Der Link zeigt danach die neue Sprache.' : 'Der Link zeigt nach dem „Speichern“ in der Gestaltung die neue Sprache.'}
          </p>
        </div>
        <div className="tasten">
          <button type="button" className="taste" onClick={() => dialog.current?.close()}>Abbrechen</button>
          <button type="button" className="taste haupt" onClick={() => { dialog.current?.close(); ja(); }}>Auf {sprachName(sprache)} umstellen</button>
        </div>
      </div>
    </dialog>
  );
}
