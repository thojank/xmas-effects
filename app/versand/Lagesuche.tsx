'use client';

import { useId, useState } from 'react';
import type { Ortstreffer } from '@/lib/ort';
import { gradText, hatLage, type Ortsformular } from './Ortsfelder';
import { useOrtssuche } from './ortssuche';
import Trefferliste, { Dienstangabe } from './Trefferliste';

/**
 * Sucht Breite und Länge zum getippten Ort, wenn sie fehlen. Übernommen wird nur die Lage. Nach der Wahl bleiben Knopf und
 * Treffer stehen, damit sich eine falsche gleich ändern lässt. Lagen aus einem Foto oder von Hand rührt die Suche nicht an.
 */
export default function Lagesuche({ ort, aendere }: { ort: Ortsformular; aendere: (teil: Partial<Ortsformular>) => void }) {
  const [gewaehlt, setGewaehlt] = useState<Ortstreffer | null>(null);
  const { treffer, meldung, sucht, zuletzt, suche } = useOrtssuche({
    ohneOrt: 'Mit einer Ziffer im Ort geht es nicht.',
    gestoert: 'Breite und Länge lassen sich auch tippen.',
    ohneTreffer: ort.region.trim() || ort.land.trim() ? 'Versuch es ohne Region und Land oder tippe Breite und Länge.' : 'Breite und Länge lassen sich auch tippen.',
  });
  const hinweis = useId();

  const name = ort.name.trim();
  // Mit Komma getrennt, damit der Server jeden Teil für sich prüft. „Berlin, Berlin“ fragt nur nach „Berlin“.
  const text = name && [...new Set([name, ort.region.trim(), ort.land.trim()])].filter(Boolean).join(', ');
  const ausSuche = gewaehlt !== null && ort.breite === gradText(gewaehlt.breite) && ort.laenge === gradText(gewaehlt.laenge);
  if (hatLage(ort) && !ausSuche) return <small className="lagesuche">Andere Lage suchen: erst Breite und Länge leeren.</small>;

  // Wer Ort, Region oder Land ändert, sieht die Treffer zum alten Text nicht mehr.
  const passend = zuletzt === text ? treffer : [];
  const gedrueckt = ausSuche && passend.includes(gewaehlt) ? gewaehlt : null;

  const waehle = (neu: Ortstreffer) => {
    setGewaehlt(neu);
    aendere({ breite: gradText(neu.breite), laenge: gradText(neu.laenge), entfernung: undefined });
  };

  return (
    <div className="ortssuche lagesuche">
      <button type="button" className="taste" aria-disabled={!text || text === sucht} aria-describedby={hinweis} onClick={() => void suche(text)}>Lage suchen</button>
      <span role="status">
        {gedrueckt ? `Lage von „${gedrueckt.name}“ übernommen. Erst „Speichern“ macht sie fest.` : zuletzt === text && meldung}
      </span>
      <Trefferliste treffer={passend} gewaehlt={gedrueckt} waehle={waehle} />
      <small id={hinweis}>
        {name ? 'Übernommen werden nur Breite und Länge. ' : 'Erst den Ort eintragen. '}
        Beim Suchen gehen Ort, Region und Land einmal an <Dienstangabe />
      </small>
    </div>
  );
}
