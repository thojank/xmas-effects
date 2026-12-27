'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ZUSTAENDE } from '@/lib/typen';
import KarteLoeschen from '../KarteLoeschen';
import Miniatur from '../Miniatur';
import type { Blattkarte } from './laden';
import { useKartei } from './zugang';

/** Alle Karten einer Person, die der neuesten Aussendung zuerst. */
export default function Kartenliste({ name, karten }: { name: string; karten: readonly Blattkarte[] }) {
  const { melde } = useKartei();
  const titel = useRef<HTMLHeadingElement>(null);
  const geradeGeloescht = useRef(false);

  // Der Knopf, der gelöscht hat, verschwindet mit seiner Karte. Von der Überschrift geht es mit den übrigen weiter. Erst
  // hier: Solange der Dialog offen ist, nimmt nichts dahinter den Fokus an, und beim Schließen bekäme ihn wieder der Knopf.
  useEffect(() => {
    if (geradeGeloescht.current) titel.current?.focus();
    geradeGeloescht.current = false;
  }, [karten]);

  return (
    <section aria-labelledby="per-karten">
      <h3 id="per-karten" ref={titel} tabIndex={-1}>Karten</h3>
      {karten.length === 0 ? <p className="per-niemand">Noch keine Karte.</p> : (
        <ul className="per-karten" role="list">
          {karten.map((karte) => (
            <li key={karte.id}>
              <Miniatur id={karte.id} name={karte.name || name} bild={karte.bild} />
              <div>
                <b>{karte.titel}</b>
                <span className={`marke ${karte.stand}`}>{ZUSTAENDE[karte.stand]}</span>{' '}
                {karte.kuerzel ? <span className="link">/{karte.kuerzel}</span> : <small>Der Kurzlink entsteht beim nächsten Öffnen der Übersicht.</small>}
                {karte.hinweis && <p className="per-hinweis">{karte.hinweis}</p>}
                {/* Reiner Text von außen. React gibt ihn maskiert aus, Zeilenumbrüche setzt das Stylesheet. */}
                {karte.antwort && <p className="per-antwort"><span className="nur-vorleser">Antwort: </span>{karte.antwort}</p>}
              </div>
              <div className="tasten">
                <Link className="taste" href={`/versand/${karte.id}`} prefetch={false}>
                  Gestalten<span className="nur-vorleser">: {karte.titel}{karte.kuerzel && `, Kurzlink ${karte.kuerzel}`}</span>
                </Link>
                <KarteLoeschen
                  karte={{ id: karte.id, name, kuerzel: karte.kuerzel, verschickt: karte.verschickt, antwort: karte.antwort !== '', aussendung: karte.titel }}
                  onGeloescht={(text) => {
                    melde({ text });
                    titel.current?.focus();
                    // Nimmt sie ihn noch nicht an, steht der Dialog noch davor. Dann holt es der Effekt oben nach.
                    geradeGeloescht.current = document.activeElement !== titel.current;
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
