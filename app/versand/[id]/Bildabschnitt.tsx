'use client';

import { useId } from 'react';
import type { Plakattexte } from '@/components/szenen';
import { BILDARTEN, type Bildart, type Kartenbild } from '@/lib/bild';
import type { Einstellung } from '@/lib/karte';
import Ausschnitt from './Ausschnitt';
import type { Kartenbildstand } from './bildabruf';

const ARTTEXT: Readonly<Record<Bildart, string>> = {
  raster: 'Punkte wie im Druck',
  duoton: 'weiche Töne',
  schwelle: 'zwei klare Flächen',
};

/** Ausschnitt und Behandlung des Fotos, an der Seite „Fenster“. Gewählt und entfernt wird es im Abschnitt „Foto“. */
export default function Bildabschnitt({ einstellung: { farben, schrift }, bild, texte, abruf, stelle }: {
  einstellung: Einstellung;
  bild: Kartenbild;
  texte: Plakattexte;
  abruf: Kartenbildstand | null;
  stelle: (teil: Partial<Pick<Kartenbild, 'punkt' | 'art'>>) => void;
}) {
  const id = useId();
  // Warum es fehlt, steht schon in der Leiste darüber.
  if (abruf?.stand !== 'da') return null;
  return (
    <section className="bildabschnitt" aria-label="Das Foto auf dieser Seite">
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
    </section>
  );
}
