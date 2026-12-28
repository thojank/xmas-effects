// Das neue Datenmodell: Person, Aussendung und Karte, ihre Felder in Baserow und die beiden JSON-Felder der Karte.
// Wie aus den dreien eine Karte wird, steht in `lib/erbe.ts`.
//
// Läuft im Browser, auf dem Server und im Umzugsskript. Node streicht dort nur die Typen weg, deshalb ohne `enum`, ohne
// `server-only` und ohne Next.js. Kein Fehler und kein Protokoll nennt den Inhalt eines Felds.

import { ABSENDERLISTE, type AbsenderId } from './absender';
import { leseAnlass, type Anlass } from './anlass';
import { leseBild, type Kartenbild } from './bild';
import { leseHex, type Farben } from './farben';
import { leseFreitext, type Freitext } from './freitext';
import { leseSternzeichen, type Sternzeichen } from './geburtstag';
import { BAUSTEINE, EIGENSCHAFTEN, LAENGEN, leseEinstellung, leseWorte, type Einstellung, type Spruchwahl } from './karte';
import { leseOrt, leseWohnort, type Ort, type Wohnort } from './ort';
import { SCHRIFTEN } from './schriften';
import { SPRACHEN, leseSprache, type Sprache } from './sprache';
import { leseGrusswort, leseSaetze, leseZahlen, type Zahlwahl } from './stoff';
import type { Typ } from './typen';

/* ---------- Typen ---------- */

/** Wem geschrieben wird. Alles daran ist privat, auf die Karte kommen nur Name und Ansprache. */
export type Person = {
  id: number;
  /** Der Name auf der Karte. */
  name: string;
  /** Wie `nachname` nur für die Versandseite, nie auf der Karte. Was daraus folgt, steht in `lib/personenname.ts`. */
  vorname: string;
  nachname: string;
  typ: Typ;
  /** Gilt für jede Karte ohne eigene Wahl. */
  sprache: Sprache;
  telefon: string;
  /** Futter für die KI. */
  link: string;
  /** `TT.MM.` oder `TT.MM.JJJJ`, leer heißt unbekannt. */
  geburtstag: string;
  wohnort: Wohnort | null;
  /** Geht nie an die KI, anders als die Notiz der Karte. */
  notiz: string;
  /** Zeitpunkt, leer heißt aktiv. */
  archiviert: string;
};

/** Wofür geschrieben wird, mit der Grundgestaltung aller Karten. */
export type Aussendung = {
  id: number;
  titel: string;
  anlass: Anlass;
  /** 0 heißt: In der Tabelle steht keine Jahreszahl. Damit friert keine Karte ein. */
  jahr: number;
  /** Sprache der eigenen Texte. Karten in einer anderen Sprache bekommen sie nicht. */
  textsprache: Sprache;
  /** Leer heißt Standardtext. */
  anschreiben: string;
  /** Leer heißt keiner. */
  gruss: string;
  gestaltung: Einstellung;
  /** `Gestaltung` ist gefüllt, aber ihr Bild lässt sich nicht sicher nennen. Dann darf niemand Bilder löschen. */
  bildUnklar?: true;
};

/**
 * Was an einer Karte anders ist als das, was sie sonst erbt. Steht ein Teil darin, weicht er ab. Fehlt er, folgt die Karte.
 * `null` heißt „bewusst leer“: beim Anschreiben der Standardtext, beim Gruß keiner, beim Spruch der des Bausteins.
 */
export type Abweichung = {
  /** Ein eigener Text steht im Feld `Anschreiben`, hier nur, dass es keiner sein soll. Ebenso `gruss`. */
  anschreiben?: null;
  gruss?: null;
  absender?: AbsenderId;
  eigenschaften?: string[];
  farben?: Farben;
  schrift?: { schrift: string; kursiv: boolean };
  schnee?: boolean;
  szenen?: string[];
  bild?: Kartenbild | null;
  zahlen?: Zahlwahl[];
  /** Ohne `zumEmpfaenger`, das rechnet jede Karte neu. */
  ort?: Ort | null;
  alterZeigen?: boolean;
  sternzeichen?: Sternzeichen['id'] | '';
  saat?: number;
  /** Je Baustein einzeln. */
  spruch?: Record<string, Spruchwahl | null>;
  worte?: string[];
  saetze?: string[];
  grusswort?: string;
  freitext?: Freitext;
  notiz?: string;
};

