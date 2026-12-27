// Fehler, Zahlwörter und Zeilenumbruch des Umzugs.

/** Der Text dieses Fehlers darf ins Terminal: Er nennt nur Zahlen, Zeilennummern, Feldnamen und Fehlercodes. */
export class Umzugsfehler extends Error {}

/** Thorsten hat eine Rückfrage mit Strg+C oder Strg+D verlassen. */
export class Abgebrochen extends Error {}

/** Mehr Nummern in einer Zeile liest niemand. */
const NUMMERN = 30;

export function zaehleAuf(teile) {
  return teile.length < 2 ? teile.join('') : `${teile.slice(0, -1).join(', ')} und ${teile.at(-1)}`;
}

export function nenneZeilen(nummern) {
  const rest = nummern.length - NUMMERN;
  const teile = rest > 0 ? [...nummern.slice(0, NUMMERN), `${rest} weitere`] : nummern;
  return `${nummern.length === 1 ? 'Zeile' : 'Zeilen'} ${zaehleAuf(teile.map(String))}`;
}

export const menge = (anzahl, einzahl, mehrzahl) => `${anzahl} ${anzahl === 1 ? einzahl : mehrzahl}`;

const WOERTER = { aussendungen: ['Aussendung', 'Aussendungen'], personen: ['Person', 'Personen'], karten: ['Karte', 'Karten'] };

/** „6 Aussendungen, 24 Personen und 27 Karten“ */
export const nenneMengen = (anzahlen) => zaehleAuf(Object.entries(WOERTER).map(([art, woerter]) => menge(anzahlen[art], ...woerter)));

/* ---------- Zeilenumbruch ---------- */

/** Teilt einen Absatz an Wortgrenzen. */
export function teileAbsatz(absatz, breite) {
  const zeilen = [''];
  for (const wort of absatz.split(' ')) {
    const mitWort = zeilen.at(-1) ? `${zeilen.at(-1)} ${wort}` : wort;
    if (mitWort.length <= breite) zeilen[zeilen.length - 1] = mitWort;
    // Eine lange Adresse hat keine Leerzeichen und wird hart geteilt.
    else zeilen.push(...(wort.match(new RegExp(`.{1,${breite}}`, 'gu')) ?? ['']));
  }
  return zeilen[0] === '' && zeilen.length > 1 ? zeilen.slice(1) : zeilen;
}

export const fensterbreite = (strom) => strom.columns || 80;

/** So viel Text soll neben einem Einzug mindestens Platz haben. */
const TEXTBREITE = 24;

/** Bricht für ein Terminal um und rückt den Rest unter den Text, auch hinter „1  “. Umgeleitet bleibt alles, wie es ist. */
export function passeEin(text, strom) {
  if (!strom.isTTY) return text;
  const breite = fensterbreite(strom);
  return text.split('\n').map((zeile) => {
    if (zeile.length <= breite) return zeile;
    const [marke] = /^\s*(?:\S.*?\s{2,})?/.exec(zeile);
    const einzug = marke.length <= breite - TEXTBREITE ? marke.length : zeile.search(/\S|$/);
    const [erste, ...rest] = teileAbsatz(zeile.slice(einzug), Math.max(breite - einzug, 1));
    return [zeile.slice(0, einzug) + erste, ...rest.map((teil) => ' '.repeat(einzug) + teil)].join('\n');
  }).join('\n');
}

/* ---------- Unerwartetes ---------- */

/** Eine Meldung, die nichts zitiert. Der Text eines fremden Fehlers kann Inhalt nennen, die Stelle im Code nicht. */
export function beschreibeUnerwartetes(fehler) {
  const stelle = /((?:scripts|lib|daten)\/[\w./-]+:\d+)(?::\d+)?\)?$/m.exec(String(fehler?.stack ?? '').split(/\n\s+at /).slice(1).join('\n'))?.[1];
  const art = /^[A-Za-z]+$/.test(fehler?.name ?? '') ? fehler.name : 'Fehler';
  return `Unerwarteter Fehler im Skript (${[art, stelle].filter(Boolean).join(', ')}). Sein Text bleibt hier weg, denn er kann Inhalt einer Zeile nennen.`;
}
