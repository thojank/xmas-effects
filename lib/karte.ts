// Einstellungen einer Karte: was pro Empfänger wählbar ist und was daraus für die Darstellung folgt.
// Läuft im Browser und auf dem Server, deshalb ohne Pakete und ohne Serverzugriff.

import { STANDARD_ABSENDER, absenderIn, leseAbsender, schreiberVon, type Absender, type AbsenderId } from './absender';
import { STANDARD_ANLASS, anlassZu, grusswort, istFremd, leseAnlass, szenenOhneAngabe, texteZu, type Anlass, type Grusswort, type Startvorgabe } from './anlass';
import { leseBild, type Kartenbild } from './bild';
import { FARBVORLAGEN, leseHex, type Farben } from './farben';
import { FREITEXT_IDS, istFreitext, leseFreitext, type Freitext } from './freitext';
import { gezeigtesAlter, leseGeburtstag, leseSternzeichen, moeglicheSternzeichen, naechsterGeburtstag, ordneGeburtstag, zeigbarerGeburtstag, type Sternzeichen } from './geburtstag';
import { leseOrt, leseWohnort, mitWohnort, type Ort, type Wohnort } from './ort';
import { SCHRIFTEN, STANDARD_SCHRIFT, hatKursive, schriftZu } from './schriften';
import { SPRACHEN, STANDARD_SPRACHE, anspracheVon, type Ansprache, type Sprache } from './sprache';
import { alteSprueche, kenntSpruch, spruchText, spruecheIn } from './sprueche';
import { dankOhneAntwort, heuteInBerlin, rueckfrage, standardAnschreiben } from './text';
import { inZweiZeilen, leseGrusswort, leseSaetze, leseZahlen, zahltexte, type Zahl, type Zahlwahl } from './stoff';
import type { Empfaenger, Typ } from './typen';
import { WOERTERBUCH, fuelle, type Woerterbuch } from './woerterbuch';
import { MONATE, naechstesNeujahr, type Tag } from './zahlform';

/** Höchstlängen der freien Texte. Formulare und Prüfung nutzen dieselben Werte. */
export const LAENGEN = { name: 80, anschreiben: 400, gruss: 400, notiz: 800, link: 300, telefon: 40, spruch: 90 } as const;

/** Grenzen der Stichworte. */
export const WORTE = { anzahl: 8, laenge: 24 } as const;

/** Der Spruch einer Szene: eine ID aus der Liste des Anlasses, ein eigener Text oder ausdrücklich keiner. */
export type Spruchwahl = { id: string } | { text: string } | { kein: true };

export type Einstellung = {
  /** Steht beim Anlegen fest. Fehlt die Angabe, ist es eine Weihnachtskarte. */
  anlass: Anlass;
  /** Wer schreibt. Fehlt die Angabe, ist es die ganze Familie. */
  absender: AbsenderId;
  eigenschaften: string[];
  /** Immer gültige Hex-Werte. Nur `akzent` darf leer sein, dann gilt die Schriftfarbe. */
  farben: Farben;
  /** Immer eine ID aus SCHRIFTEN. */
  schrift: string;
  /**
   * Spruch und Grußzeile stehen kursiv. Wirkt nur bei einer Schrift mit Kursive (`hatKursive`), bei jeder anderen
   * bleibt der Wert stehen und tut nichts. Ein Mensch schaltet das ein, nie die KI und nie der Zufall.
   */
  kursiv: boolean;
  schnee: boolean;
  szenen: string[];
  /**
   * Spruch je Baustein. Ohne Eintrag gilt der Standardspruch des Bausteins, der deshalb nie hier steht.
   * Einträge abgewählter Bausteine bleiben, damit der Spruch beim Wiedereinschalten noch da ist.
   */
  spruch: Record<string, Spruchwahl>;
  worte: string[];
  /** Eigener Gruß für die Plakate, ein oder zwei Wörter. Leer heißt: der des Anlasses. */
  grusswort: string;
  /** Ausgewählte Sätze, als Spruch jeder Szene wählbar. */
  saetze: string[];
  /** Inhalt des Bausteins „Zahlen“, die große Zahl zuerst. */
  zahlen: Zahlwahl[];
  /** Nur bei Anlässen, die einen Ort brauchen. `null`, solange keiner eingetragen ist. */
  ort: Ort | null;
  /** Nur bei Anlässen mit Ort: wo der Empfänger wohnt. Privat, auf die Karte kommt davon nur `ort.zumEmpfaenger`. */
  wohnort: Wohnort | null;
  /** Das eigene Bild der Karte. ID und Name sind privat und verlassen die Versandseite nie. */
  bild: Kartenbild | null;
  /** Das Jahr, dessen Geburtstag gemeint ist, oder das begrüßte Jahr (`begruesst` am Anlass). Bei allen anderen Anlässen `null`. */
  fuerJahr: number | null;
  /** Nur bei Geburtstagskarten. Ohne den Schalter verrät die Karte weder Alter noch Geburtsjahr. */
  alterZeigen: boolean;
  /** Gewähltes Sternzeichen, wenn der Geburtstag an einer Grenze liegt. Sonst rechnet es der Code. */
  sternzeichen: Sternzeichen['id'] | '';
  /** Die Zeilen der freien Seiten. Auch die einer abgewählten Seite bleiben stehen. */
  freitext: Freitext;
  /** Instagram-Name alter Karten, dient nur noch als Vorgabe für den Link. */
  insta: string;
  saat: number;
  /** Notizen zur Person, als Futter für den KI-Vorschlag. Erscheint nicht auf der Karte. */
  notiz: string;
};

/** Der ganze Stand einer Karte, wie ihn die Versandseite bearbeitet. Enthält Privates. */
export type Kartenstand = {
  name: string;
  typ: Typ;
  /** Sprache aller Texte der Karte. Ohne das Feld `Sprache` in der Tabelle immer Deutsch. */
  sprache: Sprache;
  /** Leer bedeutet Standardtext. */
  anschreiben: string;
  /** Leer bedeutet keine Zeile am Schluss. */
  gruss: string;
  /** Aus dem Feld `Geburtstag`: `TT.MM.` oder `TT.MM.JJJJ`, leer heißt unbekannt. Steht nie auf der Karte, siehe `gezeigtesAlter`. */
  geburtstag: string;
  einstellung: Einstellung;
  /** Jahr der Aussendung. Fehlt im alten Datenmodell und auf der allgemeinen Karte, dann zählt `fuerJahr`, sonst der Tag des Öffnens. */
  jahr?: number;
};

