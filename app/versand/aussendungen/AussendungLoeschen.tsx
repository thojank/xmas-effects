'use client';

import { useState, useTransition } from 'react';
import { unstable_rethrow } from 'next/navigation';
import Rueckfrage from '../Rueckfrage';
import { loescheLeereAussendung } from './aktionen';

/** Löschen geht nur ohne Karten. Sonst steht der Grund da statt eines Knopfs, der nichts kann. */
export default function AussendungLoeschen({ id, titel, karten }: { id: number; titel: string; karten: number }) {
  const [fragt, setFragt] = useState(false);
  const [fehler, setFehler] = useState('');
  const [laeuft, starte] = useTransition();

  const loesche = () => starte(async () => {
    let grund: string;
    try {
      // Gelingt es, leitet der Server auf die Liste.
      grund = await loescheLeereAussendung(id);
    } catch (f) {
      unstable_rethrow(f);
      grund = 'Der Server ist nicht erreichbar. Ob die Aussendung gelöscht ist, ist unbekannt. Bitte die Seite neu laden.';
    }
    setFehler(grund);
    setFragt(false);
  });

  return (
    <section className="aus-loeschen">
      {karten > 0 ? (
        <p>Löschen lässt sich diese Aussendung erst, wenn sie keine Karte mehr hat. Noch {karten === 1 ? 'ist es 1' : `sind es ${karten}`}.</p>
      ) : (
        <button type="button" className="taste bau-gefahr" onClick={() => { setFehler(''); setFragt(true); }}>Aussendung löschen …</button>
      )}
      {fehler && <p className="meldung" role="alert">{fehler}</p>}
      {fragt && (
        <Rueckfrage
          titel={`„${titel}“ löschen?`}
          knoepfe={[{ text: 'Aussendung löschen', art: 'gefahr', bleibt: true, tu: loesche }]}
          laeuft={laeuft ? 'Wird gelöscht …' : ''}
          onZu={() => setFragt(false)}
        >
          <p>Sie hat keine Karte. Mit ihr geht die Grundgestaltung verloren.</p>
          <p>Die App holt nichts zurück. In Baserow liegt Gelöschtes noch drei Tage im Papierkorb.</p>
        </Rueckfrage>
      )}
    </section>
  );
}
