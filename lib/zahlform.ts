// Zahlen und Daten, wie sie auf der Karte stehen, je Sprache. Vorlage: `docs/texte-urlaub.md`, Abschnitt 5.
// Von Hand statt mit `Intl`: Browser und Server sollen dasselbe schreiben, auch wenn ihre Sprachdaten verschieden alt sind.

import type { Sprache } from './sprache';

export const MONATE: Readonly<Record<Sprache, readonly string[]>> = {
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
};

/** Deutsch und Spanisch schreiben das Komma, Englisch den Punkt. Vierstellige Zahlen stehen im Spanischen ungetrennt. */
export function zahlForm(wert: number, sprache: Sprache, stellen = 0): string {
  const [ganz, rest] = Math.abs(wert).toFixed(stellen).split('.');
  const trenne = ganz.length > 3 && !(sprache === 'es' && ganz.length === 4);
  const gruppen = trenne ? ganz.replace(/\B(?=(\d{3})+$)/g, sprache === 'en' ? ',' : '.') : ganz;
  const minus = wert < 0 && Number(wert.toFixed(stellen)) !== 0 ? '−' : '';
  return `${minus}${gruppen}${rest ? `${sprache === 'en' ? '.' : ','}${rest}` : ''}`;
}

/** Ein Tag im Kalender, ohne Uhrzeit und ohne Zeitzone. Der Monat zählt ab 1. */
export type Tag = { tag: number; monat: number; jahr?: number };

/** Welches Jahr ein Neujahrsgruß an diesem Tag begrüßt: ab Juli das kommende, bis Juni das laufende. */
export function naechstesNeujahr({ jahr, monat }: Pick<Required<Tag>, 'jahr' | 'monat'>): number {
  return monat >= 7 ? jahr + 1 : jahr;
}

/** „11.1.2026“, „11 January 2026“, „11 de enero de 2026“. Ohne Jahr „28.12.“, „28 December“, „28 de diciembre“. */
export function datumForm({ tag, monat, jahr }: Tag, sprache: Sprache): string {
  if (sprache === 'de') return `${tag}.${monat}.${jahr ?? ''}`;
  const name = MONATE[sprache][monat - 1];
  if (sprache === 'en') return `${tag} ${name}${jahr === undefined ? '' : ` ${jahr}`}`;
  return `${tag} de ${name}${jahr === undefined ? '' : ` de ${jahr}`}`;
}