export type KartenSzene = { effekt: string; spruch: string; hinweis: string };

/**
 * Das Einzige, was die öffentliche Karte bekommt. Alles hier steht im Quelltext der Seite,
 * deshalb gehören Notizen, Link, Telefon und Instagram-Name nie hinein.
 */
export type KartenDaten = {
  name: string;
  /** Was im Auftakt groß steht. Bei Weihnachten der Name. */
  auftakt: string;
  /** Zweite kleine Zeile im Auftakt, meist leer. */
  unterzeile: string;
  /** Mit Sprache und Ansprache holt die Karte Knöpfe und Meldungen aus dem Wörterbuch. */
  sprache: Sprache;
  ansprache: Ansprache;
  anschreiben: string;
  absender: Absender;
  gruss: string;
  /** Frage nach dem „Danke“, in der Ansprache der Karte. */
  rueckfrage: string;
  /** Dank, wenn die Karte keine Antwort annimmt. */
  dank: string;
  szenen: KartenSzene[];
  worte: string[];
  /** Der Gruß des Anlasses für die Plakate. */
  grusswort: Grusswort;
  /** Stichworte des Anlasses für Plakate, die ohne eigene Stichworte leer blieben. */
  ersatzworte: readonly string[];
  /** Texte des Bausteins „Zahlen“, der große zuerst. */
  zahlen: readonly string[];
  /** Zeilen der freien Seiten, die die Karte zeigt. */
  freitext: Freitext;
  look: Look;
  /** Ausschnitt und Behandlung für die Seite „Fenster“, nie die ID. Fehlt ganz, wenn die Karte diese Seite nicht zeigt. */
  bild?: Pick<Kartenbild, 'punkt' | 'art'>;
  /** Das begrüßte Jahr. Fehlt ganz, wenn die Karte kein Plakat zeigt, das es braucht. */
  jahr?: number;
  /** Die zwölf Monatsnamen in der Sprache der Karte. Fehlt ganz, wenn die Karte „Zwölf Monate“ nicht zeigt. */
  monate?: readonly string[];
  /** Alter und gefeiertes Jahr. Fehlt ganz, wenn die Karte das Alter nicht zeigen darf oder kein Plakat dazu zeigt. */
  alter?: { alter: number; jahr: number };
};

export const FAMILIEN = [
  { id: 'bahnen', name: 'Bahnen' },
  { id: 'verzerrung', name: 'Verzerrung' },
  { id: 'physik', name: 'Physik' },
  { id: 'layout', name: 'Layout' },
] as const;

// Gespeicherte Karten verweisen auf die IDs, deshalb ändern sich nur die Anzeigenamen.
// Welcher Spruch die Vorgabe ist, hängt am Anlass.
export const BAUSTEINE = [
  { id: 'kranz', name: 'Kreis', familie: 'bahnen', text: 'gegenläufige Kreisbahnen' },
  { id: 'worte', name: 'Kugel', familie: 'bahnen', text: 'Wörter auf einer Kugel' },
  { id: 'echo', name: 'Echo', familie: 'verzerrung', text: 'gestaffelte Stärken' },
  { id: 'kugel', name: 'Schwerkraft', familie: 'physik', text: 'purzeln, Schütteln wirbelt' },
  { id: 'finden', name: 'Zusammenfinden', familie: 'physik', text: 'Buchstaben finden zu Wörtern' },
  { id: 'baum', name: 'Textbaum', familie: 'layout', text: 'Laufschrift als Dreieck' },
  { id: 'zahlen', name: 'Zahlen', familie: 'layout', text: 'Ziffern laufen durch und bleiben stehen' },
  { id: 'text1', name: 'Freitext', familie: 'layout', text: 'eigene Zeilen als Plakat' },
  { id: 'text2', name: 'Freitext', familie: 'layout', text: 'eigene Zeilen als Plakat' },
  { id: 'text3', name: 'Freitext', familie: 'layout', text: 'eigene Zeilen als Plakat' },
  { id: 'fenster', name: 'Fenster', familie: 'bahnen', text: 'das Bild der Karte in den Buchstaben' },
  { id: 'jahr', name: 'Umspringer', familie: 'bahnen', text: 'das neue Jahr schiebt das alte hinaus' },
  { id: 'jahr-fein', name: 'Umspringer, haarfein', familie: 'bahnen', text: 'der Jahreswechsel in feinen Ziffern' },
  { id: 'jahr-gegensatz', name: 'Umspringer, Gegensatz', familie: 'bahnen', text: 'der Jahreswechsel, fein und fett gemischt' },
  { id: 'sterne', name: 'Sternchen', familie: 'layout', text: 'Sternchen platzen über dem Gruß' },
  { id: 'zwischen', name: 'Zwischen den Jahren', familie: 'bahnen', text: 'altes und neues Jahr überlappen sich' },
  { id: 'monate', name: 'Zwölf Monate', familie: 'layout', text: 'ein Monat nach dem anderen wird groß' },
  { id: 'goldregen', name: 'Goldregen', familie: 'bahnen', text: 'der Name rieselt als Leuchtspur herab' },
  { id: 'funken', name: 'Funkenflug', familie: 'layout', text: 'Explosionen schreiben den Namen' },
  { id: 'feuerwerk', name: 'Feuerwerk', familie: 'bahnen', text: 'der Name platzt in Strahlen auseinander' },
  { id: 'countdown', name: 'Countdown', familie: 'layout', text: 'fünf Ziffern, dann Gruß und Name' },
  { id: 'kerzen', name: 'Kerzen', familie: 'layout', text: 'der Name brennt ab und wächst nach' },
  { id: 'ringe', name: 'Jahresringe', familie: 'bahnen', text: 'je Jahr ein Ring um das Alter' },
  { id: 'spirale', name: 'Lebensspirale', familie: 'bahnen', text: 'alle Jahre seit der Geburt' },
  { id: 'linien', name: 'Linienstich', familie: 'layout', text: 'feine Linien formen das Alter' },
  { id: 'zaehlwerk', name: 'Zählwerk', familie: 'layout', text: 'zählt von eins bis zum Alter' },
  { id: 'horizont', name: 'Horizont', familie: 'layout', text: 'der Ort geht auf und spiegelt sich im Wasser' },
  { id: 'brandung', name: 'Brandung', familie: 'bahnen', text: 'der Ort rollt in Zeilen an den Strand' },
] as const;

export type BausteinId = (typeof BAUSTEINE)[number]['id'];

/** Drei Fassungen desselben Plakats. Eine Karte zeigt höchstens eine davon. */
export const UMSPRINGER: readonly string[] = ['jahr', 'jahr-fein', 'jahr-gegensatz'] satisfies BausteinId[];

