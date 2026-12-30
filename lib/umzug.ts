// Der Umzug: Aus den alten Zeilen, in denen Person und Karte noch eins sind, und Thorstens Entscheidungen wird der
// Sollstand der drei neuen Tabellen. Lesen, fragen und schreiben muss, wer dieses Modul benutzt.
//
// Rein: kein Netz, keine Uhr, keine Dateien. Läuft im Umzugsskript und auf dem Server, wegen `node:crypto` nicht im
// Browser. Entscheidungen, Fragen und Hinweise nennen nur Zeilennummern und feste Schlüssel, nie den Inhalt einer Zeile.

import { createHash } from 'node:crypto';
import { anlassZu, leseAnlass, type Anlass } from './anlass';
import { abweichungAus, mussFest, standAus } from './erbe';
import { leseGeburtstag, naechsterGeburtstag, ordneGeburtstag } from './geburtstag';
import { fuerKarte, gezeigtesBild, leseEinstellung, linktexte, standVon, standardFuer, type Einstellung, type Kartenstand } from './karte';
import {
  FELDER, aussendungAlsFelder, aussendungAusFeldern, karteAlsFelder, karteAusFeldern, personAlsFelder, personAusFeldern,
  type Aussendung, type Felder, type FesterStand, type Person, type Rohfelder, type Versandkarte,
} from './modell';
import { leseDatum } from './ort';
import { STANDARD_SPRACHE, leseSprache } from './sprache';
import type { Empfaenger, Typ } from './typen';
import { naechstesNeujahr, type Tag } from './zahlform';

/* ---------- Typen ---------- */

/** Eine Zeile der alten Tabelle, siehe `altzeileAusFeldern()`. */
export type Altzeile = Empfaenger;

/** Was von einer alten Zeile zur Person wandert. */
export type Angaben = Pick<Person, 'name' | 'typ' | 'sprache' | 'telefon' | 'link' | 'geburtstag' | 'wohnort' | 'notiz'>;
export type Angabe = keyof Angaben;

/** Aus welcher Zeile eine Angabe kommt. Nur `notiz` darf mehrere nennen, dann hängen sie in dieser Folge aneinander. */
export type Quellen = { [A in Angabe]?: number[] };

/** Zeilen gleichen Namens, aufgeteilt in Personen. */
export type Gruppenentscheid = { personen: { zeilen: number[]; quellen: Quellen }[] };

/** Alles, was ein zweiter Lauf nicht noch einmal fragen soll. Die Schlüssel der Verzeichnisse sind alte Zeilennummern. */
export type Entscheidungen = {
  fassung: 1;
  gruppen: Gruppenentscheid[];
  /** Zeile → Schlüssel einer Aussendung, für Karten, die sich nicht zuordnen lassen. */
  aussendungen: Record<string, string>;
  /** Zeile → Jahr, erfragt oder gerechnet. Gemerkt, damit der Tag des Laufs nichts ändert. */
  jahre: Record<string, number>;
  /** Alt → Neu. Füllt das Skript nach dem Schreiben, `aussendungen` über ihren Schlüssel. */
  bezug: { personen: Record<string, number>; aussendungen: Record<string, number>; karten: Record<string, number> };
  /** Beantwortet, aber noch nicht mit „jetzt schreiben“ bestätigt. */
  unbestaetigt: boolean;
};

export const LEERE_ENTSCHEIDUNGEN: Readonly<Entscheidungen> = {
  fassung: 1, gruppen: [], aussendungen: {}, jahre: {}, bezug: { personen: {}, aussendungen: {}, karten: {} }, unbestaetigt: false,
};

export type Frage =
  /** Sind das dieselben? `vorschlag` nennt Zeilen, die schon über `Vorgaenger` verbunden sind. Antwort: `merkeGruppe()` */
  | { art: 'gruppe'; zeilen: number[]; vorschlag: number[][] }
  /** Zeilen einer Person, die sich in diesen Angaben widersprechen. Antwort: `merkeQuellen()` */
  | { art: 'angaben'; gruppe: number[]; zeilen: number[]; angaben: Angabe[] }
  /** Der Karte fehlt das Jahr. Antwort in `jahre` */
  | { art: 'jahr'; zeile: number; anlass: Anlass }
  /** Antwort in `aussendungen`: ein Schlüssel aus `auswahl` oder `sammelschluessel(anlass, jahr)` */
  | { art: 'aussendung'; zeile: number; anlass: Anlass; auswahl: string[] };

/** Feste Texte zu den Gründen. Mehr als das und die Zeilennummer darf ein Bericht nicht nennen. */
export const GRUENDE = {
  'code-doppelt': 'Code oder altes Kürzel steht in mehr als einer Zeile.',
  'ohne-name-verschickt': 'Zeile ohne Namen, ihr Link ist aber schon verschickt.',
  'feste-karte-anders': 'Verschickte Karte sähe nach dem Umzug anders aus.',
  'ohne-name': 'Zeile ohne Namen, sie zieht nicht um.',
  'karte-unlesbar': 'Einstellungen der Karte sind nicht lesbar. Sie zeigt wie bisher die Vorgaben.',
  'anlass-unbekannt': 'Anlass ist nicht bekannt. Die Karte gilt wie bisher als Weihnachtskarte.',
  'offene-karte-anders': 'Offene Karte sieht nach dem Umzug anders aus.',
} as const;

export type Grund = keyof typeof GRUENDE;
export type Hinweis = { zeile: number; grund: Grund };

