'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { Weg } from '@/components/labor/unschaerfe/vertrag';
import { WEGE } from '@/components/labor/unschaerfe/wege';
import { alsZeile, standardwerte, type Experiment, type Werte } from '@/components/labor/vertrag';

type Props = {
  experiment: Experiment;
  werte: Werte;
  /** Bekommt ungeprüfte Werte, geprüft wird beim Übernehmen in den Stand. */
  aendere: (werte: Readonly<Record<string, number | string>>) => void;
  weg: Weg;
  /** Fehlt bei Kacheln, deren Weg feststeht. */
  waehleWeg?: (weg: Weg) => void;
};

/** Die Stellschrauben eines Experiments, dazu die Werte als eine Zeile zum Kopieren. */
export default function Reglerpult({ experiment, werte, aendere, weg, waehleWeg }: Props) {
  const gruppe = useId();
  const zeilentext = useRef<HTMLElement>(null);
  const [meldung, setMeldung] = useState('');
  const [kopien, setKopien] = useState(0);
  const zeile = alsZeile(experiment, werte, experiment.weich ? { weg } : {});
  const standard = standardwerte(experiment);
  const verstellt = Object.entries(standard).some(([id, wert]) => werte[id] !== wert);

  // „Kopiert“ verschwindet nach kurzer Zeit, sonst stünde es noch da, wenn die Werte längst andere sind.
  useEffect(() => {
    if (!kopien) return;
    const warte = setTimeout(() => setMeldung(''), 4000);
    return () => clearTimeout(warte);
  }, [kopien]);

  const kopiere = async () => {
    try {
      await navigator.clipboard.writeText(zeile);
    } catch {
      // Ohne https oder ohne Erlaubnis gibt es keine Zwischenablage. Dann bleibt das Kopieren von Hand.
      if (zeilentext.current) window.getSelection()?.selectAllChildren(zeilentext.current);
      setKopien(0);
      setMeldung('Der Browser erlaubt das Kopieren hier nicht. Die Zeile ist markiert, bitte von Hand kopieren.');
      return;
    }
    setMeldung('Kopiert');
    setKopien((n) => n + 1);
  };

  return (
    <div className="labor-pult">
      {experiment.regler.map((regler) => {
        const id = `${gruppe}-${regler.id}`;
        return (
          <div className="labor-regler" key={regler.id}>
            <label htmlFor={id}>{regler.name}</label>
            <output htmlFor={id}>{String(werte[regler.id]).replace('.', ',')}{regler.einheit ? ` ${regler.einheit}` : ''}</output>
            <input
              id={id}
              type="range"
              min={regler.min}
              max={regler.max}
              step={regler.schritt}
              value={Number(werte[regler.id])}
              onChange={(ev) => aendere({ ...werte, [regler.id]: ev.target.valueAsNumber })}
            />
          </div>
        );
      })}
      {experiment.wahlen?.map((wahl) => (
        <div className="labor-wahl" role="group" aria-labelledby={`${gruppe}-${wahl.id}`} key={wahl.id}>
          <span id={`${gruppe}-${wahl.id}`}>{wahl.name}</span>
          <div className="chips">
            {wahl.werte.map(({ wert, name }) => (
              <button key={wert} type="button" className="chip" aria-pressed={werte[wahl.id] === wert} onClick={() => aendere({ ...werte, [wahl.id]: wert })}>{name}</button>
            ))}
          </div>
        </div>
      ))}
      {experiment.weich && waehleWeg && (
        <div className="labor-wahl" role="group" aria-labelledby={`${gruppe}-weg`}>
          <span id={`${gruppe}-weg`}>Weg der Unschärfe</span>
          <div className="chips">
            {WEGE.map((wahl) => (
              <button key={wahl.weg} type="button" className="chip" aria-pressed={wahl.weg === weg} title={wahl.text} onClick={() => waehleWeg(wahl.weg)}>{wahl.name}</button>
            ))}
          </div>
        </div>
      )}
      <div className="labor-zeile">
        <code ref={zeilentext}>{zeile}</code>
        <div className="tasten">
          <button type="button" className="taste" onClick={kopiere}>Kopieren</button>
          <button type="button" className="taste" aria-disabled={!verstellt} onClick={() => verstellt && aendere(standard)}>Zurücksetzen</button>
        </div>
        <span className="rueckmeldung" role="status">{meldung}</span>
      </div>
    </div>
  );
}