/** Plakate, die das begrüßte Jahr zeigen. */
const MIT_JAHR: readonly string[] = [...UMSPRINGER, 'zwischen' satisfies BausteinId];

/** Plakate, aus denen sich das Alter ablesen lässt. Es gibt sie nur, wenn `gezeigtesAlter` eines nennt. */
export const ALTERSPLAKATE: readonly string[] = ['ringe', 'spirale', 'linien', 'zaehlwerk'] satisfies BausteinId[];

export const EIGENSCHAFTEN = [
  { id: 'ruhig', name: 'ruhig', text: 'langsamer, weniger Bewegung' },
  { id: 'gediegen', name: 'gediegen', text: 'etwas langsamer' },
  { id: 'festlich', name: 'festlich', text: 'ändert die Bewegung nicht, Hinweis für die KI' },
  { id: 'verspielt', name: 'verspielt', text: 'schneller, mehr Trubel' },
  { id: 'progressiv', name: 'progressiv', text: 'zügig' },
  { id: 'minimalistisch', name: 'minimalistisch', text: 'ändert die Bewegung nicht, Hinweis für die KI' },
  { id: 'reizarm', name: 'reizarm', text: 'keine Windstöße, sehr langsam' },
] as const;

// Farbstimmungen aus Runde 1. Gespeicherte Karten nennen teils nur deren ID und sollen ihre Farben behalten.
const ALTE_PALETTEN: Record<string, Pick<Farben, 'grund' | 'schrift'>> = {
  nacht: { grund: '#0b0f0d', schrift: '#f3efe6' },
  tanne: { grund: '#0f2a1f', schrift: '#f1ead9' },
  rot: { grund: '#5a0f15', schrift: '#f7ecdc' },
  schnee: { grund: '#f4f1ea', schrift: '#15171a' },
  neon: { grund: '#0a0a12', schrift: '#f4f4ff' },
  bonbon: { grund: '#1b1035', schrift: '#fff4e6' },
};

/** Vorgabe einer neuen Weihnachtskarte. Für jeden Anlass: `standardFuer`. */
export const STANDARD: Einstellung = {
  anlass: STANDARD_ANLASS,
  absender: STANDARD_ABSENDER,
  eigenschaften: [],
  farben: { ...ALTE_PALETTEN.nacht, akzent: '' },
  schrift: STANDARD_SCHRIFT,
  kursiv: false,
  schnee: false,
  szenen: [...anlassZu(STANDARD_ANLASS).szenen],
  spruch: {},
  worte: [],
  grusswort: '',
  saetze: [],
  zahlen: [],
  ort: null,
  wohnort: null,
  bild: null,
  fuerJahr: null,
  alterZeigen: false,
  sternzeichen: '',
  freitext: {},
  insta: '',
  saat: 1,
  notiz: '',
};

/** Vorgabe einer neuen Karte. Nur hier kommt `startSpruch` hinein, denn gespeicherte Karten sollen ihn nie nachträglich bekommen. */
export function standardFuer(anlass: Anlass, { szenen, startSpruch = {} }: Startvorgabe = anlassZu(anlass)): Einstellung {
  const spruch = Object.fromEntries(Object.entries(startSpruch).map(([effekt, id]) => [effekt, { id }]));
  return { ...STANDARD, anlass, szenen: [...szenen], spruch };
}

/** Inhalt des Felds „Karte“ für eine neue Zeile. Leer heißt wie bisher: Weihnachten, noch nicht gestaltet. */
export function neueKarte(anlass: Anlass, geburtstag: string, heute: Required<Tag>, wohnort: Wohnort | null = null): string {
  if (anlass === STANDARD_ANLASS) return '';
  const einstellung = standardFuer(anlass);
  const { szenen, spruch } = einstellung;
  const fuerJahr = jahrDerKarte({ geburtstag, einstellung }, heute);
  // Szenen und Startsprüche stehen von Anfang an in der Karte, damit eine spätere Vorgabe sie nicht ändert.
  return JSON.stringify({
    anlass, ...(fuerJahr !== null && { fuerJahr }), szenen, ...(anlassZu(anlass).startSpruch && { spruch }), ...(wohnort && { wohnort }),
  });
}

/**
 * Inhalt des Felds „Karte“ für die Geburtstagskarte eines neuen Jahres. Die Gestaltung ist der Ausgangspunkt: Absender,
 * Schrift, Farben, Seiten und Sprüche aus der Liste. Der Stoff vom letzten Mal bleibt zurück, auch eigene Texte, und
 * „Alter zeigen“ ist wieder aus, die Plakate dazu fehlen also. Auch das Bild und seine Seite bleiben zurück: Es gehört
 * zu dem einen Jahr.
 */
export function folgekarte(alt: Einstellung, fuerJahr: number): string {
  const { anlass, absender, farben, schrift, kursiv, eigenschaften, saat, notiz, sternzeichen } = alt;
  const uebrig = alt.szenen.filter((id) => id !== 'fenster' && !ALTERSPLAKATE.includes(id));
  // Zahlen und freie Seiten sind ohne Stoff leer. Blieben nur sie übrig, hätte die Karte nichts zu zeigen.
  const szenen = uebrig.some((id) => id !== 'zahlen' && !istFreitext(id)) ? uebrig : [...anlassZu(anlass).szenen];
  const spruch = Object.fromEntries(Object.entries(alt.spruch).filter(([, wahl]) => !('text' in wahl)));
  return JSON.stringify({ anlass, fuerJahr, absender, farben, schrift, kursiv, eigenschaften, szenen, spruch, saat, notiz, sternzeichen });
}

/** Für welchen Geburtstag oder welches Neujahr eine Karte gilt: das gespeicherte Jahr, sonst das des nächsten. `null` bei anderen Anlässen. */
export function jahrDerKarte({ geburtstag, einstellung: { anlass, fuerJahr } }: Pick<Kartenstand, 'geburtstag' | 'einstellung'>, heute: Required<Tag>): number | null {
  const { braucht, begruesst } = anlassZu(anlass);
  if (begruesst) return fuerJahr ?? naechstesNeujahr(heute);
  if (braucht !== 'geburtstag') return null;
  const tag = leseGeburtstag(geburtstag);
  return fuerJahr ?? (tag && naechsterGeburtstag(tag, heute).jahr);
}

/** Welcher Baustein welchen Hinweis aus dem Wörterbuch trägt. */
const HINWEISE: Record<string, keyof Woerterbuch['hinweis']> = {
  kugel: 'schuetteln',
};

