'use client';

import { useId } from 'react';
import { GEBURTSTAG_LAENGE, geburtstagsfehler, ordneGeburtstag } from '@/lib/geburtstag';
import type { Tag } from '@/lib/zahlform';

/** Der Geburtstag zum Tippen. Ein Datumsfeld des Browsers taugt nicht: Es verlangt immer ein Jahr. */
export default function Geburtstagsfeld({ wert, heute, noetig = false, name, hinweis, aendere }: {
  wert: string;
  heute: Required<Tag>;
  /** Ohne Geburtstag lässt sich die Karte nicht speichern. */
  noetig?: boolean;
  /** Unter diesem Namen steht das Feld in einem Formular. */
  name?: string;
  /** Steht unter dem Feld, solange nichts falsch ist. Ohne Angabe gilt der Satz für „Karte gestalten“. */
  hinweis?: string;
  aendere: (wert: string) => void;
}) {
  const id = useId();
  const fehler = geburtstagsfehler(wert, heute);
  return (
    <label>Geburtstag
      <input
        className="feld"
        name={name}
        required={noetig}
        aria-invalid={fehler !== '' || (noetig && !wert.trim())}
        aria-describedby={id}
        maxLength={GEBURTSTAG_LAENGE}
        autoComplete="off"
        // Mit eigenem Hinweis sagt der schon, ob es freiwillig ist. Beides zusammen ist für die schmalen Felder dort zu lang.
        placeholder={noetig || hinweis ? '28.12. oder 28.12.1970' : 'freiwillig, 28.12. oder 28.12.1970'}
        value={wert}
        onChange={(ev) => aendere(ev.target.value)}
        // Beim Verlassen steht da, was gespeichert wird.
        onBlur={() => { if (ordneGeburtstag(wert) !== wert) aendere(ordneGeburtstag(wert)); }}
      />
      <small id={id}>{fehler || (hinweis ?? (noetig ? 'Das Jahr darf fehlen.' : 'Erscheint nicht auf dieser Karte.'))}</small>
    </label>
  );
}
