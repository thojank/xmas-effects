'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import type { Miniaturbild } from '@/lib/miniatur';

export default function Miniatur({ id, name, bild }: { id: number; name: string; bild: Miniaturbild }) {
  // Gemerkt wird die Adresse, nicht nur der Fehler: Eine neue Adresse ist so von selbst ein neuer Versuch.
  const [kaputt, setKaputt] = useState('');

  // Scheitert das Bild, bevor React die Seite übernommen hat, kommt `onError` nie an.
  const pruefe = useCallback((el: HTMLImageElement | null) => {
    if (el?.complete && el.naturalWidth === 0) setKaputt(el.getAttribute('src') ?? '');
  }, []);

  return (
    // Ohne Vorabladen, sonst fragt jede sichtbare Zeile den Server nach ihrer Gestaltungsseite.
    <Link className="mini" href={`/versand/${id}`} prefetch={false} aria-label={`Karte für ${name} gestalten`} style={{ background: bild.grund }}>
      {/* Kein next/image: Das SVG ist schon klein und liegt hinter der Anmeldung, die der Bilddienst nicht mitschickt. */}
      {kaputt !== bild.adresse && (
        <img ref={pruefe} src={bild.adresse} alt="" width={48} height={96} loading="lazy" onError={() => setKaputt(bild.adresse)} />
      )}
    </Link>
  );
}