/** Alles, was eine verschickte oder geöffnete Karte zeigt. Danach zählen weder Person noch Aussendung. */
export type FesterStand = {
  fassung: 1;
  jahr: number;
  name: string;
  typ: Typ;
  sprache: Sprache;
  anschreiben: string;
  gruss: string;
  /** Nur bei Geburtstagskarten. */
  geburtstag?: string;
  /**
   * Der Text aus dem früheren Feld `Karte`, Zeichen für Zeichen. Er geht nie durch `alsKartenJson()`: Nur ungeformt sehen
   * verschickte Karten sicher aus wie zuvor.
   */
  karte: string;
};

/** Eine Person in einer Aussendung. Heißt nicht `Karte`, so heißt schon die Komponente. */
export type Versandkarte = {
  id: number;
  /** `null` heißt: Die Verknüpfung ist leer, etwa weil jemand die Person in Baserow gelöscht hat. */
  personId: number | null;
  aussendungId: number | null;
  kuerzel: string;
  /** Altes Kürzel aus verschickten Links. */
  kuerzelAlt: string;
  /** Leer heißt: wie die Person. */
  sprache: Sprache | '';
  /** Leer heißt: wie die Aussendung, außer `abweichung.anschreiben` ist `null`. Ebenso `gruss`. */
  anschreiben: string;
  gruss: string;
  abweichung: Abweichung;
  /** `null` heißt offen, außer `festUnlesbar` gilt. */
  fest: FesterStand | null;
  /** Das Feld `Fest` ist gefüllt, aber nicht lesbar, oder es fehlt in der Tabelle. So eine Karte ist nie offen und wird nie geschrieben. */
  festUnlesbar: boolean;
  /** `Abweichung` ist gefüllt, aber ihr Bild lässt sich nicht sicher nennen. Dann darf niemand Bilder löschen. */
  bildUnklar?: true;
  status: string;
  angeschrieben: string;
  geoeffnet: string;
  aufrufe: number;
  danke: string;
  /** Rohinhalt, siehe `lib/antwort.ts`. */
  antwort: string;
};

/* ---------- Felder in Baserow ---------- */

export type Feldart = 'text' | 'long_text' | 'link_row';

/** Feldname → Typ, wie er in der Schnittstelle von Baserow heißt. Das erste Feld ist das Hauptfeld. */
export type Felder = Readonly<Record<string, Feldart>>;

/** Inhalt einer Zeile unter den Feldnamen, wie er aus Baserow kommt oder dorthin geht. */
export type Rohfelder = Record<string, unknown>;

export type Rohzeile = Rohfelder & { id: number };

const PERSONENFELDER = {
  Name: 'text',
  Vorname: 'text',
  Nachname: 'text',
  Typ: 'text',
  Sprache: 'text',
  Telefon: 'text',
  Link: 'text',
  Geburtstag: 'text',
  Wohnort: 'long_text',
  Notiz: 'long_text',
  Archiviert: 'text',
  AlteZeilen: 'text',
  Pruefsumme: 'text',
} as const satisfies Felder;

const AUSSENDUNGSFELDER = {
  Titel: 'text',
  Anlass: 'text',
  Jahr: 'text',
  Textsprache: 'text',
  Anschreiben: 'long_text',
  Gruss: 'long_text',
  Gestaltung: 'long_text',
  Schluessel: 'text',
  Pruefsumme: 'text',
} as const satisfies Felder;

