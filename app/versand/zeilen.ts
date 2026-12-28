// Zeilenmodell der Übersicht. Tabelle und Liste zeigen dieselben fertigen Zeilen. Filter, Suche und das Halten
// der Zeilen rechnen hier, damit beide Ansichten nie verschieden antworten.
//
// Das Modul läuft im Browser. Aus `lib/miniatur.ts` kommt deshalb nur der Typ.

import { anlassZu, type Anlass } from '@/lib/anlass';
import { antwortStand, leseAntwort, type Antwort } from '@/lib/antwort';
import { leseGeburtstag, naechsterGeburtstag, selberTag } from '@/lib/geburtstag';
import { fehltNoch, leseEinstellung } from '@/lib/karte';
import type { Miniaturbild } from '@/lib/miniatur';
import type { Aussendung } from '@/lib/modell';
import { namensform, zweiteZeile, type Namensfelder } from '@/lib/personenname';
import { STANDARD_SPRACHE, sprachName } from '@/lib/sprache';
import { ZUSTAENDE, zustand, type Empfaenger, type Kartenbezug, type Zustand } from '@/lib/typen';
import type { Tag } from '@/lib/zahlform';
import { aussendungstitel } from './aussendungen/angaben';
import type { Loeschkarte } from './KarteLoeschen';

/** Leer sind `''` und bei `aufrufe` und `antwort` die 0. `status` ist nie leer. */
export type Sortierwerte = {
  /** Stelle in der Baserow-Liste. */
  platz: number;
  name: string;
  /** Stelle in `ZUSTAENDE`. */
  status: number;
  /** Anzeigename, also „Deutsch“, „Englisch“ oder „Spanisch“. */
  sprache: string;
  /** Anzeigename des Anlasses. */
  anlass: string;
  /** Titel der Aussendung, im alten Modell leer. */
  aussendung: string;
  verschickt: string;
  geoeffnet: string;
  aufrufe: number;
  /** Wert von `antwortStand`. */
  antwort: number;
  notiz: string;
  /** „12-28“, in dieser Form ordnet es sich wie im Kalender. */
  geburtstag: string;
  /** Tage bis zum nächsten Geburtstag, 0 heißt heute. -1 heißt: unbekannt. */
  inTagen: number;
};

/** Was die Übersicht der Geburtstage zu einer Karte sagt. Nur für Thorsten, nichts davon steht auf einer Karte. */
export type Geburtstagsstand = {
  /** Wie er in Baserow steht, leer heißt unbekannt. Im neuen Modell der der Person, auch wenn die feste Karte einen anderen trägt. */
  geburtstag: string;
  inTagen: number;
  /** Höchstens 14 Tage hin, und für diesen Geburtstag ist noch nichts verschickt. */
  bald: boolean;
  /** Das Jahr, für das noch eine Karte fehlt. 0 heißt: Diese hier gilt für den nächsten Geburtstag. */
  neuesJahr: number;
  /** Andere, die am selben Tag Geburtstag haben. */
  teilt: readonly string[];
  /** Frühere Karten derselben Person, die jüngste zuerst. */
  fruehere: readonly { id: number; jahr: number | null }[];
  /** Es gibt schon eine neuere Karte für dieselbe Person. Die Übersicht der Geburtstage zeigt dann nur jene. */
  ueberholt: boolean;
};

/** Was eine Karte nur im neuen Modell hat. */
export type Kartenangaben = {
  /** Titel, bei gleichen Titeln mit Nummer. Leer heißt: Die Aussendung gibt es nicht mehr. */
  aussendung: string;
  /** Der heutige volle Name der Person, leer, wenn er gegenüber dem Namen auf der Karte nichts Neues sagt. */
  voll: string;
  /** Woran man die Person bei gleichen Namen erkennt. Leer heißt: nicht nötig. */
  merkmal: string;
  /** Kurze Hinweise neben dem Namen, etwa „archiviert“. */
  marken: readonly string[];
  /** Falsch heißt: Der Link führt gerade zu keiner Karte. */
  zeigbar: boolean;
  /** Die Karte hat keinen Namen mehr, dafür steht ihre Nummer da. */
  ohneName: boolean;
  /** Ohne Aussendung und ohne festen Stand ist der Anlass unbekannt, und `anlass` steht nur auf der Vorgabe. */
  ohneAnlass: boolean;
};

