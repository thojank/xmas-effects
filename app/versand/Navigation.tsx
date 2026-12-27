import Link from 'next/link';
import './bausteine.css';

const ZIELE = [
  { id: 'uebersicht', name: 'Übersicht', pfad: '/versand' },
  { id: 'personen', name: 'Personen', pfad: '/versand/personen' },
  { id: 'aussendungen', name: 'Aussendungen', pfad: '/versand/aussendungen' },
  { id: 'bilder', name: 'Bilder', pfad: '/versand/bilder' },
] as const;

export type Bereich = (typeof ZIELE)[number]['id'];

/** Die Wege zwischen den Bereichen unter `/versand`. Steht nur im neuen Datenmodell, im alten gibt es zwei davon nicht. */
export default function Navigation({ hier, bilder }: {
  hier: Bereich;
  /** Ob es einen Bildspeicher gibt. Ohne ihn gibt es auch die Seite nicht. */
  bilder: boolean;
}) {
  return (
    <nav className="bau-wege" aria-label="Versand">
      {ZIELE.filter(({ id }) => id !== 'bilder' || bilder).map(({ id, name, pfad }) => (
        // Ohne Vorausladen: Jede dieser Seiten fragt Baserow oder den Bildspeicher, und dessen Zugriffe sind im Monat gezählt.
        <Link key={id} href={pfad} prefetch={false} data-name={name} aria-current={id === hier ? 'page' : undefined}>{name}</Link>
      ))}
    </nav>
  );
}
