import { ABSENDERLISTE, absenderIn, leseAbsender, schreiberVon, type AbsenderId } from '@/lib/absender';
import { STANDARD_SPRACHE } from '@/lib/sprache';

/** Auswahlfeld für den Absender. Die Namen stehen deutsch da, wie die ganze Versandseite. */
export default function Absenderwahl({ absender, aendere, hinweis }: {
  absender: AbsenderId;
  aendere: (absender: AbsenderId) => void;
  /** ID des Hinweises, der das Feld erklärt. */
  hinweis?: string;
}) {
  return (
    <select className="feld" value={absender} aria-describedby={hinweis} onChange={(ev) => aendere(leseAbsender(ev.target.value))}>
      {ABSENDERLISTE.map(({ id }) => (
        <option key={id} value={id}>{absenderIn(id, STANDARD_SPRACHE).gross}{schreiberVon(id) === 'einer' && ', also „ich“'}</option>
      ))}
    </select>
  );
}
