// Wer eine Karte schickt. Die Auswahl ist fest, frei tippen lässt sich der Absender nicht.
//
// Ein weiterer Absender ist ein neuer Eintrag in `ABSENDERLISTE`. Gespeicherte Karten verweisen auf die IDs, sie ändern
// sich nie. Ob einer oder mehrere schreiben, folgt aus der Zahl der Namen, einen eigenen Schalter gibt es nicht.
//
// Läuft im Browser und auf dem Server, deshalb ohne Pakete.

import { STANDARD_SPRACHE, type Sprache } from './sprache';
import { WOERTERBUCH } from './woerterbuch';

/** `namen: null` ist die ganze Familie. Ihre Namenszeile kommt aus der Umgebung und dem Wörterbuch. */
export const ABSENDERLISTE = [
  { id: 'alle', namen: null },
  { id: 'claudia-thorsten', namen: ['Claudia', 'Thorsten'] },
  { id: 'arthur-richard', namen: ['Arthur', 'Richard'] },
  { id: 'thorsten', namen: ['Thorsten'] },
  { id: 'claudia', namen: ['Claudia'] },
  { id: 'arthur', namen: ['Arthur'] },
  { id: 'richard', namen: ['Richard'] },
] as const satisfies readonly { id: string; namen: readonly string[] | null }[];

export type AbsenderId = (typeof ABSENDERLISTE)[number]['id'];

export const STANDARD_ABSENDER: AbsenderId = 'alle';

/** Karten aus der Zeit vor der Auswahl haben keine Angabe und behalten die Familie als Absender. */
export function leseAbsender(wert: unknown): AbsenderId {
  return ABSENDERLISTE.find(({ id }) => id === wert)?.id ?? STANDARD_ABSENDER;
}

/** Die Namen, `null` für die ganze Familie. */
function namenVon(absender: AbsenderId): readonly string[] | null {
  return ABSENDERLISTE.find(({ id }) => id === absender)?.namen ?? null;
}

/** Eine Person schreibt „ich“, mehrere schreiben „wir“. */
export type Schreiber = 'einer' | 'mehrere';

export function schreiberVon(absender: AbsenderId): Schreiber {
  return namenVon(absender)?.length === 1 ? 'einer' : 'mehrere';
}

/** Was groß unter der Karte steht, und die einzelnen Namen klein darunter. */
export type Absender = { gross: string; klein: string };

/** Trennt am ersten Doppelpunkt: „Die Jankowskis“ steht groß, die einzelnen Namen stehen klein. */
function teile(text: string): Absender {
  const stelle = text.indexOf(':');
  if (stelle < 0) return { gross: text.trim(), klein: '' };
  return { gross: text.slice(0, stelle).trim(), klein: text.slice(stelle + 1).trim() };
}

/**
 * Namenszeile einer Karte. Für die Familie gilt im Deutschen `NEXT_PUBLIC_ABSENDER`, wie vor den Sprachen. Englisch und
 * Spanisch kommen immer aus dem Wörterbuch: Die Variable kennt nur eine Sprache.
 */
export function absenderIn(absender: AbsenderId, sprache: Sprache): Absender {
  const namen = namenVon(absender);
  const { absender: familie, und } = WOERTERBUCH[sprache];
  if (namen) return { gross: namen.join(` ${und} `), klein: '' };
  return teile((sprache === STANDARD_SPRACHE && process.env.NEXT_PUBLIC_ABSENDER?.trim()) || familie);
}
