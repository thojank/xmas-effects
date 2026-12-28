'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { STANDARD_ANLASS, anlassZu } from '@/lib/anlass';
import { ZUSTAENDE } from '@/lib/typen';
import Antwort from './Antwort';
import { Bald, Folgekarte, Fruehere, tageText } from './Geburtstagsinfo';
import KarteLoeschen from './KarteLoeschen';
import { Linkangabe } from './KurzLink';
import Miniatur from './Miniatur';
import Sprachwechsel, { type Sprachmelder } from './Sprachwechsel';
import { loeschkarteZu, zeitenVon, type Kartenmelder, type Zeile } from './zeilen';

type Melder = { onLies: (id: number) => void } & Sprachmelder & Kartenmelder;

export default function Kompaktliste({ zeilen, ...melder }: { zeilen: readonly Zeile[] } & Melder) {
  if (zeilen.length === 0) return <p className="nichts">Keine Einträge in dieser Ansicht.</p>;
  return (
    // Safari liest eine Liste ohne Punkte sonst nicht als Liste vor.
    <ul className="liste" role="list">
      {zeilen.map((zeile, i) => <Eintrag key={zeile.e.id} zeile={zeile} nachbar={(zeilen[i + 1] ?? zeilen[i - 1])?.e.id ?? null} {...melder} />)}
    </ul>
  );
}

/** `nachbar` ist die Karte darunter, bei der letzten die darüber. */
function Eintrag({ zeile, nachbar, onLies, onGeloescht, onFolgekarte, ...melder }: { zeile: Zeile; nachbar: number | null } & Melder) {
  const { e, anlass, stand, antwort, bild, neu, tag, angaben } = zeile;
  const eintrag = useRef<HTMLLIElement>(null);

  // Rollt nur. Der Fokus bleibt im Formular, damit gleich der nächste Name folgen kann.
  useEffect(() => {
    if (neu) eintrag.current?.scrollIntoView({ block: 'nearest' });
  }, [neu]);

  const { verschickt, geoeffnet, danke } = zeitenVon(zeile);
  const aufrufe = e.aufrufe > 0 && `(${e.aufrufe === 1 ? '1\u00a0Aufruf' : `${e.aufrufe}\u00a0Aufrufe`})`;
  const zeiten = [
    tag && tag.inTagen >= 0 && `Geburtstag ${tag.geburtstag}${tag.bald ? '' : `, ${tageText(tag.inTagen)}`}`,
    // Weihnachten ist der Normalfall und bleibt ungenannt, sonst stünde es in fast jedem Eintrag.
    // Im neuen Modell sagt es der Titel der Aussendung.
    angaben ? angaben.aussendung : anlass !== STANDARD_ANLASS && anlassZu(anlass).name,
    e.bezug?.fest && 'Karte steht fest',
    verschickt && `verschickt ${verschickt}`,
    (geoeffnet || aufrufe) && ['geöffnet', geoeffnet, aufrufe].filter(Boolean).join(' '),
    // Mit einer Antwort steht „Danke“ bei ihrem Zeitpunkt.
    !antwort.text && danke && `Danke ${danke}`,
  ].filter(Boolean);

  const name = <h2><Link className="person" href={`/versand/${e.id}`} prefetch={false}>{e.name}</Link></h2>;
  const sprachwechsel = <Sprachwechsel e={e} zustand={stand} {...melder} />;
  return (
    <li ref={eintrag} data-karte={angaben ? e.id : undefined} className={['eintrag', neu && 'neu-da', tag?.bald && 'bald'].filter(Boolean).join(' ')}>
      <Miniatur id={e.id} name={e.name} bild={bild} beschriftung={angaben?.ohneName ? `${e.name} gestalten` : undefined} />
      <div className="eintrag-haupt">
        <div className="eintrag-kopf">
          {angaben?.voll || angaben?.merkmal ? (
            <div className="eintrag-wer">
              {name}
              {angaben.voll && <small className="voll">{angaben.voll}</small>}
              {angaben.merkmal && <small>{angaben.merkmal}</small>}
            </div>
          ) : name}
          <span className={`marke ${stand}`}>{ZUSTAENDE[stand]}</span>
          {angaben?.marken.map((marke) => <span key={marke} className="kartenmarke">{marke}</span>)}
        </div>
        <Linkangabe zeile={zeile} />
        {angaben ? (
          <div className="eintrag-tasten">
            {sprachwechsel}
            <KarteLoeschen karte={loeschkarteZu(zeile)} onGeloescht={(text) => onGeloescht(text, e.id, nachbar)} />
          </div>
        ) : sprachwechsel}
      </div>
      {tag && (tag.bald || tag.teilt.length > 0 || tag.fruehere.length > 0 || tag.neuesJahr > 0) && (
        <div className="tagesinfo">
          <Bald zeile={zeile} />
          {tag.teilt.length > 0 && <span>teilt den Tag mit {tag.teilt.join(', ')}</span>}
          <Fruehere zeile={zeile} />
          <Folgekarte zeile={zeile} onFolgekarte={onFolgekarte} onFehler={melder.onFehler} />
        </div>
      )}
      {zeiten.length > 0 && <div className="zeiten">{zeiten.join(' · ')}</div>}
      {antwort.text && <div className="rueck"><Antwort zeile={zeile} onLies={onLies} /></div>}
    </li>
  );
}