/** Aus „https://www.instagram.com/name/“, „@name“ oder „name“ wird „name“. */
function instaName(eingabe: string): string {
  const roh = eingabe.trim();
  const ausLink = roh.match(/instagram\.com\/([A-Za-z0-9._]+)/i)?.[1];
  const name = (ausLink ?? roh.replace(/^@/, '')).toLowerCase();
  return /^[a-z0-9._]{1,30}$/.test(name) && !['p', 'reel', 'reels', 'explore', 'stories'].includes(name) ? name : '';
}

export function leseWorte(eingabe: string | string[]): string[] {
  const teile = Array.isArray(eingabe) ? eingabe : String(eingabe ?? '').split(/[,;\n]/);
  return teile.map((w) => String(w).trim().replace(/\s+/g, ' ').slice(0, WORTE.laenge)).filter(Boolean).slice(0, WORTE.anzahl);
}

/** Alte Karten haben oft keine feste Farbe. Diese Ableitung galt bei ihrer Entstehung und erhält ihr Aussehen. */
function paletteAusEigenschaften(eigenschaften: string[]): string {
  const hat = (id: string) => eigenschaften.includes(id);
  return hat('minimalistisch') ? 'schnee' : hat('progressiv') ? 'neon' : hat('verspielt') ? 'bonbon' : hat('festlich') ? 'rot' : hat('gediegen') ? 'tanne' : 'nacht';
}

/** Prüft jeden Farbwert einzeln. Was fehlt, kommt aus der alten Farbstimmung der Karte. */
function leseFarben(d: Record<string, unknown>, eigenschaften: string[]): Farben {
  const palette = typeof d.palette === 'string' && Object.hasOwn(ALTE_PALETTEN, d.palette) ? d.palette : paletteAusEigenschaften(eigenschaften);
  const alt = ALTE_PALETTEN[palette];
  const roh = istObjekt(d.farben) ? d.farben : {};
  return {
    grund: leseHex(roh.grund) ?? alt.grund,
    schrift: leseHex(roh.schrift) ?? alt.schrift,
    akzent: leseHex(roh.akzent) ?? '',
  };
}

const leseJahr = (wert: unknown) => (typeof wert === 'number' && Number.isInteger(wert) && wert >= 1900 && wert <= 2200 ? wert : undefined);

/**
 * Welche der gespeicherten Szenen bei diesem Anlass gelten: ohne die eigenen Bausteine anderer Anlässe und mit höchstens
 * einem Umspringer, dem ersten. Bleibt nach einem Wechsel des Anlasses nichts übrig, gelten die Szenen des neuen.
 */
function ordneSzenen(anlass: Anlass, gespeichert: readonly string[]): string[] {
  if (!gespeichert.length) return [...szenenOhneAngabe(anlass)];
  const umspringer = gespeichert.find((id) => UMSPRINGER.includes(id));
  const szenen = gespeichert.filter((id) => !istFremd(anlass, id) && (id === umspringer || !UMSPRINGER.includes(id)));
  return szenen.length ? szenen : [...anlassZu(anlass).szenen];
}

/** Macht aus gespeichertem JSON oder einem Entwurf immer eine gültige Einstellung. Nur `imEntwurf` gilt ein Bild ohne ID. */
export function leseEinstellung(roh: unknown, imEntwurf = false): Einstellung {
  let d: Record<string, unknown> = {};
  try {
    const wert: unknown = typeof roh === 'string' ? (roh.trim() ? JSON.parse(roh) : {}) : roh;
    if (istObjekt(wert)) d = wert;
  } catch {
    // Kaputtes JSON gilt als leere Karte, damit der Link trotzdem etwas zeigt.
    d = {};
  }
  const kennt = <T extends { id: string }>(liste: readonly T[], werte: unknown) =>
    Array.isArray(werte) ? [...new Set(werte)].filter((w): w is string => liste.some((l) => l.id === w)) : [];
  const anlass = leseAnlass(d.anlass);
  const szenen = ordneSzenen(anlass, kennt(BAUSTEINE, d.szenen));
  const eigenschaften = kennt(EIGENSCHAFTEN, d.eigenschaften);
  // Number() und String() werfen bei Objekten mit eigenem `toString`, deshalb zählen nur einfache Werte.
  const roheSaat = typeof d.saat === 'number' || typeof d.saat === 'string' ? Number(d.saat) : 1;
  const saat = Number.isFinite(roheSaat) ? Math.abs(Math.floor(roheSaat)) % 100000 : 1;
  const alteKarte = anlass === STANDARD_ANLASS && !istObjekt(d.spruch);
  const hatGeburtstag = anlassZu(anlass).braucht === 'geburtstag';
  const hatJahr = hatGeburtstag || anlassZu(anlass).begruesst !== undefined;
  return {
    anlass,
    absender: leseAbsender(d.absender),
    // Karten aus der Zeit vor dem Spruch je Szene haben das Feld nicht und werden umgerechnet. Damals gab es nur Weihnachten.
    spruch: alteKarte ? ausAltenSpruechen(d, szenen, saat, kennt(alteSprueche(), d.spruchwahl)) : leseSprueche(anlass, d.spruch),
    notiz: typeof d.notiz === 'string' ? d.notiz.slice(0, LAENGEN.notiz) : '',
    eigenschaften,
    farben: leseFarben(d, eigenschaften),
    schrift: schriftZu(d.schrift).id,
    // Karten von vor dem Schalter haben das Feld nicht und bleiben aufrecht.
    kursiv: d.kursiv === true,
    schnee: d.schnee === true && anlassZu(anlass).schnee,
    szenen,
    worte: leseWorte(Array.isArray(d.worte) ? d.worte.filter((w) => typeof w === 'string' || typeof w === 'number').map(String) : []),
    grusswort: leseGrusswort(d.grusswort),
    saetze: leseSaetze(d.saetze, LAENGEN.spruch),
    zahlen: leseZahlen(d.zahlen),
    ort: anlassZu(anlass).braucht === 'ort' ? leseOrt(d.ort) : null,
    wohnort: anlassZu(anlass).braucht === 'ort' ? leseWohnort(d.wohnort) : null,
    bild: leseBild(d.bild, imEntwurf),
    fuerJahr: (hatJahr && leseJahr(d.fuerJahr)) || null,
    alterZeigen: hatGeburtstag && d.alterZeigen === true,
    sternzeichen: hatGeburtstag ? leseSternzeichen(d.sternzeichen) : '',
    freitext: leseFreitext(d.freitext),
    insta: instaName(typeof d.insta === 'string' ? d.insta : ''),
    saat,
  };
}