export type Sollaussendung = { schluessel: string; felder: Rohfelder };
/** `schluessel` ist der Inhalt von `AlteZeilen`. */
export type Sollperson = { schluessel: string; zeilen: number[]; felder: Rohfelder };
/**
 * `person` und `aussendung` sind Schlüssel, weil neue Zeilen noch keine Nummer haben. In `felder` sind beide Verknüpfungen
 * deshalb leer. Geschrieben und verglichen wird immer erst das Ergebnis von `mitBezug()`.
 */
export type Sollkarte = { zeile: number; person: string; aussendung: string; fest: boolean; bild: Bildvergleich; felder: Rohfelder };

export type Bildvergleich = 'gleich' | 'anders';

export type Sollstand = {
  aussendungen: Sollaussendung[];
  /** Zeilen einer offenen Gruppe stehen hier einzeln. */
  personen: Sollperson[];
  /** Ohne die Karten, deren Jahr oder Aussendung noch offen ist: Eine verschickte ließe sich so nicht festhalten. */
  karten: Sollkarte[];
  /** Solange hier etwas steht, darf nichts geschrieben werden. Nach jeder Antwort neu rechnen, `angaben` folgt erst auf `gruppe`. */
  offen: Frage[];
  hinweise: Hinweis[];
  /** Steht hier etwas, darf nichts geschrieben werden. Keine Antwort ändert daran etwas. */
  abbruch: Hinweis[];
  /** Die übergebenen, ergänzt um gerechnete Jahre. Diese sichern, nicht die übergebenen. */
  entscheidungen: Entscheidungen;
};

/** Zahlen für den Bericht. Bis auf `personen` und `aussendungen` müssen alte und neue Tabellen gleich zählen. */
export type Zahlen = {
  /** Alt: jede Zeile mit Namen. Neu kommen die zusammengelegten Zeilen dazu, dann stimmt es überein. */
  personen: number;
  /** Alt immer 0. */
  aussendungen: number;
  karten: number;
  codes: number;
  alteKuerzel: number;
  aufrufe: number;
  /** Je Inhalt des Felds `Status`. Von Hand Getipptes steht unter „anderer“, sein Wortlaut gehört in keinen Bericht. */
  status: Record<Statusname, number>;
  danke: number;
  antworten: number;
  feste: number;
};

const STATUSNAMEN = ['neu', 'Link kopiert', 'angeschrieben', 'verschickt', 'geöffnet', 'geantwortet', 'anderer'] as const;
export type Statusname = (typeof STATUSNAMEN)[number];

/** Zeilen der drei neuen Tabellen, gerechnet oder aus Baserow gelesen. */
export type Bestand = Readonly<Record<keyof typeof FELDER, readonly Rohfelder[]>>;

/* ---------- Alte Zeilen ---------- */

const istObjekt = (wert: unknown): wert is Record<string, unknown> => typeof wert === 'object' && wert !== null && !Array.isArray(wert);

/** Liest auch eine Auswahl (`{ value }`). */
function rohtext(wert: unknown): string {
  const inhalt = istObjekt(wert) ? wert.value : wert;
  return inhalt === undefined || inhalt === null ? '' : String(inhalt);
}

const TYPEN: Readonly<Record<string, Typ>> = { p: 'person', f: 'familie' };

/**
 * Liest eine Zeile der alten Tabelle wie `ausZeile()` in `lib/baserow.ts`, das ein Skript nicht laden kann. Einziger
 * Unterschied: `Karte` bleibt ganz unberührt, auch am Rand. Der Text einer verschickten Karte zieht Zeichen für Zeichen um.
 */
export function altzeileAusFeldern(id: number, f: Rohfelder): Altzeile {
  const feld = (name: string) => rohtext(f[name]).trim();
  const wennDa = (name: string) => (name in f ? feld(name) : null);
  return {
    id,
    name: feld('Name'),
    typ: TYPEN[feld('Typ').charAt(0).toLowerCase()] ?? '',
    sprache: 'Sprache' in f ? leseSprache(feld('Sprache')) : null,
    geburtstag: wennDa('Geburtstag'),
    vorgaenger: wennDa('Vorgaenger'),
    telefon: feld('Telefon'),
    link: feld('Link'),
    kuerzel: feld('Kuerzel'),
    kuerzelAlt: feld('KuerzelAlt'),
    anschreiben: feld('Anschreiben'),
    gruss: feld('Gruss'),
    status: feld('Status'),
    angeschrieben: feld('Angeschrieben'),
    geoeffnet: feld('Geoeffnet'),
    aufrufe: Number.parseInt(feld('Aufrufe'), 10) || 0,
    danke: feld('Danke'),
    antwort: wennDa('Antwort'),
    notiz: feld('Notiz'),
    karte: rohtext(f.Karte),
  };
}

/** Eine alte Zeile mit allem, was sich einmal daraus lesen lässt. */
type Altkarte = { alt: Altzeile; einstellung: Einstellung; angaben: Angaben };

/** Die Angaben zur Person in einer alten Zeile. Wohnort und Instagram-Name stehen dort in den Einstellungen der Karte. */
export function angabenAus(alt: Altzeile): Angaben {
  const { wohnort, insta } = leseEinstellung(alt.karte);
  return {
    name: alt.name,
    typ: alt.typ,
    sprache: alt.sprache ?? STANDARD_SPRACHE,
    telefon: alt.telefon,
    // Dieselbe Adresse, die „Karte gestalten“ heute aus dem alten Instagram-Namen macht.
    link: alt.link || (insta && `https://www.instagram.com/${insta}`),
    geburtstag: alt.geburtstag ?? '',
    wohnort,
    notiz: alt.notiz,
  };
}

