'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { STANDARD_ANLASS, anlassZu } from '@/lib/anlass';
import { ZUSTAENDE, istVerschickt } from '@/lib/typen';
import Antwort from './Antwort';
import { Bald, Folgekarte, Fruehere, tageText } from './Geburtstagsinfo';
import KurzLink, { KeinKurzlink } from './KurzLink';
import Miniatur from './Miniatur';
import Sprachwechsel, { type Sprachmelder } from './Sprachwechsel';
import { zeitenVon, type Zeile } from './zeilen';

export default function Kompaktliste({ zeilen, onLies, ...melder }: { zeilen: readonly Zeile[]; onLies: (id: number) => void } & Sprachmelder) {
  if (zeilen.length === 0) return <p className="nichts">Keine Einträge in dieser Ansicht.</p>;
  return (
    // Safari liest eine Liste ohne Punkte sonst nicht als Liste vor.
    <ul className="liste" role="list">
      {zeilen.map((zeile) => <Eintrag key={zeile.e.id} zeile={zeile} onLies={onLies} {...melder} />)}
    </ul>
  );
}

function Eintrag({ zeile, onLies, ...melder }: { zeile: Zeile; onLies: (id: number) => void } & Sprachmelder) {
  const { e, anlass, fehlt, stand, antwort, bild, link, neu, tag } = zeile;
  const eintrag = useRef<HTMLLIElement>(null);

  // Rollt nur. Der Fokus bleibt im Formular, damit gleich der nächste Name folgen kann.
  useEffect(() => {
    if (neu) eintrag.current?.scrollIntoView({ block: 'nearest' });
  }, [neu]);

  const { verschickt, geoeffnet, danke } = zeitenVon(zeile);
  const aufrufe = e.aufrufe > 0 && `(${e.aufrufe === 1 ? '1\u00a0Aufruf' : `${e.aufrufe}\u00a0Aufrufe`})`;
  const zeiten = [
    tag && tag.inTagen >= 0 && `Geburtstag ${e.geburtstag}${tag.bald ? '' : `, ${tageText(tag.inTagen)}`}`,
    // Weihnachten ist der Normalfall und bleibt ungenannt, sonst stünde es in fast jedem Eintrag.
    anlass !== STANDARD_ANLASS && anlassZu(anlass).name,
    verschickt && `verschickt ${verschickt}`,
    (geoeffnet || aufrufe) && ['geöffnet', geoeffnet, aufrufe].filter(Boolean).join(' '),
    // Mit einer Antwort steht „Danke“ bei ihrem Zeitpunkt.
    !antwort.text && danke && `Danke ${danke}`,
  ].filter(Boolean);

  return (
    <li ref={eintrag} className={['eintrag', neu && 'neu-da', tag?.bald && 'bald'].filter(Boolean).join(' ')}>
      <Miniatur id={e.id} name={e.name} bild={bild} />
      <div className="eintrag-haupt">
        <div className="eintrag-kopf">
          <h2><Link className="person" href={`/versand/${e.id}`} prefetch={false}>{e.name}</Link></h2>
          <span className={`marke ${stand}`}>{ZUSTAENDE[stand]}</span>
        </div>
        {/* Ohne Kürzel zeigte der Link auf die allgemeine Karte. */}
        {link && !fehlt
          ? <KurzLink id={e.id} link={link} verschickt={istVerschickt(e)} />
          : <KeinKurzlink fehlt={fehlt} />}
        <Sprachwechsel e={e} zustand={stand} {...melder} />
      </div>
      {tag && (tag.bald || tag.teilt.length > 0 || tag.fruehere.length > 0 || tag.neuesJahr > 0) && (
        <div className="tagesinfo">
          <Bald zeile={zeile} />
          {tag.teilt.length > 0 && <span>teilt den Tag mit {tag.teilt.join(', ')}</span>}
          <Fruehere zeile={zeile} />
          <Folgekarte zeile={zeile} />
        </div>
      )}
      {zeiten.length > 0 && <div className="zeiten">{zeiten.join(' · ')}</div>}
      {antwort.text && <div className="rueck"><Antwort zeile={zeile} onLies={onLies} /></div>}
    </li>
  );
}
