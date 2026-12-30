// Der Anlass einer Karte und alles, was an ihm hängt. Hier fragt der ganze Code nach, statt selbst zu unterscheiden.
//
// Ein neuer Anlass ist eine Datei in `lib/anlaesse/` mit Texten und Vorgaben und ein Eintrag in `ANLAESSE`.
// Gespeicherte Karten verweisen auf die IDs der Anlässe und der Sprüche, beide ändern sich nie.
//
// Läuft im Browser und auf dem Server, deshalb ohne Pakete.

import { geburtstag } from './anlaesse/geburtstag';
import { neujahr } from './anlaesse/neujahr';
import { probe } from './anlaesse/probe';
import { urlaub } from './anlaesse/urlaub';
import { weihnachten } from './anlaesse/weihnachten';
import type { BausteinId } from './karte';
import type { Sprache } from './sprache';
import type { Stoffregeln } from './stoff';
import type { JeAbsender } from './woerterbuch';

export type Anlass = 'weihnachten' | 'neujahr' | 'geburtstag' | 'urlaub' | 'probe';

/** Welche Feste ein Text der KI nennen darf: `alles` ist Weihnachten samt Jahreswechsel. */
export type Festregel = 'alles' | 'jahreswechsel';

/** Alle Texte eines Anlasses in einer Sprache. */
export type Anlasstexte<SpruchId extends string = string> = {
  gruss: {
    /** Im Kreis und im Bild der Linkvorschau. */
    ganz: string;
    /** Die beiden Wörter einzeln, für Textbaum und Zusammenfinden. */
    zeile1: string;
    zeile2: string;
    /** Zeile im Kreis, wenn eine Karte keine Stichworte hat. Platzhalter `{jahr}`. Leer heißt: die Stichworte des Anlasses. */
    jahr: string;
  };
  /** Titel der Seite im Browser und im Messenger. Platzhalter `{name}` und `{ort}`, das ist der große Text im Auftakt. */
  titel: string;
  /** Kleine Zeile im Bild der Linkvorschau. Platzhalter `{gruss}`, `{ort}` und `{absender}`. */
  linkBild: string;
  /** Beschreibung des Links im Messenger, von der ganzen Familie oder von einem anderen Absender (`{absender}`). */
  linkBeschreibung: { alle: string; andere: string };
  anschreiben: JeAbsender;
  /** Die zehn Stichworte, wenn eine Karte keine eigenen hat, in fester Reihenfolge. */
  worte: readonly string[];
  /** `null` heißt: Diesen Spruch gibt es in dieser Sprache nicht. Er wird dann nicht angeboten. */
  sprueche: Readonly<Record<SpruchId, string | null>>;
};

export type AnlassEintrag = {
  id: Anlass;
  name: string;
  /** Nur im Musterbogen wählbar, nie für eine Karte. */
  nurMuster?: true;
  /** Ob es Schnee gibt. */
  schnee: boolean;
  /** Die Szenen neuer Karten, in dieser Reihenfolge. */
  szenen: readonly BausteinId[];
  /**
   * Sprüche, die eine neue Karte als ausdrückliche Wahl mitbekommt, je Baustein eine ID aus `spruchIds`. Gilt nur beim
   * Anlegen und nie beim Lesen: So bekommt ein Baustein einen neuen Spruch, ohne dass sich verschickte Karten ändern.
   */
  startSpruch?: Readonly<Partial<Record<BausteinId, string>>>;
  /**
   * Womit neue Karten früher begannen. Wer `szenen` oder `startSpruch` ändert, trägt den alten Stand hier ein, sonst gilt
   * eine unveränderte Aussendung von damals als gestaltet. `szenenOhneAngabe` zählt von selbst, siehe `fruehereVorgaben`.
   */
  fruehere?: readonly Startvorgabe[];
  /** Die Szenen gespeicherter Karten, die keine nennen. Ändert sich nie, auch wenn `szenen` sich ändert. Ohne Angabe gilt `szenen`. */
  szenenOhneAngabe?: readonly BausteinId[];
  /** Bausteine, die es nur bei diesem Anlass gibt. Alle anderen Anlässe kennen sie nicht, siehe `istFremd`. */
  eigene?: readonly BausteinId[];
  /** Reihenfolge der Sprüche in der Auswahl. */
  spruchIds: readonly string[];
  /** Sprüche mit „wir“. Schreibt nur eine Person, stehen sie nicht zur Wahl. */
  nurMehrere?: readonly string[];
  /** Vorgabe je Baustein, eine ID aus `spruchIds`. Ohne Eintrag steht die Szene ohne Spruch da. */
  standardSpruch: Readonly<Partial<Record<BausteinId, string>>>;
  /** Das Jahr der Aussendung ist das begrüßte: „Neujahr 2027“ grüßt 2027. Ohne Angabe ist es das Jahr danach. */
  begruesst?: 'aussendungsjahr';
  /** Ohne diese Angabe hat die Karte nichts zu sagen und lässt sich nicht speichern. */
  braucht?: 'ort' | 'geburtstag';
  /** Ein neues Foto steht gleich nach dem Anschreiben statt vor dem Schluss, und sein Abschnitt im Auftakt ganz oben. */
  fotoZuerst?: true;
  /** Wie die Karte im Auftrag an die KI heißt und welche Feste ein Text nennen darf. Ohne `fest` keines. */
  ki: { karte: string; fest?: Festregel };
  /** Fehlt bei Anlässen, deren Inhalte alle im Code stehen, wie bei Weihnachten. */
  stoff?: Stoffregeln;
  texte: Readonly<Record<Sprache, Anlasstexte>>;
};