export type Sortierspalte = Exclude<keyof Sortierwerte, 'platz'>;

/** Was eine Zeile im neuen Modell nach oben meldet. Sie selbst ist dann meist schon weg. `text` ist die fertige Meldung. */
export type Kartenmelder = {
  /** `nachbar` ist die Karte, die nach dem Löschen den Fokus bekommt. `null` heißt: Es war die letzte. */
  onGeloescht: (text: string, id: number, nachbar: number | null) => void;
  onFolgekarte: (text: string, karte: { personId: number; jahr: number }) => void;
};

export type Zeile = {
  e: Empfaenger;
  anlass: Anlass;
  /** Was der Karte noch fehlt, etwa „der Ort“. Solange steht statt des Kurzlinks ein Hinweis da. */
  fehlt: ReturnType<typeof fehltNoch>;
  stand: Zustand;
  antwort: Antwort;
  bild: Miniaturbild;
  /** Nur in der Übersicht der Geburtstage. */
  tag: Geburtstagsstand | null;
  /** `null` im alten Modell. */
  angaben: Kartenangaben | null;
  /** Vollständiger Kurzlink, leer ohne Kürzel. */
  link: string;
  /** Stand der letzten Momentaufnahme. Geordnet wird nur danach, sonst spränge eine Zeile beim Kopieren weg. */
  halt: Sortierwerte;
  /** Gerade angelegt, kurz hervorheben. */
  neu: boolean;
};

/* ---------- Ordnen ---------- */

const DEUTSCH = new Intl.Collator('de');

/**
 * Vergleicht zwei Zeilen nach dem gehaltenen Stand. Gemacht für den `comparator` von AG Grid, der das Ergebnis
 * bei absteigender Ordnung umdreht. Leeres dreht sich deshalb hier schon mit und steht immer am Ende.
 */
export function vergleiche(spalte: Sortierspalte, a: Zeile, b: Zeile, absteigend: boolean): number {
  const [x, y] = [a.halt[spalte], b.halt[spalte]];
  const leer = (wert: string | number) => wert === '' || (spalte === 'inTagen' ? wert === -1 : wert === 0 && spalte !== 'status');
  if (leer(x) || leer(y)) {
    if (leer(x) && leer(y)) return 0;
    return leer(x) === absteigend ? -1 : 1;
  }
  return typeof x === 'number' && typeof y === 'number' ? x - y : DEUTSCH.compare(String(x), String(y));
}

/** Neue Antworten stehen oben, die jüngste zuerst. Alle anderen behalten die Reihenfolge der Tabelle. */
export function startordnung(a: Zeile, b: Zeile): number {
  return b.halt.antwort - a.halt.antwort || a.halt.platz - b.halt.platz;
}

/** In der Übersicht der Geburtstage steht der nächste oben, die unbekannten stehen am Ende. */
export function nachGeburtstag(a: Zeile, b: Zeile): number {
  return vergleiche('inTagen', a, b, false) || a.halt.platz - b.halt.platz;
}

/* ---------- Zeiten ---------- */

const ZEITPUNKT = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01]) ((?:[01]\d|2[0-3]):[0-5]\d)$/;

/** „24.12. 14:03“, aus einem anderen Jahr als `jahr` „24.12.2025 14:03“. Unlesbares bleibt, wie es ist. */
export function zeitText(roh: string, jahr: string): string {
  const teile = ZEITPUNKT.exec(roh);
  if (!teile) return roh;
  const [, j, monat, tag, uhr] = teile;
  return `${tag}.${monat}.${j === jahr ? '' : j} ${uhr}`;
}

const JAHR = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', year: 'numeric' });

/** Die Zeitpunkte einer Zeile, fertig zum Anzeigen. Leer bleibt leer. */
export function zeitenVon({ e, antwort }: Zeile): { verschickt: string; geoeffnet: string; antwort: string; danke: string } {
  // Bei jedem Aufruf neu: Der Server läuft über Neujahr weiter.
  const jahr = JAHR.format(new Date());
  return {
    verschickt: zeitText(e.angeschrieben, jahr),
    geoeffnet: zeitText(e.geoeffnet, jahr),
    antwort: antwort.text && zeitText(antwort.zeit, jahr),
    danke: zeitText(e.danke, jahr),
  };
}

