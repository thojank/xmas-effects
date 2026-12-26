'use client';

import { useEffect, useRef, useState } from 'react';
import type { KartenDaten } from '@/lib/karte';
import Kartenbild from './Kartenbild';
import type { Vorlage } from './useVorlage';
import type { Format, Zeitwahl } from './stand';

type Props = {
  id: string;
  name: string;
  karte: KartenDaten;
  vorlage: Vorlage | null;
  t: Zeitwahl;
  ruhig: boolean;
  format: Format;
  /** Eine Großansicht liegt darüber. */
  verdeckt: boolean;
  oeffne: () => void;
};

/** Nach der Großansicht geht der Fokus an diese Stelle zurück, auch wenn sie aus der Adresse kam. */
export const kachelId = (station: string) => `kachel-${station}`;

export default function Kachel({ id, name, karte, vorlage, t, ruhig, format, verdeckt, oeffne }: Props) {
  const knopf = useRef<HTMLButtonElement>(null);
  const [sichtbar, setSichtbar] = useState(false);

  useEffect(() => {
    if (!knopf.current) return;
    const waechter = new IntersectionObserver((eintraege) => setSichtbar(eintraege[eintraege.length - 1].isIntersecting));
    waechter.observe(knopf.current);
    return () => waechter.disconnect();
  }, []);

  return (
    <li>
      <button
        ref={knopf}
        id={kachelId(id)}
        type="button"
        className="muster-kachel"
        aria-haspopup="dialog"
        aria-label={`${name} groß zeigen`}
        onClick={oeffne}
      >
        <Kartenbild karte={karte} station={id} vorlage={vorlage} t={t} ruhig={ruhig} format={format} aktiv={sichtbar && !verdeckt} />
        <span className="muster-name">{name}</span>
      </button>
    </li>
  );
}
