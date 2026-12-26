'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Sprache } from '@/components/labor/texte';
import { STANDARD_WEG } from '@/components/labor/unschaerfe/vertrag';
import type { Experiment, Werte } from '@/components/labor/vertrag';
import type { Farben } from '@/lib/farben';
import type { Vorlage } from '../muster/Kartenbild';
import type { Format } from '../muster/stand';
import Laborbild from './Laborbild';

type Props = {
  experiment: Experiment;
  werte: Werte;
  /** Adresse der Einzelseite, mit dem ganzen Stand. */
  href: string;
  /** `null`, solange noch nichts geladen ist. */
  vorlage: Vorlage | null;
  farben: Farben;
  sprache: Sprache;
  format: Format;
};

/**
 * Ein Experiment in der Übersicht: das Standbild am Ruhepunkt, einmal gezeichnet, als Link zur Einzelseite.
 * Hier läuft keine Schleife. Bewegung, Regler und Bildrate stehen auf der Einzelseite.
 */
export default function Standkachel({ experiment, werte, href, ...bild }: Props) {
  const anker = useRef<HTMLAnchorElement>(null);
  /** Gebaut wird erst, wenn die Kachel zum ersten Mal zu sehen ist. Danach bleibt ihr Bild stehen, auch außer Sicht. */
  const [gesehen, setGesehen] = useState(false);
  const [befund, setBefund] = useState('');

  useEffect(() => {
    if (!anker.current) return;
    const waechter = new IntersectionObserver((eintraege) => {
      if (!eintraege.some((eintrag) => eintrag.isIntersecting)) return;
      setGesehen(true);
      waechter.disconnect();
    });
    waechter.observe(anker.current);
    return () => waechter.disconnect();
  }, []);

  return (
    <li className="labor-kachel" data-experiment={experiment.id}>
      {/* Vorausladen holte beim Öffnen der Übersicht schon alle sechs Einzelseiten. */}
      <Link ref={anker} href={href} prefetch={false} className="muster-kachel" aria-label={`${experiment.name}: Bewegung und Regler öffnen`}>
        {/* Der Weg der Unschärfe steht auf der Einzelseite zur Wahl. Das Standbild entsteht immer auf dem Weg, der nichts nachlädt. */}
        <Laborbild {...bild} experiment={experiment} werte={werte} weg={STANDARD_WEG} t="ruhe" ruhig aktiv={gesehen} meldeBefund={setBefund} />
      </Link>
      <div className="labor-kopf">
        <h2>{experiment.name} <small>{experiment.punkt}</small></h2>
      </div>
      <p className="labor-satz">{experiment.satz}</p>
      {befund && <p className="labor-befund">{befund}</p>}
    </li>
  );
}
