'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { EXPERIMENTE } from '@/components/labor/experimente';
import type { Sprache } from '@/components/labor/texte';
import { schriftZu } from '@/lib/schriften';
import type { Befund } from '../muster/fusskante';
import Laborbild, { type Bildgriff } from './Laborbild';
import Pult from './Pult';
import Reglerpult from './Reglerpult';
import { laborlink, leseEinzelstand, type Laborstand } from './stand';
import { useLaborstand } from './useLaborstand';
import Zeitleiste from './Zeitleiste';

/**
 * Ein Experiment allein: die Karte in voller Größe mit Bewegung, daneben Bildrate, Zeit, Regler und der Weg der
 * Unschärfe. Nur hier läuft im Labor eine Schleife, und nur für dieses eine Bild. `id` ist eine aus `EXPERIMENTE`.
 */
export default function Einzelseite({ id, anfang, sprache }: { id: string; anfang: Laborstand; sprache: Sprache }) {
  const experiment = EXPERIMENTE.find((eintrag) => eintrag.id === id) ?? EXPERIMENTE[0];
  const { stand, vorlage, ruhig, laedt, aendereBogen, aendereWerte, waehleWeg } = useLaborstand(anfang, EXPERIMENTE, sprache, leseEinzelstand);
  const { bogen } = stand;
  const werte = stand.werte[experiment.id];
  const weg = stand.wege[experiment.id];
  const rate = useRef<HTMLSpanElement>(null);
  const griff = useRef<Bildgriff | null>(null);
  const [befund, setBefund] = useState('');
  const [fuss, setFuss] = useState<Befund | null>(null);

  // Eine Zählung gilt nur für die Werte, mit denen sie lief.
  useEffect(() => setFuss(null), [werte, weg, vorlage, bogen.format]);

  return (
    <div className="versand muster labor">
      {/* Eine Zeile, damit die Karte am Rechner ohne Rollen ganz zu sehen ist. */}
      <header className="labor-kopfzeile">
        <Link href={laborlink(null, stand, EXPERIMENTE)} prefetch={false}>← Typo-Labor</Link>
        <h1 className="labor-titel">{experiment.name} <small>{experiment.punkt}</small></h1>
        <nav className="chips labor-wechsel" aria-label="Experimente">
          {EXPERIMENTE.map((eintrag) => (
            <Link
              key={eintrag.id}
              className="chip"
              href={laborlink(eintrag.id, stand, EXPERIMENTE)}
              prefetch={false}
              aria-current={eintrag.id === experiment.id ? 'page' : undefined}
            >
              {eintrag.name}
            </Link>
          ))}
        </nav>
      </header>

      <Pult bogen={bogen} aendere={aendereBogen} />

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
          <Zeitleiste bogen={bogen} ruhig={ruhig} aendere={aendereBogen} />
          <div role="status">
            {vorlage && !vorlage.umriss && (
              <p className="meldung">Die Umrisse für {schriftZu(vorlage.schrift).name} ließen sich nicht laden. Zu sehen ist das Ersatzplakat.</p>
            )}
          </div>
          {befund && <p className="labor-befund">{befund}</p>}
          <Reglerpult experiment={experiment} werte={werte} aendere={(neu) => aendereWerte(experiment, neu)} weg={weg} waehleWeg={(neu) => waehleWeg(experiment, neu)} />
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
    </div>
  );
}