const KARTENFELDER = {
  Kuerzel: 'text',
  KuerzelAlt: 'text',
  Person: 'link_row',
  Aussendung: 'link_row',
  Sprache: 'text',
  Anschreiben: 'long_text',
  Gruss: 'long_text',
  Abweichung: 'long_text',
  Fest: 'long_text',
  Status: 'text',
  Angeschrieben: 'text',
  Geoeffnet: 'text',
  Aufrufe: 'text',
  Danke: 'text',
  Antwort: 'long_text',
  AlteZeile: 'text',
  Pruefsumme: 'text',
} as const satisfies Felder;

/** Alle Felder der drei Tabellen. `AlteZeile`, `AlteZeilen`, `Schluessel` und `Pruefsumme` füllt und liest nur der Umzug. */
export const FELDER = { personen: PERSONENFELDER, aussendungen: AUSSENDUNGSFELDER, karten: KARTENFELDER } as const;

/* ---------- Kleine Leser ---------- */

const istObjekt = (wert: unknown): wert is Record<string, unknown> => typeof wert === 'object' && wert !== null && !Array.isArray(wert);

/** `undefined` heißt: leer oder nicht lesbar. */
function leseJson(roh: string): unknown {
  try {
    return JSON.parse(roh);
  } catch {
    // Die Meldung des Parsers zitiert den Inhalt, etwa einen Wohnort. Sie darf deshalb nicht weiter als bis hier.
    return undefined;
  }
}

/** Liest auch eine Auswahl (`{ value }`), falls jemand den Feldtyp in Baserow geändert hat. */
function text(wert: unknown): string {
  const inhalt = istObjekt(wert) ? wert.value : wert;
  return inhalt === undefined || inhalt === null ? '' : String(inhalt).trim();
}

/** Liest ein Feld als Text. Der Typ lässt nur Namen zu, die es in der Tabelle gibt. */
const leserFuer = <T extends Felder>(_felder: T, f: Rohfelder) => (feld: keyof T & string) => text(f[feld]);

function leseTyp(wert: string): Typ {
  const anfang = wert.charAt(0).toLowerCase();
  return anfang === 'p' ? 'person' : anfang === 'f' ? 'familie' : '';
}

const TYP_IN_BASEROW: Readonly<Record<Typ, string>> = { person: 'Person', familie: 'Familie', '': '' };

/** Dieselben Grenzen wie für `jahr` in `lib/karte.ts`. */
const istJahr = (wert: unknown): wert is number => typeof wert === 'number' && Number.isInteger(wert) && wert >= 1900 && wert <= 2200;

function leseJahr(wert: string): number {
  const jahr = /^\d{4}$/.test(wert) ? Number(wert) : 0;
  return istJahr(jahr) ? jahr : 0;
}

/** Leer und Unbekanntes heißen „wie die Person“. `leseSprache` allein machte daraus eine Entscheidung für Deutsch. */
function leseKartensprache(wert: string): Sprache | '' {
  const sprache = leseSprache(wert);
  return wert.toLowerCase().startsWith(sprache) ? sprache : '';
}

/** Verknüpfungen kommen als Liste `{ id, value }` und gehen als Liste von Nummern hinaus. Es gilt der erste Eintrag. */
function leseVerknuepfung(wert: unknown): number | null {
  const erster: unknown = Array.isArray(wert) ? wert[0] : undefined;
  const id = istObjekt(erster) ? erster.id : erster;
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0 ? id : null;
}

/* ---------- Abweichung ---------- */

const leseIds = (liste: readonly { id: string }[]) => (werte: readonly unknown[]): string[] =>
  [...new Set(werte)].filter((wert): wert is string => liste.some(({ id }) => id === wert));

const nurNull = (wert: unknown): null | undefined => (wert === null ? null : undefined);
const schalter = (wert: unknown): boolean | undefined => (typeof wert === 'boolean' ? wert : undefined);
const liste = <T>(lies: (werte: unknown[]) => T[]) => (wert: unknown): T[] | undefined => (wert === null ? [] : Array.isArray(wert) ? lies(wert) : undefined);
const zeile = <T extends string>(lies: (wert: string) => T) => (wert: unknown): T | '' | undefined => (wert === null ? '' : typeof wert === 'string' ? lies(wert) : undefined);

