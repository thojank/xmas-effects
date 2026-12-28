// Die Angaben einer Person: lesen, prüfen, vergleichen, und was eine Änderung für ihre Karten heißt. Läuft im Browser und
// auf dem Server, damit beide dieselbe Form speichern und zeigen.

import { geburtstagsfehler, ordneGeburtstag } from '@/lib/geburtstag';
import { LAENGEN } from '@/lib/karte';
import type { Person } from '@/lib/modell';
import { leseWohnort } from '@/lib/ort';
import { NAMENSLAENGEN } from '@/lib/personenname';
import { SPRACHEN } from '@/lib/sprache';
import type { Typ } from '@/lib/typen';
import type { Tag } from '@/lib/zahlform';

/** Alles, was sich auf der Seite der Person pflegen lässt. */
export type Angaben = Omit<Person, 'id' | 'archiviert'>;

export type Angabenfehler = { feld: keyof Angaben | ''; fehler: string };

const einzeilig = (roh: unknown) => (typeof roh === 'string' ? roh.trim().replace(/\s+/g, ' ') : undefined);

/** Bringt Getipptes in die Form, in der es gespeichert wird. Was fehlt oder keinen Sinn ergibt, fehlt auch im Ergebnis. */
export function leseAngaben(roh: unknown): Partial<Angaben> {
  if (typeof roh !== 'object' || roh === null) return {};
  const d = roh as Record<string, unknown>;
  const [name, vorname, nachname, telefon, link, geburtstag] = [d.name, d.vorname, d.nachname, d.telefon, d.link, d.geburtstag].map(einzeilig);
  const { typ } = d;
  const sprache = SPRACHEN.find(({ id }) => id === d.sprache)?.id;
  const wohnort = d.wohnort === null ? null : leseWohnort(d.wohnort) ?? undefined;
  return {
    ...(name !== undefined && { name }),
    ...(vorname !== undefined && { vorname }),
    ...(nachname !== undefined && { nachname }),
    ...((typ === '' || typ === 'person' || typ === 'familie') && { typ }),
    ...(sprache && { sprache }),
    ...(telefon !== undefined && { telefon }),
    ...(link !== undefined && { link }),
    ...(geburtstag !== undefined && { geburtstag: ordneGeburtstag(geburtstag) }),
    ...(wohnort !== undefined && { wohnort }),
    ...(typeof d.notiz === 'string' && { notiz: d.notiz.replace(/\r\n?/g, '\n').trim() }),
  };
}

/**
 * Lässt Vor- und Nachnamen weg, die bei dieser Ansprache niemand sieht. Gespeicherte bleiben damit unberührt: Was nicht
 * angegeben ist, wird nicht geschrieben.
 */
export function ohneVerborgene(teil: Partial<Angaben>, typ: Typ): Partial<Angaben> {
  if (typ === 'person') return teil;
  const { vorname: _vorname, nachname: _nachname, ...rest } = teil;
  return rest;
}

const GRENZEN = {
  vorname: { wie: 'Der Vorname', laenge: NAMENSLAENGEN.vorname }, nachname: { wie: 'Der Nachname', laenge: NAMENSLAENGEN.nachname },
  name: { wie: 'Der Name', laenge: LAENGEN.name }, telefon: { wie: 'Die Telefonnummer', laenge: LAENGEN.telefon },
  link: { wie: 'Der Link', laenge: LAENGEN.link }, notiz: { wie: 'Die Notiz', laenge: LAENGEN.notiz },
} as const;

/**
 * Was sich so nicht speichern lässt, das Erste in der Reihenfolge des Formulars. Zu Langes wird genannt und nicht gekürzt,
 * sonst fehlte wortlos das Ende.
 */
export function angabenfehler(teil: Partial<Angaben>, heute: Required<Tag>): Angabenfehler | null {
  const zuLang = (feld: keyof typeof GRENZEN): Angabenfehler | null => {
    const { wie, laenge } = GRENZEN[feld];
    return (teil[feld]?.length ?? 0) > laenge ? { feld, fehler: `${wie} ist zu lang. Erlaubt sind höchstens ${laenge} Zeichen.` } : null;
  };
  const falsch = geburtstagsfehler(teil.geburtstag ?? '', heute);
  return zuLang('vorname') ?? zuLang('nachname')
    ?? (teil.name === '' ? { feld: 'name', fehler: 'Bitte einen Namen eintragen.' } : zuLang('name'))
    ?? zuLang('telefon') ?? (falsch ? { feld: 'geburtstag', fehler: falsch } : null) ?? zuLang('link') ?? zuLang('notiz');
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
