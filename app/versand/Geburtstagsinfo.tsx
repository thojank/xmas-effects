'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { legeFolgekarteAn, legeGeburtstagskarteAn } from './aktionen';
import type { Kartenmelder, Zeile } from './zeilen';

/** „heute“, „morgen“, „in 12 Tagen“. */
export const tageText = (inTagen: number) => (inTagen === 0 ? 'heute' : inTagen === 1 ? 'morgen' : `in ${inTagen} Tagen`);

/** Der Punkt steht für „bald“, damit es nicht allein die Farbe sagt. */
export const Bald = ({ zeile: { tag } }: { zeile: Zeile }) => tag?.bald && <span className="bald-marke">● {tageText(tag.inTagen)}</span>;

/** Frühere Karten derselben Person. In der Übersicht der Geburtstage stehen sie nur hier. */
export function Fruehere({ zeile: { tag } }: { zeile: Zeile }) {
  if (!tag?.fruehere.length) return null;
  return (
    <span className="fruehere">
      früher: {tag.fruehere.map(({ id, jahr }, i) => (
        <span key={id}>{i > 0 && ', '}<Link href={`/versand/${id}`} prefetch={false}>{jahr ?? `Zeile ${id}`}</Link></span>
      ))}
    </span>
  );
}

const NICHT_ERREICHBAR = { fehler: 'Der Server ist nicht erreichbar. Vielleicht ist die Karte trotzdem angelegt. Ein zweiter Versuch legt nichts doppelt an.', text: '', personId: 0, jahr: 0 };

/**
 * Legt zu einer vergangenen Geburtstagskarte die für den nächsten Geburtstag an. Die alte bleibt, wie sie ist. Im neuen Modell
 * stehen Meldung und Fehler über der Liste, denn diese Zeile verschwindet mit dem Anlegen.
 */
export function Folgekarte({ zeile: { e, tag }, onFolgekarte, onFehler }: { zeile: Zeile } & Pick<Kartenmelder, 'onFolgekarte'> & { onFehler: (text: string) => void }) {
  const [fehler, setFehler] = useState('');
  const [laeuft, starte] = useTransition();
  if (!tag?.neuesJahr) return null;
  const lege = () => {
    if (laeuft) return;
    if (e.bezug) {
      onFehler('');
      starte(async () => {
        const { fehler: grund, text, personId, jahr } = await legeGeburtstagskarteAn(e.id).catch(() => NICHT_ERREICHBAR);
        if (grund) onFehler(`${e.name}: ${grund}`);
        else onFolgekarte(text, { personId, jahr });
      });
      return;
    }
    setFehler('');
    starte(async () => setFehler(await legeFolgekarteAn(e.id).catch(() => 'Der Server ist nicht erreichbar.')));
  };
  return (
    <>
      <button type="button" className="taste" aria-disabled={laeuft} onClick={lege}>Karte für {tag.neuesJahr}<span className="nur-vorleser"> anlegen, für {e.name}</span></button>
      {fehler && <small role="alert">{fehler}</small>}
    </>
  );
}
