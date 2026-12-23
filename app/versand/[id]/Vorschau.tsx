'use client';

import { useEffect, useRef, useState } from 'react';

type Props = {
  kuerzel: string;
  /** Aus `alsEntwurf`. Ändert er sich, lädt die Vorschau kurz darauf neu. */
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
  const adresse = (ab: string) => `/${kuerzel}?vorschau=1&entwurf=${encodeURIComponent(entwurf)}&ab=${encodeURIComponent(ab)}`;
  const [anfang] = useState(() => adresse(station));
  /** Entwurf, den der Rahmen zeigt oder gerade lädt. */
  const geladen = useRef(entwurf);
  /** Station, an der die Karte im Rahmen steht. */
  const inKarte = useRef(station);
  const aktuell = useRef({ station, beiStation });

  const springe = (ab: string) => {
    inKarte.current = ab;
    rahmen.current?.contentWindow?.postMessage({ quelle: 'gestalten', ab }, window.location.origin);
  };

  useEffect(() => {
    aktuell.current = { station, beiStation };
  });

  useEffect(() => {
    // Steht ein Neuladen aus, kennt die alte Karte die Station vielleicht noch nicht. `ab` nimmt sie dann mit.
    if (entwurf === geladen.current) {
      if (station !== inKarte.current) springe(station);
      return;
    }
    const warte = setTimeout(() => {
      geladen.current = entwurf;
      inKarte.current = aktuell.current.station;
      // `replace` statt eines neuen `src`: Sonst käme für jede Änderung ein Schritt in den Verlauf,
      // und „Zurück“ im Browser führte nur durch alte Vorschauen.
      rahmen.current?.contentWindow?.location.replace(adresse(aktuell.current.station));
    }, 500);
    return () => clearTimeout(warte);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entwurf, station]);

  useEffect(() => {
    const hoere = (ev: MessageEvent<unknown>) => {
      if (ev.origin !== window.location.origin || ev.source !== rahmen.current?.contentWindow || !istKartenNachricht(ev.data)) return;
      const { art, ab } = ev.data;
      if (art === 'bereit') springe(aktuell.current.station);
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
