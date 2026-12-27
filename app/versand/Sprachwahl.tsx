import { SPRACHEN, leseSprache, type Sprache } from '@/lib/sprache';

/** Auswahlfeld für die Sprache einer Karte, im Kopf der Gestaltung und in der Übersicht. */
export default function Sprachwahl({ sprache, feldDa, wartet, waehle, name, hinweis }: {
  sprache: Sprache;
  /** Die Tabelle hat das Feld `Sprache`. Ohne es ist die Wahl gesperrt. */
  feldDa: boolean;
  /** Gerade läuft etwas, das zur bisherigen Sprache gehört. */
  wartet: boolean;
  waehle: (sprache: Sprache) => void;
  /** Wie das Feld vorgelesen wird. */
  name: string;
  /** ID eines Hinweises, der das Feld erklärt. */
  hinweis?: string;
}) {
  return (
    <select
      className="feld sprachwahl"
      aria-label={name}
      aria-describedby={hinweis}
      value={sprache}
      disabled={!feldDa}
      // Nicht `disabled`: Das Feld verlöre beim Speichern den Tastaturfokus.
      aria-disabled={wartet || undefined}
      onChange={(ev) => { const neu = leseSprache(ev.target.value); if (!wartet && neu !== sprache) waehle(neu); }}
    >
      {SPRACHEN.map(({ id, name: titel }) => <option key={id} value={id}>{titel}</option>)}
    </select>
  );
}