/* ---------- Filtern und Suchen ---------- */

export type Filter = 'alle' | Zustand;

/** In dieser Reihenfolge stehen die sechs Zahlen im Kopf. */
export const FILTER: Record<Filter, string> = { alle: 'Alle', ...ZUSTAENDE };

/** Was gerade gezeigt werden soll. */
export type Auswahl = {
  filter: Filter;
  suche: string;
  anlass: 'alle' | Anlass;
  /** Nummer der Aussendung, `null` heißt alle. Im alten Modell immer `null`. */
  aussendung: number | null;
};

/** Ein Empfänger mit allem, was sich daraus einmal ausrechnen lässt. */
export type Grundzeile = Pick<Zeile, 'e' | 'anlass' | 'fehlt' | 'stand' | 'antwort' | 'tag' | 'angaben'> & {
  werte: Sortierwerte;
  suchtexte: readonly string[];
  /** Name der Sprache in Suchform. Er zählt nur als Wortanfang, siehe `pruefung`. */
  sprache: string;
};

/** Ab so vielen Zeichen findet die Suche auch die Sprache. */
const SPRACHE_AB = 3;

const STAENDE = Object.keys(ZUSTAENDE) as Zustand[];

/** Ob dieser Anlass seine eigene Übersicht hat, geordnet nach dem nächsten Geburtstag. */
export const zeigtGeburtstage = (anlass: Auswahl['anlass']) => anlass !== 'alle' && anlassZu(anlass).braucht === 'geburtstag';

/** Bis so viele Tage vorher fällt ein offener Geburtstag auf. */
const BALD = 14;

/** Rechnet je Geburtstagskarte aus, was die Übersicht zeigt. Im alten Modell verbindet `Vorgaenger` die Karten einer Person. */
function geburtstagsstaende(empfaenger: readonly Empfaenger[], heute: Required<Tag>): Map<number, Geburtstagsstand> {
  const karten = new Map(empfaenger.flatMap((e) => {
    const { anlass, fuerJahr } = leseEinstellung(e.karte);
    return anlassZu(anlass).braucht === 'geburtstag' ? [[e.id, { e, fuerJahr, tag: leseGeburtstag(e.geburtstag) }] as const] : [];
  }));
  // Baserow zählt die Zeilen aufwärts, der Vorgänger hat also die kleinere Nummer. Anderes ist ein Tippfehler und zählt
  // nicht. Sonst könnten zwei Zeilen aufeinander zeigen, und beide wären aus der Übersicht verschwunden.
  const vorher = (id: number) => {
    const vorgaenger = Number(karten.get(id)?.e.vorgaenger);
    return vorgaenger < id ? karten.get(vorgaenger) : undefined;
  };
  const ueberholt = new Set([...karten.keys()].flatMap((id) => vorher(id)?.e.id ?? []));
  return new Map([...karten.values()].map(({ e, fuerJahr, tag }) => {
    const fruehere: { id: number; jahr: number | null }[] = [];
    for (let v = vorher(e.id); v; v = vorher(v.e.id)) fruehere.push({ id: v.e.id, jahr: v.fuerJahr });
    const naechster = tag && naechsterGeburtstag(tag, heute);
    const neuesJahr = naechster && fuerJahr !== null && fuerJahr < naechster.jahr && !ueberholt.has(e.id) ? naechster.jahr : 0;
    const stand = zustand(e);
    const offen = neuesJahr > 0 || stand === 'neu' || stand === 'kopiert';
    const teilt = [...karten.values()].filter((k) => k.e.name !== e.name && !ueberholt.has(k.e.id) && selberTag(k.tag, tag)).map((k) => k.e.name);
    return [e.id, {
      geburtstag: e.geburtstag ?? '',
      inTagen: naechster?.inTagen ?? -1, bald: naechster !== null && naechster.inTagen <= BALD && offen, neuesJahr, teilt: [...new Set(teilt)], fruehere, ueberholt: ueberholt.has(e.id),
    }];
  }));
}