const istFest = (alt: Altzeile) => mussFest({ ...alt, antwort: alt.antwort ?? '' });

/** Hier wird nur geprüft, ob sich der Text lesen lässt. Was gilt, sagt allein `leseEinstellung()`. */
function pruefeKartentext(karte: string): Grund | null {
  if (!karte.trim()) return null;
  try {
    const d: unknown = JSON.parse(karte);
    if (!istObjekt(d)) return 'karte-unlesbar';
    return d.anlass !== undefined && leseAnlass(d.anlass) !== d.anlass ? 'anlass-unbekannt' : null;
  } catch {
    // Die Meldung des Parsers zitiert den Inhalt und darf nicht weiter als bis hier.
    return 'karte-unlesbar';
  }
}

/** Zeilen, die sich einen Code teilen. Codes und alte Kürzel zählen zusammen, denn beide öffnen eine Karte. */
function findeDoppelteCodes(zeilen: readonly Altzeile[]): Hinweis[] {
  const zeilenJeCode = new Map<string, Set<number>>();
  for (const { id, kuerzel, kuerzelAlt } of zeilen) {
    for (const code of [kuerzel, kuerzelAlt].filter(Boolean)) zeilenJeCode.set(code, (zeilenJeCode.get(code) ?? new Set()).add(id));
  }
  const doppelt = new Set([...zeilenJeCode.values()].filter(({ size }) => size > 1).flatMap((nummern) => [...nummern]));
  return zeilen.filter(({ id }) => doppelt.has(id)).map(({ id }) => ({ zeile: id, grund: 'code-doppelt' }));
}

function pruefeOhneNamen(alt: Altzeile): Hinweis {
  return { zeile: alt.id, grund: (alt.kuerzel || alt.kuerzelAlt) && istFest(alt) ? 'ohne-name-verschickt' : 'ohne-name' };
}

/* ---------- Personen ---------- */

const aufwaerts = (a: number, b: number) => a - b;

/** Groß- und Kleinschreibung und doppelte Leerzeichen zählen nicht als Unterschied. */
const vergleichsform = (text: string) => text.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();

/** Fasst zusammen, was direkt oder über andere verbunden ist. */
function verbinde(nummern: readonly number[], paare: readonly (readonly [number, number])[]): number[][] {
  const gruppen = new Map(nummern.map((nummer) => [nummer, [nummer]]));
  for (const [a, b] of paare) {
    const [eine, andere] = [gruppen.get(a), gruppen.get(b)];
    if (!eine || !andere || eine === andere) continue;
    eine.push(...andere);
    for (const nummer of andere) gruppen.set(nummer, eine);
  }
  return [...new Set(gruppen.values())].map((gruppe) => gruppe.sort(aufwaerts));
}

/** Karte und Vorgängerin. Wie in der Übersicht: Beide sind Geburtstagskarten, und die Vorgängerin hat die kleinere Nummer. */
function geburtstagsketten(karten: readonly Altkarte[]): [number, number][] {
  const geburtstage = new Set(karten.filter(({ einstellung }) => anlassZu(einstellung.anlass).braucht === 'geburtstag').map(({ alt }) => alt.id));
  return karten.map(({ alt }): [number, number] => [Number(alt.vorgaenger), alt.id])
    .filter(([vorher, id]) => vorher < id && geburtstage.has(vorher) && geburtstage.has(id));
}

/**
 * Zeilen, die dieselbe Person sein könnten: gleicher Name oder über `Vorgaenger` verbunden, auch wenn sich der Name
 * dazwischen geändert hat. Ob sie es sind, entscheidet immer ein Mensch.
 */
function bildeGruppen(karten: readonly Altkarte[]): { zeilen: number[]; vorschlag: number[][] }[] {
  const nummern = karten.map(({ alt }) => alt.id);
  const ketten = geburtstagsketten(karten);
  const erste = new Map<string, number>();
  const gleicheNamen = karten.map(({ alt: { id, name } }): [number, number] => {
    const form = vergleichsform(name);
    if (!erste.has(form)) erste.set(form, id);
    return [erste.get(form) ?? id, id];
  });
  const vorschlaege = verbinde(nummern, ketten).filter(({ length }) => length > 1);
  return verbinde(nummern, [...gleicheNamen, ...ketten])
    .map((zeilen) => ({ zeilen, vorschlag: vorschlaege.filter(([id]) => zeilen.includes(id)) }));
}

const zeilenVon = ({ personen }: Gruppenentscheid) => personen.flatMap(({ zeilen }) => zeilen);

/**
 * Stelle der Entscheidung zu genau diesen Zeilen, sonst -1. Fehlt inzwischen eine Zeile, gilt sie weiter. Kam eine dazu,
 * ist die Gruppe wieder offen. Bei mehreren zählt die jüngste.
 */
function findeEntscheid(gruppen: readonly Gruppenentscheid[], zeilen: readonly number[]): number {
  return gruppen.findLastIndex((gruppe) => {
    const bekannt = new Set(zeilenVon(gruppe));
    return zeilen.every((zeile) => bekannt.has(zeile));
  });
}