const einzeilig = (text: string) => text.trim().replace(/\s+/g, ' ').slice(0, LAENGEN.spruch);

/** ID des Standardspruchs eines Bausteins bei diesem Anlass. */
export function standardSpruch(anlass: Anlass, effekt: string): string {
  const { standardSpruch: vorgaben } = anlassZu(anlass);
  return (Object.hasOwn(vorgaben, effekt) && vorgaben[effekt as BausteinId]) || '';
}

/**
 * Bringt eine Wahl in ihre gespeicherte Form: Text gekürzt und einzeilig, unbekannte IDs und leere Texte fallen weg.
 * `null` heißt Standardspruch, auch wenn er ausdrücklich gewählt wurde. So gibt es je Stand nur eine Schreibweise.
 */
export function ordneSpruch(anlass: Anlass, effekt: string, wahl: unknown): Spruchwahl | null {
  if (!istObjekt(wahl)) return null;
  if (wahl.kein === true) return { kein: true };
  if (typeof wahl.text === 'string') return einzeilig(wahl.text) ? { text: einzeilig(wahl.text) } : null;
  const { id } = wahl;
  return id !== standardSpruch(anlass, effekt) && kenntSpruch(anlass, id) ? { id } : null;
}

function leseSprueche(anlass: Anlass, roh: unknown): Record<string, Spruchwahl> {
  const spruch: Record<string, Spruchwahl> = {};
  if (!istObjekt(roh)) return spruch;
  for (const { id } of BAUSTEINE) {
    if (istFremd(anlass, id)) continue;
    const wahl = ordneSpruch(anlass, id, roh[id]);
    if (wahl) spruch[id] = wahl;
  }
  return spruch;
}

/**
 * Rechnet eine Karte von vor Runde 3 um, damit sie dieselben Sprüche zeigt wie bisher. Damals galt: Die Liste
 * `spruchwahl` verteilt sich der Reihe nach auf die Szenen, ohne Liste zählen eigene Texte je Baustein
 * (`sprueche`). Lücken füllte der Standardspruch des Bausteins oder, war der vergeben, der nächste freie ab `saat`.
 */
function ausAltenSpruechen(d: Record<string, unknown>, szenen: readonly string[], saat: number, liste: readonly string[]): Record<string, Spruchwahl> {
  const alle = alteSprueche();
  const eigene = istObjekt(d.sprueche) ? d.sprueche : {};
  const textZu = (id: string | undefined) => alle.find((s) => s.id === id)?.text;
  const eigener = (effekt: string) => {
    const wert = eigene[effekt];
    return typeof wert === 'string' ? einzeilig(wert) : '';
  };
  const fest = szenen.map((effekt, i) => (liste.length ? textZu(liste[i]) : eigener(effekt)) || '');
  // Feste Sprüche späterer Szenen galten von Anfang an als vergeben, sonst nähme eine Lücke davor sie weg.
  const vergeben = new Set(fest.filter(Boolean));
  const naechsterFreier = () => {
    for (let i = 0; i < alle.length; i++) {
      const { text } = alle[(saat + i) % alle.length];
      if (!vergeben.has(text)) return text;
    }
    return '';
  };
  const spruch: Record<string, Spruchwahl> = {};
  szenen.forEach((effekt, i) => {
    let text = fest[i];
    if (!text) {
      const wunsch = textZu(standardSpruch(STANDARD_ANLASS, effekt));
      text = wunsch && !vergeben.has(wunsch) ? wunsch : naechsterFreier();
      vergeben.add(text);
    }
    const id = alle.find((s) => s.text === text)?.id;
    // Ein eigener Text, der wörtlich in der Liste steht, wird zum Listeneintrag. Zu sehen ist dasselbe.
    const wahl = ordneSpruch(STANDARD_ANLASS, effekt, id ? { id } : text ? { text } : { kein: true });
    if (wahl) spruch[effekt] = wahl;
  });
  return spruch;
}

function istObjekt(wert: unknown): wert is Record<string, unknown> {
  return typeof wert === 'object' && wert !== null && !Array.isArray(wert);
}

/** Was die Darstellung braucht. Anders als in der Einstellung ist `farben.akzent` hier nie leer. */
export type Look = {
  farben: Farben;
  schrift: string;
  /** Spruch und Grußzeile in der Kursiven der Kartenschrift. Nur wahr, wenn die Schrift eine hat. */
  kursiv: boolean;
  schnee: boolean;
  tempo: number;
  unruhe: number;
};

function ableiten(e: Einstellung): Look {
  const hat = (id: string) => e.eigenschaften.includes(id);
  let tempo = 1;
  if (hat('ruhig')) tempo *= 0.6;
  if (hat('gediegen')) tempo *= 0.85;
  if (hat('verspielt')) tempo *= 1.2;
  if (hat('progressiv')) tempo *= 1.15;
  if (hat('reizarm')) tempo *= 0.5;
  let unruhe = 1;
  if (hat('ruhig')) unruhe = 0.4;
  if (hat('verspielt')) unruhe = 1.4;
  if (hat('reizarm')) unruhe = 0;
  return {
    farben: { ...e.farben, akzent: e.farben.akzent || e.farben.schrift },
    schrift: e.schrift,
    kursiv: e.kursiv && hatKursive(e.schrift),
    schnee: e.schnee,
    tempo: Math.max(0.35, Math.min(1.4, tempo)),
    unruhe,
  };
}

export type SzeneMitSpruch = { effekt: string; spruch: string; art: 'standard' | 'liste' | 'eigen' | 'kein' };

/**
 * Die Szenen der Karte mit dem Text ihres Spruchs in der Sprache der Karte. Ohne Spruch ist der Text leer.
 * Fehlt der gewählte Spruch in dieser Sprache oder bei diesem Absender, gilt der Standardspruch des Bausteins. Fehlt auch der, bleibt die
 * Szene ohne Spruch. Eigene Texte bleiben, wie sie getippt sind.
 */
export function szenenMitSpruch(e: Einstellung, sprache: Sprache): SzeneMitSpruch[] {
  const textZu = (id: string) => spruchText(e.anlass, id, sprache, schreiberVon(e.absender));
  return e.szenen.map((effekt): SzeneMitSpruch => {
    const wahl = e.spruch[effekt];
    const standard: SzeneMitSpruch = { effekt, spruch: textZu(standardSpruch(e.anlass, effekt)), art: 'standard' };
    if (!wahl) return standard;
    if ('kein' in wahl) return { effekt, spruch: '', art: 'kein' };
    if ('text' in wahl) return { effekt, spruch: wahl.text, art: 'eigen' };
    const spruch = textZu(wahl.id);
    return spruch ? { effekt, spruch, art: 'liste' } : standard;
  });
}