/* ---------- Neues Datenmodell ---------- */

/** Was die Übersicht nur im neuen Modell bekommt. */
export type Zusatz = {
  namensfelder: Namensfelder;
  aussendungen: readonly Pick<Aussendung, 'id' | 'titel' | 'anlass'>[];
  /** Der Geburtstag je Nummer der Person, für alle mit einer Geburtstagskarte. */
  geburtstage: Readonly<Record<number, string>>;
  /** Voller Name und Merkmal je Nummer der Person, nur für Personen mit Karte und nur, wenn es etwas zu sagen gibt. */
  personen: Readonly<Record<number, { voll: string; merkmal: string }>>;
};

/** Für welches Jahr eine Karte des neuen Modells gilt: das, was sie zeigt, sonst das der Aussendung. `null` heißt unbekannt. */
export const kartenjahr = ({ jahr, bezug }: Empfaenger): number | null => jahr || bezug?.jahr || null;

export const istGeburtstagskarte = ({ karte }: Empfaenger): boolean => anlassZu(leseEinstellung(karte).anlass).braucht === 'geburtstag';

/** Dieselbe Regel wie `istZeigbar` in `lib/daten.ts`, das nur auf dem Server läuft. */
export const laesstSichZeigen = ({ bezug }: Empfaenger): boolean => !bezug?.hinweis || (bezug.fest && bezug.hinweis !== 'fest-unlesbar');

/**
 * Wie `geburtstagsstaende`, aber aus Person, Anlass und Jahr. Archivierte fehlen. Ohne Person gibt es keinen nächsten
 * Geburtstag, solche Karten stehen am Ende.
 */
function staendeJePerson(empfaenger: readonly Empfaenger[], heute: Required<Tag>, geburtstage: Zusatz['geburtstage']): Map<number, Geburtstagsstand> {
  const karten = empfaenger.flatMap((e) => {
    if (e.bezug?.archiviert || !istGeburtstagskarte(e)) return [];
    const person = e.bezug?.hinweis === 'ohne-person' ? null : e.bezug?.personId ?? null;
    const geburtstag = (person !== null && geburtstage[person]) || '';
    return [{ e, person, jahr: kartenjahr(e), geburtstag, tag: leseGeburtstag(geburtstag) }];
  });
  const spaeter = (a: number | null, b: number | null) => a !== null && b !== null && a > b;
  const mitAnderen = karten.map((karte) => {
    const andere = karten.filter((k) => k !== karte && k.person !== null && k.person === karte.person);
    return { ...karte, andere, ueberholt: andere.some((k) => spaeter(k.jahr, karte.jahr)) };
  });
  return new Map(mitAnderen.map(({ e, person, jahr, geburtstag, tag, andere, ueberholt }) => {
    const naechster = tag && naechsterGeburtstag(tag, heute);
    // Zwei Karten für dasselbe Jahr sind erlaubt. Die nächste bietet nur eine davon an.
    const letzte = !ueberholt && !andere.some((k) => k.jahr === jahr && k.e.id > e.id);
    const neuesJahr = naechster && letzte && spaeter(naechster.jahr, jahr) ? naechster.jahr : 0;
    const stand = zustand(e);
    const offen = neuesJahr > 0 || stand === 'neu' || stand === 'kopiert';
    const teilt = mitAnderen.filter((k) => k.person !== person && !k.ueberholt && selberTag(k.tag, tag)).map((k) => k.e.name);
    return [e.id, {
      geburtstag, inTagen: naechster?.inTagen ?? -1, bald: naechster !== null && naechster.inTagen <= BALD && offen && !ueberholt, neuesJahr, teilt: [...new Set(teilt)],
      fruehere: andere.filter((k) => spaeter(jahr, k.jahr)).sort((a, b) => (b.jahr ?? 0) - (a.jahr ?? 0) || b.e.id - a.e.id).map((k) => ({ id: k.e.id, jahr: k.jahr })),
      ueberholt,
    }];
  }));
}