/** Merkt sich die Aufteilung einer Gruppe, je Person eine Liste ihrer Zeilen. Ältere Antworten zu denselben Zeilen entfallen. */
export function merkeGruppe(e: Entscheidungen, personen: readonly (readonly number[])[]): Entscheidungen {
  const neu = new Set(personen.flat());
  const bleibt = e.gruppen.filter((gruppe) => zeilenVon(gruppe).some((zeile) => !neu.has(zeile)));
  return { ...e, gruppen: [...bleibt, { personen: personen.map((zeilen) => ({ zeilen: [...zeilen].sort(aufwaerts), quellen: {} })) }] };
}

/** Merkt sich, aus welcher Zeile die Angaben einer Person kommen. */
export function merkeQuellen(e: Entscheidungen, frage: Extract<Frage, { art: 'angaben' }>, quellen: Quellen): Entscheidungen {
  const stelle = findeEntscheid(e.gruppen, frage.gruppe);
  const gruppen = e.gruppen.map((gruppe, i) => (i !== stelle ? gruppe : {
    personen: gruppe.personen.map((person) => (person.zeilen.includes(frage.zeilen[0]) ? { ...person, quellen: { ...person.quellen, ...quellen } } : person)),
  }));
  return { ...e, gruppen };
}

/** In dieser Form wird verglichen. Leer heißt: keine Angabe. */
const ANGABEN: { readonly [A in Angabe]: (wert: Angaben[A]) => string } = {
  name: (wert) => wert,
  typ: (wert) => wert,
  sprache: (wert) => wert,
  telefon: (wert) => wert,
  link: (wert) => wert,
  geburtstag: ordneGeburtstag,
  wohnort: (wert) => (wert ? JSON.stringify(wert) : ''),
  notiz: (wert) => wert,
};

// `Object.keys` kennt die Namen nicht mehr, der Typ von `ANGABEN` sichert sie.
const ANGABENLISTE = Object.keys(ANGABEN) as Angabe[];

/** Was für eine Person gilt. Ohne Wahl zählt der einzige gefüllte Wert. Gibt es mehrere, ist die Angabe offen. */
function waehleAngabe<A extends Angabe>(angabe: A, zeilen: readonly Altkarte[], quelle: readonly number[] | undefined): { wert: Angaben[A]; offen: boolean } {
  const form = ANGABEN[angabe];
  const werte = zeilen.map(({ angaben }) => angaben[angabe]);
  const gewaehlt = quelle?.length === 1 ? zeilen.find(({ alt }) => alt.id === quelle[0]) : undefined;
  if (gewaehlt) return { wert: gewaehlt.angaben[angabe], offen: false };
  const gefuellte = werte.filter((wert) => form(wert));
  return { wert: gefuellte[0] ?? werte[0], offen: new Set(gefuellte.map(form)).size > 1 };
}

function waehleNotiz(zeilen: readonly Altkarte[], quelle: readonly number[] | undefined): { wert: string; offen: boolean } {
  const gewaehlt = quelle?.map((id) => zeilen.find(({ alt }) => alt.id === id)?.angaben.notiz) ?? [];
  if (gewaehlt.length < 2 || gewaehlt.includes(undefined)) return waehleAngabe('notiz', zeilen, quelle);
  return { wert: [...new Set(gewaehlt)].filter(Boolean).join('\n\n'), offen: false };
}

function legeZusammen(zeilen: readonly Altkarte[], quellen: Quellen): { angaben: Angaben; offen: Angabe[] } {
  const waehle = <A extends Angabe>(angabe: A) => waehleAngabe(angabe, zeilen, quellen[angabe]);
  const wahl = {
    name: waehle('name'), typ: waehle('typ'), sprache: waehle('sprache'), telefon: waehle('telefon'), link: waehle('link'),
    geburtstag: waehle('geburtstag'), wohnort: waehle('wohnort'), notiz: waehleNotiz(zeilen, quellen.notiz),
  };
  return {
    angaben: {
      name: wahl.name.wert, typ: wahl.typ.wert, sprache: wahl.sprache.wert, telefon: wahl.telefon.wert, link: wahl.link.wert,
      geburtstag: wahl.geburtstag.wert, wohnort: wahl.wohnort.wert, notiz: wahl.notiz.wert,
    },
    offen: ANGABENLISTE.filter((angabe) => wahl[angabe].offen),
  };
}

/** Inhalt des Felds `AlteZeilen`. */
const alsZeilenliste = (zeilen: readonly number[]) => zeilen.join(',');

/** Liest `AlteZeilen` und `AlteZeile`, damit ein weiterer Lauf Vorhandenes wiederfindet. */
export function leseZeilenliste(wert: unknown): number[] {
  return rohtext(wert).split(',').map(Number).filter(istNummer);
}

function sollperson(zeilen: number[], angaben: Angaben): Sollperson {
  const schluessel = alsZeilenliste(zeilen);
  return { schluessel, zeilen, felder: alsZeile(FELDER.personen, { ...personAlsFelder({ ...angaben, archiviert: '' }), AlteZeilen: schluessel }) };
}