/**
 * Die Einstellung als JSON für das Feld „Karte“. `sprueche` wiederholt die Sprüche als Text in der Form von vor
 * Runde 3, in der Sprache der Karte: Solange noch eine ältere Fassung der Karte läuft, zeigt sie damit dieselben
 * Sprüche. Gelesen wird dieses Feld nur noch bei Karten ohne `spruch`.
 */
export function alsKartenJson(e: Einstellung, sprache: Sprache): string {
  const sprueche = Object.fromEntries(szenenMitSpruch(e, sprache).filter(({ spruch }) => spruch).map(({ effekt, spruch }) => [effekt, spruch]));
  return JSON.stringify({ ...e, sprueche });
}

export function standVon(e: Empfaenger): Kartenstand {
  return {
    name: e.name, typ: e.typ, sprache: e.sprache ?? STANDARD_SPRACHE, anschreiben: e.anschreiben, gruss: e.gruss, geburtstag: e.geburtstag ?? '',
    einstellung: leseEinstellung(e.karte),
    ...(e.jahr !== undefined && { jahr: e.jahr }),
  };
}

/** Alle Zahlen, die sich aus dem Stoff dieser Karte rechnen lassen. */
export function gerechneteZahlen(stand: Kartenstand): Zahl[] {
  return anlassZu(stand.einstellung.anlass).stoff?.zahlen?.(stand) ?? [];
}

const zahlenVon = (stand: Kartenstand) => zahltexte(stand.einstellung.zahlen, gerechneteZahlen(stand));

/**
 * Die Bausteine, die diese Karte zeigen kann, ohne die eigenen anderer Anlässe. „Zahlen“ und „Freitext“ gibt es erst, wenn
 * etwas darin steht, „Fenster“ nur mit Bild und die Plakate zum Alter nur mit „Alter zeigen“. Gespeichert bleiben sie auch
 * dann, wenn sie hier fehlen: In einer Grundgestaltung gibt jede Person ihr Alter anders frei.
 */
export function bausteineFuer(stand: Kartenstand): readonly (typeof BAUSTEINE)[number][] {
  const mitZahlen = zahlenVon(stand).length > 0;
  const mitAlter = gezeigtesAlter(stand) !== null;
  const freitext = leseFreitext(stand.einstellung.freitext);
  return BAUSTEINE.filter(({ id }) => {
    if (istFremd(stand.einstellung.anlass, id)) return false;
    if (istFreitext(id)) return freitext[id] !== undefined;
    if (id === 'fenster') return stand.einstellung.bild !== null;
    if (ALTERSPLAKATE.includes(id)) return mitAlter;
    return id !== 'zahlen' || mitZahlen;
  });
}

/** Das Bild, das auf der Karte zu sehen ist. `null` auch dann, wenn die Karte eines hat, aber „Fenster“ abgewählt ist. */
export function gezeigtesBild({ bild, szenen }: Pick<Einstellung, 'bild' | 'szenen'>): Kartenbild | null {
  return szenen.includes('fenster') ? bild : null;
}

/** Derselbe Stand ohne Bild, für Umgebungen ohne Bildspeicher. Die Seite „Fenster“ entfällt damit, alles andere bleibt. */
export function ohneBild(stand: Kartenstand): Kartenstand {
  return { ...stand, einstellung: { ...stand.einstellung, bild: null } };
}

/** Welches Jahr die Karte begrüßt: „Neujahr 2027“ das eigene, „Weihnachten 2026“ das danach. `undefined` heißt unbekannt. */
function begruesstesJahr({ jahr, einstellung: { anlass, fuerJahr } }: Kartenstand): number | undefined {
  if (anlassZu(anlass).begruesst) return jahr ?? fuerJahr ?? undefined;
  return jahr === undefined ? undefined : jahr + 1;
}

/** Der eigene Gruß der Karte, sonst der aus ihrem Stoff, sonst der des Anlasses. */
function grusswortFuer(stand: Kartenstand): Grusswort {
  const { anlass, grusswort: eigenes } = stand.einstellung;
  const vorlage = grusswort(anlass, stand.sprache);
  // Nach Weihnachten 2026 kommt 2027, egal wann jemand die Karte öffnet. Ist das Jahr unbekannt, bleibt der Platzhalter
  // stehen, und der Kreis setzt es beim Zeichnen ein.
  const jahr = begruesstesJahr(stand);
  const vomAnlass = jahr === undefined ? vorlage : { ...vorlage, jahr: fuelle(vorlage.jahr, { jahr }) };
  if (eigenes) return { ...vomAnlass, ganz: eigenes, zeilen: eigenes.split(' ') };
  const ganz = anlassZu(anlass).stoff?.gruss?.(stand);
  return ganz ? { ...vomAnlass, ganz, zeilen: inZweiZeilen(ganz) } : vomAnlass;
}

/** Was im Auftakt groß steht. */
const auftaktVon = (stand: Kartenstand) => anlassZu(stand.einstellung.anlass).stoff?.auftakt?.(stand) || stand.name;

/** Was der Karte noch fehlt, bevor sie jemand bekommen darf. Leer heißt: nichts. */
export function fehltNoch({ geburtstag, einstellung: { anlass, ort } }: Pick<Kartenstand, 'geburtstag' | 'einstellung'>): '' | 'der Ort' | 'der Geburtstag' {
  const { braucht } = anlassZu(anlass);
  if (braucht === 'ort' && !ort) return 'der Ort';
  return braucht === 'geburtstag' && !leseGeburtstag(geburtstag) ? 'der Geburtstag' : '';
}

/**
 * Die Szenen, die wirklich auf der Karte stehen. Bestand sie nur aus Plakaten zum Alter und darf sie es nicht mehr zeigen,
 * etwa weil das Geburtsjahr gelöscht ist, gelten die Szenen ohne Angabe. Sonst bliebe sie zwischen Anschreiben und Schluss leer.
 */
function gezeigteSzenen(stand: Kartenstand): SzeneMitSpruch[] {
  const { einstellung, sprache } = stand;
  const zeigbar = new Set<string>(bausteineFuer(stand).map(({ id }) => id));
  const szenen = szenenMitSpruch(einstellung, sprache).filter(({ effekt }) => zeigbar.has(effekt));
  if (szenen.length || !einstellung.szenen.some((id) => ALTERSPLAKATE.includes(id))) return szenen;
  return szenenMitSpruch({ ...einstellung, szenen: [...szenenOhneAngabe(einstellung.anlass)] }, sprache);
}

