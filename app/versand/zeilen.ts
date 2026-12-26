// Zeilenmodell der Übersicht. Tabelle und Liste zeigen dieselben fertigen Zeilen. Filter, Suche und das Halten
// der Zeilen rechnen hier, damit beide Ansichten nie verschieden antworten.
//
// Das Modul läuft im Browser. Aus `lib/miniatur.ts` kommt deshalb nur der Typ.

import { anlassZu, type Anlass } from '@/lib/anlass';
import { antwortStand, leseAntwort, type Antwort } from '@/lib/antwort';
import { leseGeburtstag, naechsterGeburtstag, selberTag } from '@/lib/geburtstag';
import { fehltNoch, leseEinstellung } from '@/lib/karte';
import type { Miniaturbild } from '@/lib/miniatur';
import { STANDARD_SPRACHE, sprachName } from '@/lib/sprache';
import { ZUSTAENDE, zustand, type Empfaenger, type Zustand } from '@/lib/typen';
import type { Tag } from '@/lib/zahlform';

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

export type Sortierspalte = Exclude<keyof Sortierwerte, 'platz'>;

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
export type Auswahl = { filter: Filter; suche: string; anlass: 'alle' | Anlass };

/** Ein Empfänger mit allem, was sich daraus einmal ausrechnen lässt. */
export type Grundzeile = Pick<Zeile, 'e' | 'anlass' | 'fehlt' | 'stand' | 'antwort' | 'tag'> & {
  werte: Sortierwerte;
  suchtexte: readonly string[];
  /** Name der Sprache in Suchform. Er zählt nur als Wortanfang, siehe `pruefung`. */
  sprache: string;
};

/** Ab so vielen Zeichen findet die Suche auch die Sprache. */
const SPRACHE_AB = 3;

const STAENDE = Object.keys(ZUSTAENDE) as Zustand[];

// Umbrüche zählen als Leerzeichen, sonst fände die Suche keine Wörter über ein Zeilenende hinweg.
const suchform = (text: string) => text.normalize('NFC').toLocaleLowerCase('de').replace(/\s+/g, ' ').trim();

/** Ob dieser Anlass seine eigene Übersicht hat, geordnet nach dem nächsten Geburtstag. */
export const zeigtGeburtstage = (anlass: Auswahl['anlass']) => anlass !== 'alle' && anlassZu(anlass).braucht === 'geburtstag';

/** Bis so viele Tage vorher fällt ein offener Geburtstag auf. */
const BALD = 14;

/** Rechnet je Geburtstagskarte aus, was die Übersicht zeigt. `Vorgaenger` verbindet die Karten einer Person. */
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
      inTagen: naechster?.inTagen ?? -1, bald: naechster !== null && naechster.inTagen <= BALD && offen, neuesJahr, teilt: [...new Set(teilt)], fruehere, ueberholt: ueberholt.has(e.id),
    }];
  }));
}

export function liesZeilen(empfaenger: readonly Empfaenger[], heute: Required<Tag>): Grundzeile[] {
  const staende = geburtstagsstaende(empfaenger, heute);
  return empfaenger.map((e, platz) => {
    const stand = zustand(e);
    const antwort = leseAntwort(e.antwort);
    const sprache = sprachName(e.sprache ?? STANDARD_SPRACHE);
    const einstellung = leseEinstellung(e.karte);
    const { anlass } = einstellung;
    const tag = staende.get(e.id) ?? null;
    const geburtstag = leseGeburtstag(e.geburtstag);
    return {
      e,
      anlass,
      fehlt: fehltNoch({ geburtstag: e.geburtstag ?? '', einstellung }),
      stand,
      antwort,
      tag,
      werte: {
        platz, name: e.name, status: STAENDE.indexOf(stand), sprache, anlass: anlassZu(anlass).name,
        verschickt: e.angeschrieben, geoeffnet: e.geoeffnet, aufrufe: e.aufrufe, antwort: antwortStand(antwort), notiz: e.notiz,
        geburtstag: geburtstag ? `${String(geburtstag.monat).padStart(2, '0')}-${String(geburtstag.tag).padStart(2, '0')}` : '', inTagen: tag?.inTagen ?? -1,
      },
      // Der gelesene Text, nicht das Rohfeld: Dessen Zeitstempel ist kein Treffer.
      suchtexte: [e.name, e.notiz, antwort.text].map(suchform),
      sprache: suchform(sprache),
    };
  });
}

/** Von mehreren Geburtstagskarten einer Person zählt unter ihrem Anlass nur die jüngste. */
const vomAnlass = (z: Grundzeile, anlass: Auswahl['anlass']) => anlass === 'alle' || (z.anlass === anlass && !z.tag?.ueberholt);

/** Zählt nur, was der Filter nach Anlass zeigt. */
export function zaehle(zeilen: readonly Grundzeile[], anlass: Auswahl['anlass']): Record<Filter, number> {
  const zahlen: Record<Filter, number> = { alle: 0, neu: 0, kopiert: 0, verschickt: 0, geoeffnet: 0, geantwortet: 0 };
  for (const z of zeilen) {
    if (!vomAnlass(z, anlass)) continue;
    zahlen.alle += 1;
    zahlen[z.stand] += 1;
  }
  return zahlen;
}

/** Eine Prüfung für viele Zeilen, damit die Suche nur einmal in ihre Form gebracht wird. */
function pruefung({ filter, suche, anlass }: Auswahl): (z: Grundzeile) => boolean {
  const gesucht = suchform(suche);
  // Die Sprache zählt nur als Wortanfang und erst ab drei Zeichen: „sch“ steckt in allen drei Namen, und wer
  // „Fischer“ sucht, soll unterwegs nicht jede englische und spanische Karte sehen.
  const nachSprache = gesucht.length >= SPRACHE_AB;
  return (z) => vomAnlass(z, anlass) && (filter === 'alle' || z.stand === filter)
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
    gehalten: new Set(zeilen.filter((z) => (bisher.gehalten.has(z.e.id) && vomAnlass(z, auswahl.anlass)) || passt(z)).map((z) => z.e.id)),
    halt: new Map(zeilen.map((z) => [z.e.id, bisher.halt.get(z.e.id) ?? z.werte])),
  };
}
