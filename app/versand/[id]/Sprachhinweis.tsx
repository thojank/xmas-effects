import { istOffen, type Altlast, type EigenerText } from '@/lib/eigentexte';
import { sprachName, type Sprache } from '@/lib/sprache';

const ERLEDIGT = { uebersetzt: 'übersetzt', gelassen: 'bleibt so' } as const;

/** Nennt nach einem Wechsel der Sprache jeden eigenen Text, der noch in der alten steht, und was sich damit tun lässt. */
export default function Sprachhinweis({ altlasten, jetzt, sprache, mitOrt, landFolgt = false, wartet, kiAktiv, uebersetze, aendere, nimmStandard, lasse, schliesse }: {
  altlasten: readonly Altlast[];
  /** Die eigenen Texte, wie sie jetzt dastehen. */
  jetzt: readonly EigenerText[];
  sprache: Sprache;
  /** Die Karte nennt einen Ort mit Region oder Land. */
  mitOrt: boolean;
  /** Das Land wechselt mit der Sprache, wenn es bekannt ist. So im neuen Datenmodell. */
  landFolgt?: boolean;
  /** Gerade läuft eine Anfrage. */
  wartet: boolean;
  kiAktiv: boolean;
  uebersetze: () => void;
  aendere: (text: EigenerText) => void;
  nimmStandard: () => void;
  lasse: (stelle: string) => void;
  schliesse: () => void;
}) {
  const offen = altlasten.filter((alt) => istOffen(alt, jetzt)).length;
  const ziel = sprachName(sprache);
  return (
    <section className="sprachhinweis" aria-labelledby="sprachhinweis-titel">
      <h2 id="sprachhinweis-titel">
        {offen === 0 ? 'Alle eigenen Texte sind durchgesehen' : `Noch nicht auf ${ziel}: ${offen === 1 ? 'ein eigener Text' : `${offen} eigene Texte`}`}
      </h2>
      <p className="unter">
        {offen === 0
          ? 'Bitte in der Vorschau nachlesen. Fest wird es mit „Speichern“.'
          : 'Die festen Texte sind schon umgestellt. Speichern geht, sobald jeder dieser Texte übersetzt, geändert oder ausdrücklich so gelassen ist.'}
        {mitOrt && (landFolgt
          ? ' Ort und Region bleiben so stehen, wie sie getippt sind, nur ein bekanntes Land wechselt mit. Sie stehen im Reiter „Auftakt“.'
          : ' Region und Land bleiben immer so stehen, wie sie getippt sind. Sie stehen im Reiter „Auftakt“.')}
      </p>
      <div className="unter-feld">
        {offen > 0
          ? (
            <>
              <button type="button" className="taste haupt" aria-disabled={wartet || !kiAktiv} aria-describedby="sprachhinweis-ki" onClick={uebersetze}>Mit KI übersetzen</button>
              <small id="sprachhinweis-ki">{kiAktiv ? 'Alle offenen Texte in einer Anfrage. Namen und Orte bleiben stehen.' : 'Gesperrt, OPENROUTER_API_KEY fehlt.'}</small>
            </>
          )
          : <button type="button" className="taste" onClick={schliesse}>Hinweis schließen</button>}
      </div>
      <ul role="list">
        {altlasten.map((alt) => {
          const nochOffen = istOffen(alt, jetzt);
          const steht = jetzt.find(({ stelle }) => stelle === alt.stelle);
          const teile = nochOffen ? alt.teile : steht?.teile ?? [];
          return (
            <li key={alt.stelle}>
              <p>
                <strong>{alt.name}</strong>
                {!nochOffen && <b>✓ {alt.erledigt ? ERLEDIGT[alt.erledigt] : 'geändert'}</b>}
                {teile.length > 0 && <span lang={nochOffen ? alt.sprache : sprache}>{teile.join(' · ')}</span>}
              </p>
              <div className="tasten">
                <button type="button" className="taste" onClick={() => aendere(alt)}>
                  {nochOffen ? 'Selbst ändern' : 'Ansehen'}<span className="nur-vorleser">: {alt.name}</span>
                </button>
                {nochOffen && alt.stelle === 'anschreiben' && <button type="button" className="taste" aria-disabled={wartet} onClick={nimmStandard}>Standardtext nehmen</button>}
                {nochOffen && <button type="button" className="taste" onClick={() => lasse(alt.stelle)}>So lassen<span className="nur-vorleser">: {alt.name}</span></button>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
