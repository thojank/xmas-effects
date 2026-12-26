// Der Stoff einer Karte: Gruß, Stichworte, Sätze und Zahlen, die nicht aus dem Code des Anlasses kommen, sondern zu
// dieser einen Karte gehören. Woher die Vorschläge kommen, legt der Anlass fest. Hier stehen Form und Grenzen.
//
// Gespeichert wird nur, was ausgewählt ist. Läuft im Browser und auf dem Server.

import type { Kartenstand } from './karte';

export const STOFF_GRENZEN = {
  /** Der Gruß: ein oder zwei Wörter, je höchstens so lang. Mehr füllt in den Plakaten keine Zeile mehr. */
  grusswoerter: 2,
  grusswort: 12,
  /** Auswählbare Sätze je Karte. Mehr als Szenen braucht niemand, etwas Vorrat schadet nicht. */
  saetze: 12,
  /** Eine große Zahl und bis zu vier Zeilen. */
  zahlen: 5,
  /** Die große Zahl und eine Zeile, von Hand getippt. */
  zahlGross: 12,
  zahlZeile: 32,
} as const;

/** Eine Zahl, die der Code rechnet, über ihre ID, oder ein getippter Text. Gerechnetes folgt so der Sprache der Karte. */
export type Zahlwahl = { id: string } | { text: string };

/** Eine gerechnete Zahl in der Sprache der Karte. */
export type Zahl = {
  id: string;
  /** Wie sie auf der Versandseite heißt. */
  name: string;
  /** Als große Zahl des Plakats. Leer heißt: Sie taugt nur als Zeile. */
  gross: string;
  /** Was darunter gehört, wenn diese Zahl groß steht, etwa „über dem Meer“. */
  zusatz?: string;
  /** Als Zeile unter einer anderen großen Zahl. */
  zeile: string;
};

/** Ein Vorschlag vor der Auswahl. `quelle` ist eine Adresse zum Nachsehen, `dazu` steht nur in der Liste, nie auf der Karte. */
export type Vorschlag = { text: string; quelle?: string; dazu?: string };

/** Vorschläge aus der KI oder einer fremden Quelle, ungeprüft. */
export type Vorschlaege = {
  gruss: readonly Vorschlag[];
  worte: readonly Vorschlag[];
  saetze: readonly Vorschlag[];
  /** Stichworte aus demselben Geburtsjahr. Nur für Karten, die das Alter zeigen. */
  jahrgang?: readonly Vorschlag[];
};

export const KEINE_VORSCHLAEGE: Vorschlaege = { gruss: [], worte: [], saetze: [] };

/** Was ein Anlass aus dem Stoff einer Karte macht. Was fehlt, bleibt wie bei Weihnachten. */
export type Stoffregeln = {
  /** Was im Auftakt groß steht, sonst der Name. */
  auftakt?: (stand: Kartenstand) => string;
  /** Zweite kleine Zeile im Auftakt, unter „Für …“. */
  unterzeile?: (stand: Kartenstand) => string;
  /** Der Gruß, solange keiner gewählt ist, sonst der des Anlasses. */
  gruss?: (stand: Kartenstand) => string;
  /** Alle Zahlen, die sich gerade rechnen lassen, die passendste große zuerst. */
  zahlen?: (stand: Kartenstand) => Zahl[];
};

/** Steuerzeichen, spitze Klammern und Ähnliches haben in einem Plakat nichts verloren. */
const sauber = (wert: unknown): string => (typeof wert === 'string' ? wert.normalize('NFC').replace(/[\u0000-\u001f\u007f<>{}[\]\\]/g, ' ').replace(/\s+/g, ' ').trim() : '');

/** Ein oder zwei Wörter von höchstens zwölf Zeichen. Was nicht passt, ergibt den leeren Text. */
export function leseGrusswort(wert: unknown): string {
  const text = sauber(wert);
  const woerter = text.split(' ');
  const passt = woerter.length <= STOFF_GRENZEN.grusswoerter && woerter.every((wort) => [...wort].length <= STOFF_GRENZEN.grusswort);
  return passt && /\p{L}/u.test(text) ? text : '';
}

/** Ein Satz in einer Zeile. Zu lange fallen weg, statt mitten im Wort zu enden. */
export function leseSatz(wert: unknown, laenge: number): string {
  const text = sauber(wert);
  return text.length <= laenge ? text : '';
}

export function leseSaetze(wert: unknown, laenge: number): string[] {
  if (!Array.isArray(wert)) return [];
  return [...new Set(wert.map((satz) => leseSatz(satz, laenge)).filter(Boolean))].slice(0, STOFF_GRENZEN.saetze);
}

/** Die erste Zahl ist die große. */
export function leseZahlen(wert: unknown): Zahlwahl[] {
  if (!Array.isArray(wert)) return [];
  const gesehen = new Set<string>();
  return wert.flatMap((eintrag: unknown): Zahlwahl[] => {
    if (typeof eintrag !== 'object' || eintrag === null) return [];
    if ('id' in eintrag && typeof eintrag.id === 'string' && /^[a-z]{1,20}$/.test(eintrag.id)) return [{ id: eintrag.id }];
    const text = 'text' in eintrag ? leseSatz(eintrag.text, STOFF_GRENZEN.zahlZeile) : '';
    return text ? [{ text }] : [];
  }).filter((wahl) => {
    const schluessel = JSON.stringify(wahl);
    return !gesehen.has(schluessel) && gesehen.add(schluessel);
  }).slice(0, STOFF_GRENZEN.zahlen);
}

/**
 * Verteilt einen Namen, der als Gruß auf den Plakaten steht, auf höchstens zwei Zeilen. Getrennt wird an Leerzeichen
 * und nach einem Bindestrich, so dass beide möglichst gleich lang sind: „Clausthal-“, „Zellerfeld“.
 */
export function inZweiZeilen(name: string): string[] {
  const teile = name.trim().split(/\s+|(?<=-)(?=[^\s-])/);
  const zeile = (stueck: readonly string[]) => stueck.reduce((satz, teil) => (satz && !satz.endsWith('-') ? `${satz} ${teil}` : satz + teil), '');
  const schnitte = teile.slice(1).map((_, i) => [zeile(teile.slice(0, i + 1)), zeile(teile.slice(i + 1))]);
  const laengste = (zeilen: readonly string[]) => Math.max(...zeilen.map((text) => text.length));
  return schnitte.reduce((beste, schnitt) => (laengste(schnitt) < laengste(beste) ? schnitt : beste), schnitte[0] ?? teile);
}

/**
 * Die Texte des Zahlenplakats, der große zuerst. Was sich nicht mehr rechnen lässt, fällt weg, etwa nach dem Löschen
 * einer Angabe. Taugt die erste Zahl nicht als große, rückt die nächste vor.
 */
export function zahltexte(wahl: readonly Zahlwahl[], gerechnet: readonly Zahl[]): string[] {
  const zahlen = wahl.flatMap((w): Pick<Zahl, 'gross' | 'zusatz' | 'zeile'>[] => {
    if ('text' in w) return [{ gross: [...w.text].length <= STOFF_GRENZEN.zahlGross ? w.text : '', zeile: w.text }];
    return gerechnet.filter(({ id }) => id === w.id);
  });
  const grosse = zahlen.find(({ gross }) => gross) ?? zahlen[0];
  if (!grosse) return [];
  return [grosse.gross || grosse.zeile, ...(grosse.gross && grosse.zusatz ? [grosse.zusatz] : []), ...zahlen.filter((zahl) => zahl !== grosse).map(({ zeile }) => zeile)];
}
