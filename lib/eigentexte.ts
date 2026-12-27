// Eigene Texte einer Karte: alles, was jemand getippt, angehakt oder von der KI übernommen hat. Anders als die festen
// Texte folgen sie der Sprache der Karte nicht. Hier steht, welche es gibt und welche nach einem Wechsel noch offen sind.
//
// Läuft im Browser und auf dem Server, deshalb ohne Pakete.

import { FREITEXT_IDS, leseFreitext } from './freitext';
import { BAUSTEINE, type Kartenstand, type Spruchwahl } from './karte';
import type { Versandkarte } from './modell';
import type { Sprache } from './sprache';
import { standardAnschreiben } from './text';

export type EigenerText = {
  /** Wo er steht: „anschreiben“, „gruss“, „worte“, „grusswort“, „saetze“, „zahlen“, „spruch:<Szene>“ oder die ID einer freien Seite. */
  stelle: string;
  /** Wie er auf der Versandseite heißt. */
  name: string;
  /** Der Text. Listen und Zeilen haben je Eintrag einen Teil. */
  teile: readonly string[];
  /** Die Station der Gestaltung, an der er sich ändern lässt. */
  station: string;
};

/** Zahlen und Zeichen allein gehören zu keiner Sprache. */
const hatWorte = (text: string) => /\p{L}/u.test(text);

/**
 * Alle eigenen Texte. Auch die abgewählter Szenen zählen: Wieder eingeschaltet stünden sie sonst in der alten Sprache da.
 * Ort, Region und Land fehlen, sie sind Namen.
 */
export function eigeneTexte({ typ, sprache, anschreiben, gruss, einstellung }: Kartenstand): EigenerText[] {
  const { spruch, worte, grusswort, saetze, zahlen, szenen } = einstellung;
  const freitext = leseFreitext(einstellung.freitext);
  const eigenes = anschreiben.trim();
  // Eine abgewählte Szene hat keinen Reiter. Einschalten lässt sie sich an jeder anderen.
  const reiter = (szene: string) => (szenen.includes(szene) ? szene : szenen[0]);
  const texte: EigenerText[] = [
    { stelle: 'anschreiben', name: 'Anschreiben', teile: eigenes === standardAnschreiben(einstellung, typ, sprache) ? [] : [eigenes], station: 'anschreiben' },
    { stelle: 'grusswort', name: 'Gruß auf den Plakaten', teile: [grusswort], station: 'auftakt' },
    { stelle: 'worte', name: 'Stichworte', teile: worte, station: 'auftakt' },
    { stelle: 'saetze', name: 'Eigene Sätze', teile: saetze, station: 'auftakt' },
    { stelle: 'zahlen', name: 'Eigene Zeilen unter „Zahlen“', teile: zahlen.flatMap((wahl) => ('text' in wahl ? [wahl.text] : [])), station: 'auftakt' },
    ...BAUSTEINE.flatMap(({ id, name }): EigenerText[] => {
      const wahl = spruch[id];
      // Ein angehakter Satz steht schon bei den Sätzen.
      if (!wahl || !('text' in wahl) || saetze.includes(wahl.text)) return [];
      const seite = FREITEXT_IDS.findIndex((frei) => frei === id) + 1;
      return [{ stelle: `spruch:${id}`, name: `Spruch der Szene „${seite ? `Freie Seite ${seite}` : name}“`, teile: [wahl.text], station: reiter(id) }];
    }),
    ...FREITEXT_IDS.map((id, i) => ({ stelle: id, name: `Freie Seite ${i + 1}`, teile: freitext[id] ?? [], station: reiter(id) })),
    { stelle: 'gruss', name: 'Gruß am Schluss', teile: [gruss.trim()], station: 'schluss' },
  ];
  return texte.map((text) => ({ ...text, teile: text.teile.filter(hatWorte) })).filter(({ teile }) => teile.length > 0);
}

/**
 * Im neuen Datenmodell: nur die Texte, die eine offene Karte selbst trägt. Was sie von der Grundgestaltung erbt, zählt
 * nicht, denn das wird nach einem Wechsel der Sprache neu gerechnet. `stand` ist der ganze Stand der Karte.
 */
export function texteDerAbweichung(stand: Kartenstand, { anschreiben, gruss, abweichung }: Pick<Versandkarte, 'anschreiben' | 'gruss' | 'abweichung'>): EigenerText[] {
  const { worte = [], saetze = [], grusswort = '', zahlen = [], freitext = {}, spruch = {} } = abweichung;
  const eigene: Record<string, Spruchwahl> = {};
  for (const [id, wahl] of Object.entries(spruch)) if (wahl) eigene[id] = wahl;
  return eigeneTexte({ ...stand, anschreiben, gruss, einstellung: { ...stand.einstellung, worte, saetze, grusswort, zahlen, freitext, spruch: eigene } });
}

/* ---------- Nach einem Wechsel der Sprache ---------- */

/** Ein eigener Text, wie er beim Wechsel dastand, und die Sprache, die die Karte bis dahin hatte. */
export type Altlast = EigenerText & {
  sprache: Sprache;
  /** Übersetzt oder ausdrücklich so gelassen. Dann zählt der Wortlaut nicht mehr. */
  erledigt?: 'uebersetzt' | 'gelassen';
};

/** Ob von einem Text noch etwas so dasteht wie beim Wechsel. */
function stehtNoch(alt: Altlast, jetzt: readonly EigenerText[]): boolean {
  const teile = jetzt.find(({ stelle }) => stelle === alt.stelle)?.teile ?? [];
  return alt.teile.some((teil) => teile.includes(teil));
}

/** Ob ein Text noch auf eine Entscheidung wartet. */
export const istOffen = (alt: Altlast, jetzt: readonly EigenerText[]): boolean => !alt.erledigt && stehtNoch(alt, jetzt);

/**
 * Hält beim Wechsel fest, in welcher Sprache die eigenen Texte stehen. Was seit einem früheren Wechsel unverändert ist,
 * behält seine Herkunft: Führt der Weg zurück zur ersten Sprache, ist wieder alles in Ordnung.
 */
export function merkeHerkunft(bisher: readonly Altlast[], texte: readonly EigenerText[], sprache: Sprache): Altlast[] {
  return texte.map((text) => {
    const alt = bisher.find(({ stelle }) => stelle === text.stelle);
    return { ...text, sprache: alt && alt.erledigt !== 'uebersetzt' && stehtNoch(alt, texte) ? alt.sprache : sprache };
  });
}

/** Was nach dem Wechsel zu zeigen ist, offen oder schon erledigt. */
export const altlastenIn = (altlasten: readonly Altlast[], sprache: Sprache): Altlast[] => altlasten.filter((alt) => alt.sprache !== sprache);

/** Übersetzungen je Stelle, als Paare aus altem und neuem Text. Was hier fehlt, bleibt, wie es war. */
export type Uebersetzung = Readonly<Record<string, readonly { alt: string; neu: string }[]>>;

/** Hakt ab, was übersetzt ist. Von einer Liste, die nur zum Teil gelungen ist, bleibt der Rest offen. */
export function hakeAb(altlasten: readonly Altlast[], uebersetzung: Uebersetzung): Altlast[] {
  return altlasten.map((alt) => {
    const paare = uebersetzung[alt.stelle] ?? [];
    if (alt.erledigt || !paare.length) return alt;
    const rest = alt.teile.filter((teil) => !paare.some((paar) => paar.alt === teil));
    return rest.length ? { ...alt, teile: rest } : { ...alt, erledigt: 'uebersetzt' };
  });
}
