'use client';

import { useEffect, useRef, useState } from 'react';
import type { Sprache } from '@/components/labor/texte';
import type { Experiment, Werte } from '@/components/labor/vertrag';
import type { Farben } from '@/lib/farben';
import type { Vorlage } from '../muster/Kartenbild';
import type { Format, Zeitwahl } from '../muster/stand';
import Laborbild from './Laborbild';
import Reglerpult from './Reglerpult';

export type Bildangaben = {
  /** `null`, solange noch nichts geladen ist. */
  vorlage: Vorlage | null;
  farben: Farben;
  sprache: Sprache;
  t: Zeitwahl;
  ruhig: boolean;
  format: Format;
};

type Props = Bildangaben & {
  experiment: Experiment;
  werte: Werte;
  aendere: (werte: Readonly<Record<string, number | string>>) => void;
  /** Eine Großansicht liegt darüber. */
  verdeckt: boolean;
  oeffne: () => void;
};

/** Nach der Großansicht geht der Fokus an diese Stelle zurück, auch wenn sie aus der Adresse kam. */
export const kachelId = (experiment: string) => `labor-${experiment}`;

export default function Laborkachel({ experiment, werte, aendere, verdeckt, oeffne, ...bild }: Props) {
  const knopf = useRef<HTMLButtonElement>(null);
  const rate = useRef<HTMLSpanElement>(null);
  const [sichtbar, setSichtbar] = useState(false);
  const [befund, setBefund] = useState('');

  useEffect(() => {
    if (!knopf.current) return;
    const waechter = new IntersectionObserver((eintraege) => setSichtbar(eintraege[eintraege.length - 1].isIntersecting));
    waechter.observe(knopf.current);
    return () => waechter.disconnect();
  }, []);

  return (
    <li className="labor-kachel" data-experiment={experiment.id}>
      <button
        ref={knopf}
        id={kachelId(experiment.id)}
        type="button"
        className="muster-kachel"
        aria-haspopup="dialog"
        aria-label={`${experiment.name} in voller Kartengröße zeigen`}
        onClick={oeffne}
      >
        <Laborbild {...bild} experiment={experiment} werte={werte} aktiv={sichtbar && !verdeckt} anzeige={rate} meldeBefund={setBefund} />
      </button>
      <div className="labor-kopf">
        <h2>{experiment.name} <small>{experiment.punkt}</small></h2>
        <span className="labor-rate" ref={rate} />
      </div>
      <p className="labor-satz">{experiment.satz}</p>
      {befund && <p className="labor-befund">{befund}</p>}
      <Reglerpult experiment={experiment} werte={werte} aendere={aendere} />
    </li>
  );
}