function leseFarben(wert: unknown): Farben | undefined {
  if (!istObjekt(wert)) return undefined;
  const [grund, schrift] = [leseHex(wert.grund), leseHex(wert.schrift)];
  return grund && schrift ? { grund, schrift, akzent: leseHex(wert.akzent) ?? '' } : undefined;
}

function leseSchrift(wert: unknown): Abweichung['schrift'] {
  const id = istObjekt(wert) ? SCHRIFTEN.find((schrift) => schrift.id === wert.schrift)?.id : undefined;
  return id && istObjekt(wert) ? { schrift: id, kursiv: wert.kursiv === true } : undefined;
}

function leseWahl(wert: unknown): Spruchwahl | null | undefined {
  if (wert === null) return null;
  if (!istObjekt(wert)) return undefined;
  if (wert.kein === true) return { kein: true };
  if (typeof wert.text === 'string') return { text: wert.text };
  return typeof wert.id === 'string' ? { id: wert.id } : undefined;
}

function leseSprueche(wert: unknown): Abweichung['spruch'] {
  if (!istObjekt(wert)) return undefined;
  const sprueche: Record<string, Spruchwahl | null> = {};
  for (const { id } of BAUSTEINE) {
    const wahl = leseWahl(wert[id]);
    if (wahl !== undefined) sprueche[id] = wahl;
  }
  return Object.keys(sprueche).length ? sprueche : undefined;
}

/**
 * Je Teil ein Leser. `undefined` heißt: nicht lesbar, die Karte folgt hier weiter der Aussendung. Hier zählt nur die Form.
 * Was zum Anlass passt, entscheidet `leseEinstellung()` in `standAus()`, denn den Anlass kennt nur die Aussendung.
 */
const TEILLESER: { readonly [T in keyof Abweichung]-?: (wert: unknown) => Abweichung[T] } = {
  anschreiben: nurNull,
  gruss: nurNull,
  absender: (wert) => ABSENDERLISTE.find(({ id }) => id === wert)?.id,
  eigenschaften: liste(leseIds(EIGENSCHAFTEN)),
  farben: leseFarben,
  schrift: leseSchrift,
  schnee: schalter,
  // Eine Karte ohne Szenen gibt es nicht, eine leere Liste ist deshalb keine Entscheidung.
  szenen: (wert) => {
    const szenen = Array.isArray(wert) ? leseIds(BAUSTEINE)(wert) : [];
    return szenen.length ? szenen : undefined;
  },
  bild: (wert) => (wert === null ? null : leseBild(wert) ?? undefined),
  zahlen: liste(leseZahlen),
  ort: (wert) => (wert === null ? null : leseOrt(wert) ?? undefined),
  alterZeigen: schalter,
  sternzeichen: zeile(leseSternzeichen),
  saat: (wert) => (typeof wert === 'number' && Number.isFinite(wert) ? wert : undefined),
  spruch: leseSprueche,
  worte: liste((werte) => leseWorte(werte.filter((wort) => typeof wort === 'string'))),
  saetze: liste((werte) => leseSaetze(werte, LAENGEN.spruch)),
  grusswort: zeile(leseGrusswort),
  freitext: (wert) => (wert === null || istObjekt(wert) ? leseFreitext(wert) : undefined),
  notiz: zeile((wert) => wert.slice(0, LAENGEN.notiz)),
};

/**
 * Zum Zeigen ist kaputtes JSON kein Problem, es gelten die Vorgaben. Zum Löschen von Bildern schon: Das Bild daneben sähe
 * ungenutzt aus, obwohl es nach einer Reparatur in Baserow wieder gebraucht wird.
 */
function merkeUnklaresBild(roh: string): { bildUnklar?: true } {
  if (!roh) return {};
  const d = leseJson(roh);
  const lesbar = istObjekt(d) && (d.bild === undefined || d.bild === null || leseBild(d.bild) !== null);
  return lesbar ? {} : { bildUnklar: true };
}

