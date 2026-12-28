import type { ReactNode } from 'react';
import { bildspeicher } from '@/lib/bildspeicher';
import Navigation from '../Navigation';
import '../versand.css';
import Kartei from './Kartei';
import { alsListe, ladeKartei, namensfelderVon, pruefeZugang } from './laden';
import NochEinmal from './NochEinmal';
import './personen.css';

/** Der Rahmen mit der Liste. Er bleibt beim Wechsel der Person stehen, samt Suche, Filter und Meldung. */
export default async function Rahmen({ children }: { children: ReactNode }) {
  await pruefeZugang();
  const stand = await ladeKartei();
  return (
    <div className="versand per-seite">
      <header className="bau-kopf">
        <h1>Versand</h1>
        <Navigation hier="personen" bilder={bildspeicher() !== null} />
      </header>
      {'fehler' in stand ? (
        <>
          <p className="meldung" role="alert">Baserow antwortet nicht wie erwartet: {stand.fehler}</p>
          <NochEinmal />
        </>
      ) : (
        <>
          {stand.bestand.fehlendeFelder.length > 0 && (
            <div className="meldung">
              In Baserow fehlen Felder. Bis dahin stimmt diese Seite nicht. Bitte genau so anlegen:
              <ul>
                {stand.bestand.fehlendeFelder.map(({ tabelle, feld, typ }) => <li key={`${tabelle}: ${feld}`}><strong>{tabelle}: {feld}</strong> ({typ})</li>)}
              </ul>
            </div>
          )}
          <Kartei
            personen={alsListe(stand.bestand)}
            namensfelder={namensfelderVon(stand.bestand)}
            // Die neueste zuerst. Für sie legt am ehesten jemand Karten an.
            aussendungen={stand.bestand.aussendungen.toSorted((a, b) => b.jahr - a.jahr || b.id - a.id).map(({ id, titel, anlass }) => ({ id, titel, anlass }))}
          >
            {children}
          </Kartei>
        </>
      )}
    </div>
  );
}
