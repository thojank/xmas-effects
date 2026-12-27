'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { KARTENANLAESSE, type Anlass } from '@/lib/anlass';
import { aendereAussendung, datenmodell, ladeAlles, ladeAussendung, legeAussendungAn, legeKartenAn, loescheAussendung, type Aussendungsangaben, type Bestand } from '@/lib/daten';
import { standardFuer } from '@/lib/karte';
import { SPRACHEN } from '@/lib/sprache';
import { istAngemeldet } from '@/lib/zugang';
import { ordneTitel } from './angaben';
import { eigeneTexteVon, istUngestaltet } from './gestaltung';

const LISTE = '/versand/aussendungen';

const frischeAuf = () => revalidatePath('/versand', 'layout');
const grundVon = (fehler: unknown) => (fehler instanceof Error ? fehler.message : 'unbekannter Fehler');

/** Leer heißt: darf weiter. */
async function pruefeZugang(): Promise<string> {
  if (!(await istAngemeldet())) return 'Nicht angemeldet.';
  return datenmodell === 'neu' ? '' : 'Aussendungen gibt es nur im neuen Datenmodell.';
}

const istNummer = (id: unknown): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0;
const NUMMER_FALSCH = 'Diese Aussendung gibt es nicht. Bitte die Seite neu laden.';

/** Alles kommt aus dem Browser. Das Jahr als Text, wie es im Feld steht. */
export type Eingaben = { anlass?: string; titel?: string; jahr?: string; textsprache?: string };

type Gelesen = { angaben: Partial<Pick<Aussendungsangaben, 'anlass' | 'titel' | 'jahr' | 'textsprache'>>; fehler: string };

/** Liest nur, was angegeben ist. Ob Titel und Jahr brauchbar sind, prüft `lib/daten.ts` am Ganzen. */
function leseEingaben(roh: Eingaben): Gelesen {
  const angaben: Gelesen['angaben'] = {};
  const { anlass, titel, jahr, textsprache }: Record<keyof Eingaben, unknown> = { anlass: undefined, titel: undefined, jahr: undefined, textsprache: undefined, ...roh };
  if (anlass !== undefined) {
    const id: Anlass | undefined = KARTENANLAESSE.find((a) => a.id === anlass)?.id;
    if (!id) return { angaben, fehler: 'Bitte einen Anlass aus der Liste wählen.' };
    angaben.anlass = id;
  }
  if (titel !== undefined) angaben.titel = typeof titel === 'string' ? ordneTitel(titel) : '';
  // 0 ist kein Jahr. Damit kommt die Meldung von dort, wo auch die Grenzen stehen.
  if (jahr !== undefined) angaben.jahr = typeof jahr === 'string' && /^\d{4}$/.test(jahr.trim()) ? Number(jahr) : 0;
  if (textsprache !== undefined) {
    const id = SPRACHEN.find((s) => s.id === textsprache)?.id;
    if (!id) return { angaben, fehler: 'Bitte eine Sprache aus der Liste wählen.' };
    angaben.textsprache = id;
  }
  return { angaben, fehler: '' };
}

/** Legt eine Aussendung mit den Vorgaben ihres Anlasses an und öffnet sie. Kommt nur zurück, wenn es nicht klappt. */
export async function legeNeueAussendungAn(eingaben: Eingaben): Promise<string> {
  const gesperrt = await pruefeZugang();
  if (gesperrt) return gesperrt;
  const { angaben: { anlass, titel, jahr }, fehler } = leseEingaben(eingaben);
  if (fehler) return fehler;
  if (!anlass) return 'Bitte einen Anlass wählen.';
  if (!titel) return 'Bitte einen Titel eintragen.';
  if (!jahr) return 'Bitte ein Jahr mit vier Ziffern eintragen.';
  let id: number;
  try {
    id = await legeAussendungAn({ anlass, titel, jahr });
  } catch (f) {
    frischeAuf();
    return `Anlegen fehlgeschlagen: ${grundVon(f)}`;
  }
  frischeAuf();
  redirect(`${LISTE}/${id}`);
}

