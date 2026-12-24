'use client';

import { useId, useRef, useState } from 'react';
import { FARBVORLAGEN, KONTRAST_MINDEST, kontrast, kontrastText, leseHex, type Farben } from '@/lib/farben';

export default function Farbwahl({ farben, aendere }: { farben: Farben; aendere: (farben: Farben) => void }) {
  // Vorlage und Tausch räumen auch halb getippte Werte weg, selbst wenn die Farbe dabei gleich bleibt.
  const [runde, setRunde] = useState(0);
  const { grund, schrift, akzent } = farben;
  const wert = kontrast(grund, schrift);

  const setze = (teil: Partial<Farben>) => aendere({ ...farben, ...teil });
  const fuelle = (paar: Pick<Farben, 'grund' | 'schrift'>) => {
    setRunde((n) => n + 1);
    setze(paar);
  };

  return (
    <div className="farbwahl">
      <fieldset>
        <legend>Farben</legend>
        <div className="farbfelder" key={runde}>
          <Farbfeld name="Grund" wert={grund} aendere={(hex) => setze({ grund: hex })} />
          <Farbfeld name="Schrift" wert={schrift} aendere={(hex) => setze({ schrift: hex })} />
          <Farbfeld name="Akzent" wert={akzent} ersatz={schrift} aendere={(hex) => setze({ akzent: hex })} />
        </div>
        <div className="farbpaar">
          <p>Kontrast <strong>{kontrastText(wert)}</strong></p>
          <button type="button" className="taste" onClick={() => fuelle({ grund: schrift, schrift: grund })}>Farben tauschen</button>
        </div>
        <div role="status">
          {wert < KONTRAST_MINDEST && (
            <p className="farbwarnung">Warnung: Die Schrift hebt sich zu wenig vom Grund ab. Gut lesbar ist sie ab 4,5 zu 1. Speichern geht trotzdem.</p>
          )}
        </div>
        <div className="vorlagen" role="group" aria-label="Vorlagen für Grund und Schrift">
          {FARBVORLAGEN.map((v) => {
            const gewaehlt = v.grund === grund && v.schrift === schrift;
            return (
              <button
                type="button"
                key={v.id}
                className="vorlage"
                aria-pressed={gewaehlt}
                style={{ background: v.grund, color: v.schrift }}
                onClick={() => fuelle({ grund: v.grund, schrift: v.schrift })}
              >
                {v.name}
                {gewaehlt && <small aria-hidden="true">gewählt</small>}
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

function Farbfeld({ name, wert, ersatz, aendere }: {
  name: string;
  wert: string;
  /** Farbe, die ohne eigenen Wert gilt. Nur mit ihr darf das Feld leer sein. */
  ersatz?: string;
  aendere: (hex: string) => void;
}) {
  const id = useId();
  const eingabe = useRef<HTMLInputElement>(null);
  /** Was gerade getippt ist und zu welcher Farbe es gehört. */
  const [entwurf, setEntwurf] = useState<{ text: string; zu: string } | null>(null);
  // Kommt die Farbe von anderswo, etwa durch „Rückgängig“, gilt der getippte Text nicht mehr.
  if (entwurf && entwurf.zu !== wert) setEntwurf(null);

  const freiwillig = ersatz !== undefined;
  const lies = (text: string) => (freiwillig && !text.trim() ? '' : leseHex(text));
  const text = entwurf?.zu === wert ? entwurf.text : wert;
  const ungueltig = lies(text) === null;

  const tippe = (neu: string) => {
    const hex = lies(neu);
    setEntwurf({ text: neu, zu: hex ?? wert });
    if (hex !== null && hex !== wert) aendere(hex);
  };

  const uebernimm = (hex: string) => {
    setEntwurf(null);
    aendere(hex);
  };

  return (
    <div className="farbfeld">
      <label htmlFor={id}>{name}{freiwillig && ', freiwillig'}</label>
      <div className="farbeingabe">
        <input
          type="color"
          className={wert ? undefined : 'leer'}
          aria-label={`${name} mit dem Farbwähler wählen`}
          value={wert || ersatz}
          onChange={(ev) => uebernimm(ev.target.value)}
        />
        <input
          id={id}
          ref={eingabe}
          className="feld"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={20}
          placeholder={freiwillig ? 'keiner' : undefined}
          aria-invalid={ungueltig}
          aria-describedby={ungueltig ? `${id}-hinweis` : undefined}
          value={text}
          onChange={(ev) => tippe(ev.target.value)}
          onBlur={() => {
            if (!ungueltig) setEntwurf(null);
          }}
        />
      </div>
      {ungueltig && (
        <p className="farbhinweis" id={`${id}-hinweis`} role="alert">
          Bitte Raute und sechs Stellen, etwa #c42d15. {wert ? `Es gilt weiter ${wert}.` : 'Es gilt weiter die Schriftfarbe.'}
        </p>
      )}
      {freiwillig && wert && (
        <button
          type="button"
          className="taste"
          onClick={() => {
            uebernimm('');
            // Der Knopf verschwindet, der Tastaturfokus soll im Feld bleiben.
            eingabe.current?.focus();
          }}
        >
          Akzent entfernen
        </button>
      )}
    </div>
  );
}
