'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { Plakattexte } from '@/components/szenen';
import { BILDARTEN, type Bildart, type Kartenbild } from '@/lib/bild';
import type { Vorratsbild } from '@/lib/bildspeicher';
import type { Einstellung } from '@/lib/karte';
import Ausschnitt from './Ausschnitt';
import Bildauswahl from './Bildauswahl';
import type { Kartenbildstand, Vorratsstand } from './bildabruf';

const ARTTEXT: Readonly<Record<Bildart, string>> = {
  raster: 'Punkte wie im Druck',
  duoton: 'weiche Töne',
  schwelle: 'zwei klare Flächen',
};

/**
 * Das Bild der Karte: wählen, hochladen, Ausschnitt und Behandlung stellen, entfernen. Ganz zu sehen ist der Abschnitt nur
 * an der Seite „Fenster“. An den anderen Szenen steht ein Satz, dann muss auch kein Bild laden.
 */
export default function Bildabschnitt({ einstellung: { bild, szenen, farben, schrift }, station, texte, abruf, vorrat, waehle, stelle, entferne, zeigeFenster, nimmAuf, ladeVorrat, ladeBild }: {
  einstellung: Einstellung;
  station: string;
  texte: Plakattexte;
  /** `null` ohne Bild. */
  abruf: Kartenbildstand | null;
  vorrat: Vorratsstand;
  waehle: (id: string) => void;
  stelle: (teil: Partial<Pick<Kartenbild, 'punkt' | 'art'>>) => void;
  entferne: () => void;
  /** Springt zur Seite „Fenster“ und nimmt sie wieder auf, wenn sie abgewählt ist. */
  zeigeFenster: () => void;
  nimmAuf: (bild: Vorratsbild) => boolean;
  ladeVorrat: () => void;
  ladeBild: () => void;
}) {
  const [offen, setOffen] = useState(false);
  /** Erst mit dem ersten Öffnen gibt es die Auswahl, dann bleibt sie. */
  const [geoeffnet, setGeoeffnet] = useState(false);
  const titel = useRef<HTMLHeadingElement>(null);
  const fokusFolgt = useRef(false);
  const id = useId();

  const dabei = szenen.includes('fenster');
  const amFenster = station === 'fenster';
  const waehlbar = !bild || amFenster;

  // Der gedrückte Knopf verschwindet gleich. Der Fokus geht an die Überschrift, nicht an den Anfang der Seite.
  useEffect(() => {
    if (fokusFolgt.current) titel.current?.focus();
    fokusFolgt.current = false;
  });

  const schalte = () => {
    if (!offen) ladeVorrat();
    setGeoeffnet(true);
    setOffen(!offen);
  };

  /** Führt etwas aus, bei dem der gedrückte Knopf verschwindet. */
  const mitFokus = (tu: () => void) => {
    fokusFolgt.current = true;
    setOffen(false);
    tu();
  };

  return (
    <section className="bildabschnitt" aria-labelledby={`${id}-titel`}>
      <h3 id={`${id}-titel`} ref={titel} tabIndex={-1}>Bild</h3>
      {!bild && <p className="unter">Ein Foto in den Buchstaben, auf einer eigenen Seite „Fenster“.</p>}
      {bild && !dabei && <p className="bildhinweis">Das Bild erscheint nicht auf der Karte, denn der Stil „Fenster“ ist abgewählt.</p>}
      {bild && dabei && !amFenster && <p className="unter">Die Karte hat ein Bild. Es steht auf der Seite „Fenster“.</p>}
      {bild && amFenster && (
        <>
          <p className="unter" role="status">{abruf?.stand === 'laedt' && 'Das Bild wird geladen …'}</p>
          {abruf?.stand === 'fehlt' && (
            <p className="bildhinweis" role="alert">Dieses Bild ist nicht mehr im Vorrat, auf der Karte stehen volle Buchstaben. Du kannst ein anderes wählen oder es entfernen.</p>
          )}
          {abruf?.stand === 'gestoert' && (
            <div className="bildhinweis" role="alert">
              <p>Das Bild lässt sich gerade nicht laden. Gespeichert bleibt es trotzdem.</p>
              <button type="button" className="taste" onClick={() => { fokusFolgt.current = true; ladeBild(); }}>Erneut versuchen</button>
            </div>
          )}
          {abruf?.stand === 'da' && (
            <>
              <Ausschnitt key={bild.id} foto={abruf.foto} texte={texte} schrift={schrift} farben={farben} art={bild.art} punkt={bild.punkt} aendere={(punkt) => stelle({ punkt })} />
              <fieldset>
                <legend>Behandlung</legend>
                <div className="raster">
                  {BILDARTEN.map((art) => (
                    <label className="wahl" key={art.id}>
                      <input type="radio" name={`${id}-art`} checked={bild.art === art.id} onChange={() => stelle({ art: art.id })} />
                      <span>{art.name}<small>{ARTTEXT[art.id]}</small></span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </>
          )}
        </>
      )}
      <div className="tasten">
        {waehlbar && (
          <button type="button" className="taste" aria-expanded={offen} aria-controls={`${id}-auswahl`} onClick={schalte}>
            {offen ? 'Auswahl schließen' : bild ? 'Anderes Bild wählen' : 'Bild wählen'}
          </button>
        )}
        {bild && !amFenster && (
          <button type="button" className="taste" onClick={() => mitFokus(zeigeFenster)}>{dabei ? 'Bild bearbeiten' : 'Fenster wieder zeigen'}</button>
        )}
        {bild && <button type="button" className="taste" onClick={() => mitFokus(entferne)}>Bild entfernen</button>}
      </div>
      {geoeffnet && (
        <Bildauswahl
          id={`${id}-auswahl`} offen={offen && waehlbar} vorrat={vorrat} gewaehlt={bild?.id ?? ''} nimmAuf={nimmAuf} lade={ladeVorrat}
          waehle={(neu) => mitFokus(() => waehle(neu))}
        />
      )}
    </section>
  );
}
