'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { Sprache } from '@/components/labor/texte';
import type { Weg } from '@/components/labor/unschaerfe/vertrag';
import type { Experiment, Werte } from '@/components/labor/vertrag';
import { schriftZu } from '@/lib/schriften';
import type { Befund } from '../muster/fusskante';
import type { Vorlage } from '../muster/Kartenbild';
import type { Stand } from '../muster/stand';
import Laborbild, { type Bildgriff } from './Laborbild';
import Reglerpult from './Reglerpult';
import Zeitleiste from './Zeitleiste';

type Props = {
  experiment: Experiment;
  werte: Werte;
  /** Bekommt ungeprüfte Werte, geprüft wird beim Übernehmen in den Stand. */
  aendereWerte: (werte: Readonly<Record<string, number | string>>) => void;
  weg: Weg;
  /** Fehlt, wo die Seite den Weg selbst zur Wahl stellt. Dann zeigt das Reglerpult keine Wege. */
  waehleWeg?: (weg: Weg) => void;
  bogen: Stand;
  aendereBogen: (teil: Partial<Stand>) => void;
  /** `null`, solange noch nichts geladen ist. */
  vorlage: Vorlage | null;
  sprache: Sprache;
  ruhig: boolean;
  laedt: boolean;
  /** Steht zwischen dem Satz zum Experiment und der Zeit, etwa die Wahl des Wegs auf der Prüfseite. */
  children?: ReactNode;
};

/**
 * Der eine Platz einer Laborseite, an dem sich etwas bewegt: die Karte in voller Größe, daneben Bildrate, Zeit,
 * Regler und die Prüfung der Fußkante. Eine Seite hat höchstens einen davon, sonst teilen sich mehrere Schleifen
 * den Browser und keine Bildrate gilt mehr für ihr Bild allein.
 */
export default function Laborplatz({ experiment, werte, aendereWerte, weg, waehleWeg, bogen, aendereBogen, vorlage, sprache, ruhig, laedt, children }: Props) {
  const rate = useRef<HTMLSpanElement>(null);
  const griff = useRef<Bildgriff | null>(null);
  const [befund, setBefund] = useState('');
  const [fuss, setFuss] = useState<Befund | null>(null);

  // Eine Zählung gilt nur für die Werte, mit denen sie lief.
  useEffect(() => setFuss(null), [experiment, werte, weg, vorlage, bogen.format]);

  return (
    <main className="labor-einzel" aria-busy={laedt}>
      <div className="labor-einzel-bild" style={{ '--labor-b': bogen.format.b } as CSSProperties}>
        <Laborbild
          experiment={experiment}
          werte={werte}
          vorlage={vorlage}
          farben={bogen.farben}
          sprache={sprache}
          weg={weg}
          t={bogen.t}
          ruhig={ruhig}
          format={bogen.format}
          aktiv
          anzeige={rate}
          meldeBefund={setBefund}
          griff={griff}
        />
      </div>
      <div className="labor-einzel-seite">
        <p className="labor-rate-gross"><span className="labor-rate" ref={rate} /> bei {bogen.format.b} × {bogen.format.h}</p>
        <p className="labor-satz">{experiment.satz}</p>
        {children}
        <Zeitleiste bogen={bogen} ruhig={ruhig} aendere={aendereBogen} />
        <div role="status">
          {vorlage && !vorlage.umriss && (
            <p className="meldung">Die Umrisse für {schriftZu(vorlage.schrift).name} ließen sich nicht laden. Zu sehen ist das Ersatzplakat.</p>
          )}
        </div>
        {befund && <p className="labor-befund">{befund}</p>}
        <Reglerpult experiment={experiment} werte={werte} aendere={aendereWerte} weg={weg} waehleWeg={waehleWeg} />
        <div className="labor-fuss">
          <button type="button" className="taste" onClick={() => setFuss(griff.current?.zaehleFuss() ?? null)}>Fußkante prüfen</button>
          <span role="status" className={fuss?.pixel ? 'muster-befund schlecht' : 'muster-befund'}>
            {fuss && (fuss.pixel
              ? `${fuss.pixel} Pixel unter der Fußkante bei t = ${fuss.t.toFixed(2).replace('.', ',')}`
              : `0 Pixel unter der Fußkante in ${fuss.bilder} Bildern einer Runde`)}
          </span>
        </div>
      </div>
    </main>
  );
}
