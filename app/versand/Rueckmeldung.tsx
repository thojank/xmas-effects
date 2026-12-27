'use client';

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import './bausteine.css';

/** So lange steht eine Meldung, in ms. */
const STEHT = 6000;
/** Erst muss der leere Bereich da sein, dann der Text hinein. Sonst lesen ihn manche Vorleser nicht vor. In ms. */
const VORLAUF = 80;

/**
 * Bestätigt unten am Rand, was gerade geschehen ist. Verschwindet von selbst, aber nie unter dem Zeiger oder mit dem Fokus.
 * Ein Fehler bleibt stehen, bis ihn jemand schließt. Folgt eine Meldung auf eine gleichlautende, braucht sie einen neuen `key`.
 */
export default function Rueckmeldung({ text, art, oben = false, rueckgaengig, onZu }: {
  text: string;
  art?: 'fehler';
  /** Am oberen Rand statt am unteren, wenn unten gerade steht, worum es geht. */
  oben?: boolean;
  /** Mit dieser Angabe steht „Rückgängig“ da. Der Klick schließt die Meldung. */
  rueckgaengig?: () => void;
  /** Hier nimmt der Aufrufer die Meldung aus dem Baum. */
  onZu: () => void;
}) {
  const kasten = useRef<HTMLDivElement>(null);
  const vorher = useRef<HTMLElement | null>(null);
  const [gesagt, setGesagt] = useState('');
  const [zeiger, setZeiger] = useState(false);
  const [fokus, setFokus] = useState(false);
  const bleibt = art === 'fehler' || zeiger || fokus;

  useLayoutEffect(() => {
    const meldung = kasten.current;
    // In der obersten Ebene hängt der Platz nicht davon ab, in welchem Kasten die Meldung im Baum steht. Die Reihenfolge
    // beim Springen mit der Tabulatortaste bleibt die des Baums. Ältere Browser kennen das nicht und zeigen sie einfach so.
    meldung?.showPopover?.();
    return () => {
      // „Rückgängig“ verschwindet mit dem Klick. Der Fokus geht dorthin zurück, wo er herkam, statt an den Anfang der Seite.
      if (meldung?.contains(document.activeElement)) vorher.current?.focus();
    };
  }, []);

  useEffect(() => {
    const warte = setTimeout(() => setGesagt(text), VORLAUF);
    return () => clearTimeout(warte);
  }, [text]);

  const zu = useEffectEvent(onZu);
  useEffect(() => {
    if (bleibt) return;
    const warte = setTimeout(() => zu(), STEHT);
    return () => clearTimeout(warte);
  }, [bleibt, text]);

  return (
    <div
      ref={kasten}
      popover="manual"
      className={['bau-meldung', art === 'fehler' && 'bau-fehler', oben && 'bau-oben'].filter(Boolean).join(' ')}
      onPointerEnter={() => setZeiger(true)}
      onPointerLeave={() => setZeiger(false)}
      onFocus={(ev) => {
        if (!fokus && ev.relatedTarget instanceof HTMLElement) vorher.current = ev.relatedTarget;
        setFokus(true);
      }}
      onBlur={(ev) => { if (!ev.currentTarget.contains(ev.relatedTarget)) setFokus(false); }}
      onKeyDown={(ev) => { if (ev.key === 'Escape') onZu(); }}
    >
      <span role={art === 'fehler' ? 'alert' : 'status'}>{gesagt}</span>
      {rueckgaengig && <button type="button" className="taste" onClick={() => { onZu(); rueckgaengig(); }}>Rückgängig</button>}
      {art === 'fehler' && <button type="button" className="taste" onClick={onZu}>Schließen</button>}
    </div>
  );
}
