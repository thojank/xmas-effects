// Der Geburtstag als Stoff: lesen, schreiben und alles, was sich aus dem Datum rechnen lässt.
//
// In Baserow steht er als `TT.MM.` oder `TT.MM.JJJJ`. Diese Form liest auch der Claude-Skill, sie ändert sich nicht.
// Gerechnet wird mit Kalendertagen, ohne Uhrzeit und ohne Zeitzone. Läuft im Browser und auf dem Server.

import type { Kartenstand } from './karte';
import { anspracheVon, type Sprache } from './sprache';
import type { Zahl } from './stoff';
import { fuelle } from './woerterbuch';
import { MONATE, datumForm, zahlForm, type Tag } from './zahlform';

/** So lang ist die längste Form, dazu etwas Platz für getippte Leerzeichen. */
export const GEBURTSTAG_LAENGE = 12;

const FRUEHESTES_JAHR = 1900;
const TAG_IN_MS = 86_400_000;

const istSchaltjahr = (jahr: number) => (jahr % 4 === 0 && jahr % 100 !== 0) || jahr % 400 === 0;
const tageImMonat = (monat: number, jahr?: number) => (monat === 2 ? (jahr === undefined || istSchaltjahr(jahr) ? 29 : 28) : [4, 6, 9, 11].includes(monat) ? 30 : 31);

/** Laufende Nummer eines Tags, nur zum Vergleichen und Abziehen. */
const nummer = (jahr: number, monat: number, tag: number) => Date.UTC(jahr, monat - 1, tag) / TAG_IN_MS;

/** Liest auch „1.2.“ und „28.12“ ohne Punkt. Den 30.2. gibt es nicht, den 29.2. nur in einem Schaltjahr oder ohne Jahr. */
export function leseGeburtstag(wert: unknown): Tag | null {
  const teile = typeof wert === 'string' ? /^(\d{1,2})\.(\d{1,2})(?:\.(\d{4})?)?$/.exec(wert.replace(/\s+/g, '')) : null;
  if (!teile) return null;
  const [tag, monat] = [Number(teile[1]), Number(teile[2])];
  const jahr = teile[3] === undefined ? undefined : Number(teile[3]);
  if (jahr !== undefined && jahr < FRUEHESTES_JAHR) return null;
  if (monat < 1 || monat > 12 || tag < 1 || tag > tageImMonat(monat, jahr)) return null;
  return { tag, monat, ...(jahr !== undefined && { jahr }) };
}

const zwei = (zahl: number) => String(zahl).padStart(2, '0');

/** `TT.MM.` oder `TT.MM.JJJJ`, wie es in Baserow steht. */
export const schreibeGeburtstag = ({ tag, monat, jahr }: Tag): string => `${zwei(tag)}.${zwei(monat)}.${jahr ?? ''}`;

/** Bringt Getipptes in die Form von Baserow. Was kein Datum ist, bleibt stehen, damit es sich verbessern lässt. */
export function ordneGeburtstag(wert: string): string {
  const tag = leseGeburtstag(wert);
  return tag ? schreibeGeburtstag(tag) : wert.trim().slice(0, GEBURTSTAG_LAENGE);
}

/** Was an einem Eintrag nicht stimmt. Leer heißt: nichts, auch ohne Eintrag. */
export function geburtstagsfehler(wert: string, heute: Required<Tag>): string {
  if (!wert.trim()) return '';
  const tag = leseGeburtstag(wert);
  if (!tag) return 'Diesen Geburtstag gibt es nicht. So geht es: 28.12. oder 28.12.1970';
  const inZukunft = tag.jahr !== undefined && nummer(tag.jahr, tag.monat, tag.tag) > nummer(heute.jahr, heute.monat, heute.tag);
  return inZukunft ? 'Dieser Geburtstag liegt in der Zukunft.' : '';
}

/** Wann in diesem Jahr gefeiert wird. Der 29.2. zählt in Jahren ohne Schalttag als 28.2. */
const feiertag = ({ tag, monat }: Tag, jahr: number) => nummer(jahr, monat, Math.min(tag, tageImMonat(monat, jahr)));

/** Der nächste Geburtstag ab heute, der heutige zählt mit. */
export function naechsterGeburtstag(tag: Tag, heute: Required<Tag>): { jahr: number; inTagen: number } {
  const jetzt = nummer(heute.jahr, heute.monat, heute.tag);
  const jahr = feiertag(tag, heute.jahr) >= jetzt ? heute.jahr : heute.jahr + 1;
  return { jahr, inTagen: feiertag(tag, jahr) - jetzt };
}