/** Womit eine neue Karte beginnt. */
export type Startvorgabe = Pick<AnlassEintrag, 'szenen' | 'startSpruch'>;

/** Der Gruß, wie ihn die Plakate setzen: `zeilen` sind ein oder zwei Wörter. `jahr` kann den Platzhalter `{jahr}` tragen. */
export type Grusswort = { ganz: string; zeilen: readonly string[]; jahr: string };

/** Alle Anlässe in der Reihenfolge der Auswahl. */
export const ANLAESSE: readonly AnlassEintrag[] = [weihnachten, neujahr, geburtstag, urlaub, probe];

/** Die Anlässe, die eine Karte haben kann. */
export const KARTENANLAESSE: readonly AnlassEintrag[] = ANLAESSE.filter(({ nurMuster }) => !nurMuster);

export const STANDARD_ANLASS: Anlass = 'weihnachten';

/** Liest den Anlass einer gespeicherten Karte. Ohne Angabe ist es eine Weihnachtskarte, wie vor den Anlässen. */
export function leseAnlass(wert: unknown, liste: readonly AnlassEintrag[] = KARTENANLAESSE): Anlass {
  return liste.find(({ id }) => id === wert)?.id ?? STANDARD_ANLASS;
}

export function anlassZu(id: Anlass): AnlassEintrag {
  return ANLAESSE.find((a) => a.id === id) ?? weihnachten;
}

/** Die Szenen einer gespeicherten Karte, die keine nennt. Neue Karten beginnen mit `szenen`. */
export function szenenOhneAngabe(id: Anlass): readonly BausteinId[] {
  const eintrag = anlassZu(id);
  return eintrag.szenenOhneAngabe ?? eintrag.szenen;
}

/** Alle früheren Vorgaben neuer Karten. Damit begann einmal jede Aussendung, die seither niemand gestaltet hat. */
export function fruehereVorgaben(id: Anlass): readonly Startvorgabe[] {
  return [...(anlassZu(id).fruehere ?? []), { szenen: szenenOhneAngabe(id) }];
}

/**
 * Ob ein Baustein nur zu anderen Anlässen gehört. Gerechnet wird erst beim Aufruf: `karte.ts` lädt diese Datei im Kreis,
 * beim Laden kann `ANLAESSE` noch leer sein.
 */
export function istFremd(anlass: Anlass, baustein: string): boolean {
  const besitzer = ANLAESSE.filter(({ eigene }) => eigene?.some((id) => id === baustein));
  return besitzer.length > 0 && !besitzer.some(({ id }) => id === anlass);
}

/** Die eine Stelle, die je Anlass und Sprache antwortet. */
export function texteZu(anlass: Anlass, sprache: Sprache): Anlasstexte {
  return anlassZu(anlass).texte[sprache];
}

export function grusswort(anlass: Anlass, sprache: Sprache): Grusswort {
  const { ganz, zeile1, zeile2, jahr } = texteZu(anlass, sprache).gruss;
  return { ganz, zeilen: [zeile1, zeile2], jahr };
}
