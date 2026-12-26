'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Weg } from '@/components/labor/unschaerfe/vertrag';
import type { Experiment, Werte } from '@/components/labor/vertrag';
import type { Befund } from '../muster/fusskante';
import Laborbild, { type Bildgriff } from './Laborbild';
import type { Bildangaben } from './Laborkachel';
import Reglerpult from './Reglerpult';

type Props = Bildangaben & {
  experiment: Experiment;
  werte: Werte;
  aendere: (werte: Readonly<Record<string, number | string>>) => void;
  weg: Weg;
  /** Fehlt, wo der Weg feststeht, etwa auf der Prüfseite. */
  waehleWeg?: (weg: Weg) => void;
  /** Nach Knopf oder Escape. */
  geschlossen: () => void;
  titel?: string;
};

/**
 * Eine Szene der Prüfseite in voller Kartengröße, daneben ihre Regler. Die Bildrate zählt hier, nicht in der Kachel.
 * Die Experimente des Labors haben stattdessen je eine eigene Seite, siehe `Einzelseite`.
 */
export default function Laborgross({ experiment, werte, aendere, weg, waehleWeg, geschlossen, titel: ueberschrift, ...bild }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const rate = useRef<HTMLSpanElement>(null);
  const griff = useRef<Bildgriff | null>(null);
  const titel = useId();
  const [befund, setBefund] = useState('');
  const [fuss, setFuss] = useState<Befund | null>(null);

  useEffect(() => {
    // Beim Abbau verschwindet der Dialog mit seinem Element. `close()` würde hier noch `onClose` auslösen.
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  // Eine Zählung gilt nur für die Werte, mit denen sie lief.
  useEffect(() => setFuss(null), [werte, weg, bild.vorlage, bild.format]);

  return (
    <dialog ref={dialog} className="labor-gross" aria-labelledby={titel} onClose={geschlossen}>
      <div className="labor-gross-bild" style={{ '--labor-b': bild.format.b } as CSSProperties}>
        <Laborbild {...bild} experiment={experiment} werte={werte} weg={weg} aktiv anzeige={rate} meldeBefund={setBefund} griff={griff} />
      </div>
      <div className="labor-gross-seite">
        <div className="labor-gross-kopf">
          <h2 id={titel}>{ueberschrift ?? experiment.name} <small>{experiment.punkt}</small></h2>
          <button type="button" className="taste" onClick={() => dialog.current?.close()}>Schließen</button>
        </div>
        <p className="labor-rate-gross"><span className="labor-rate" ref={rate} /> bei {bild.format.b} × {bild.format.h}</p>
        <p className="labor-satz">{experiment.satz}</p>
        {befund && <p className="labor-befund">{befund}</p>}
        <Reglerpult experiment={experiment} werte={werte} aendere={aendere} weg={weg} waehleWeg={waehleWeg} />
        <div className="labor-fuss">
          <button type="button" className="taste" onClick={() => setFuss(griff.current?.zaehleFuss() ?? null)}>Fußkante prüfen</button>
          <span role="status" className={fuss?.pixel ? 'muster-befund schlecht' : 'muster-befund'}>
            {fuss && (fuss.pixel
              ? `${fuss.pixel} Pixel unter der Fußkante bei t = ${fuss.t.toFixed(2).replace('.', ',')}`
              : `0 Pixel unter der Fußkante in ${fuss.bilder} Bildern einer Runde`)}
          </span>
        </div>
      </div>
    </dialog>
  );
}
