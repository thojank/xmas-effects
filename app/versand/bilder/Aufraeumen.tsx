'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import type { Vorratsbild } from '@/lib/bildspeicher';
import { raeumeAuf, type Aufraeumantwort } from './aktionen';
import { bildadresse, bilderzahl, groesse, summe } from './angaben';

const NICHT_ERREICHBAR: Aufraeumantwort = { fehler: 'Der Server ist nicht erreichbar. Bitte noch einmal versuchen.', geloescht: [], nutzung: null };

/** Zeigt, was niemand nutzt. Erst der Klick hier löscht, und nur das Gezeigte. */
export default function Aufraeumen({ bilder, grundgestaltungen, onFertig, onSchliessen }: {
  bilder: readonly Vorratsbild[];
  /** Geprüft sind auch die Grundgestaltungen der Aussendungen. */
  grundgestaltungen: boolean;
  onFertig: (antwort: Aufraeumantwort) => void;
  onSchliessen: () => void;
}) {
  const [fehler, setFehler] = useState('');
  const [laeuft, starte] = useTransition();
  const titel = useRef<HTMLHeadingElement>(null);

  useEffect(() => { titel.current?.focus(); }, []);

  const loesche = () => {
    if (laeuft) return;
    setFehler('');
    starte(async () => {
      const antwort = await raeumeAuf(bilder.map(({ id }) => id)).catch(() => NICHT_ERREICHBAR);
      setFehler(antwort.fehler);
      if (!antwort.fehler) onFertig(antwort);
    });
  };

  return (
    <section id="aufraeumen" className="aufraeumen" aria-labelledby="aufraeumen-titel" aria-busy={laeuft}>
      <h3 id="aufraeumen-titel" ref={titel} tabIndex={-1}>
        {bilder.length === 1 ? '1 Bild steht auf keiner Karte' : `${bilder.length} Bilder stehen auf keiner Karte`}{grundgestaltungen && ' und in keiner Grundgestaltung'}
      </h3>
      <ul>
        {bilder.map(({ id, name }) => (
          <li key={id}><img src={bildadresse(id)} alt="" loading="lazy" decoding="async" /><span>{name}</span></li>
        ))}
      </ul>
      <p>Zurückholen lassen sie sich nicht.</p>
      <div className="tasten">
        <button type="button" className="taste haupt" aria-disabled={laeuft} onClick={loesche}>{bilderzahl(bilder.length)} löschen, {groesse(summe(bilder))}</button>
        <button type="button" className="taste" aria-disabled={laeuft} onClick={() => { if (!laeuft) onSchliessen(); }}>Abbrechen</button>
      </div>
      <span className="rueckmeldung" role="status">{laeuft ? 'Wird gelöscht …' : ''}</span>
      {fehler && <p className="meldung" role="alert">{fehler}</p>}
    </section>
  );
}