/** Ob zwei Einträge denselben Tag im Kalender meinen, gleich in welchem Jahr. */
export const selberTag = (a: Tag | null, b: Tag | null) => a !== null && b !== null && a.tag === b.tag && a.monat === b.monat;

/* ---------- Tagesseite der Wikipedia ---------- */

const TITEL: Readonly<Record<Sprache, (tag: number, monat: string) => string>> = {
  de: (tag, monat) => `${tag}. ${monat}`,
  en: (tag, monat) => `${monat} ${tag}`,
  es: (tag, monat) => `${tag} de ${monat}`,
};

/** „28. Dezember“, „December 28“, „28 de diciembre“ */
export const tagestitel = ({ tag, monat }: Tag, sprache: Sprache): string => TITEL[sprache](tag, MONATE[sprache][monat - 1]);

/** Die Seite, auf der ein Mensch nachsieht. Gelesen wird sie in `lib/tagesseite.ts`. */
export const tagesadresse = (tag: Tag, sprache: Sprache): string => `https://${sprache}.wikipedia.org/wiki/${encodeURIComponent(tagestitel(tag, sprache).replaceAll(' ', '_'))}`;

/* ---------- Sternzeichen ---------- */

/** Der erste Tag jedes Zeichens und seine Namen, wortgetreu aus `docs/texte-geburtstag.md`, Abschnitt 7. */
export const STERNZEICHEN = [
  { id: 'widder', monat: 3, tag: 21, de: 'Widder', en: 'Aries', es: 'Aries' },
  { id: 'stier', monat: 4, tag: 21, de: 'Stier', en: 'Taurus', es: 'Tauro' },
  { id: 'zwillinge', monat: 5, tag: 21, de: 'Zwillinge', en: 'Gemini', es: 'Géminis' },
  { id: 'krebs', monat: 6, tag: 22, de: 'Krebs', en: 'Cancer', es: 'Cáncer' },
  { id: 'loewe', monat: 7, tag: 23, de: 'Löwe', en: 'Leo', es: 'Leo' },
  { id: 'jungfrau', monat: 8, tag: 24, de: 'Jungfrau', en: 'Virgo', es: 'Virgo' },
  { id: 'waage', monat: 9, tag: 24, de: 'Waage', en: 'Libra', es: 'Libra' },
  { id: 'skorpion', monat: 10, tag: 24, de: 'Skorpion', en: 'Scorpio', es: 'Escorpio' },
  { id: 'schuetze', monat: 11, tag: 23, de: 'Schütze', en: 'Sagittarius', es: 'Sagitario' },
  { id: 'steinbock', monat: 12, tag: 22, de: 'Steinbock', en: 'Capricorn', es: 'Capricornio' },
  { id: 'wassermann', monat: 1, tag: 21, de: 'Wassermann', en: 'Aquarius', es: 'Acuario' },
  { id: 'fische', monat: 2, tag: 20, de: 'Fische', en: 'Pisces', es: 'Piscis' },
] as const satisfies readonly ({ id: string; monat: number; tag: number } & Record<Sprache, string>)[];

export type Sternzeichen = (typeof STERNZEICHEN)[number];

export const leseSternzeichen = (wert: unknown): Sternzeichen['id'] | '' => STERNZEICHEN.find(({ id }) => id === wert)?.id ?? '';

/**
 * Die Zeichen, die für einen Tag infrage kommen. Meist ist es eines. Der Wechsel verschiebt sich je nach Jahr um einen
 * Tag: Am letzten Tag eines Zeichens, am ersten des nächsten und je einen Tag daneben sind es deshalb zwei.
 */
export function moeglicheSternzeichen({ tag, monat }: Tag): Sternzeichen[] {
  // Je Monat beginnt genau ein Zeichen, davor gilt das des Vormonats.
  const neues = STERNZEICHEN.findIndex((z) => z.monat === monat);
  const altes = STERNZEICHEN[(neues + STERNZEICHEN.length - 1) % STERNZEICHEN.length];
  const abstand = tag - STERNZEICHEN[neues].tag;
  if (abstand >= -2 && abstand <= 1) return [altes, STERNZEICHEN[neues]];
  return [abstand < 0 ? altes : STERNZEICHEN[neues]];
}

/* ---------- Was auf der Karte stehen kann ---------- */

