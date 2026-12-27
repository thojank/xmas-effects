import Link from 'next/link';
import type { Bestand } from '@/lib/daten';

/** Fehlt in Baserow ein Feld, können Zahlen und Häkchen hier falsch sein. Was zu tun ist, steht auf der Übersicht. */
export default function Feldwarnung({ felder }: { felder: Bestand['fehlendeFelder'] }) {
  if (!felder.length) return null;
  return (
    <p className="meldung">
      In Baserow {felder.length === 1 ? 'fehlt ein Feld' : `fehlen ${felder.length} Felder`}. Was hier steht, kann deshalb unvollständig sein.{' '}
      <Link href="/versand" prefetch={false}>{felder.length === 1 ? 'Welches Feld fehlt' : 'Welche Felder fehlen'}, steht in der Übersicht</Link>
    </p>
  );
}
