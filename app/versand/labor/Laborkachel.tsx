'use client';

import { useEffect, useRef, useState } from 'react';
import type { Sprache } from '@/components/labor/texte';
import type { Weg } from '@/components/labor/unschaerfe/vertrag';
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
  weg: Weg;
  /** Fehlt, wo der Weg feststeht, etwa auf der Prüfseite. */
  waehleWeg?: (weg: Weg) => void;
  /** Eine Großansicht liegt darüber. */
  verdeckt: boolean;
  oeffne: () => void;
  /** Überschrift der Kachel, wenn sie nicht nach dem Experiment heißt. */
  titel?: string;
  /** Ein Satz unter der Überschrift statt des Satzes zum Experiment. */
  text?: string;
  /** Ohne Regler, etwa wenn mehrere Kacheln dasselbe Experiment zeigen und die Regler darüber stehen. */
  ohneRegler?: boolean;
};

// Kachel der Prüfseite für Unschärfe: dieselbe Szene je Weg, in Bewegung und mit Bildrate, ein Tipp öffnet die
// Großansicht. Die Übersicht des Labors benutzt `Standkachel`, dort bewegt sich nichts.

/** Nach der Großansicht geht der Fokus an diese Stelle zurück, auch wenn sie aus der Adresse kam. */
export const kachelId = (experiment: string, weg?: Weg) => `labor-${experiment}${weg ? `-${weg}` : ''}`;

export default function Laborkachel({ experiment, werte, aendere, weg, waehleWeg, verdeckt, oeffne, titel, text, ohneRegler = false, ...bild }: Props) {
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
    <li className="labor-kachel" data-experiment={experiment.id} data-weg={weg}>
      <button
        ref={knopf}
        id={kachelId(experiment.id, waehleWeg ? undefined : weg)}
        type="button"
        className="muster-kachel"
        aria-haspopup="dialog"
        aria-label={`${titel ?? experiment.name} in voller Kartengröße zeigen`}
        onClick={oeffne}
      >
        <Laborbild {...bild} experiment={experiment} werte={werte} weg={weg} aktiv={sichtbar && !verdeckt} anzeige={rate} meldeBefund={setBefund} />
      </button>
      <div className="labor-kopf">
        <h2>{titel ?? experiment.name} <small>{experiment.punkt}</small></h2>
        <span className="labor-rate" ref={rate} />
      </div>
      <p className="labor-satz">{text ?? experiment.satz}</p>
      {befund && <p className="labor-befund">{befund}</p>}
      {!ohneRegler && <Reglerpult experiment={experiment} werte={werte} aendere={aendere} weg={weg} waehleWeg={waehleWeg} />}
    </li>
  );
}
