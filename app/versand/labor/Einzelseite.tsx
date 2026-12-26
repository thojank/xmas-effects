'use client';

import Link from 'next/link';
import { EXPERIMENTE } from '@/components/labor/experimente';
import type { Sprache } from '@/components/labor/texte';
import Laborplatz from './Laborplatz';
import Pult from './Pult';
import { laborlink, leseEinzelstand, type Laborstand } from './stand';
import { useLaborstand } from './useLaborstand';

/**
 * Ein Experiment allein: die Karte in voller Größe mit Bewegung, daneben Bildrate, Zeit, Regler und der Weg der
 * Unschärfe. `id` ist eine aus `EXPERIMENTE`.
 */
export default function Einzelseite({ id, anfang, sprache }: { id: string; anfang: Laborstand; sprache: Sprache }) {
  const experiment = EXPERIMENTE.find((eintrag) => eintrag.id === id) ?? EXPERIMENTE[0];
  const { stand, vorlage, ruhig, laedt, aendereBogen, aendereWerte, waehleWeg } = useLaborstand(anfang, EXPERIMENTE, sprache, leseEinzelstand);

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

      <Pult bogen={stand.bogen} aendere={aendereBogen} />

      <Laborplatz
        experiment={experiment}
        werte={stand.werte[experiment.id]}
        aendereWerte={(neu) => aendereWerte(experiment, neu)}
        weg={stand.wege[experiment.id]}
        waehleWeg={(neu) => waehleWeg(experiment, neu)}
        bogen={stand.bogen}
        aendereBogen={aendereBogen}
        vorlage={vorlage}
        sprache={sprache}
        ruhig={ruhig}
        laedt={laedt}
      />
    </div>
  );
}
