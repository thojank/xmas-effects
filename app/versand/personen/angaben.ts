// Die Angaben einer Person: lesen, prüfen, vergleichen, und was eine Änderung für ihre Karten heißt. Läuft im Browser und
// auf dem Server, damit beide dieselbe Form speichern und zeigen.

import { geburtstagsfehler, ordneGeburtstag } from '@/lib/geburtstag';
import { LAENGEN } from '@/lib/karte';
import type { Person } from '@/lib/modell';
import { leseWohnort } from '@/lib/ort';
import { SPRACHEN } from '@/lib/sprache';
import type { Tag } from '@/lib/zahlform';

/** Alles, was sich auf der Seite der Person pflegen lässt. */
export type Angaben = Omit<Person, 'id' | 'archiviert'>;

export type Angabenfehler = { feld: keyof Angaben | ''; fehler: string };

const einzeilig = (roh: unknown) => (typeof roh === 'string' ? roh.trim().replace(/\s+/g, ' ') : undefined);

/** Bringt Getipptes in die Form, in der es gespeichert wird. Was fehlt oder keinen Sinn ergibt, fehlt auch im Ergebnis. */
export function leseAngaben(roh: unknown): Partial<Angaben> {
  if (typeof roh !== 'object' || roh === null) return {};
  const d = roh as Record<string, unknown>;
  const [name, telefon, link, geburtstag] = [d.name, d.telefon, d.link, d.geburtstag].map(einzeilig);
  const { typ } = d;
  const sprache = SPRACHEN.find(({ id }) => id === d.sprache)?.id;
  const wohnort = d.wohnort === null ? null : leseWohnort(d.wohnort) ?? undefined;
  return {
    ...(name !== undefined && { name }),
    ...((typ === '' || typ === 'person' || typ === 'familie') && { typ }),
    ...(sprache && { sprache }),
    ...(telefon !== undefined && { telefon }),
    ...(link !== undefined && { link }),
    ...(geburtstag !== undefined && { geburtstag: ordneGeburtstag(geburtstag) }),
    ...(wohnort !== undefined && { wohnort }),
    ...(typeof d.notiz === 'string' && { notiz: d.notiz.replace(/\r\n?/g, '\n').trim() }),
  };
}

const HOECHSTENS = [
  { feld: 'name', wie: 'Der Name' }, { feld: 'telefon', wie: 'Die Telefonnummer' }, { feld: 'link', wie: 'Der Link' }, { feld: 'notiz', wie: 'Die Notiz' },
] as const;

/** Was sich so nicht speichern lässt. Zu Langes wird genannt und nicht gekürzt, sonst fehlte wortlos das Ende. */
export function angabenfehler(teil: Partial<Angaben>, heute: Required<Tag>): Angabenfehler | null {
  if (teil.name === '') return { feld: 'name', fehler: 'Bitte einen Namen eintragen.' };
  const zuLang = HOECHSTENS.find(({ feld }) => (teil[feld]?.length ?? 0) > LAENGEN[feld]);
  if (zuLang) return { feld: zuLang.feld, fehler: `${zuLang.wie} ist zu lang. Erlaubt sind höchstens ${LAENGEN[zuLang.feld]} Zeichen.` };
  const falsch = geburtstagsfehler(teil.geburtstag ?? '', heute);
  return falsch ? { feld: 'geburtstag', fehler: falsch } : null;
}

/** Der Teil von `teil`, der sich vom gespeicherten Stand unterscheidet. */
export function abweichend(gespeichert: Angaben, teil: Partial<Angaben>): Partial<Angaben> {
  const gleich = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
  return Object.fromEntries(Object.entries(teil).filter(([feld, wert]) => !gleich(wert, gespeichert[feld as keyof Angaben])));
}

/* ---------- Sätze mit Zahlen ---------- */

export const kartenzahl = (anzahl: number) => (anzahl === 0 ? 'keine Karte' : anzahl === 1 ? '1 Karte' : `${anzahl} Karten`);

/** Steht vor dem Speichern da, im Wortlaut der Produktspec. */
export function wirkung(offene: number, feste: number): string {
  if (!offene && !feste) return 'Es gibt noch keine Karte, auf die das wirkt.';
  return [
    offene === 0 ? 'Es gibt keine offene Karte, auf die das wirkt.' : `Wirkt auf ${offene === 1 ? '1 offene Karte' : `${offene} offene Karten`}.`,
    feste === 1 && '1 verschickte Karte bleibt, wie sie ist.',
    feste > 1 && `${feste} verschickte Karten bleiben, wie sie sind.`,
  ].filter(Boolean).join(' ');
}