function rechnePersonen(karten: readonly Altkarte[], gruppen: readonly Gruppenentscheid[]): { personen: Sollperson[]; offen: Frage[] } {
  const zuNummern = new Map(karten.map((karte) => [karte.alt.id, karte]));
  const lies = (nummern: readonly number[]) => nummern.flatMap((nummer) => zuNummern.get(nummer) ?? []);
  const personen: Sollperson[] = [];
  const offen: Frage[] = [];
  for (const { zeilen: gruppe, vorschlag } of bildeGruppen(karten)) {
    const entscheid = gruppen[findeEntscheid(gruppen, gruppe)];
    if (gruppe.length > 1 && !entscheid) offen.push({ art: 'gruppe', zeilen: gruppe, vorschlag });
    const aufteilung = gruppe.length > 1 && entscheid ? entscheid.personen : gruppe.map((zeile) => ({ zeilen: [zeile], quellen: {} }));
    for (const { zeilen: gemerkt, quellen } of aufteilung) {
      const zeilen = gemerkt.filter((zeile) => gruppe.includes(zeile));
      if (!zeilen.length) continue;
      const { angaben, offen: widerspruch } = legeZusammen(lies(zeilen), quellen);
      if (widerspruch.length) offen.push({ art: 'angaben', gruppe, zeilen, angaben: widerspruch });
      personen.push(sollperson(zeilen, angaben));
    }
  }
  return { personen: personen.sort((a, b) => a.zeilen[0] - b.zeilen[0]), offen };
}

/* ---------- Aussendungen ---------- */

/** Von Weihnachten gab es bisher nur diese eine Saison. */
const WEIHNACHTSJAHR = 2026;

type Ziel = { schluessel: string; titel: string; anlass: Anlass; jahr: number };

/** Schlüssel der Aussendung, die alle Karten eines Anlasses und Jahrs sammelt. */
export const sammelschluessel = (anlass: Anlass, jahr: number) => `${anlass}-${jahr}`;

const streuwert = (text: string, laenge: number) => createHash('sha256').update(text).digest('hex').slice(0, laenge);

function zielFuer(anlass: Anlass, jahr: number, ort = ''): Ziel {
  const { name, braucht } = anlassZu(anlass);
  const sammel = sammelschluessel(anlass, jahr);
  return {
    // Der Ortsname ist Inhalt einer Zeile. Der Schlüssel steht auch in den Entscheidungen und trägt ihn deshalb nur gestreut.
    schluessel: ort ? `${sammel}-${streuwert(vergleichsform(ort), 8)}` : sammel,
    titel: `${ort || (braucht === 'geburtstag' ? 'Geburtstage' : name)} ${jahr}`,
    anlass, jahr,
  };
}

/** Ein Zeitpunkt gehört zum nächstgelegenen Geburtstag: Verschickt wird meist kurz davor, geöffnet oft erst danach. */
function geburtstagsjahrUm(geburtstag: Tag | null, zeitpunkt: Required<Tag>): number {
  if (!geburtstag) return zeitpunkt.jahr;
  const { jahr, inTagen } = naechsterGeburtstag(geburtstag, zeitpunkt);
  return inTagen > 182 ? jahr - 1 : jahr;
}

/** Für welchen Geburtstag eine Karte ohne eigene Angabe gilt. `null` heißt: Das muss ein Mensch sagen. */
function rechneGeburtstagsjahr({ geburtstag, angeschrieben, geoeffnet }: Altzeile, heute: Required<Tag>): number | null {
  const tag = leseGeburtstag(geburtstag);
  const zeitpunkt = leseDatum(angeschrieben) ?? leseDatum(geoeffnet);
  if (zeitpunkt) return geburtstagsjahrUm(tag, zeitpunkt);
  return tag && naechsterGeburtstag(tag, heute).jahr;
}

/** Welches Neujahr eine Karte ohne eigene Angabe begrüßt, gerechnet ab dem Tag, an dem sie verschickt oder geöffnet wurde. */
const rechneNeujahr = ({ angeschrieben, geoeffnet }: Altzeile, heute: Required<Tag>): number =>
  naechstesNeujahr(leseDatum(angeschrieben) ?? leseDatum(geoeffnet) ?? heute);

type Zuordnung = { ziel: Ziel; gemerktesJahr?: number } | { fehlt: 'jahr' | 'aussendung' };

function ordneZu({ alt, einstellung: { anlass, fuerJahr, ort } }: Altkarte, jahre: Entscheidungen['jahre'], heute: Required<Tag>): Zuordnung {
  const { braucht, begruesst } = anlassZu(anlass);
  if (braucht === 'geburtstag') {
    if (fuerJahr !== null) return { ziel: zielFuer(anlass, fuerJahr) };
    const jahr = jahre[alt.id] ?? rechneGeburtstagsjahr(alt, heute);
    return jahr === null ? { fehlt: 'jahr' } : { ziel: zielFuer(anlass, jahr), gemerktesJahr: jahr };
  }
  if (braucht === 'ort') {
    if (!ort) return { fehlt: 'aussendung' };
    const jahr = leseDatum(ort.datum)?.jahr ?? jahre[alt.id];
    return jahr === undefined ? { fehlt: 'jahr' } : { ziel: zielFuer(anlass, jahr, ort.name) };
  }
  if (begruesst) {
    if (fuerJahr !== null) return { ziel: zielFuer(anlass, fuerJahr) };
    const jahr = jahre[alt.id] ?? rechneNeujahr(alt, heute);
    return { ziel: zielFuer(anlass, jahr), gemerktesJahr: jahr };
  }
  return { ziel: zielFuer(anlass, WEIHNACHTSJAHR) };
}

