// Rückkanal der Karte: Wer „Danke“ getippt hat, kann eine kurze Nachricht zurückschreiben.
//
// Alles liegt im Baserow-Feld `Antwort`. Die erste Zeile schreibt die App: Zeitpunkt in Berlin und, in
// Sekunden seit 1970, die Schreibvorgänge der letzten Stunde. Darunter steht der Text.
//
//   [2026-12-24 18:03 | 1798131780 1798131795]
//   Danke für die schöne Karte!
//
// So braucht die Mengenbegrenzung kein eigenes Feld und keinen Speicher außerhalb der Tabelle.

export const ANTWORT = { laenge: 280, jeStunde: 5 } as const;

const STUNDE = 3600;
const KOPF = /^\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}) \| ([\d ]{0,80})\]$/;

export type Antwort = {
  text: string;
  /** Zeitpunkt in Berlin, leer bei einem von Hand gefüllten Feld. */
  zeit: string;
  /** Schreibvorgänge in Sekunden seit 1970, der letzte zuletzt. */
  vorgaenge: number[];
};

const LEER: Antwort = { text: '', zeit: '', vorgaenge: [] };

/** Liest das Feld. Fehlt die erste Zeile der App, gilt der ganze Inhalt als Text. */
export function leseAntwort(roh: string | null | undefined): Antwort {
  if (!roh) return LEER;
  const umbruch = roh.indexOf('\n');
  const kopf = KOPF.exec(umbruch < 0 ? roh : roh.slice(0, umbruch));
  if (!kopf) return { ...LEER, text: roh.trim() };
  return {
    text: umbruch < 0 ? '' : roh.slice(umbruch + 1).trim(),
    zeit: kopf[1],
    vorgaenge: kopf[2].split(' ').filter(Boolean).map(Number).filter(Number.isSafeInteger),
  };
}

/** Der letzte Schreibvorgang, zum Ordnen der Übersicht. Ohne Antwort 0. */
export function antwortStand(a: Antwort): number {
  if (!a.text) return 0;
  // Ein von Hand gefülltes Feld hat keinen Zeitpunkt. Es steht hinter allen Antworten von der Karte.
  return a.vorgaenge.at(-1) ?? 1;
}

/**
 * Macht aus einer Eingabe reinen Text: keine Steuerzeichen, keine Zeichen, die die Schreibrichtung
 * umdrehen, höchstens eine Leerzeile am Stück. `null` heißt: nichts Brauchbares oder zu lang.
 */
export function saeubereAntwort(roh: unknown): string | null {
  if (typeof roh !== 'string' || roh.length > 4 * ANTWORT.laenge) return null;
  const text = roh
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B\u2028\u2029\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text && text.length <= ANTWORT.laenge ? text : null;
}

/**
 * Der neue Inhalt des Felds. `null` heißt: In der letzten Stunde wurde schon fünfmal geschrieben.
 * `zeit` ist der Zeitpunkt in Berlin, `jetzt` derselbe Moment in Millisekunden.
 */
export function schreibeAntwort(bisher: Antwort, text: string, zeit: string, jetzt: number): string | null {
  const sekunde = Math.floor(jetzt / 1000);
  // Liegt ein Eintrag in der Zukunft, ging eine Uhr falsch. Er zählt mit, bis er eine Stunde alt ist.
  const frisch = bisher.vorgaenge.filter((v) => sekunde - v < STUNDE).slice(-ANTWORT.jeStunde);
  if (frisch.length >= ANTWORT.jeStunde) return null;
  return `[${zeit} | ${[...frisch, sekunde].join(' ')}]\n${text}`;
}