/** Unbekannte Teile und kaputtes JSON bleiben unbeachtet, wie in `leseEinstellung()`. */
function leseAbweichung(roh: string): Abweichung {
  const d = leseJson(roh);
  if (!istObjekt(d)) return {};
  const teile = Object.entries(TEILLESER).flatMap(([teil, lies]) => {
    const wert = Object.hasOwn(d, teil) ? lies(d[teil]) : undefined;
    return wert === undefined ? [] : [[teil, wert]];
  });
  // Dass zu jedem Teil der passende Leser gehört, sichert der Typ von `TEILLESER`. `fromEntries` kennt ihn nicht mehr.
  return Object.fromEntries(teile) as Abweichung;
}

/* ---------- Fester Stand ---------- */

/**
 * Streng, anders als alle anderen Leser: Ein geratener Name oder eine geratene Sprache veränderte eine verschickte Karte.
 * Ob `karte` selbst lesbares JSON ist, zählt nicht. Auch vorher zeigte die App solche Karten mit den Vorgaben.
 */
function leseFest(roh: string): FesterStand | null {
  const d = leseJson(roh);
  if (!istObjekt(d) || d.fassung !== 1 || !istJahr(d.jahr)) return null;
  const { jahr, name, anschreiben, gruss, geburtstag, karte } = d;
  const typ = d.typ === 'person' || d.typ === 'familie' || d.typ === '' ? d.typ : null;
  const sprache = SPRACHEN.find(({ id }) => id === d.sprache)?.id;
  if (typ === null || !sprache) return null;
  if (typeof name !== 'string' || typeof anschreiben !== 'string' || typeof gruss !== 'string' || typeof karte !== 'string') return null;
  if (geburtstag !== undefined && typeof geburtstag !== 'string') return null;
  return { fassung: 1, jahr, name, typ, sprache, anschreiben, gruss, ...(geburtstag !== undefined && { geburtstag }), karte };
}

/* ---------- Zeile → Typ ---------- */

export function personAusFeldern(id: number, f: Rohfelder): Person {
  const feld = leserFuer(PERSONENFELDER, f);
  return {
    id,
    name: feld('Name'),
    vorname: feld('Vorname'),
    nachname: feld('Nachname'),
    typ: leseTyp(feld('Typ')),
    sprache: leseSprache(feld('Sprache')),
    telefon: feld('Telefon'),
    link: feld('Link'),
    geburtstag: feld('Geburtstag'),
    wohnort: leseWohnort(leseJson(feld('Wohnort'))),
    notiz: feld('Notiz'),
    archiviert: feld('Archiviert'),
  };
}

export function aussendungAusFeldern(id: number, f: Rohfelder): Aussendung {
  const feld = leserFuer(AUSSENDUNGSFELDER, f);
  const anlass = leseAnlass(feld('Anlass'));
  const gestaltung = leseJson(feld('Gestaltung'));
  return {
    id,
    titel: feld('Titel'),
    anlass,
    jahr: leseJahr(feld('Jahr')),
    textsprache: leseSprache(feld('Textsprache')),
    anschreiben: feld('Anschreiben'),
    gruss: feld('Gruss'),
    // Der Anlass gehört der Aussendung. Er muss schon beim Lesen feststehen, sonst fielen Ort und Sprüche weg.
    gestaltung: leseEinstellung({ ...(istObjekt(gestaltung) && gestaltung), anlass }),
    ...merkeUnklaresBild(feld('Gestaltung')),
  };
}