/** Baut das Objekt für die öffentliche Karte, Feld für Feld, damit nichts Privates mitrutscht. */
export function fuerKarte(stand: Kartenstand): KartenDaten {
  const { sprache, typ } = stand;
  const { anlass, absender } = stand.einstellung;
  const { hinweis } = WOERTERBUCH[sprache];
  const szenen = gezeigteSzenen(stand);
  // Was auf keiner Seite steht, soll auch nicht im Quelltext stehen.
  const zeigt = (id: string) => szenen.some(({ effekt }) => effekt === id);
  const freitext = leseFreitext(stand.einstellung.freitext);
  const bild = gezeigtesBild(stand.einstellung);
  const { fuerJahr } = stand.einstellung;
  const alter = ALTERSPLAKATE.some(zeigt) ? gezeigtesAlter(stand) : null;
  return {
    name: stand.name,
    auftakt: auftaktVon(stand),
    unterzeile: anlassZu(anlass).stoff?.unterzeile?.(stand) ?? '',
    sprache,
    ansprache: anspracheVon(typ),
    anschreiben: stand.anschreiben.trim() || standardAnschreiben(stand.einstellung, typ, sprache),
    absender: absenderIn(absender, sprache),
    gruss: stand.gruss.trim(),
    rueckfrage: rueckfrage(absender, typ, sprache),
    dank: dankOhneAntwort(absender, typ, sprache),
    szenen: szenen.map(({ effekt, spruch }) => ({
      effekt, spruch, hinweis: Object.hasOwn(HINWEISE, effekt) ? hinweis[HINWEISE[effekt]] : '',
    })),
    worte: stand.einstellung.worte,
    grusswort: grusswortFuer(stand),
    ersatzworte: texteZu(anlass, sprache).worte,
    zahlen: zeigt('zahlen') ? zahlenVon(stand) : [],
    freitext: Object.fromEntries(FREITEXT_IDS.filter(zeigt).map((id) => [id, freitext[id]])),
    look: ableiten(stand.einstellung),
    // Ohne Bild fehlt das Feld ganz, damit der Quelltext aller anderen Karten bleibt, wie er war.
    ...(bild && { bild: { punkt: bild.punkt, art: bild.art } }),
    // Ist das Jahr unbekannt, etwa im Musterbogen, gilt das nächste Neujahr.
    ...(MIT_JAHR.some(zeigt) && { jahr: begruesstesJahr(stand) ?? naechstesNeujahr(heuteInBerlin()) }),
    ...(zeigt('monate') && { monate: MONATE[sprache] }),
    ...(alter !== null && fuerJahr !== null && { alter: { alter, jahr: fuerJahr } }),
  };
}

/** Was Messenger und Browser über den Link erfahren: Titel, Beschreibung und die kleine Zeile im Vorschaubild. */
export type Linktexte = { titel: string; beschreibung: string; bildzeile: string };

export function linktexte(stand: Kartenstand): Linktexte {
  const { name, sprache, einstellung: { anlass, absender } } = stand;
  const w = texteZu(anlass, sprache);
  const { gross } = absenderIn(absender, sprache);
  const ort = auftaktVon(stand);
  return {
    titel: fuelle(w.titel, { name, ort }),
    beschreibung: fuelle(absender === STANDARD_ABSENDER ? w.linkBeschreibung.alle : w.linkBeschreibung.andere, { absender: gross }),
    bildzeile: fuelle(w.linkBild, { gruss: grusswortFuer(stand).ganz, ort, absender: gross }),
  };
}

/** Stand der allgemeinen Karte ohne Empfänger. */
export function allgemeineKarte(sprache: Sprache): Kartenstand {
  return { name: WOERTERBUCH[sprache].allgemeinName.person, typ: 'person', sprache, anschreiben: '', gruss: '', geburtstag: '', einstellung: STANDARD };
}

/**
 * Die Fassung zum Weiterleiten: dieselbe Gestaltung ohne alles, was vom Empfänger erzählt oder jemand getippt hat. Beginnt
 * bei den Vorgaben und übernimmt nur, was hier steht. Ein neues Feld bleibt so draußen, bis es jemand erlaubt.
 * `null` heißt: Diese Karte lässt sich nicht weiterleiten. Zum Geburtstag bliebe ohne Name und Tag nichts übrig.
 */
export function neutralerStand(stand: Kartenstand): Kartenstand | null {
  const { typ, sprache, jahr, einstellung: alt } = stand;
  const { anlass, absender, eigenschaften, farben, schrift, kursiv, schnee, ort, fuerJahr } = alt;
  if (anlassZu(anlass).braucht === 'geburtstag' || fehltNoch(stand)) return null;
  const hoehe = ort?.hoehe;
  const zahlen = hoehe === undefined ? [] : alt.zahlen.filter((wahl) => 'id' in wahl && wahl.id === 'hoehe');
  const szenen = alt.szenen.filter((id) => !istFreitext(id) && id !== 'fenster' && (id !== 'zahlen' || zahlen.length > 0));
  return {
    name: WOERTERBUCH[sprache].allgemeinName[anspracheVon(typ)],
    typ, sprache, anschreiben: '', gruss: '', geburtstag: '',
    einstellung: {
      ...standardFuer(anlass),
      absender, eigenschaften, farben, schrift, kursiv, schnee, zahlen,
      // Das begrüßte Jahr verrät nichts. Das eines Geburtstags kommt hier nie an, siehe oben.
      fuerJahr,
      szenen: szenen.length ? szenen : [...szenenOhneAngabe(anlass)],
      spruch: Object.fromEntries(Object.entries(alt.spruch).filter(([id, wahl]) => szenen.includes(id) && !('text' in wahl))),
      // Datum und Koordinaten verrieten Fremden, wann jemand wo war. Auch die Entfernung nach Hause fehlt: Sie träte sonst
      // an die Stelle der Entfernung zum Empfänger.
      ort: ort && { name: ort.name, region: ort.region, land: ort.land, ebene: ort.ebene, ...(hoehe !== undefined && { hoehe }) },
    },
    ...(jahr !== undefined && { jahr }),
  };
}

/**
 * Räumt auf, was am Geburtstag hängt: Ohne Jahr gibt es kein Alter, und ein gewähltes Sternzeichen zählt nur, solange
 * der Tag an seiner Grenze liegt.
 */
