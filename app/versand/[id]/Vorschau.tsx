'use client';

import { useEffect, useRef, useState } from 'react';

type Props = {
  kuerzel: string;
  /** Aus `alsEntwurf`. Jede Änderung geht als Nachricht an die Karte im Rahmen. */
  entwurf: string;
  station: string;
  name: string;
  /** Die Karte wurde in der Vorschau weitergeblättert. */
  beiStation: (station: string) => void;
};

/** Nachricht aus components/Karte.tsx, nur im Vorschaumodus. */
function istKartenNachricht(d: unknown): d is { quelle: 'karte'; art: unknown; ab?: unknown } {
  return typeof d === 'object' && d !== null && 'quelle' in d && d.quelle === 'karte' && 'art' in d;
}

export default function Vorschau({ kuerzel, entwurf, station, name, beiStation }: Props) {
  const rahmen = useRef<HTMLIFrameElement>(null);
  // Der erste Stand steht in der Adresse, damit der Rahmen nicht kurz die gespeicherte Karte zeigt.
  const [anfang] = useState(() => `/${kuerzel}?vorschau=1&entwurf=${encodeURIComponent(entwurf)}&ab=${encodeURIComponent(station)}`);
  /** Station, an der die Karte im Rahmen steht. */
  const inKarte = useRef(station);
  const aktuell = useRef({ entwurf, station, beiStation });

  const sende = (nachricht: { ab: string; entwurf?: string }) =>
    rahmen.current?.contentWindow?.postMessage({ quelle: 'gestalten', ...nachricht }, window.location.origin);

  const springe = (ab: string) => {
    inKarte.current = ab;
    sende({ ab });
  };

  useEffect(() => {
    aktuell.current = { entwurf, station, beiStation };
  });

  // Vor „bereit“ hört die Karte noch nicht zu. Was hier verloren geht, holt die Antwort auf „bereit“ nach.
  // Mit einem Entwurf bleibt die Karte an ihrer Station, solange es sie noch gibt.
  useEffect(() => {
    sende({ entwurf, ab: aktuell.current.station });
  }, [entwurf]);

  // Erst nach dem Entwurf, sonst kennt die Karte eine neue Szene beim Sprung noch nicht.
  useEffect(() => {
    if (station !== inKarte.current) springe(station);
  }, [station]);

  useEffect(() => {
    const hoere = (ev: MessageEvent<unknown>) => {
      if (ev.origin !== window.location.origin || ev.source !== rahmen.current?.contentWindow || !istKartenNachricht(ev.data)) return;
      const { art, ab } = ev.data;
      if (art === 'bereit') {
        sende({ entwurf: aktuell.current.entwurf, ab: aktuell.current.station });
        springe(aktuell.current.station);
      }
      if (art === 'station' && typeof ab === 'string') {
        inKarte.current = ab;
        aktuell.current.beiStation(ab);
      }
    };
    window.addEventListener('message', hoere);
    return () => window.removeEventListener('message', hoere);
  }, []);

  return (
    <div className="geraet">
      <iframe ref={rahmen} src={anfang} title={`Vorschau der Karte für ${name}`} />
    </div>
  );
}
