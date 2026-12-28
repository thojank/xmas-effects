'use client';

import { memo } from 'react';
import Link from 'next/link';
import { ZUSTAENDE } from '@/lib/typen';
import { kartenwort } from './angaben';
import type { Rasterperson, Rasterspalte } from './raster';

/** Eine Person im Raster. Gemerkt, damit ein Häkchen nicht hunderte Zeilen neu rechnet. */
function Rasterzeile({ person, spalten, gezeigt, gewaehlt, onWahl }: {
  person: Rasterperson;
  spalten: readonly Rasterspalte[];
  /** Die Spalte, die auf schmalen Schirmen zu sehen ist. */
  gezeigt: number;
  gewaehlt: boolean;
  onWahl: (person: Rasterperson, an: boolean) => void;
}) {
  const { id, name, voll, genannt, angabe, hier, gesperrt, frueher } = person;
  const schon = hier === 0 ? '' : hier === 1 ? 'hat schon eine Karte' : `hat schon ${kartenwort(hier)}`;
  return (
    <tr>
      <th className="aus-wer" scope="row"><strong>{name}</strong>{voll && <small className="aus-voll">{voll}</small>}<small>{angabe}</small></th>
      {spalten.map((spalte) => {
        const karte = frueher[spalte.id];
        return (
          <td key={spalte.id} className={spalte.id === gezeigt ? 'aus-spalte aus-gezeigt' : 'aus-spalte'}>
            {karte ? <span className={`marke ${karte.stand}`}>{ZUSTAENDE[karte.stand]}</span> : <span className="aus-keine">keine</span>}
            {karte && karte.anzahl > 1 && <small>{kartenwort(karte.anzahl)}</small>}
          </td>
        );
      })}
      <td className="aus-ziel">
        {gesperrt ? (
          <span className="aus-gesperrt">
            {schon && <span>{schon}</span>}
            <span>Geburtstag fehlt</span>
            <Link href={`/versand/personen/${id}?feld=geburtstag`} prefetch={false} aria-label={`Geburtstag von ${genannt} eintragen`}>eintragen</Link>
          </span>
        ) : (
          <label className="aus-setzen">
            <input type="checkbox" checked={gewaehlt} aria-label={`${genannt} auswählen${schon && `, ${schon}`}`} onChange={(ev) => onWahl(person, ev.target.checked)} />
            <span>{schon}</span>
          </label>
        )}
      </td>
    </tr>
  );
}

export default memo(Rasterzeile);
