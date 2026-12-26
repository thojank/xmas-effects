'use client';

import { useEffect, useId, useOptimistic, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { merkeKopiert, setzeVerschickt } from './aktionen';

export default function KurzLink({ id, link, verschickt }: { id: number; link: string; verschickt: boolean }) {
  const router = useRouter();
  const linkId = useId();
  const linkText = useRef<HTMLSpanElement>(null);
  const [meldung, setMeldung] = useState('');
  const [fehler, setFehler] = useState('');
  const [kopien, setKopien] = useState(0);
  const [laeuft, starte] = useTransition();
  // Der Schalter springt sofort um und fällt zurück, wenn das Speichern scheitert.
  const [an, setAn] = useOptimistic(verschickt);

  // „Link kopiert“ verschwindet nach kurzer Zeit, sonst stünde es irgendwann in jeder Zeile.
  useEffect(() => {
    if (!kopien) return;
    const warte = setTimeout(() => setMeldung(''), 4000);
    return () => clearTimeout(warte);
  }, [kopien]);

  const speichere = (aktion: () => Promise<string>, sofort?: () => void) =>
    starte(async () => {
      sofort?.();
      const antwort = await aktion().catch(() => 'Der Server ist nicht erreichbar. Der Status ist nicht gespeichert.');
      setFehler(antwort);
      if (!antwort) router.refresh();
    });

  const kopiere = async () => {
    if (laeuft) return;
    setFehler('');
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Ohne https oder ohne Erlaubnis gibt es keine Zwischenablage. Dann bleibt das Kopieren von Hand.
      if (linkText.current) window.getSelection()?.selectAllChildren(linkText.current);
      setKopien(0);
      setMeldung('Der Browser erlaubt das Kopieren hier nicht. Der Link ist markiert, bitte von Hand kopieren.');
      return;
    }
    setMeldung('Link kopiert');
    setKopien((n) => n + 1);
    speichere(() => merkeKopiert(id));
  };

  const schalte = (neu: boolean) => {
    if (laeuft) return;
    setFehler('');
    speichere(() => setzeVerschickt(id, neu), () => setAn(neu));
  };

  // aria-disabled statt disabled: Ein gesperrtes Element verlöre beim Speichern den Tastaturfokus.
  return (
    <div className="kurzlink">
      <span className="link" id={linkId} ref={linkText}>{link}</span>
      <button type="button" className="taste" aria-describedby={linkId} aria-disabled={laeuft} onClick={kopiere}>Kopieren</button>
      <label className="schalter">
        <input
          type="checkbox"
          role="switch"
          checked={an}
          aria-describedby={linkId}
          aria-disabled={laeuft}
          onChange={(ev) => schalte(ev.target.checked)}
        />
        Verschickt
      </label>
      <span className="rueckmeldung" role="status">{meldung}</span>
      {fehler && <p className="meldung" role="alert">{fehler}</p>}
    </div>
  );
}

/** Steht an der Stelle des Kurzlinks, solange ihn niemand verschicken soll. */
export function KeinKurzlink({ fehlt }: { fehlt: string }) {
  return (
    <small>
      {fehlt
        ? `Zum Verschicken fehlt noch ${fehlt}. Er lässt sich unter „Karte gestalten“ eintragen, ein Klick auf den Namen führt hin.`
        : 'Noch kein Kurzlink. Er entsteht beim nächsten Laden dieser Seite.'}
    </small>
  );
}
