'use client';

import Link from 'next/link';
import { EXPERIMENTE } from '@/components/labor/experimente';
import { STANDARD_SPRACHE } from '@/components/labor/texte';
import { schriftZu } from '@/lib/schriften';
import Laborgross from './Laborgross';
import Laborkachel, { kachelId } from './Laborkachel';
import Pult from './Pult';
import type { Laborstand } from './stand';
import { useLaborstand } from './useLaborstand';
import Zeitleiste from './Zeitleiste';

/** Die Sprache kommt mit Stufe 2 in die Auswahl. Bis dahin gilt die eine, die `texte.ts` kennt. */
const sprache = STANDARD_SPRACHE;

export default function Labor({ anfang }: { anfang: Laborstand }) {
  const { stand, vorlage, ruhig, laedt, aendereBogen, aendereWerte, waehleWeg, zeigeGross } = useLaborstand(anfang, EXPERIMENTE, sprache);
  const { bogen, gross } = stand;
  const offen = EXPERIMENTE.find(({ id }) => id === gross);
  const bild = { vorlage, farben: bogen.farben, sprache, t: bogen.t, ruhig, format: bogen.format };

  return (
    <div className="versand muster labor">
      <header>
        {/* Vorausladen fragte schon beim Öffnen des Labors die Seite mit den Empfängern ab. */}
        <Link href="/versand" prefetch={false}>← Übersicht</Link>
        <h1>Typo-Labor</h1>
        <p>
          Schriftexperimente neben der Karte. Keines ist in einer Karte wählbar. Hier wird nichts gespeichert,
          Auswahl und Regler stehen in der Adresse: Dieselbe Adresse zeigt dasselbe Bild.
        </p>
      </header>

      <Pult bogen={bogen} aendere={aendereBogen} />

      <main>
        <Zeitleiste bogen={bogen} ruhig={ruhig} aendere={aendereBogen}>
          <Link href="/versand/labor/unschaerfe" prefetch={false}>Unschärfe prüfen: vier Wege im Vergleich</Link>
        </Zeitleiste>
        <div role="status">
          {vorlage && !vorlage.umriss && (
            <p className="meldung">Die Umrisse für {schriftZu(vorlage.schrift).name} ließen sich nicht laden. Zu sehen ist das Ersatzplakat.</p>
          )}
        </div>
        <ul className="labor-bogen" aria-busy={laedt}>
          {EXPERIMENTE.map((experiment) => (
            <Laborkachel
              key={experiment.id}
              {...bild}
              experiment={experiment}
              werte={stand.werte[experiment.id]}
              aendere={(werte) => aendereWerte(experiment, werte)}
              weg={stand.wege[experiment.id]}
              waehleWeg={(weg) => waehleWeg(experiment, weg)}
              verdeckt={gross !== null}
              oeffne={() => zeigeGross(experiment.id)}
            />
          ))}
        </ul>
      </main>

      {offen && (
        <Laborgross
          key={offen.id}
          {...bild}
          experiment={offen}
          werte={stand.werte[offen.id]}
          aendere={(werte) => aendereWerte(offen, werte)}
          weg={stand.wege[offen.id]}
          waehleWeg={(weg) => waehleWeg(offen, weg)}
          geschlossen={() => {
            zeigeGross(null);
            document.getElementById(kachelId(offen.id))?.focus();
          }}
        />
      )}
    </div>
  );
}
