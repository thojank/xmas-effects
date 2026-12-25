'use client';

import { useCallback, useState } from 'react';
import { zeitenVon, type Zeile } from './zeilen';

export default function Antwort({ zeile, onLies }: { zeile: Zeile; onLies: (id: number) => void }) {
  const [laeuftUeber, setLaeuftUeber] = useState(false);
  const { text } = zeile.antwort;

  // Gemessen statt gezählt: Ob zwei Zeilen reichen, hängt an Umbrüchen, Breite und Schrift.
  // Hängt mit Absicht am Text. Ein neuer Text kann bei gleicher Größe überlaufen, das meldete der Beobachter nicht.
  const beobachte = useCallback((el: HTMLSpanElement | null) => {
    if (!el || !text) return;
    let da = true;
    const miss = () => { if (da) setLaeuftUeber(el.scrollHeight > el.clientHeight + 1); };
    const beobachter = new ResizeObserver(miss);
    beobachter.observe(el);
    // Auch der Wechsel von der Ersatzschrift ändert die Umbrüche, ohne dass sich die Größe ändern muss.
    void document.fonts.ready.then(miss);
    return () => { da = false; beobachter.disconnect(); };
  }, [text]);

  const zeiten = zeitenVon(zeile);
  const wann = [zeiten.antwort, zeiten.danke && `Danke ${zeiten.danke}`].filter(Boolean);
  // Reiner Text von außen. React gibt ihn maskiert aus, Zeilenumbrüche setzt das Stylesheet.
  const inhalt = <span className="antwort-kurz" ref={beobachte}>{text}</span>;

  return (
    <>
      {text && (laeuftUeber ? (
        <button
          type="button"
          className="antwort"
          aria-haspopup="dialog"
          onClick={(ev) => {
            // Safari gibt angeklickten Knöpfen keinen Fokus. Ohne ihn fände der Dialog beim Schließen nicht zurück.
            ev.currentTarget.focus();
            onLies(zeile.e.id);
          }}
        >
          {inhalt}
        </button>
      ) : <p className="antwort">{inhalt}</p>)}
      {wann.length > 0 && <span className="wann">{wann.join(' · ')}</span>}
    </>
  );
}