export function ordneTag<T extends Pick<Kartenstand, 'geburtstag' | 'einstellung'>>(stand: T): T {
  const { alterZeigen, sternzeichen } = stand.einstellung;
  if (!alterZeigen && !sternzeichen) return stand;
  const tag = leseGeburtstag(stand.geburtstag);
  const moeglich = tag ? moeglicheSternzeichen(tag) : [];
  return {
    ...stand,
    einstellung: {
      ...stand.einstellung,
      alterZeigen: alterZeigen && tag?.jahr !== undefined,
      sternzeichen: moeglich.length > 1 && moeglich.some(({ id }) => id === sternzeichen) ? sternzeichen : '',
    },
  };
}

/** Prüft einen Stand aus dem Browser oder von der KI. Fehlendes und Ungültiges kommt aus `bisher`. */
export function pruefeStand(roh: unknown, bisher: Kartenstand, imEntwurf = false): Kartenstand {
  if (!istObjekt(roh)) return bisher;
  const text = (wert: unknown, sonst: string, laenge: number) =>
    typeof wert === 'string' ? wert.replace(/\r\n?/g, '\n').trim().slice(0, laenge) : sonst;
  const jahr = leseJahr(roh.jahr) ?? bisher.jahr;
  return ordneTag({
    name: text(roh.name, bisher.name, LAENGEN.name).replace(/\s+/g, ' '),
    typ: roh.typ === 'person' || roh.typ === 'familie' || roh.typ === '' ? roh.typ : bisher.typ,
    sprache: SPRACHEN.find(({ id }) => id === roh.sprache)?.id ?? bisher.sprache,
    anschreiben: text(roh.anschreiben, bisher.anschreiben, LAENGEN.anschreiben),
    gruss: text(roh.gruss, bisher.gruss, LAENGEN.gruss),
    geburtstag: typeof roh.geburtstag === 'string' ? ordneGeburtstag(roh.geburtstag) : bisher.geburtstag,
    einstellung: istObjekt(roh.einstellung) ? leseEinstellung(roh.einstellung, imEntwurf) : bisher.einstellung,
    ...(jahr !== undefined && { jahr }),
  });
}

/**
 * JSON für `?entwurf=`. Adressen landen in Serverprotokollen, deshalb ohne Notizen, Instagram-Namen und Wohnort. Von ihm
 * bleibt nur die gerundete Entfernung am Ort, vom Bild nur Ausschnitt und Behandlung.
 */
export function alsEntwurf(stand: Kartenstand): string {
  const { name, typ, sprache, anschreiben, gruss, jahr, einstellung: { wohnort, ...einstellung } } = stand;
  const ort = einstellung.ort && mitWohnort(einstellung.ort, wohnort);
  const bild = einstellung.bild && { id: '', punkt: einstellung.bild.punkt, art: einstellung.bild.art };
  // Das Geburtsjahr nur, wenn die Karte es ohnehin verrät.
  const geburtstag = zeigbarerGeburtstag(stand);
  return JSON.stringify({
    e: { ...einstellung, ort, bild, notiz: '', insta: '' }, gruss, anschreiben, name, typ, sprache, ...(anlassZu(einstellung.anlass).braucht === 'geburtstag' && { geburtstag }),
    ...(jahr !== undefined && { jahr }),
  });
}

export function leseEntwurf(roh: unknown, gespeichert: Kartenstand): Kartenstand {
  // Kaputter Entwurf: Die gespeicherte Karte ist besser als eine Fehlerseite.
  return entpackeEntwurf(roh, gespeichert) ?? gespeichert;
}

/** Karte allein aus einem Entwurf, für die Vorschau im Browser. `null` heißt: nicht lesbar, bisheriges Bild behalten. */
export function kartenDatenAus(entwurf: string): KartenDaten | null {
  const stand = entpackeEntwurf(entwurf, { name: '', typ: '', sprache: STANDARD_SPRACHE, anschreiben: '', gruss: '', geburtstag: '', einstellung: STANDARD });
  return stand && fuerKarte(stand);
}

function entpackeEntwurf(roh: unknown, bisher: Kartenstand): Kartenstand | null {
  if (typeof roh !== 'string') return null;
  try {
    const d: unknown = JSON.parse(roh);
    return istObjekt(d) ? pruefeStand({ ...d, einstellung: d.e }, bisher, true) : null;
  } catch {
    // Was an die Stelle eines kaputten Entwurfs tritt, entscheidet der Aufrufer.
    return null;
  }
}

/**
 * Zufallsvorschlag: Stichworte, Notizen, Instagram-Name, Schneeschalter und die Auswahl der Stile bleiben.
 * Neu gewürfelt werden Stimmung, Farben, Schrift, die Reihenfolge der Szenen und ihre Sprüche. Zur Wahl stehen nur
 * Sprüche, die es in der Sprache der Karte gibt. Freie Seiten wandern mit, behalten aber ihren Spruch.
 */
export function zufallsVorschlag(bisher: Einstellung, sprache: Sprache): Einstellung {
  const w = () => Math.random();
  const mische = <T,>(liste: readonly T[]) => [...liste].sort(() => w() - 0.5);
  // Paare, die sich widersprechen, kommen nicht zusammen vor.
  const stimmungen = [['ruhig'], ['gediegen'], ['festlich'], ['verspielt'], ['progressiv'], ['minimalistisch'], ['ruhig', 'gediegen'], ['verspielt', 'festlich'], ['ruhig', 'minimalistisch'], []];
  const { grund, schrift } = mische(FARBVORLAGEN)[0];
  const szenen = mische(bisher.szenen);
  const sprueche = mische(spruecheIn(bisher.anlass, sprache, schreiberVon(bisher.absender)));
  const neueSchrift = mische(SCHRIFTEN)[0].id;
  return {
    ...bisher,
    eigenschaften: [...stimmungen[Math.floor(w() * stimmungen.length)], ...(bisher.eigenschaften.includes('reizarm') ? ['reizarm'] : [])],
    farben: { grund, schrift, akzent: '' },
    schrift: neueSchrift,
    // Ein alter Schalterstand soll nicht aufleben, wenn der Zufall zur Schrift mit Kursive zurückfindet.
    kursiv: bisher.kursiv && neueSchrift === bisher.schrift,
    szenen,
    // Je Szene ein anderer Spruch aus der Liste. Sprüche abgewählter Stile bleiben stehen.
    spruch: {
      ...bisher.spruch,
      ...(sprueche.length > 0 && Object.fromEntries(szenen.filter((id) => !istFreitext(id)).map((effekt, i) => [effekt, { id: sprueche[i % sprueche.length].id }]))),
    },
  };
}
