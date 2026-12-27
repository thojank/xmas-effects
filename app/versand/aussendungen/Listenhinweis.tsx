'use client';

import { useEffect, useState } from 'react';
import Rueckmeldung from '../Rueckmeldung';

const TEXTE = {
  unbekannt: 'Diese Aussendung gibt es nicht. Vielleicht ist sie gelöscht.',
  geloescht: 'Die Aussendung ist gelöscht.',
} as const;

/** Sagt auf der Liste, warum man dort gelandet ist. */
export default function Listenhinweis({ art }: { art: keyof typeof TEXTE }) {
  const [offen, setOffen] = useState(true);

  // Der Knopf, der gelöscht hat, ist mit seiner Seite verschwunden. Von der Überschrift aus geht es weiter.
  useEffect(() => { document.getElementById('aus-titel')?.focus(); }, []);

  const schliesse = () => {
    setOffen(false);
    // Damit die Meldung beim Neuladen oder Zurückgehen nicht noch einmal kommt.
    window.history.replaceState(null, '', '/versand/aussendungen');
  };

  return offen && <Rueckmeldung text={TEXTE[art]} art={art === 'unbekannt' ? 'fehler' : undefined} onZu={schliesse} />;
}
