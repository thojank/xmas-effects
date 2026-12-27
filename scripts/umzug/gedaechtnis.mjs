// Die gemerkten Entscheidungen: umzug/entscheidungen.json. Darin stehen nur Zeilennummern und feste Schlüssel.

import '../lader.mjs';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Umzugsfehler } from './meldung.mjs';

const { LEERE_ENTSCHEIDUNGEN, leseEntscheidungen, rechneUmzug } = await import('@/lib/umzug');

const ORDNER = fileURLToPath(new URL('../../umzug/', import.meta.url));
const DATEI = `${ORDNER}entscheidungen.json`;
export const DATEINAME = 'umzug/entscheidungen.json';

function liesDatei() {
  try {
    return readFileSync(DATEI, 'utf8');
  } catch (fehler) {
    if (fehler?.code === 'ENOENT') return null;
    throw new Umzugsfehler(`${DATEINAME} lässt sich nicht lesen (${fehler?.code ?? 'ohne Code'}).`);
  }
}

function pruefeInhalt(text) {
  try {
    return leseEntscheidungen(JSON.parse(text));
  } catch {
    // Die Meldung des Parsers zitiert den Inhalt. Für den Aufrufer ist beides dasselbe: nicht lesbar.
    return null;
  }
}

/** `da` ist falsch, solange es keine Datei gibt. Dann dürfen die neuen Tabellen nichts enthalten. */
export function liesEntscheidungen() {
  const text = liesDatei();
  if (text === null) return { da: false, entscheidungen: LEERE_ENTSCHEIDUNGEN };
  const entscheidungen = pruefeInhalt(text);
  if (!entscheidungen) {
    throw new Umzugsfehler([
      `${DATEINAME} ist beschädigt oder stammt aus einer anderen Fassung des Skripts.`,
      'Bitte aus einer Sicherung zurückholen. Nicht einfach löschen: Darin steht, welche Zeilen schon umgezogen sind.',
    ].join('\n'));
  }
  return { da: true, entscheidungen };
}

/** Erst daneben geschrieben, dann umbenannt: Ein Abbruch hinterlässt die alte oder die neue Datei, nie eine halbe. */
export function sichereEntscheidungen(entscheidungen) {
  try {
    mkdirSync(ORDNER, { recursive: true });
    writeFileSync(`${DATEI}.neu`, `${JSON.stringify(entscheidungen, null, 2)}\n`, { mode: 0o600, flush: true });
    renameSync(`${DATEI}.neu`, DATEI);
  } catch (fehler) {
    throw new Umzugsfehler(`${DATEINAME} lässt sich nicht schreiben (${fehler?.code ?? 'ohne Code'}).`);
  }
}

/**
 * Vergisst die Antworten, nicht aber den Bezug zu den neuen Zeilen: Ohne ihn fiele eine dort gelöschte Zeile nicht mehr auf.
 * Gerechnete Jahre bleiben ebenfalls, denn sie sind keine Antwort. Neu gerechnet hingen sie am Tag dieses Laufs.
 */
export function vergissAntworten(entscheidungen, alteZeilen, heute) {
  const { offen } = rechneUmzug(alteZeilen, LEERE_ENTSCHEIDUNGEN, heute);
  const erfragt = new Set(offen.filter(({ art }) => art === 'jahr').map(({ zeile }) => String(zeile)));
  const jahre = Object.fromEntries(Object.entries(entscheidungen.jahre).filter(([zeile]) => !erfragt.has(zeile)));
  return { ...LEERE_ENTSCHEIDUNGEN, jahre, bezug: entscheidungen.bezug };
}
