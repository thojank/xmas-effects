'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { Loeschfolgen } from '@/lib/daten';
import { LOESCHFOLGEN } from '../KarteLoeschen';
import Rueckfrage from '../Rueckfrage';
import { loescheEndgueltig, type Personenergebnis } from './aktionen';
import { kartenzahl } from './angaben';
import { useKartei } from './zugang';

type Frage = {
  art: 'erste' | 'veraltet' | 'abgebrochen';
  /** Was der Dialog nennt. Genau dem stimmt zu, wer bestätigt. */
  folgen: Loeschfolgen;
  /** Steht über den Zahlen: warum noch einmal gefragt wird und wie weit das Löschen kam. */
  vorweg: string;
  /** Titel des Dialogs. */
  titel: string;
  /** Jede Karte, die seit der ersten Frage genannt war, und ob sie eine Antwort hatte. */
  gesamt: ReadonlyMap<number, boolean>;
  /** Ein früherer Versuch brach ab. */
  mehrfach: boolean;
  /** Zählt mit, damit jede neue Frage als neuer Dialog aufgeht. */
  runde: number;
};

const UNTERBROCHEN: Personenergebnis = { art: 'abgebrochen', geloescht: null, rest: null, grund: 'Der Server ist nicht erreichbar.' };

const antwortzahl = (anzahl: number) => (anzahl === 0 ? 'keine Antwort' : anzahl === 1 ? '1 Antwort' : `${anzahl} Antworten`);
const linkzahl = (anzahl: number) => (anzahl === 0 ? 'kein verschickter Link' : anzahl === 1 ? '1 verschickter Link' : `${anzahl} verschickte Links`);

/** Wie weit das Löschen kam. Die Person geht immer zuletzt. */
function standNach(name: string, { geloescht, rest }: Extract<Personenergebnis, { art: 'abgebrochen' }>): string {
  if (geloescht === null) return 'Wie viel schon gelöscht ist, ist unbekannt.';
  if (geloescht === 0) return `Es ist nichts gelöscht, ${name} ist noch da.`;
  const weg = geloescht === 1 ? '1 Karte ist gelöscht' : `${geloescht} Karten sind gelöscht`;
  if (!rest) return `${weg}. Ob ${name} noch da ist, ist unbekannt.`;
  const uebrig = rest.karten.length;
  return `${weg}. ${name} ist noch da${uebrig ? `, dazu ${kartenzahl(uebrig)}` : ''}.`;
}

/** Der Knopf „Endgültig löschen …“ samt Rückfrage. Steht nur bei archivierten Personen. */
export default function PersonLoeschen({ id, name, folgen }: { id: number; name: string; folgen: Loeschfolgen }) {
  const router = useRouter();
  const { nachLoeschen } = useKartei();
  const [frage, setFrage] = useState<Frage | null>(null);
  const [laeuft, starte] = useTransition();

  const schliesse = () => {
    setFrage(null);
    // Die Seite dahinter zeigt noch den alten Stand.
    if (frage && frage.art !== 'erste') router.refresh();
  };

  const mitGenannten = (gesamt: Frage['gesamt'], { karten }: Loeschfolgen) => new Map([...gesamt, ...karten.map((karte) => [karte.id, karte.antwort] as const)]);

  const loesche = ({ folgen: genannt, runde, gesamt, mehrfach }: Frage) => starte(async () => {
    const ergebnis = await loescheEndgueltig(id, genannt.karten).catch(() => UNTERBROCHEN);
    if (ergebnis.art === 'geloescht') {
      // Nach einem Abbruch zählt der letzte Versuch nur noch den Rest. Weg ist aber alles, was je genannt war.
      const karten = mehrfach ? gesamt.size : ergebnis.karten;
      const antworten = mehrfach ? [...gesamt.values()].filter(Boolean).length : ergebnis.antworten;
      const dazu = [karten > 0 && kartenzahl(karten), antworten > 0 && antwortzahl(antworten)].filter(Boolean).join(' und ');
      setFrage(null);
      nachLoeschen(id, `${name} ist endgültig gelöscht${dazu && `, dazu ${dazu}`}.`);
    } else if (ergebnis.art === 'veraltet') {
      const { karten, verschickt, antworten } = ergebnis;
      const folgen = { karten, verschickt, antworten };
      setFrage({
        art: 'veraltet', folgen, runde: runde + 1, titel: `${name} endgültig löschen?`, gesamt: mitGenannten(gesamt, folgen), mehrfach,
        vorweg: 'Inzwischen ist eine Karte, ein verschickter Link oder eine Antwort dazugekommen. Es ist noch nichts gelöscht. Das sind die neuen Zahlen.',
      });
    } else {
      const folgen = ergebnis.rest ?? genannt;
      setFrage({
        art: 'abgebrochen', folgen, runde: runde + 1, gesamt: mitGenannten(gesamt, folgen), mehrfach: true,
        titel: ergebnis.geloescht === 0 ? 'Das Löschen hat nicht geklappt' : 'Das Löschen ist nicht fertig',
        vorweg: `${standNach(name, ergebnis)} ${ergebnis.grund}${ergebnis.geloescht === 0 ? '' : ' Ein zweiter Versuch räumt den Rest auf.'}`,
      });
    }
  });

  return (
    <>
      <button type="button" className="taste bau-gefahr" onClick={() => setFrage({ art: 'erste', folgen, vorweg: '', titel: `${name} endgültig löschen?`, gesamt: mitGenannten(new Map(), folgen), mehrfach: false, runde: 0 })}>Endgültig löschen …</button>
      {frage && (
        <Rueckfrage
          key={frage.runde}
          titel={frage.titel}
          knoepfe={[{ text: frage.art === 'abgebrochen' ? 'Noch einmal versuchen' : 'Endgültig löschen', art: 'gefahr', bleibt: true, tu: () => loesche(frage) }]}
          laeuft={laeuft ? 'Wird gelöscht …' : ''}
          onZu={schliesse}
        >
          {frage.vorweg && <p className="bau-wichtig">{frage.vorweg}</p>}
          <p>Zu {name} gehören:</p>
          <ul>
            <li>{kartenzahl(frage.folgen.karten.length)}</li>
            <li>{linkzahl(frage.folgen.verschickt)}</li>
            <li>{antwortzahl(frage.folgen.antworten)}</li>
          </ul>
          {LOESCHFOLGEN.map((satz) => <p key={satz}>{satz}</p>)}
        </Rueckfrage>
      )}
    </>
  );
}