/** Eine gemerkte Aussendung gilt, solange es sie gibt und der Anlass passt. Eine Sammelaussendung entsteht bei Bedarf. */
function liesZiel(schluessel: string | undefined, anlass: Anlass, ziele: ReadonlyMap<string, Ziel>): Ziel | undefined {
  const bekannt = ziele.get(schluessel ?? '');
  if (bekannt) return bekannt.anlass === anlass ? bekannt : undefined;
  const jahr = Number(schluessel?.slice(-4));
  return istJahr(jahr) && schluessel === sammelschluessel(anlass, jahr) ? zielFuer(anlass, jahr) : undefined;
}

type Aussendungsplan = { zielJeZeile: Map<number, Ziel>; jahre: Entscheidungen['jahre']; offen: Frage[] };

function planeAussendungen(karten: readonly Altkarte[], e: Entscheidungen, heute: Required<Tag>): Aussendungsplan {
  const zielJeZeile = new Map<number, Ziel>();
  const ziele = new Map<string, Ziel>();
  const jahre = { ...e.jahre };
  const offen: Frage[] = [];
  const unklar: Altkarte[] = [];
  for (const karte of karten) {
    const { alt: { id }, einstellung: { anlass } } = karte;
    const zuordnung = ordneZu(karte, e.jahre, heute);
    if ('fehlt' in zuordnung) {
      if (zuordnung.fehlt === 'jahr') offen.push({ art: 'jahr', zeile: id, anlass });
      else unklar.push(karte);
      continue;
    }
    // Gleicher Ort in anderer Schreibweise: Den Titel gibt die erste Zeile vor.
    const ziel = ziele.get(zuordnung.ziel.schluessel) ?? zuordnung.ziel;
    ziele.set(ziel.schluessel, ziel);
    zielJeZeile.set(id, ziel);
    if (zuordnung.gemerktesJahr !== undefined) jahre[id] = zuordnung.gemerktesJahr;
  }
  // Erst wenn alle anderen feststehen, gibt es eine vollständige Auswahl.
  for (const { alt: { id }, einstellung: { anlass } } of unklar) {
    const ziel = liesZiel(e.aussendungen[id], anlass, ziele);
    if (ziel) zielJeZeile.set(id, ziel);
    else offen.push({ art: 'aussendung', zeile: id, anlass, auswahl: [...ziele.values()].filter((z) => z.anlass === anlass).map(({ schluessel }) => schluessel).sort() });
  }
  return { zielJeZeile, jahre, offen };
}

function sollaussendung({ schluessel, titel, anlass, jahr }: Ziel): Sollaussendung {
  const felder = aussendungAlsFelder({ titel, anlass, jahr, textsprache: STANDARD_SPRACHE, anschreiben: '', gruss: '', gestaltung: standardFuer(anlass) });
  return { schluessel, felder: alsZeile(FELDER.aussendungen, { ...felder, Schluessel: schluessel }) };
}

/* ---------- Karten ---------- */

/** Der feste Stand einer alten Karte. Anders als bei `friere()` bleibt ihr Text, wie er ist, auch in alten Formen. */
function festAus({ alt, einstellung }: Altkarte, jahr: number): FesterStand {
  return {
    fassung: 1, jahr, name: alt.name, typ: alt.typ, sprache: alt.sprache ?? STANDARD_SPRACHE, anschreiben: alt.anschreiben, gruss: alt.gruss,
    ...(anlassZu(einstellung.anlass).braucht === 'geburtstag' && { geburtstag: alt.geburtstag ?? '' }),
    karte: alt.karte,
  };
}

/** Alles, was jemand von einer Karte sieht. Die ID des Bilds steht nicht in `fuerKarte()`, ein anderes Foto fiele sonst nicht auf. */
const sichtbares = (stand: Kartenstand) => JSON.stringify([fuerKarte(stand), linktexte(stand), gezeigtesBild(stand.einstellung)?.id ?? '']);

/**
 * Ob eine Karte vor und nach dem Umzug gleich aussieht. Beide Seiten rechnen mit dem Jahr der Aussendung, denn das kennt
 * die alte Zeile nicht. Bei einer festen Karte muss auch ihr Text Zeichen für Zeichen derselbe sein.
 */
export function vergleicheBilder(alt: Altzeile, neu: { person: Person | null; aussendung: Aussendung | null; karte: Versandkarte }): Bildvergleich {
  const nachher = standAus(neu.person, neu.aussendung, neu.karte);
  if (!nachher || (neu.karte.fest && neu.karte.fest.karte !== alt.karte)) return 'anders';
  const vorher = standVon({ ...alt, jahr: nachher.jahr });
  return sichtbares(vorher) === sichtbares(nachher) ? 'gleich' : 'anders';
}

function sollkarte(altkarte: Altkarte, { schluessel: person, felder: personenfelder }: Sollperson, ziel: Ziel): Sollkarte {
  const { alt } = altkarte;
  // Gelesen aus den Feldern, die später in der Tabelle stehen: Was beim Schreiben verloren ginge, fällt so schon hier auf.
  const p = personAusFeldern(0, personenfelder);
  const a = aussendungAusFeldern(0, sollaussendung(ziel).felder);
  const fest = istFest(alt);
  const felder = alsZeile(FELDER.karten, {
    ...karteAlsFelder({
      kuerzel: alt.kuerzel, kuerzelAlt: alt.kuerzelAlt, status: alt.status, angeschrieben: alt.angeschrieben, geoeffnet: alt.geoeffnet,
      aufrufe: alt.aufrufe, danke: alt.danke, antwort: alt.antwort ?? '',
      // Auch eine feste Karte trägt ihre Abweichung. Sie gilt, sobald die Karte wieder offen ist.
      ...abweichungAus(p, a, alt.sprache ?? STANDARD_SPRACHE, standVon(alt)),
      fest: fest ? festAus(altkarte, ziel.jahr) : null,
    }),
    AlteZeile: String(alt.id),
  });
  const bild = vergleicheBilder(alt, { person: p, aussendung: a, karte: karteAusFeldern(0, felder) });
  return { zeile: alt.id, person, aussendung: ziel.schluessel, fest, bild, felder };
}

