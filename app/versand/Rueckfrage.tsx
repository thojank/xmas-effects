'use client';

import { useId, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import type { ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import './bausteine.css';

const nieAnders = () => () => {};

type Rahmen = {
  titel: string;
  /** ID des Texts, der beim Öffnen nach dem Titel vorgelesen wird. */
  beschreibung?: string;
  /** Was zuerst den Fokus bekommt. Ohne Angabe wählt der Browser das erste Feld oder den ersten Knopf. */
  zuerst?: RefObject<HTMLElement | null>;
  /** Solange etwas läuft, dessen Ergebnis hier erscheinen soll, schließt auch Escape nicht. */
  gesperrt?: boolean;
  onZu: () => void;
  children: ReactNode;
};

/**
 * Der gemeinsame Kasten aller neuen Dialoge. Offen ist er, solange er im Baum steht. Wer ihn schließen will, baut ihn ab.
 *
 * Er hängt an `body` statt an seiner Stelle im Baum: In einer Zelle von AG Grid fingen sonst dessen Tasten jeden Druck auf
 * Tab ab, und jede Seite gäbe ihm ihre eigenen Regeln für Absätze und Links mit.
 */
export function Dialograhmen(props: Rahmen) {
  // Auf dem Server gibt es kein `body`. Beim Übernehmen der Seite muss der Browser zuerst dasselbe zeichnen.
  const imBrowser = useSyncExternalStore(nieAnders, () => true, () => false);
  return imBrowser && createPortal(<Kasten {...props} />, document.body);
}

function Kasten({ titel, beschreibung, zuerst, gesperrt = false, onZu, children }: Rahmen) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    const kasten = dialog.current;
    kasten?.showModal();
    zuerst?.current?.focus();
    // `close` gibt den Fokus an den Knopf zurück, der gefragt hat. Das geht nur, solange der Dialog noch im Dokument steht,
    // also hier und nicht erst in einem Effekt nach dem Abbauen.
    return () => kasten?.close();
  }, [zuerst]);

  return (
    <dialog
      ref={dialog}
      className="bau-dialog"
      aria-labelledby={id}
      aria-describedby={beschreibung}
      onCancel={(ev) => { if (gesperrt && ev.target === ev.currentTarget) ev.preventDefault(); }}
      onClose={(ev) => {
        // React reicht `close` nach oben weiter, der Browser nicht. Offen ist er hier noch, wenn React ihn beim Entwickeln
        // zur Probe ab- und wieder aufbaut.
        if (ev.target !== ev.currentTarget || ev.currentTarget.open) return;
        // Ein zweites Escape lässt sich in Chrome nicht aufhalten.
        if (gesperrt) ev.currentTarget.showModal();
        else onZu();
      }}
    >
      <div className="bau-dialog-blatt">
        <h2 id={id}>{titel}</h2>
        {children}
      </div>
    </dialog>
  );
}

export type Antwortknopf = {
  text: string;
  /** `gefahr` ist rot und steht für alles, was sich nicht zurückholen lässt. */
  art?: 'haupt' | 'gefahr';
  /** Die Rückfrage bleibt nach dem Klick stehen, etwa bis der Server geantwortet hat. Dann schließt der Aufrufer. */
  bleibt?: boolean;
  tu: () => void;
};

const ARTEN = { haupt: 'taste haupt', gefahr: 'taste haupt bau-gefahr' } as const;

/**
 * Fragt nach, bevor etwas geschieht. „Abbrechen“ kommt immer dazu, steht vorn und hat den Fokus. Offen, solange sie im Baum
 * steht. Folgt auf eine Frage gleich die nächste, braucht die einen anderen `key`, sonst liest sie niemand vor.
 */
export default function Rueckfrage({ titel, knoepfe, abbrechen = 'Abbrechen', laeuft = '', onZu, children }: {
  titel: string;
  knoepfe: readonly Antwortknopf[];
  /** Beschriftung des Knopfs, der nichts tut. */
  abbrechen?: string;
  /** Was gerade geschieht, etwa „Wird gelöscht …“. Bis der Text wieder leer ist, sind alle Knöpfe gesperrt. */
  laeuft?: string;
  /** Hier nimmt der Aufrufer die Rückfrage aus dem Baum. */
  onZu: () => void;
  children?: ReactNode;
}) {
  const id = useId();
  const nichts = useRef<HTMLButtonElement>(null);
  const gesperrt = laeuft !== '';

  const antworte = ({ bleibt, tu }: Antwortknopf) => {
    if (gesperrt) return;
    // Zuerst schließen: So darf `tu` gleich die nächste Frage stellen, ohne dass `onZu` sie wieder wegnimmt.
    if (!bleibt) onZu();
    tu();
  };

  return (
    <Dialograhmen titel={titel} beschreibung={id} zuerst={nichts} gesperrt={gesperrt} onZu={onZu}>
      <div id={id} className="bau-dialog-text">{children}</div>
      <div className="tasten">
        <button ref={nichts} type="button" className="taste" aria-disabled={gesperrt} onClick={() => { if (!gesperrt) onZu(); }}>{abbrechen}</button>
        {knoepfe.map((knopf) => (
          <button key={knopf.text} type="button" className={knopf.art ? ARTEN[knopf.art] : 'taste'} aria-disabled={gesperrt} onClick={() => antworte(knopf)}>{knopf.text}</button>
        ))}
      </div>
      <span className="bau-dialog-stand" role="status">{laeuft}</span>
    </Dialograhmen>
  );
}
