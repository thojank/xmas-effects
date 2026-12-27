import { useRef } from 'react';
import { flushSync } from 'react-dom';
import './bezug.css';

/** Nennt, was an dieser Karte anders ist als in der Grundgestaltung, und setzt es einzeln oder zusammen zurück. */
export default function Abweichungen({ teile, aussendung, fest, wartet, setzeZurueck }: {
  /** Aus dem Formular, also auch, was noch nicht gespeichert ist. */
  teile: readonly { id: string; name: string }[];
  /** Titel der Aussendung. */
  aussendung: string;
  fest: boolean;
  /** Gerade läuft eine Anfrage, deren Antwort noch auf das Formular kommt. */
  wartet: boolean;
  setzeZurueck: (teile: readonly string[] | 'alle') => void;
}) {
  const kasten = useRef<HTMLElement>(null);

  const setze = (ids: readonly string[] | 'alle') => {
    if (wartet) return;
    // Der gedrückte Knopf verschwindet. Der Fokus geht an den Kopf des Abschnitts, nicht an den Anfang der Seite.
    flushSync(() => setzeZurueck(ids));
    (kasten.current?.querySelector('summary') ?? kasten.current)?.focus();
  };

  return (
    <section ref={kasten} className="bezug-teile" aria-label="Abweichungen von der Grundgestaltung" tabIndex={-1}>
      {teile.length === 0
        ? <p>{fest ? `Sieht aus wie die Grundgestaltung von „${aussendung}“, folgt ihr aber nicht mehr.` : `Folgt ganz der Grundgestaltung von „${aussendung}“.`}</p>
        : (
          <details>
            <summary>
              <span>
                <strong>{teile.length === 1 ? 'Ein Teil ist' : `${teile.length} Teile sind`} anders als in der Grundgestaltung</strong>
                <small>{teile.map(({ name }) => name).join(', ')}</small>
              </span>
            </summary>
            <p className="unter">
              {fest
                ? `Verschickt folgt die Karte der Grundgestaltung von „${aussendung}“ nicht mehr. Zurücksetzen holt einmal, was dort heute steht.`
                : `Alles andere folgt der Grundgestaltung von „${aussendung}“. Was du zurücksetzt, folgt ihr nach „Speichern“ wieder.`}
            </p>
            <ul role="list">
              {teile.map(({ id, name }) => (
                <li key={id}>
                  <span>{name}</span>
                  <button type="button" className="taste" aria-disabled={wartet} onClick={() => setze([id])}>Zurücksetzen<span className="nur-vorleser">: {name}</span></button>
                </li>
              ))}
            </ul>
            {teile.length > 1 && <button type="button" className="taste" aria-disabled={wartet} onClick={() => setze('alle')}>Alles zurücksetzen</button>}
          </details>
        )}
    </section>
  );
}
