'use client';

import { useEffect, useState } from 'react';
import type { Kartenbildstand } from './bildabruf';
import type { Fotolauf } from './neuesfoto';

/** Das Foto der Karte und wie es zum gespeicherten Stand steht. */
export type Fotostand = {
  name: string;
  abruf: Kartenbildstand;
  /** Die Seite „Fenster“ ist auf der Karte. */
  dabei: boolean;
  /** Der Link zeigt genau dieses Foto schon. */
  gespeichert: boolean;
};

/** Aus den Bytes, die schon da sind. Über die Adresse käme das Bild noch einmal aus dem Speicher. */
function Vorschaubild({ blob }: { blob: Blob }) {
  const [adresse, setAdresse] = useState('');
  useEffect(() => {
    const neu = URL.createObjectURL(blob);
    setAdresse(neu);
    return () => URL.revokeObjectURL(neu);
  }, [blob]);
  // Der Name steht daneben, deshalb kein eigener Alternativtext.
  return adresse ? <img src={adresse} alt="" /> : null;
}

/** Was mit einem neuen Foto gerade geschieht. */
export function Fotofortschritt({ lauf, versucheErneut, verwirf }: { lauf: Fotolauf; versucheErneut: () => void; verwirf: () => void }) {
  return (
    <>
      <p className="unter fotolauf" role="status">{lauf.stand === 'laeuft' && `„${lauf.name}“: ${lauf.text}`}</p>
      {lauf.stand === 'laeuft' && <div className="tasten"><button type="button" className="taste" onClick={verwirf}>Hochladen abbrechen</button></div>}
      {lauf.stand === 'gescheitert' && (
        <div className="bildhinweis" role="alert">
          <p>„{lauf.name}“ ist nicht auf der Karte. {lauf.text}</p>
          <div className="tasten">
            {lauf.nochmal && <button type="button" className="taste" onClick={versucheErneut}>Erneut versuchen</button>}
            <button type="button" className="taste" onClick={verwirf}>Verstanden</button>
          </div>
        </div>
      )}
    </>
  );
}

/** Das gewählte Foto. Steht an jeder Station gleich da, damit beim Blättern niemand glaubt, es sei weg. */
export default function Fotoleiste({ foto: { name, abruf, dabei, gespeichert }, ungespeichert, amFenster, wahlOffen, sieh, anderes, entferne, ladeBild }: {
  foto: Fotostand;
  /** Der Satz, solange das Foto noch nicht gespeichert ist. */
  ungespeichert: string;
  /** Die Vorschau zeigt das Foto gerade. */
  amFenster: boolean;
  /** Ob „Neues Foto“ und „Aus meinen Bildern“ darunter offen sind. Fehlt an Stationen, an denen es sie nicht gibt. */
  wahlOffen?: boolean;
  sieh: () => void;
  anderes: () => void;
  entferne: () => void;
  ladeBild: () => void;
}) {
  return (
    <div className="fotoleiste">
      <div className="fotoleiste-bild">{abruf.stand === 'da' && <Vorschaubild blob={abruf.blob} />}</div>
      <div className="fotoleiste-text">
        <p><strong>{name || 'Foto aus deinen Bildern'}</strong></p>
        <p className="unter">{dabei ? 'Auf der Karte, Seite „Fenster“.' : 'Nicht auf der Karte, denn der Stil „Fenster“ ist abgewählt.'}</p>
        <p className="unter offen" role="status">{!gespeichert && ungespeichert}</p>
        {abruf.stand === 'laedt' && <p className="unter">Das Bild wird geladen …</p>}
      </div>
      {abruf.stand === 'fehlt' && (
        <p className="bildhinweis" role="alert">Dieses Foto ist nicht mehr in deinen Bildern, auf der Karte stehen volle Buchstaben. Du kannst ein anderes wählen oder es entfernen.</p>
      )}
      {abruf.stand === 'gestoert' && (
        <div className="bildhinweis" role="alert">
          <p>Das Foto lässt sich gerade nicht laden. Auf der Karte bleibt es trotzdem.</p>
          <button type="button" className="taste" onClick={ladeBild}>Erneut versuchen</button>
        </div>
      )}
      <div className="tasten">
        {!(amFenster && dabei) && <button type="button" className="taste" onClick={sieh}>{dabei ? 'Auf der Karte ansehen' : 'Fenster wieder zeigen'}</button>}
        <button type="button" className="taste" aria-expanded={wahlOffen} onClick={anderes}>Anderes Foto</button>
        <button type="button" className="taste" onClick={entferne}>Foto entfernen</button>
      </div>
    </div>
  );
}