/** Die fertige Zeile einer Karte, sobald Person und Aussendung eine Nummer haben. Erst damit stimmt ihre Prüfsumme. */
export function mitBezug({ felder }: Sollkarte, personId: number, aussendungId: number): Rohfelder {
  return mitPruefsumme({ ...felder, ...karteAlsFelder({ personId, aussendungId }) });
}

/* ---------- Umrechnen ---------- */

/**
 * Rechnet den ganzen Sollstand. Dieselben Zeilen und Entscheidungen ergeben immer dasselbe, `heute` zählt nur für
 * Geburtstags- und Neujahrskarten, deren Jahr noch nirgends steht.
 */
export function rechneUmzug(zeilen: readonly Altzeile[], e: Entscheidungen, heute: Required<Tag>): Sollstand {
  const alle = [...zeilen].sort((a, b) => a.id - b.id);
  const karten = alle.filter(({ name }) => name).map((alt): Altkarte => ({ alt, einstellung: leseEinstellung(alt.karte), angaben: angabenAus(alt) }));
  const { personen, offen: offenePersonen } = rechnePersonen(karten, e.gruppen);
  const { zielJeZeile, jahre, offen: offeneZiele } = planeAussendungen(karten, e, heute);
  const personJeZeile = new Map(personen.flatMap((person) => person.zeilen.map((zeile) => [zeile, person])));

  const sollkarten = karten.flatMap((karte) => {
    const [person, ziel] = [personJeZeile.get(karte.alt.id), zielJeZeile.get(karte.alt.id)];
    return person && ziel ? [sollkarte(karte, person, ziel)] : [];
  });
  const ziele = new Map([...zielJeZeile.values()].map((ziel) => [ziel.schluessel, ziel]));

  const ohneNamen = alle.filter(({ name }) => !name).map(pruefeOhneNamen);
  const andere = sollkarten.filter(({ bild }) => bild === 'anders');
  return {
    aussendungen: [...ziele.values()].sort((a, b) => (a.schluessel < b.schluessel ? -1 : 1)).map(sollaussendung),
    personen,
    karten: sollkarten,
    offen: [...offenePersonen, ...offeneZiele],
    hinweise: [
      ...ohneNamen.filter(({ grund }) => grund === 'ohne-name'),
      ...karten.flatMap(({ alt }): Hinweis[] => {
        const grund = pruefeKartentext(alt.karte);
        return grund ? [{ zeile: alt.id, grund }] : [];
      }),
      ...andere.filter(({ fest }) => !fest).map(({ zeile }): Hinweis => ({ zeile, grund: 'offene-karte-anders' })),
    ],
    abbruch: [
      ...findeDoppelteCodes(alle),
      ...ohneNamen.filter(({ grund }) => grund === 'ohne-name-verschickt'),
      ...andere.filter(({ fest }) => fest).map(({ zeile }): Hinweis => ({ zeile, grund: 'feste-karte-anders' })),
    ],
    entscheidungen: { ...e, jahre },
  };
}

/* ---------- Zählen ---------- */

const statusname = (status: string): Statusname => (status === '' ? 'neu' : STATUSNAMEN.find((name) => name === status) ?? 'anderer');

type Zaehlbar = Pick<Altzeile, 'kuerzel' | 'kuerzelAlt' | 'aufrufe' | 'status' | 'danke' | 'antwort'> & { istFest: boolean };

function zaehleKarten(karten: readonly Zaehlbar[], personen: number, aussendungen: number): Zahlen {
  const zahl = (trifftZu: (karte: Zaehlbar) => boolean) => karten.filter(trifftZu).length;
  const jeStatus = (name: Statusname) => zahl(({ status }) => statusname(status) === name);
  return {
    personen, aussendungen,
    karten: karten.length,
    codes: zahl(({ kuerzel }) => kuerzel !== ''),
    alteKuerzel: zahl(({ kuerzelAlt }) => kuerzelAlt !== ''),
    aufrufe: karten.reduce((summe, { aufrufe }) => summe + aufrufe, 0),
    status: {
      neu: jeStatus('neu'), 'Link kopiert': jeStatus('Link kopiert'), angeschrieben: jeStatus('angeschrieben'), verschickt: jeStatus('verschickt'),
      geöffnet: jeStatus('geöffnet'), geantwortet: jeStatus('geantwortet'), anderer: jeStatus('anderer'),
    },
    danke: zahl(({ danke }) => danke !== ''),
    antworten: zahl(({ antwort }) => antwort !== null && antwort !== ''),
    feste: zahl(({ istFest: fest }) => fest),
  };
}

/** Zählt alte Zeilen oder den neuen Bestand, für den Bericht nebeneinander. Zeilen ohne Namen ziehen nicht um und zählen nicht. */
export function zaehle(quelle: readonly Altzeile[] | Bestand): Zahlen {
  if ('karten' in quelle) {
    const karten = quelle.karten.map((felder) => karteAusFeldern(0, felder));
    return zaehleKarten(karten.map((karte) => ({ ...karte, istFest: karte.fest !== null })), quelle.personen.length, quelle.aussendungen.length);
  }
  const karten = quelle.filter(({ name }) => name).map((alt) => ({ ...alt, istFest: istFest(alt) }));
  return zaehleKarten(karten, karten.length, 0);
}

