'use client';

import { useEffect, useId, useRef } from 'react';
import type { KartenDaten } from '@/lib/karte';
import Kartenbild from './Kartenbild';
import type { Vorlage } from './useVorlage';
import type { Format, Zeitwahl } from './stand';

type Props = {
  id: string;
  name: string;
  karte: KartenDaten;
  vorlage: Vorlage | null;
  t: Zeitwahl;
  ruhig: boolean;
  format: Format;
  /** Nach Knopf oder Escape. */
  geschlossen: () => void;
};

export default function Grossansicht({ id, name, karte, vorlage, t, ruhig, format, geschlossen }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titel = useId();

  useEffect(() => {
    // Beim Abbau verschwindet der Dialog mit seinem Element. `close()` würde hier noch `onClose` auslösen.
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  return (
    <dialog ref={dialog} className="muster-gross" aria-labelledby={titel} onClose={geschlossen}>
      <div className="muster-gross-kopf">
        <h2 id={titel}>{name}</h2>
        <button type="button" className="taste" onClick={() => dialog.current?.close()}>Schließen</button>
      </div>
      <div className="muster-gross-bild">
        <Kartenbild karte={karte} station={id} vorlage={vorlage} t={t} ruhig={ruhig} format={format} aktiv beruehrbar />
      </div>
    </dialog>
  );
}
