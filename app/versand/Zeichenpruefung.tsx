'use client';

import { useEffect, useState } from 'react';
import { findeZeichen, ladeUmriss } from '@/components/umriss';
import { schriftZu } from '@/lib/schriften';

/** Sagt, welche Zeichen der Plakate die gewählte Schrift nicht kennt. Sonst fielen sie stumm weg oder verlören ihren Akzent. */
export default function Zeichenpruefung({ schrift, texte }: { schrift: string; texte: readonly string[] }) {
  const alles = texte.join(' ');
  const [befund, setBefund] = useState<{ zeichen: string; statt: string }[]>([]);

  useEffect(() => {
    let gilt = true;
    void ladeUmriss(schrift, [alles]).then((umriss) => {
      if (!gilt) return;
      const zeichen = [...new Set(alles.normalize('NFC').replace(/\s/g, ''))];
      // Ohne Umrisse zeigt die Karte ihr Ersatzplakat in einer Systemschrift, dort fehlt nichts.
      setBefund(umriss ? zeichen.filter((z) => !umriss.zeichen.has(z)).map((z) => ({ zeichen: z, statt: findeZeichen(umriss, z).join('') })) : []);
    });
    return () => {
      gilt = false;
    };
  }, [schrift, alles]);

  return (
    <p className="zeichenpruefung" role="status">
      {befund.length > 0 && `${schriftZu(schrift).name} kennt nicht alle Zeichen: ${befund.map(({ zeichen, statt }) => (statt ? `statt „${zeichen}“ steht auf den Plakaten „${statt}“` : `„${zeichen}“ fehlt auf den Plakaten`)).join(', ')}.`}
    </p>
  );
}
