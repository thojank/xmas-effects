'use client';

import type { Vorratsbild } from '@/lib/bildspeicher';
import { bildadresse } from '../bilder/angaben';
import Hochladen from '../bilder/Hochladen';
import type { Vorratsstand } from './bildabruf';

/** Der Vorrat zum Auswählen, darüber der Weg für neue Fotos. Geschlossen bleibt alles stehen, damit ein Hochladen weiterläuft. */
export default function Bildauswahl({ id, offen, vorrat: { stand, bilder, fehler }, gewaehlt, waehle, nimmAuf, lade }: {
  id: string;
  offen: boolean;
  vorrat: Vorratsstand;
  /** ID des Bilds auf der Karte, leer ohne Bild. */
  gewaehlt: string;
  waehle: (id: string) => void;
  nimmAuf: (bild: Vorratsbild) => boolean;
  lade: () => void;
}) {
  return (
    <div id={id} className="bildauswahl" hidden={!offen}>
      <Hochladen onBild={nimmAuf} />
      <div>
        <h4 id={`${id}-vorrat`}>Aus dem Vorrat</h4>
        <p className="unter" role="status">
          {stand === 'laedt' && 'Der Vorrat wird geladen …'}
          {stand === 'da' && bilder.length === 0 && 'Noch keine Bilder. Oben lassen sich Fotos auswählen.'}
        </p>
        {stand === 'fehler' && (
          <div className="meldung" role="alert">
            <p>Der Vorrat ist nicht zu sehen. {fehler}</p>
            <button type="button" className="taste" onClick={lade}>Erneut versuchen</button>
          </div>
        )}
        {bilder.length > 0 && (
          <ul className="bildliste" aria-labelledby={`${id}-vorrat`}>
            {bilder.map((bild) => (
              <li key={bild.id}>
                <button type="button" aria-pressed={bild.id === gewaehlt} onClick={() => waehle(bild.id)}>
                  {/* Der Name steht darunter, deshalb kein eigener Alternativtext. */}
                  <img src={bildadresse(bild.id)} alt="" loading="lazy" decoding="async" />
                  <span>{bild.name}</span>
                  {bild.id === gewaehlt && <b>gewählt</b>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
