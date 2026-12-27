'use client';

import { bildadresse } from '../bilder/angaben';
import type { Vorratsstand } from './bildabruf';

/** Der Vorrat zum Auswählen. Gibt es erst, wenn ihn jemand aufklappt, denn jedes Bild darin kostet ein Lesen. */
export default function Bildauswahl({ id, vorrat: { stand, bilder, fehler }, gewaehlt, mitOrt, waehle, lade }: {
  id: string;
  vorrat: Vorratsstand;
  /** ID des Fotos auf der Karte, leer ohne Foto. */
  gewaehlt: string;
  /** Die Karte hat einen Ort. Dann steht da, warum er aus diesen Bildern nicht kommt. */
  mitOrt: boolean;
  waehle: (id: string) => void;
  lade: () => void;
}) {
  return (
    <div id={id} className="bildauswahl">
      <h4 id={`${id}-vorrat`}>Meine Bilder</h4>
      {mitOrt && <p className="unter">Diese Fotos haben keine Ortsdaten mehr. Den Ort tippst du selbst.</p>}
      <p className="unter" role="status">
        {stand === 'laedt' && 'Deine Bilder werden geladen …'}
        {stand === 'da' && bilder.length === 0 && 'Noch keine Bilder. „Neues Foto“ legt das erste an.'}
      </p>
      {stand === 'fehler' && (
        <div className="meldung" role="alert">
          <p>Deine Bilder sind nicht zu sehen. {fehler}</p>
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
  );
}
