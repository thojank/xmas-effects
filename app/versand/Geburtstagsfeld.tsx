'use client';

import { useId } from 'react';
import { GEBURTSTAG_LAENGE, geburtstagsfehler, ordneGeburtstag } from '@/lib/geburtstag';
import type { Tag } from '@/lib/zahlform';

/** Der Geburtstag zum Tippen. Ein Datumsfeld des Browsers taugt nicht: Es verlangt immer ein Jahr. */
export default function Geburtstagsfeld({ wert, heute, noetig = false, aendere }: {
  wert: string;
  heute: Required<Tag>;
  /** Ohne Geburtstag lässt sich die Karte nicht speichern. */
  noetig?: boolean;
  aendere: (wert: string) => void;
}) {
  const id = useId();
  const fehler = geburtstagsfehler(wert, heute);
  return (
    <label>Geburtstag
      <input
        className="feld"
        required={noetig}
        aria-invalid={fehler !== '' || (noetig && !wert.trim())}
        aria-describedby={id}
        maxLength={GEBURTSTAG_LAENGE}
        autoComplete="off"
        placeholder={noetig ? '28.12. oder 28.12.1970' : 'freiwillig, 28.12. oder 28.12.1970'}
        value={wert}
        onChange={(ev) => aendere(ev.target.value)}
        // Beim Verlassen steht da, was gespeichert wird.
        onBlur={() => { if (ordneGeburtstag(wert) !== wert) aendere(ordneGeburtstag(wert)); }}
      />
      <small id={id}>{fehler || (noetig ? 'Das Jahr darf fehlen.' : 'Erscheint nicht auf dieser Karte.')}</small>
    </label>
  );
}
