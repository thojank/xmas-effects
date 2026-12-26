'use client';

import { useRef } from 'react';
import type { Sprache } from '@/components/labor/texte';
import type { Weg } from '@/components/labor/unschaerfe/vertrag';
import { WEGE } from '@/components/labor/unschaerfe/wege';
import type { Experiment, Werte } from '@/components/labor/vertrag';
import type { Farben } from '@/lib/farben';
import type { Vorlage } from '../../muster/Kartenbild';
import type { Format, Zeitwahl } from '../../muster/stand';
import Laborbild from '../Laborbild';

type Bild = {
  szene: Experiment;
  werte: Werte;
  /** `null`, solange noch nichts geladen ist. */
  vorlage: Vorlage | null;
  farben: Farben;
  sprache: Sprache;
  format: Format;
  /** Die Zeit der Seite. Läuft dort die Bewegung, stehen die Wege hier am Ruhepunkt. */
  t: Zeitwahl;
};

type Props = Bild & {
  /** Die Wege, die diese Szene zeigt. */
  wege: readonly Weg[];
  weg: Weg;
  waehle: (weg: Weg) => void;
};

/**
 * Die Wege einer Szene als Standbilder, zugleich der Umschalter: Ein Tipp lässt diesen Weg oben in voller Größe
 * laufen. Hier bewegt sich nichts, damit die Bildrate oben für den einen Weg allein gilt. Steht die Seite auf einem
 * festen Bild, zeigen alle Wege denselben Augenblick und lassen sich vergleichen.
 */
export default function Wegwahl({ wege, weg, waehle, ...bild }: Props) {
  const gewaehlt = WEGE.find((eintrag) => eintrag.weg === weg);
  return (
    <div className="labor-wegwahl">
      <div className="labor-wege" role="group" aria-label="Weg der Unschärfe">
        {WEGE.filter((eintrag) => wege.includes(eintrag.weg)).map((eintrag) => (
          <Wegbild key={eintrag.weg} {...bild} weg={eintrag.weg} name={eintrag.name} gewaehlt={eintrag.weg === weg} waehle={() => waehle(eintrag.weg)} />
        ))}
      </div>
      {gewaehlt && <p className="labor-befund">{gewaehlt.name}: {gewaehlt.text}</p>}
    </div>
  );
}

function Wegbild({ szene, werte, weg, name, gewaehlt, waehle, t, ...bild }: Bild & { weg: Weg; name: string; gewaehlt: boolean; waehle: () => void }) {
  const zustand = useRef<HTMLSpanElement>(null);
  return (
    <button type="button" className="labor-weg" aria-pressed={gewaehlt} onClick={waehle}>
      {/* Der Gruß im Fuß der Karte ist in jedem Bild derselbe. Der Knopf heißt nach Weg und Zustand. */}
      <span aria-hidden="true">
        <Laborbild {...bild} experiment={szene} werte={werte} weg={weg} t={t ?? 'ruhe'} ruhig aktiv anzeige={zustand} />
      </span>
      <strong>{name}</strong>
      {/* Hier meldet das Bild, ob der Weg in diesem Browser geht: „Standbild“, „Ersatz in 2D“ oder „nicht verfügbar“. */}
      <span className="labor-zustand" ref={zustand} />
    </button>
  );
}