// Wortgetreu aus `docs/texte-geburtstag.md`, Abschnitt 6.
const TEXTE: Readonly<Record<Sprache, { alter: string; alterEins: string; wochentag: string; tage: string }>> = {
  de: { alter: '{n} Jahre', alterEins: '1 Jahr', wochentag: 'an einem {wochentag} geboren', tage: '{n} Tage auf der Welt' },
  en: { alter: '{n} years', alterEins: '1 year', wochentag: 'born on a {wochentag}', tage: '{n} days on the planet' },
  es: { alter: '{n} años', alterEins: '1 año', wochentag: 'naciste un {wochentag}', tage: '{n} días en el mundo' },
};

/** Ab Sonntag, wie `getUTCDay` zählt. */
const WOCHENTAGE: Readonly<Record<Sprache, readonly string[]>> = {
  de: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
};

/** Aus jeder dieser Zahlen lässt sich das Alter ablesen. Es gibt sie nur mit „Alter zeigen“. */
export const ALTERSZAHLEN: readonly string[] = ['alter', 'wochentag', 'tage'];

/**
 * Das Alter am Geburtstag dieser Karte, wenn die Karte es zeigen darf, sonst `null`. Alles, was das Geburtsjahr
 * verrät, fragt hier nach.
 */
export function gezeigtesAlter({ geburtstag, einstellung: { alterZeigen, fuerJahr } }: Pick<Kartenstand, 'geburtstag' | 'einstellung'>): number | null {
  const jahr = leseGeburtstag(geburtstag)?.jahr;
  return alterZeigen && fuerJahr !== null && jahr !== undefined && fuerJahr > jahr ? fuerJahr - jahr : null;
}

/** Der Geburtstag ohne das Jahr, solange die Karte das Alter nicht zeigt. Für alles, was den eigenen Browser verlässt. */
export function zeigbarerGeburtstag(stand: Pick<Kartenstand, 'geburtstag' | 'einstellung'>): string {
  const tag = leseGeburtstag(stand.geburtstag);
  if (!tag) return '';
  return schreibeGeburtstag(gezeigtesAlter(stand) === null ? { tag: tag.tag, monat: tag.monat } : tag);
}

export function wochentagDerGeburt({ tag, monat, jahr }: Required<Tag>, sprache: Sprache): string {
  return WOCHENTAGE[sprache][new Date(Date.UTC(jahr, monat - 1, tag)).getUTCDay()];
}

/** Vom Tag der Geburt bis zum Geburtstag im Jahr der Karte. */
export const gelebteTage = (geburt: Required<Tag>, fuerJahr: number) => feiertag(geburt, fuerJahr) - nummer(geburt.jahr, geburt.monat, geburt.tag);

/** Alles, was sich aus dem Tag rechnen lässt. Groß steht das Datum, auf Wunsch das Alter. */
export function geburtstagszahlen(stand: Kartenstand): Zahl[] {
  const { sprache, typ, einstellung: { sternzeichen, fuerJahr } } = stand;
  const geburt = leseGeburtstag(stand.geburtstag);
  if (!geburt) return [];
  const { tag, monat, jahr } = geburt;
  const datum = datumForm({ tag, monat }, sprache);
  const zahlen: Zahl[] = [{ id: 'datum', name: 'Datum', gross: datum, zeile: datum }];
  const moeglich = moeglicheSternzeichen(geburt);
  // An der Grenze entscheidet ein Mensch. Bis dahin steht kein Zeichen zur Wahl.
  const zeichen = moeglich.length === 1 ? moeglich[0] : moeglich.find(({ id }) => id === sternzeichen);
  if (zeichen) zahlen.push({ id: 'sternzeichen', name: 'Sternzeichen', gross: '', zeile: zeichen[sprache] });
  const alter = gezeigtesAlter(stand);
  if (alter === null || jahr === undefined || fuerJahr === null) return zahlen;
  const w = TEXTE[sprache];
  const jahre = alter === 1 ? w.alterEins : fuelle(w.alter, { n: alter });
  zahlen.push({ id: 'alter', name: 'Alter', gross: String(alter), zusatz: jahre, zeile: jahre });
  // Mehrere Menschen sind nicht am selben Wochentag geboren.
  if (anspracheVon(typ) === 'person') {
    const text = fuelle(w.wochentag, { wochentag: wochentagDerGeburt({ tag, monat, jahr }, sprache) });
    zahlen.push({ id: 'wochentag', name: 'Wochentag der Geburt', gross: '', zeile: text });
  }
  zahlen.push({ id: 'tage', name: 'Gelebte Tage', gross: '', zeile: fuelle(w.tage, { n: zahlForm(gelebteTage({ tag, monat, jahr }, fuerJahr), sprache) }) });
  return zahlen;
}