export function karteAusFeldern(id: number, f: Rohfelder): Versandkarte {
  const feld = leserFuer(KARTENFELDER, f);
  const fest = leseFest(feld('Fest'));
  return {
    id,
    personId: leseVerknuepfung(f.Person),
    aussendungId: leseVerknuepfung(f.Aussendung),
    kuerzel: feld('Kuerzel'),
    kuerzelAlt: feld('KuerzelAlt'),
    sprache: leseKartensprache(feld('Sprache')),
    anschreiben: feld('Anschreiben'),
    gruss: feld('Gruss'),
    abweichung: leseAbweichung(feld('Abweichung')),
    fest,
    // Baserow liefert jedes Feld der Tabelle mit, auch leer. Fehlt `Fest` ganz, etwa nach einem Umbenennen, gälten sonst
    // alle verschickten Karten auf einen Schlag als offen.
    festUnlesbar: !fest && (feld('Fest') !== '' || !('Fest' in f)),
    ...merkeUnklaresBild(feld('Abweichung')),
    status: feld('Status'),
    angeschrieben: feld('Angeschrieben'),
    geoeffnet: feld('Geoeffnet'),
    aufrufe: Number.parseInt(feld('Aufrufe'), 10) || 0,
    danke: feld('Danke'),
    antwort: feld('Antwort'),
  };
}

/* ---------- Typ → Zeile ---------- */

type Schreibfelder<T extends Felder> = { [F in keyof T]?: (T[F] extends 'link_row' ? number[] : string) | undefined };

/** Nur was angegeben ist, geht hinaus. Alles andere bleibt in der Tabelle, wie es ist. */
const nurAngegebene = <T extends Felder>(_felder: T, werte: Schreibfelder<T>): Rohfelder =>
  Object.fromEntries(Object.entries(werte).filter(([, wert]) => wert !== undefined));

/** `null` wird zum leeren Feld. */
const alsJson = (wert: object | null | undefined): string | undefined => (wert === undefined ? undefined : wert === null ? '' : JSON.stringify(wert));
const alsZahl = (wert: number | undefined): string | undefined => (wert === undefined ? undefined : String(wert || ''));
const alsVerknuepfung = (id: number | null | undefined): number[] | undefined => (id === undefined ? undefined : id === null ? [] : [id]);

export function personAlsFelder(p: Partial<Person>): Rohfelder {
  return nurAngegebene(PERSONENFELDER, {
    Name: p.name,
    Vorname: p.vorname,
    Nachname: p.nachname,
    Typ: p.typ === undefined ? undefined : TYP_IN_BASEROW[p.typ],
    Sprache: p.sprache,
    Telefon: p.telefon,
    Link: p.link,
    Geburtstag: p.geburtstag,
    Wohnort: alsJson(p.wohnort),
    Notiz: p.notiz,
    Archiviert: p.archiviert,
  });
}

export function aussendungAlsFelder(a: Partial<Aussendung>): Rohfelder {
  return nurAngegebene(AUSSENDUNGSFELDER, {
    Titel: a.titel,
    Anlass: a.anlass,
    Jahr: alsZahl(a.jahr),
    Textsprache: a.textsprache,
    Anschreiben: a.anschreiben,
    Gruss: a.gruss,
    Gestaltung: alsJson(a.gestaltung),
  });
}

export function karteAlsFelder(k: Partial<Versandkarte>): Rohfelder {
  return nurAngegebene(KARTENFELDER, {
    Kuerzel: k.kuerzel,
    KuerzelAlt: k.kuerzelAlt,
    Person: alsVerknuepfung(k.personId),
    Aussendung: alsVerknuepfung(k.aussendungId),
    Sprache: k.sprache,
    Anschreiben: k.anschreiben,
    Gruss: k.gruss,
    Abweichung: alsJson(k.abweichung && Object.keys(k.abweichung).length === 0 ? null : k.abweichung),
    // `fest` ist bei einem unlesbaren Stand `null`. Geschrieben löschte das, was sich vielleicht noch retten lässt.
    Fest: k.festUnlesbar ? undefined : alsJson(k.fest),
    Status: k.status,
    Angeschrieben: k.angeschrieben,
    Geoeffnet: k.geoeffnet,
    Aufrufe: k.aufrufe === undefined ? undefined : String(k.aufrufe),
    Danke: k.danke,
    Antwort: k.antwort,
  });
}
