'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { legeFolgekarteAn } from './aktionen';
import type { Zeile } from './zeilen';

/** „heute“, „morgen“, „in 12 Tagen“. */
export const tageText = (inTagen: number) => (inTagen === 0 ? 'heute' : inTagen === 1 ? 'morgen' : `in ${inTagen} Tagen`);

/** Der Punkt steht für „bald“, damit es nicht allein die Farbe sagt. */
export const Bald = ({ zeile: { tag } }: { zeile: Zeile }) => tag?.bald && <span className="bald-marke">● {tageText(tag.inTagen)}</span>;

/** Frühere Karten derselben Person. In der Übersicht stehen sie nur hier. */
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

/** Legt aus einer vergangenen Geburtstagskarte die für den nächsten Geburtstag an. Die alte bleibt, wie sie ist. */
export function Folgekarte({ zeile: { e, tag } }: { zeile: Zeile }) {
  const [fehler, setFehler] = useState('');
  const [laeuft, starte] = useTransition();
  if (!tag?.neuesJahr) return null;
  const lege = () => {
    if (laeuft) return;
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
