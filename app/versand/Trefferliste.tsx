import type { Ortstreffer } from '@/lib/ort';

/** Die Treffer der Ortssuche zur Wahl. Mit `gewaehlt` bleibt die Liste nach der Wahl stehen und zeigt sie an. */
export default function Trefferliste({ treffer, gewaehlt, waehle }: {
  treffer: readonly Ortstreffer[];
  gewaehlt?: Ortstreffer | null;
  waehle: (ort: Ortstreffer) => void;
}) {
  if (!treffer.length) return null;
  return (
    <ul role="list" aria-label="Gefundene Orte">
      {treffer.map((ort) => (
        <li key={JSON.stringify(ort)}>
          <button type="button" className="taste" aria-pressed={gewaehlt === undefined ? undefined : ort === gewaehlt} onClick={() => waehle(ort)}>
            <strong>{ort.name}</strong> <small>{[ort.region, ort.land].filter(Boolean).join(', ')}</small>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Wer sucht und woher die Daten kommen. Steht an jedem Feld mit Ortssuche. */
export function Dienstangabe() {
  return (
    <>
      <a href="https://photon.komoot.io" target="_blank" rel="noreferrer">Photon von komoot</a>. Daten:{' '}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap-Mitwirkende</a>.
    </>
  );
}
