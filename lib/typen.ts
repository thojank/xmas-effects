import { leseAntwort } from './antwort';
import type { Sprache } from './sprache';

/** Leer heißt „noch nicht gewählt“ und zählt überall als Familie. */
export type Typ = 'person' | 'familie' | '';

export type Empfaenger = {
  id: number;
  name: string;
  typ: Typ;
  telefon: string;
  /** Link zur Person, Futter für die KI. Erscheint nie auf der Karte. */
  link: string;
  kuerzel: string;
  /** Kürzel aus der Zeit vor den Kurzlinks. Verschickte Links verweisen noch darauf. */
  kuerzelAlt: string;
  /**
   * Sprache der Karte aus dem Feld `Sprache`, leer heißt Deutsch. `null` heißt: Das Feld fehlt in der Tabelle.
   * Dann bleibt jede Karte deutsch, und die Sprache lässt sich nicht wählen.
   */
  sprache: Sprache | null;
  /**
   * Geburtstag aus dem Feld `Geburtstag`, `TT.MM.` oder `TT.MM.JJJJ`, leer heißt unbekannt. `null` heißt: Das Feld
   * fehlt in der Tabelle. Dann gibt es keine Geburtstagskarten.
   */
  geburtstag: string | null;
  /** Nummer der Zeile, aus der diese Geburtstagskarte entstanden ist. `null` heißt: Das Feld fehlt in der Tabelle. */
  vorgaenger: string | null;
  /** Eigener Intro-Text der Karte. Leer bedeutet Standardtext. */
  anschreiben: string;
  gruss: string;
  status: string;
  /** Zeitpunkt, zu dem „verschickt“ gesetzt wurde. */
  angeschrieben: string;
  geoeffnet: string;
  aufrufe: number;
  /** Zeitpunkt des Tipps auf „Danke“. */
  danke: string;
  /**
   * Rohinhalt des Felds `Antwort`, siehe lib/antwort.ts. `null` heißt: Das Feld fehlt in der Tabelle.
   * Dann bleibt „Danke“ ein Zähler ohne Textfeld.
   */
  antwort: string | null;
  notiz: string;
  /** Einstellungen der Karte als JSON, siehe lib/karte.ts */
  karte: string;
};

/** Zeichenvorrat der Kurzcodes, ohne die leicht verwechselbaren i, l, o, 0 und 1. */
export const CODE_ZEICHEN = 'abcdefghjkmnpqrstuvwxyz23456789';

/** Kurzcodes aus lib/text.ts: genau sechs Zeichen aus dem Vorrat. */
export const CODE_MUSTER = new RegExp(`^[${CODE_ZEICHEN}]{6}$`);

/** Alles, was als Kürzel gelesen wird, also neue Codes und alte Kürzel mit Namen. */
export const KUERZEL_MUSTER = /^[a-z0-9-]{3,60}$/;

export type Zustand = 'neu' | 'kopiert' | 'verschickt' | 'geoeffnet' | 'geantwortet';

/** Anzeige der Zustände. Dieselben Wörter stehen im Feld `Status`, nur „neu“ ist dort leer. */
export const ZUSTAENDE: Record<Zustand, string> = {
  neu: 'neu',
  kopiert: 'Link kopiert',
  verschickt: 'verschickt',
  geoeffnet: 'geöffnet',
  geantwortet: 'geantwortet',
};

/** Stellung des Schalters „Verschickt“. Den Status „angeschrieben“ schrieb die Fassung vor den Kurzlinks. */
export function istVerschickt(e: Empfaenger): boolean {
  return Boolean(e.angeschrieben) || e.status === ZUSTAENDE.verschickt || e.status === 'angeschrieben';
}

/** Ob von der Karte eine Nachricht zurückkam. */
export function hatGeantwortet(e: Empfaenger): boolean {
  return Boolean(leseAntwort(e.antwort).text);
}

export function zustand(e: Empfaenger): Zustand {
  if (hatGeantwortet(e)) return 'geantwortet';
  if (e.aufrufe > 0 || e.geoeffnet) return 'geoeffnet';
  if (istVerschickt(e)) return 'verschickt';
  return e.status === ZUSTAENDE.kopiert ? 'kopiert' : 'neu';
}