const MARKEN: Readonly<Record<Kartenbezug['hinweis'], string>> = { '': '', 'ohne-person': 'ohne Person', 'ohne-aussendung': 'ohne Aussendung', 'fest-unlesbar': 'nicht lesbar' };

function angabenZu(e: Empfaenger, titel: ReadonlyMap<number, string>, personen: Zusatz['personen']): Kartenangaben | null {
  const { bezug } = e;
  if (!bezug) return null;
  const { hinweis, archiviert, aussendungId, personId } = bezug;
  const zeigbar = laesstSichZeigen(e);
  const aussendung = (aussendungId !== null && titel.get(aussendungId)) || '';
  const person = personId === null ? undefined : personen[personId];
  return {
    voll: zweiteZeile(e.name, person?.voll ?? ''), merkmal: person?.merkmal ?? '',
    aussendung, zeigbar, ohneName: !e.name, ohneAnlass: !zeigbar && !aussendung,
    // Fehlt beides, nennt `hinweis` nur die Person.
    marken: [...new Set([archiviert && 'archiviert', MARKEN[hinweis], !aussendung && MARKEN['ohne-aussendung']])].filter((marke): marke is string => Boolean(marke)),
  };
}

/** Was „Löschen …“ über die Karte wissen muss. Ob jemand den Link hat, entscheidet wie `mussFest` auf dem Server. */
export function loeschkarteZu({ e, stand, antwort, angaben }: Zeile): Loeschkarte {
  return {
    id: e.id,
    name: angaben?.ohneName ? '' : e.name,
    kuerzel: e.kuerzel,
    verschickt: Boolean(e.bezug?.fest || e.danke) || (stand !== 'neu' && stand !== 'kopiert'),
    antwort: Boolean(antwort.text),
    aussendung: angaben?.aussendung,
    ohnePerson: e.bezug?.hinweis === 'ohne-person',
  };
}

/* ---------- Zeilen ---------- */

export function liesZeilen(empfaenger: readonly Empfaenger[], heute: Required<Tag>, zusatz?: Zusatz): Grundzeile[] {
  const staende = zusatz ? staendeJePerson(empfaenger, heute, zusatz.geburtstage) : geburtstagsstaende(empfaenger, heute);
  const titel = aussendungstitel(zusatz?.aussendungen ?? []);
  return empfaenger.map((roh, platz) => {
    const angaben = angabenZu(roh, titel, zusatz?.personen ?? {});
    // Ohne Namen gäbe es in der Zeile nichts anzuklicken. Die Nummer findet die Karte auch in Baserow.
    const e = angaben?.ohneName ? { ...roh, name: `Karte ${roh.id}` } : roh;
    const stand = zustand(e);
    const antwort = leseAntwort(e.antwort);
    const sprache = sprachName(e.sprache ?? STANDARD_SPRACHE);
    const einstellung = leseEinstellung(e.karte);
    const { anlass } = einstellung;
    const tag = staende.get(e.id) ?? null;
    const geburtstag = leseGeburtstag(tag?.geburtstag ?? e.geburtstag);
    return {
      e,
      anlass,
      // Eine feste Karte ist schon beim Empfänger. Ihr Link gehört hierher, egal was ihr fehlt.
      fehlt: e.bezug?.fest ? '' : fehltNoch({ geburtstag: e.geburtstag ?? '', einstellung }),
      stand,
      antwort,
      tag,
      angaben,
      werte: {
        platz, name: e.name, status: STAENDE.indexOf(stand), sprache, anlass: angaben?.ohneAnlass ? '' : anlassZu(anlass).name,
        aussendung: angaben?.aussendung ?? '',
        verschickt: e.angeschrieben, geoeffnet: e.geoeffnet, aufrufe: e.aufrufe, antwort: antwortStand(antwort), notiz: e.notiz,
        geburtstag: geburtstag ? `${String(geburtstag.monat).padStart(2, '0')}-${String(geburtstag.tag).padStart(2, '0')}` : '', inTagen: tag?.inTagen ?? -1,
      },
      // Der gelesene Text, nicht das Rohfeld: Dessen Zeitstempel ist kein Treffer.
      // Umbrüche zählen darin als Leerzeichen, sonst fände die Suche keine Wörter über ein Zeilenende hinweg.
      suchtexte: [e.name, angaben?.voll ?? '', e.notiz, antwort.text].map(namensform),
      sprache: namensform(sprache),
    };
  });
}

