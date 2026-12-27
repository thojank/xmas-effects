'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import type { Vorratsbild } from '@/lib/bildspeicher';
import { raeumeAuf, type Aufraeumantwort } from './aktionen';
import { NUR_ALTE_TABELLE, bildadresse, bilderzahl, groesse, summe } from './angaben';

const NICHT_ERREICHBAR: Aufraeumantwort = { fehler: 'Der Server ist nicht erreichbar. Bitte noch einmal versuchen.', geloescht: [], frisch: [], nutzung: null };

/** Warum ungenutzte Bilder nicht zum Aufräumen dastehen. */
export const frischeText = (anzahl: number) => (anzahl === 1
  ? '1 ungenutztes Bild ist erst seit gestern oder heute im Vorrat und bleibt. In einem anderen Fenster kann es noch ungespeichert sein.'
  : `${anzahl} ungenutzte Bilder sind erst seit gestern oder heute im Vorrat und bleiben. In einem anderen Fenster können sie noch ungespeichert sein.`);

/** Zeigt, was niemand nutzt. Erst der Klick hier löscht, und nur das Gezeigte. */
export default function Aufraeumen({ bilder, neuesModell, frische, onFertig, onSchliessen }: {
  bilder: readonly Vorratsbild[];
  /** Geprüft sind dann auch die Grundgestaltungen der Aussendungen, aber nicht die alte Tabelle. */
  neuesModell: boolean;
  /** So viele ungenutzte Bilder fehlen in der Liste, weil sie gerade erst hochgeladen sind. */
  frische: number;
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
        {bilder.length === 1 ? '1 Bild steht auf keiner Karte' : `${bilder.length} Bilder stehen auf keiner Karte`}{neuesModell && ' und in keiner Grundgestaltung'}
      </h3>
      <ul>
        {bilder.map(({ id, name }) => (
          <li key={id}><img src={bildadresse(id)} alt="" loading="lazy" decoding="async" /><span>{name}</span></li>
        ))}
      </ul>
      {frische > 0 && <p>{frischeText(frische)}</p>}
      {neuesModell && <p>{NUR_ALTE_TABELLE}</p>}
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
