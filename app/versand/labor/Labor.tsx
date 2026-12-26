'use client';

import Link from 'next/link';
import { EXPERIMENTE } from '@/components/labor/experimente';
import type { Sprache } from '@/components/labor/texte';
import { schriftZu } from '@/lib/schriften';
import Pult from './Pult';
import { LABORPFAD, bogenlink, laborlink, leseUebersicht, type Laborstand } from './stand';
import Standkachel from './Standkachel';
import { useLaborstand } from './useLaborstand';
import Zeitleiste from './Zeitleiste';

/**
 * Die Übersicht: je Experiment ein Standbild am Ruhepunkt. Hier bewegt sich nichts, damit sechs Experimente den
 * Browser nicht gemeinsam auslasten. `sprache` kommt aus der Adresse (`sprache=en`), eine Auswahl im Pult gibt es
 * noch nicht.
 */
export default function Labor({ anfang, sprache }: { anfang: Laborstand; sprache: Sprache }) {
  const { stand, vorlage, laedt, aendereBogen } = useLaborstand(anfang, EXPERIMENTE, sprache, leseUebersicht);
  const { bogen } = stand;

  return (
    <div className="versand muster labor">
      <header>
        {/* Vorausladen fragte schon beim Öffnen des Labors die Seite mit den Empfängern ab. */}
        <Link href="/versand" prefetch={false}>← Übersicht</Link>
        <h1>Typo-Labor</h1>
        <p>
          Schriftexperimente neben der Karte. Keines ist in einer Karte wählbar. Hier steht jedes an seinem Ruhepunkt,
          ein Tipp öffnet es mit Bewegung und Reglern. Gespeichert wird nichts, Auswahl und Regler stehen in der
          Adresse: Dieselbe Adresse zeigt dasselbe Bild.
        </p>
      </header>

      <Pult bogen={bogen} aendere={aendereBogen} />

      <main>
        <Zeitleiste bogen={bogen} aendere={aendereBogen} nurFormat>
          <Link href={bogenlink(`${LABORPFAD}/unschaerfe`, bogen)} prefetch={false}>Unschärfe prüfen: vier Wege im Vergleich</Link>
        </Zeitleiste>
        <div role="status">
          {vorlage && !vorlage.umriss && (
            <p className="meldung">Die Umrisse für {schriftZu(vorlage.schrift).name} ließen sich nicht laden. Zu sehen ist das Ersatzplakat.</p>
          )}
        </div>
        <ul className="labor-bogen" aria-busy={laedt}>
          {EXPERIMENTE.map((experiment) => (
            <Standkachel
              key={experiment.id}
              experiment={experiment}
              werte={stand.werte[experiment.id]}
              href={laborlink(experiment.id, stand, EXPERIMENTE)}
              vorlage={vorlage}
              farben={bogen.farben}
              sprache={sprache}
              format={bogen.format}
            />
          ))}
        </ul>
      </main>
    </div>
  );
}