type Bereich = Pick<Auswahl, 'anlass' | 'aussendung'>;

/**
 * Ob eine Karte zu Anlass und Aussendung passt. Von mehreren Geburtstagskarten einer Person zählt unter ihrem Anlass nur die
 * jüngste, außer jemand sieht genau eine Aussendung an. Archivierte stehen nicht bei den Geburtstagen.
 */
function imBereich(z: Grundzeile, { anlass, aussendung }: Bereich): boolean {
  if (aussendung !== null && z.e.bezug?.aussendungId !== aussendung) return false;
  if (anlass === 'alle') return true;
  if (z.anlass !== anlass || z.angaben?.ohneAnlass) return false;
  if (zeigtGeburtstage(anlass) && z.e.bezug?.archiviert) return false;
  return aussendung !== null || !z.tag?.ueberholt;
}

/** Zählt nur, was die Filter nach Anlass und Aussendung zeigen. */
export function zaehle(zeilen: readonly Grundzeile[], bereich: Bereich): Record<Filter, number> {
  const zahlen: Record<Filter, number> = { alle: 0, neu: 0, kopiert: 0, verschickt: 0, geoeffnet: 0, geantwortet: 0 };
  for (const z of zeilen) {
    if (!imBereich(z, bereich)) continue;
    zahlen.alle += 1;
    zahlen[z.stand] += 1;
  }
  return zahlen;
}

/** Eine Prüfung für viele Zeilen, damit die Suche nur einmal in ihre Form gebracht wird. */
function pruefung({ filter, suche, ...bereich }: Auswahl): (z: Grundzeile) => boolean {
  const gesucht = namensform(suche);
  // Die Sprache zählt nur als Wortanfang und erst ab drei Zeichen: „sch“ steckt in allen drei Namen, und wer
  // „Fischer“ sucht, soll unterwegs nicht jede englische und spanische Karte sehen.
  const nachSprache = gesucht.length >= SPRACHE_AB;
  return (z) => imBereich(z, bereich) && (filter === 'alle' || z.stand === filter)
    && (z.suchtexte.some((text) => text.includes(gesucht)) || (nachSprache && z.sprache.startsWith(gesucht)));
}

/* ---------- Halten ---------- */

/**
 * Was beim letzten Filtern, Suchen oder Sortieren galt. Beim Kopieren unter „neu“ wechselt der Status. Die Zeile
 * bleibt trotzdem an ihrem Platz stehen, sonst verschwänden Rückmeldung und Tastaturfokus mitten im Klick.
 */
export type Momentaufnahme = { gehalten: ReadonlySet<number>; halt: ReadonlyMap<number, Sortierwerte> };

/** Nach einem neuen Filter, einer neuen Suche oder Sortierung: nur passende Zeilen, geordnet nach aktuellen Werten. */
export function nimmAuf(zeilen: readonly Grundzeile[], auswahl: Auswahl): Momentaufnahme {
  return {
    gehalten: new Set(zeilen.filter(pruefung(auswahl)).map((z) => z.e.id)),
    halt: new Map(zeilen.map((z) => [z.e.id, z.werte])),
  };
}

/**
 * Nach neuen Daten: Gehaltenes und die Ordnung bleiben, neu Passendes kommt dazu, Gelöschtes fällt weg. Ebenso die
 * Geburtstagskarte, die gerade eine Nachfolgerin bekommen hat, sonst stünde dieselbe Person zweimal da.
 */
export function fuehreFort(bisher: Momentaufnahme, zeilen: readonly Grundzeile[], auswahl: Auswahl): Momentaufnahme {
  const passt = pruefung(auswahl);
  return {
    gehalten: new Set(zeilen.filter((z) => (bisher.gehalten.has(z.e.id) && imBereich(z, auswahl)) || passt(z)).map((z) => z.e.id)),
    halt: new Map(zeilen.map((z) => [z.e.id, bisher.halt.get(z.e.id) ?? z.werte])),
  };
}
