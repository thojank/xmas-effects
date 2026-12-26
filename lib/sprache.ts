// Sprache einer Karte. Sie gehört zum Empfänger, nicht zur Adresse: Der Kurzlink bleibt `/abc123`.
// Läuft im Browser und auf dem Server, deshalb ohne Pakete.

import type { Typ } from './typen';

/** In dieser Reihenfolge steht die Auswahl. Der Name ist deutsch, weil die Versandseite deutsch bleibt. */
export const SPRACHEN = [
  { id: 'de', name: 'Deutsch' },
  { id: 'en', name: 'Englisch' },
  { id: 'es', name: 'Spanisch' },
] as const;

export type Sprache = (typeof SPRACHEN)[number]['id'];

export const STANDARD_SPRACHE: Sprache = 'de';

/** Liest das Feld `Sprache`. Leer und Unbekanntes heißen Deutsch, damit jede Karte ohne Angabe bleibt, wie sie war. */
export function leseSprache(wert: unknown): Sprache {
  const kurz = typeof wert === 'string' ? wert.trim().toLowerCase().slice(0, 2) : '';
  return SPRACHEN.find(({ id }) => id === kurz)?.id ?? STANDARD_SPRACHE;
}

export function sprachName(sprache: Sprache): string {
  return SPRACHEN.find(({ id }) => id === sprache)?.name ?? SPRACHEN[0].name;
}

/**
 * Sprache für Seiten ohne Empfänger, aus dem Kopf `Accept-Language`. Es zählt die erste Sprache, die der Browser
 * nennt: Englisch oder Spanisch, sonst Deutsch. Gewichte (`q=`) bleiben unbeachtet, Browser ordnen ohnehin danach.
 */
export function spracheDesBrowsers(kopf: string | null | undefined): Sprache {
  const erste = (kopf ?? '').split(',')[0].trim().toLowerCase().slice(0, 2);
  return erste === 'en' || erste === 'es' ? erste : STANDARD_SPRACHE;
}

/** Wen ein Text anspricht. Deutsch: „dir“ und „euch“, Spanisch: „tú“ und „vosotros“. Nie die Höflichkeitsform. */
export type Ansprache = 'person' | 'mehrere';

/** Das Wort, mit dem eine Karte anspricht. Nur für die Versandseite und die Aufträge an die KI, nie für die Karte. */
export const ANREDEN: Readonly<Record<Sprache, Readonly<Record<Ansprache, string>>>> = {
  de: { person: 'dir', mehrere: 'euch' },
  en: { person: 'you', mehrere: 'you' },
  es: { person: 'tú', mehrere: 'vosotros' },
};

/** Ohne Wahl gilt die Karte als Karte an mehrere, wie überall. */
export function anspracheVon(typ: Typ): Ansprache {
  return typ === 'person' ? 'person' : 'mehrere';
}
