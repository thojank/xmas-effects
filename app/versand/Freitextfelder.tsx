'use client';

import type { KeyboardEvent, ReactNode } from 'react';
import { FREITEXT_GRENZEN, FREITEXT_IDS, leseZeilen, type Freitext, type FreitextId } from '@/lib/freitext';

/**
 * Bis zu drei freie Seiten mit je vier Zeilen. Jede Zeile ist ein eigenes Feld: So steht der Umbruch fest, und kein
 * Einfügen schiebt Text in eine andere Zeile. Die nächste Seite erscheint, sobald in der vorigen etwas steht.
 */
export default function Freitextfelder({ freitext, aendere, dazu }: {
  /** Wie getippt, auch mit leeren Zeilen. */
  freitext: Freitext;
  aendere: (freitext: Freitext) => void;
  /** Was unter den Zeilen einer Seite steht, etwa ihr Schalter. */
  dazu?: (id: FreitextId, leer: boolean) => ReactNode;
}) {
  const leer = (id: FreitextId) => leseZeilen(freitext[id]).length === 0;
  const zeilen = Array.from({ length: FREITEXT_GRENZEN.zeilen }, (_, i) => i);
  const sichtbar = FREITEXT_IDS.filter((id, i) => i === 0 || !leer(id) || !leer(FREITEXT_IDS[i - 1]));

  const schreibe = (id: FreitextId, stelle: number, text: string) =>
    aendere({ ...freitext, [id]: zeilen.map((i) => (i === stelle ? text : freitext[id]?.[i] ?? '')) });

  /** Enter führt zur nächsten Zeile, wie in einem mehrzeiligen Feld. */
  const taste = (ev: KeyboardEvent<HTMLInputElement>) => {
    if (ev.key !== 'Enter' || ev.nativeEvent.isComposing) return;
    ev.preventDefault();
    const naechstes = ev.currentTarget.nextElementSibling;
    if (naechstes instanceof HTMLInputElement) naechstes.focus();
  };

  return (
    <div className="freitexte">
      {sichtbar.map((id) => {
        const nummer = FREITEXT_IDS.indexOf(id) + 1;
        return (
          <div key={id} role="group" aria-label={`Freie Seite ${nummer}`} className="freitext">
            <strong aria-hidden="true">Freie Seite {nummer}</strong>
            {zeilen.map((i) => (
              <input
                key={i}
                className="feld"
                data-text={i === 0 ? id : undefined}
                aria-label={`Zeile ${i + 1}`}
                placeholder={i === 0 ? 'Zeile 1' : undefined}
                maxLength={FREITEXT_GRENZEN.zeichen}
                autoComplete="off"
                value={freitext[id]?.[i] ?? ''}
                onChange={(ev) => schreibe(id, i, ev.target.value)}
                onKeyDown={taste}
              />
            ))}
            {dazu?.(id, leer(id))}
          </div>
        );
      })}
    </div>
  );
}