/** Speichert, was sich an Anlass, Titel, Jahr oder Textsprache geändert hat. Leer heißt gespeichert. */
export async function speichereAngaben(id: number, eingaben: Eingaben): Promise<string> {
  const gesperrt = await pruefeZugang();
  if (gesperrt) return gesperrt;
  if (!istNummer(id)) return NUMMER_FALSCH;
  const { angaben, fehler } = leseEingaben(eingaben);
  if (fehler) return fehler;
  try {
    const bisher = angaben.anlass || angaben.textsprache ? await ladeAussendung(id) : null;
    if (bisher && angaben.textsprache && angaben.textsprache !== bisher.textsprache && eigeneTexteVon(bisher).length) {
      return 'Die Grundgestaltung hat inzwischen eigene Texte. Ihre Sprache wechselst du in der Grundgestaltung. Es ist nichts gespeichert.';
    }
    // Wer noch nichts gestaltet hat, bekommt mit dem neuen Anlass auch dessen Vorgaben. Sonst begänne ein Urlaub mit den Seiten von Weihnachten.
    const mitVorgaben = bisher && angaben.anlass && angaben.anlass !== bisher.anlass && istUngestaltet(bisher);
    const grund = await aendereAussendung(id, { ...angaben, ...(mitVorgaben && angaben.anlass && { gestaltung: standardFuer(angaben.anlass) }) });
    if (grund) {
      // Vielleicht hat die Aussendung inzwischen eine Karte. Dann soll die Seite das zeigen.
      frischeAuf();
      return grund;
    }
  } catch (f) {
    // Nicht neu laden: Ist Baserow nicht erreichbar, ersetzte die Fehlerseite diese Meldung und alles Getippte.
    return `Speichern fehlgeschlagen: ${grundVon(f)}`;
  }
  frischeAuf();
  return '';
}

/** Löscht eine Aussendung ohne Karten und geht zur Liste. Kommt nur zurück, wenn es nicht klappt. */
export async function loescheLeereAussendung(id: number): Promise<string> {
  const gesperrt = await pruefeZugang();
  if (gesperrt) return gesperrt;
  if (!istNummer(id)) return NUMMER_FALSCH;
  let grund: string;
  try {
    grund = await loescheAussendung(id);
  } catch (f) {
    return `Löschen fehlgeschlagen: ${grundVon(f)}`;
  }
  frischeAuf();
  // Von hier aus, nicht im Browser: Die Seite fände ihre Aussendung nicht mehr und meldete sie als unbekannt.
  if (!grund) redirect(`${LISTE}?hinweis=geloescht`);
  return grund;
}

export type Anlegestand = {
  /** Karten, die durch diesen Versuch da sind. */
  angelegt: number;
  /** Auch das Nachzählen ist gescheitert. Dann sagt `angelegt` nichts. */
  unbekannt: boolean;
  /** Personen, die hier schon eine Karte haben und nicht genannt waren. Ohne `fehler` ist nur nachzufragen. */
  schon: readonly number[];
  /** Personen, für die es hier keine Karte gibt, mit dem Rest des Satzes nach ihrem Namen. Dann ist nichts angelegt. */
  gesperrt: readonly { id: number; grund: string }[];
  /** Nur der Grund. */
  fehler: string;
  /** Die Seite zeigt schon den neuen Stand. */
  frisch: boolean;
};

/** Den Satz sagt die Meldung im Browser schon selbst. Ob der Stand unbekannt ist, entscheidet `angelegt === null`. */
const UNGEZAEHLT = / ?Das Nachzählen ist auch gescheitert.*$/;

const nichts = (fehler: string): Anlegestand => ({ angelegt: 0, unbekannt: false, schon: [], gesperrt: [], fehler, frisch: false });

function sperrgrund(id: number, bestand: Bestand | null): string {
  if (!bestand) return 'lässt sich gerade nicht wählen';
  const person = bestand.personen.find((p) => p.id === id);
  if (!person) return 'gibt es nicht mehr';
  return person.archiviert ? 'ist archiviert' : 'hat keinen Geburtstag';
}

/**
 * Legt je Person eine Karte an. `zweiteErlaubt` sind die, zu denen der Dialog eine zweite Karte genannt hat. Ob das noch
 * stimmt, entscheidet der frische Stand der Tabellen.
 */
export async function legeAuswahlAn(aussendungId: number, personIds: readonly number[], zweiteErlaubt: readonly number[]): Promise<Anlegestand> {
  const zu = await pruefeZugang();
  if (zu) return nichts(zu);
  if (!istNummer(aussendungId)) return nichts(NUMMER_FALSCH);
  const { angelegt, schon, gesperrt, fehler } = await legeKartenAn(aussendungId, personIds, zweiteErlaubt);
  if (!fehler && !schon.length) {
    frischeAuf();
    return { ...nichts(''), angelegt: angelegt ?? 0, frisch: true };
  }
  // Erst nachsehen, ob Baserow antwortet. Sonst ersetzte die Fehlerseite die Meldung, wie viele Karten da sind.
  const bestand = await ladeAlles().catch(() => null);
  if (bestand) frischeAuf();
  return {
    angelegt: angelegt ?? 0,
    unbekannt: angelegt === null,
    schon,
    gesperrt: gesperrt.map((id) => ({ id, grund: sperrgrund(id, bestand) })),
    fehler: fehler.replace(UNGEZAEHLT, ''),
    frisch: Boolean(bestand),
  };
}