/* ---------- Prüfsumme ---------- */

/** Nur eigene Felder zählen: Baserow liefert Zeilennummer, Reihenfolge und Rückverweise mit. */
const EIGENE_FELDER: ReadonlySet<string> = new Set(Object.values(FELDER).flatMap((felder) => Object.keys(felder)).filter((feld) => feld !== 'Pruefsumme'));

/** Verknüpfungen gehen als Nummern hinaus und kommen als `{ id, value }` zurück. Leerraum am Rand zählt nirgends. */
function normalform(wert: unknown): string {
  if (Array.isArray(wert)) return wert.map((eintrag: unknown) => Number(istObjekt(eintrag) ? eintrag.id : eintrag)).sort(aufwaerts).join(',');
  return rohtext(wert).replace(/\r\n?/g, '\n').trim();
}

/**
 * Prüfsumme über den Inhalt einer Zeile, ohne das Feld `Pruefsumme` selbst. Gerechnetes und aus Baserow Gelesenes ergeben
 * dasselbe, die Reihenfolge der Felder zählt nicht. Ein leeres Feld zählt wie ein fehlendes.
 */
export function pruefsumme(felder: Rohfelder): string {
  const inhalt = Object.entries(felder).filter(([feld]) => EIGENE_FELDER.has(feld)).map(([feld, wert]) => [feld, normalform(wert)])
    .filter(([, wert]) => wert !== '').sort(([a], [b]) => (a < b ? -1 : 1));
  return streuwert(JSON.stringify(inhalt), 32);
}

export const mitPruefsumme = (felder: Rohfelder): Rohfelder => ({ ...felder, Pruefsumme: pruefsumme(felder) });

/** Eine ganze Zeile wie aus Baserow: Jedes Feld der Tabelle ist da, auch leer. */
function alsZeile(felder: Felder, werte: Rohfelder): Rohfelder {
  const leer = Object.fromEntries(Object.entries(felder).map(([feld, art]) => [feld, art === 'link_row' ? [] : '']));
  return mitPruefsumme({ ...leer, ...werte });
}

/* ---------- Entscheidungen lesen ---------- */

const istNummer = (wert: unknown): wert is number => typeof wert === 'number' && Number.isSafeInteger(wert) && wert > 0;
/** Dieselben Grenzen wie in `lib/karte.ts` und `lib/modell.ts`. */
const istJahr = (wert: unknown): wert is number => istNummer(wert) && wert >= 1900 && wert <= 2200;
const istSchluessel = (wert: unknown): wert is string => typeof wert === 'string' && /^[a-z]+-\d{4}(-[0-9a-f]{8})?$/.test(wert);
const istNummernliste = (wert: unknown): wert is number[] => Array.isArray(wert) && wert.length > 0 && wert.every(istNummer) && new Set(wert).size === wert.length;

function istVerzeichnis<T>(wert: unknown, istName: (name: string) => boolean, istWert: (wert: unknown) => wert is T): wert is Record<string, T> {
  return istObjekt(wert) && Object.entries(wert).every(([name, inhalt]) => istName(name) && istWert(inhalt));
}

const istZeile = (name: string) => istNummer(Number(name));
const istAngabe = (name: string) => Object.hasOwn(ANGABEN, name);

function istGruppenentscheid(wert: unknown): wert is Gruppenentscheid {
  if (!istObjekt(wert) || !Array.isArray(wert.personen)) return false;
  const personen: unknown[] = wert.personen;
  const zeilen = personen.flatMap((person) => (istObjekt(person) && istNummernliste(person.zeilen) && istVerzeichnis(person.quellen, istAngabe, istNummernliste) ? person.zeilen : [NaN]));
  // Jede Zeile gehört zu genau einer Person.
  return istNummernliste(zeilen);
}

/**
 * Prüft die gemerkten Entscheidungen. `null` heißt: Die Datei ist beschädigt oder aus einer anderen Fassung. Streng, weil
 * eine geratene Antwort zwei Personen zusammenlegen könnte.
 */
export function leseEntscheidungen(roh: unknown): Entscheidungen | null {
  if (!istObjekt(roh) || roh.fassung !== 1 || !istObjekt(roh.bezug)) return null;
  // Eine ältere Datei kennt die Angabe noch nicht. Ihre Antworten gelten als bestätigt.
  const { gruppen, aussendungen, jahre, bezug, unbestaetigt = false } = roh;
  if (typeof unbestaetigt !== 'boolean') return null;
  const { personen, aussendungen: neueAussendungen, karten } = bezug;
  if (!Array.isArray(gruppen) || !gruppen.every(istGruppenentscheid)) return null;
  if (!istVerzeichnis(aussendungen, istZeile, istSchluessel) || !istVerzeichnis(jahre, istZeile, istJahr)) return null;
  if (!istVerzeichnis(personen, istZeile, istNummer) || !istVerzeichnis(karten, istZeile, istNummer) || !istVerzeichnis(neueAussendungen, istSchluessel, istNummer)) return null;
  return { fassung: 1, gruppen, aussendungen, jahre, bezug: { personen, aussendungen: neueAussendungen, karten }, unbestaetigt };
}
