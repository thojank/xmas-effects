import { useRef, useState } from 'react';
import { leseTreffer, type Ortstreffer } from '@/lib/ort';

type Fund = { gesucht: string; treffer: readonly Ortstreffer[] };

/** Was das Feld rät, wenn die Suche nicht hilft. */
export type Suchhinweise = {
  /** Die Eingabe bestand nur aus Teilen mit Ziffern, es ging nichts hinaus. */
  ohneOrt: string;
  gestoert: string;
  ohneTreffer?: string;
};

/** Fragt die eigene Route, als POST, damit der Ort in keiner Adresse steht. `null` heißt: abgeschaltet oder gestört. */
async function frageOrte(eingabe: string): Promise<Fund | null> {
  try {
    const antwort = await fetch('/versand/ort/suche', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ eingabe }),
    });
    const d = antwort.ok ? (await antwort.json()) as Record<string, unknown> | null : null;
    return d && typeof d.gesucht === 'string' && Array.isArray(d.treffer)
      ? { gesucht: d.gesucht, treffer: d.treffer.flatMap((roh) => leseTreffer(roh) ?? []) }
      : null;
  } catch {
    return null;
  }
}

function meldungZu(fund: Fund | null, { ohneOrt, gestoert, ohneTreffer }: Suchhinweise): string {
  if (!fund) return `Die Ortssuche ist abgeschaltet oder antwortet nicht. ${gestoert}`;
  const { gesucht, treffer: { length: anzahl } } = fund;
  if (!gesucht) return `${ohneOrt} Es wurde nichts gesucht.`;
  if (!anzahl) return [`Kein Ort zu „${gesucht}“ gefunden.`, ohneTreffer].filter(Boolean).join(' ');
  return anzahl === 1 ? `Ein Ort zu „${gesucht}“ gefunden. Bitte bestätigen.` : `${anzahl} Orte zu „${gesucht}“ gefunden. Bitte einen wählen.`;
}

/** Die Ortssuche hinter einem Knopf: je Aufruf von `suche` eine Anfrage, und nur die Antwort auf die letzte zählt. */
export function useOrtssuche(hinweise: Suchhinweise) {
  const [treffer, setTreffer] = useState<readonly Ortstreffer[]>([]);
  const [meldung, melde] = useState('');
  /** Der Text, dessen Antwort noch aussteht, sonst leer. */
  const [sucht, setSucht] = useState('');
  /** Der zuletzt gesuchte Text. Zu ihm gehören Treffer und Meldung. */
  const [zuletzt, setZuletzt] = useState('');
  /** Zählt die Suchen. Die Antwort zu einer früheren kommt sonst über die spätere. */
  const lauf = useRef(0);
  const unterwegs = useRef('');

  const beende = () => {
    unterwegs.current = '';
    setSucht('');
  };

  // Eine andere Suche darf eine laufende ablösen, dieselbe noch einmal nicht.
  const suche = async (text: string) => {
    if (!text || text === unterwegs.current) return;
    const dieser = ++lauf.current;
    unterwegs.current = text;
    setSucht(text);
    setZuletzt(text);
    setTreffer([]);
    melde('Der Ort wird gesucht …');
    const fund = await frageOrte(text);
    if (dieser !== lauf.current) return;
    beende();
    setTreffer(fund?.treffer ?? []);
    melde(meldungZu(fund, hinweise));
  };

  /** Räumt die Treffer weg. Eine Antwort, die noch unterwegs ist, gilt nicht mehr. */
  const verwirf = () => {
    lauf.current += 1;
    beende();
    setTreffer([]);
  };

  return { treffer, meldung, melde, sucht, zuletzt, suche, verwirf };
}
