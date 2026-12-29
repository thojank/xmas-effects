// Stand des Musterbogens und seine Adresse. Läuft auf dem Server (erstes Bild) und im Browser (Nachführen).

import { STANDARD_ABSENDER, leseAbsender, type AbsenderId } from '@/lib/absender';
import { ANLAESSE, STANDARD_ANLASS, anlassZu, leseAnlass, type Anlass } from '@/lib/anlass';
import type { Kartenbild } from '@/lib/bild';
import { FARBVORLAGEN, leseHex, type Farben } from '@/lib/farben';
import { FREITEXT_IDS, leseFreitext, leseZeilen, type Freitext } from '@/lib/freitext';
import { BAUSTEINE, LAENGEN, STANDARD, bausteineFuer, leseWorte, standardFuer, type Einstellung, type Kartenstand } from '@/lib/karte';
import { leseGeburtstag, schreibeGeburtstag } from '@/lib/geburtstag';
import { leseOrt, type Ort } from '@/lib/ort';
import { schriftZu } from '@/lib/schriften';
import { leseGrusswort, leseSaetze, leseZahlen } from '@/lib/stoff';
import { STANDARD_SPRACHE, leseSprache, type Sprache } from '@/lib/sprache';
import { standardAnschreiben } from '@/lib/text';

/** Fester Zeitpunkt für alle Kacheln, `ruhe` für das Standbild je Effekt, `null` für die laufende Schleife. */
export type Zeitwahl = number | 'ruhe' | null;

export type Stand = {
  /** Wie getippt. Leer ist erlaubt, siehe `gezeigterName`. */
  name: string;
  schrift: string;
  /** Auch ein Anlass, den nur der Musterbogen kennt. */
  anlass: Anlass;
  /** Sprache von Gruß, Sprüchen, Stichworten und Bedienung in den Kacheln. */
  sprache: Sprache;
  absender: AbsenderId;
  /** Die freien Seiten, wie getippt. */
  freitext: Freitext;
  /** Auswahl aus der Vorschlagsliste, nur bei Anlässen mit Stoff. */
  stoff: Pick<Einstellung, 'grusswort' | 'worte' | 'saetze' | 'zahlen'>;
  /** Nur bei Anlässen mit Ort. Ohne Angabe steht dort ein Beispiel. */
  ort: Ort | null;
  /** Nur bei Geburtstagskarten. Ohne Angabe steht dort ein Beispiel. */
  tag: Mustertag | null;
  /** Das begrüßte Jahr, nur bei Anlässen, die eines begrüßen. Ohne Angabe gilt das nächste Neujahr. */
  jahr: number | null;
  /** `akzent` darf leer sein. */
  farben: Farben;
  t: Zeitwahl;
  /** Station der Großansicht. */
  gross: string | null;
  /** Textlänge in der Kachel „Anschreiben“. */
  brief: Brieflaenge;
  /** Logische Größe der Karte in den Kacheln. */
  format: Format;
};

/** Der Geburtstag des Bogens, in den Feldern einer Karte. */
export type Mustertag = Pick<Kartenstand, 'geburtstag'> & Pick<Einstellung, 'fuerJahr' | 'alterZeigen'>;

/** Größe einer Karte in px. */
export type Format = { b: number; h: number };

/**
 * Die Größen zur Wahl. Die erste ist die Vorgabe, wie in der Vorschau von „Karte gestalten“. Die übrigen sind die
 * der Abnahme: iPhone 14 in Safari mit Leisten, im Browser von WhatsApp, ohne Leisten, dazu ein kleines Android.
 */
export const FORMATE: readonly (Format & { name: string })[] = [
  { b: 390, h: 780, name: '390 × 780' },
  { b: 390, h: 664, name: '390 × 664' },
  { b: 390, h: 750, name: '390 × 750' },
  { b: 390, h: 844, name: '390 × 844' },
  { b: 360, h: 640, name: '360 × 640' },
];
export const formatName = ({ b, h }: Format) => `${b}x${h}`;
const leseFormat = (wert: string | undefined): Format => FORMATE.find((format) => formatName(format) === wert) ?? FORMATE[0];

/**
 * Drei Längen für die Kachel „Anschreiben“: der Standardtext, ein üblicher eigener Text und die volle Länge.
 * Es sind Prüftexte für das Einpassen und bleiben deutsch, auch wenn der Bogen eine andere Sprache zeigt. Sie gelten
 * für Weihnachten. Bei einem anderen Anlass zeigt die Kachel dessen Standardtext.
 */
export const BRIEFTEXTE = {
  kurz: { name: 'kurz', text: standardAnschreiben(STANDARD, 'familie', STANDARD_SPRACHE) },
  mittel: {
    name: 'mittel',
    text: 'Ihr Lieben, was für ein Jahr! Danke für die Abende am Küchentisch, für euren Übermut und für jedes Stück Kuchen. '
      + 'Wir wünschen euch frohe Weihnachten und ruhige Tage zwischen den Jahren. Auf ein Wiedersehen im Januar!',
  },
  lang: {
    name: 'lang',
    text: 'Ihr Lieben, was für ein Jahr! Danke für die Abende am Küchentisch, für euren Übermut und für jedes Stück Kuchen '
      + 'über den Gartenzaun.\nWir denken gern an den Sommer zurück: an das Straßenfest und an den '
      + 'Abend, an dem niemand nach Hause wollte.\nFrohe Weihnachten, ruhige Tage zwischen den '
      + 'Jahren und einen guten Start ins neue Jahr. Auf ein Wiedersehen im Januar, wir freuen uns schon darauf!',
  },
} as const;
export type Brieflaenge = keyof typeof BRIEFTEXTE;
const leseBrief = (wert: string | undefined): Brieflaenge => (wert !== undefined && Object.hasOwn(BRIEFTEXTE, wert) ? (wert as Brieflaenge) : 'kurz');

type Station = { id: string; name: string };
const umrahmt = (bausteine: readonly Station[]): Station[] => [
  { id: 'auftakt', name: 'Auftakt' }, ...bausteine.map(({ id, name }) => ({ id, name })), { id: 'schluss', name: 'Schluss' },
];
/** Alle Kacheln, die diese Karte zeigen kann, in der Reihenfolge des Bogens. */
export const stationenFuer = (karte: Kartenstand) => umrahmt(bausteineFuer(karte));

export const SCHNELLWAHL = ['Mara', 'Familie Müller', 'Annemarie Schönefeld'] as const;
const ANFANGSNAME = 'Familie Müller';
const LEERNAME = 'Mara';
const [NACHT] = FARBVORLAGEN;
/** Spätester Zeitpunkt. Schwerkraft rechnet von 0 an vor, ein beliebig großer Wert hielte den Browser an. */
const T_HOECHSTENS = 90;

export function gezeigterName(name: string): string {
  return name.normalize('NFC').trim() || LEERNAME;
}

/** In der Adresse stehen Farben ohne Raute, weil sie dort sonst `%23` hieße. Mit Raute gilt auch. */
function leseFarbe(wert: string | undefined): string | null {
  return wert === undefined ? null : leseHex(wert.startsWith('#') ? wert : `#${wert}`);
}

/** Mehrere Texte in einer Angabe. Eine Zahl beginnt mit `=`, wenn sie getippt ist, sonst ist es die ID einer gerechneten. */
const TRENNER = '|';
const teile = (wert: string | undefined) => (wert ? wert.split(TRENNER) : []);

function leseStoff(wert: (schluessel: string) => string | undefined): Stand['stoff'] {
  return {
    grusswort: leseGrusswort(wert('gruss')),
    worte: leseWorte(teile(wert('worte'))),
    saetze: leseSaetze(teile(wert('saetze')), LAENGEN.spruch),
    zahlen: leseZahlen(teile(wert('zahlen')).map((zahl) => (zahl.startsWith('=') ? { text: zahl.slice(1) } : { id: zahl }))),
  };
}

const MUSTERORT: Ort = { name: 'Nerja', region: 'Andalusien', land: 'Spanien', ebene: 'ort', breite: 36.75, laenge: -3.87, hoehe: 21, datum: '2026-01-11', entfernung: 1850 };

/** `lage=36.75|-3.87`, der Rest heißt wie die Felder in `lib/ort.ts`. */
function leseMusterort(wert: (schluessel: string) => string | undefined): Ort {
  const zahl = (roh: string | undefined) => (roh ? Number(roh) : undefined);
  const [breite, laenge] = teile(wert('lage')).map(zahl);
  return leseOrt({
    name: wert('ort'), region: wert('region'), land: wert('land'), ebene: wert('ebene'), datum: wert('datum'),
    breite, laenge, hoehe: zahl(wert('hoehe')), entfernung: zahl(wert('entfernung')),
  }) ?? MUSTERORT;
}

/** Der Ort beim Wechsel des Anlasses: der bisherige, sonst das Beispiel. */
export const ortFuer = (anlass: Anlass, bisher: Ort | null): Ort | null => (anlassZu(anlass).braucht === 'ort' ? bisher ?? MUSTERORT : null);

function leseJahreszahl(wert: string | undefined): number | null {
  const jahr = Number(wert);
  return Number.isInteger(jahr) && jahr >= 1900 && jahr <= 2200 ? jahr : null;
}

/** Das begrüßte Jahr beim Wechsel des Anlasses. */
export const jahrFuer = (anlass: Anlass, bisher: number | null): number | null => (anlassZu(anlass).begruesst ? bisher : null);

const MUSTERTAG: Mustertag = { geburtstag: '28.12.1970', fuerJahr: 2026, alterZeigen: false };

/** `geburtstag=28.12.1970&fuerjahr=2026&alter=1` */
function leseMustertag(wert: (schluessel: string) => string | undefined): Mustertag {
  const tag = leseGeburtstag(wert('geburtstag'));
  return {
    geburtstag: tag ? schreibeGeburtstag(tag) : MUSTERTAG.geburtstag,
    fuerJahr: leseJahreszahl(wert('fuerjahr')) ?? MUSTERTAG.fuerJahr,
    alterZeigen: wert('alter') === '1',
  };
}

/** Der Geburtstag beim Wechsel des Anlasses: der bisherige, sonst das Beispiel. */
export const tagFuer = (anlass: Anlass, bisher: Mustertag | null): Mustertag | null => (anlassZu(anlass).braucht === 'geburtstag' ? bisher ?? MUSTERTAG : null);

/** Ein Testbild aus dem Labor mit Ausschnitt und Behandlung. */
export type Musterbild = Pick<Kartenbild, 'punkt' | 'art'> & { adresse: string };

const LANDSCHAFT: Musterbild = { adresse: '/labor/fenster/landschaft.jpg', punkt: { x: 0.52, y: 0.5 }, art: 'raster' };

/** Das Bild für „Fenster“. Weihnachten, Geburtstag und Urlaub haben je eine andere Behandlung, so zeigen ihre Bögen alle. */
export const MUSTERBILDER: Readonly<Record<Anlass, Musterbild>> = {
  weihnachten: LANDSCHAFT,
  neujahr: LANDSCHAFT,
  geburtstag: { adresse: '/labor/fenster/stillleben.jpg', punkt: { x: 0.5, y: 0.5 }, art: 'duoton' },
  urlaub: { adresse: '/labor/fenster/bauwerk.jpg', punkt: { x: 0.5, y: 0.35 }, art: 'schwelle' },
  probe: LANDSCHAFT,
};

function leseZeit(wert: string | undefined): Zeitwahl {
  if (wert === 'ruhe') return wert;
  if (!wert || !/^\d+(\.\d+)?$/.test(wert)) return null;
  const t = Number(wert);
  return t <= T_HOECHSTENS ? t : null;
}

/** Ergibt immer einen gültigen Stand. Ungültiges fällt je Angabe auf die Vorgabe zurück. */
export function leseStand(roh: Record<string, string | string[] | undefined>): Stand {
  const wert = (schluessel: string) => {
    const w = roh[schluessel];
    return Array.isArray(w) ? w[0] : w;
  };
  const anlass = leseAnlass(wert('anlass'), ANLAESSE);
  const stand: Stand = {
    name: (wert('name') ?? ANFANGSNAME).replace(/\s+/g, ' ').slice(0, LAENGEN.name),
    schrift: schriftZu(wert('schrift')).id,
    anlass,
    ort: anlassZu(anlass).braucht === 'ort' ? leseMusterort(wert) : null,
    tag: anlassZu(anlass).braucht === 'geburtstag' ? leseMustertag(wert) : null,
    jahr: jahrFuer(anlass, leseJahreszahl(wert('jahr'))),
    sprache: leseSprache(wert('sprache')),
    absender: leseAbsender(wert('absender')),
    freitext: leseFreitext(Object.fromEntries(FREITEXT_IDS.map((id) => [id, teile(wert(id))]))),
    stoff: leseStoff(wert),
    farben: {
      grund: leseFarbe(wert('grund')) ?? NACHT.grund,
      schrift: leseFarbe(wert('farbe')) ?? NACHT.schrift,
      akzent: leseFarbe(wert('akzent')) ?? '',
    },
    t: leseZeit(wert('t')),
    gross: null,
    brief: leseBrief(wert('brief')),
    format: leseFormat(wert('format')),
  };
  // Nur eine Station dieses Bogens. Bei einer fremden gälten sonst alle Kacheln als verdeckt, ohne dass etwas aufgeht.
  return { ...stand, gross: stationenFuer(musterkarte(stand)).find(({ id }) => id === wert('gross'))?.id ?? null };
}

/** Gegenstück zu `leseStand`, mit führendem Fragezeichen. */
export function alsAdresse({ name, schrift, anlass, sprache, absender, freitext, stoff, ort, tag, jahr, farben, t, gross, brief, format }: Stand): string {
  const angaben = new URLSearchParams({ name, schrift, grund: farben.grund.slice(1), farbe: farben.schrift.slice(1) });
  if (farben.akzent) angaben.set('akzent', farben.akzent.slice(1));
  if (anlass !== STANDARD_ANLASS) angaben.set('anlass', anlass);
  if (sprache !== STANDARD_SPRACHE) angaben.set('sprache', sprache);
  if (absender !== STANDARD_ABSENDER) angaben.set('absender', absender);
  for (const id of FREITEXT_IDS) {
    const zeilen = leseZeilen(freitext[id]);
    if (zeilen.length) angaben.set(id, zeilen.join(TRENNER));
  }
  const zahlen = stoff.zahlen.map((wahl) => ('id' in wahl ? wahl.id : `=${wahl.text}`));
  if (stoff.grusswort) angaben.set('gruss', stoff.grusswort);
  if (stoff.worte.length) angaben.set('worte', stoff.worte.join(TRENNER));
  if (stoff.saetze.length) angaben.set('saetze', stoff.saetze.join(TRENNER));
  if (zahlen.length) angaben.set('zahlen', zahlen.join(TRENNER));
  if (ort) {
    angaben.set('ort', ort.name);
    if (ort.region) angaben.set('region', ort.region);
    if (ort.land) angaben.set('land', ort.land);
    if (ort.ebene === 'region') angaben.set('ebene', ort.ebene);
    if (ort.breite !== undefined) angaben.set('lage', [ort.breite, ort.laenge].join(TRENNER));
    if (ort.hoehe !== undefined) angaben.set('hoehe', String(ort.hoehe));
    if (ort.datum) angaben.set('datum', ort.datum);
    if (ort.entfernung !== undefined) angaben.set('entfernung', String(ort.entfernung));
  }
  if (tag) {
    angaben.set('geburtstag', tag.geburtstag);
    angaben.set('fuerjahr', String(tag.fuerJahr));
    if (tag.alterZeigen) angaben.set('alter', '1');
  }
  if (jahr !== null) angaben.set('jahr', String(jahr));
  if (t !== null) angaben.set('t', String(t));
  if (gross) angaben.set('gross', gross);
  if (brief !== 'kurz') angaben.set('brief', brief);
  if (formatName(format) !== formatName(FORMATE[0])) angaben.set('format', formatName(format));
  return `?${angaben}`;
}

/**
 * Der Stand einer Karte, die alle Bausteine zeigt, auch alle drei Umspringer. Danach derselbe Weg wie bei einer echten
 * Karte: `fuerKarte` lässt weg, was zu einem anderen Anlass gehört.
 */
export function musterkarte({ name, anlass, sprache, absender, freitext, stoff, ort, tag, jahr, farben, schrift }: Pick<Stand, 'name' | 'anlass' | 'sprache' | 'absender' | 'freitext' | 'stoff' | 'ort' | 'tag' | 'jahr' | 'farben' | 'schrift'>): Kartenstand {
  const [satz] = stoff.saetze;
  const { punkt, art } = MUSTERBILDER[anlass];
  return {
    name: gezeigterName(name), typ: '', sprache, anschreiben: '', gruss: '', geburtstag: tag?.geburtstag ?? '',
    einstellung: {
      ...standardFuer(anlass), absender, freitext, ort, farben, schrift, szenen: BAUSTEINE.map(({ id }) => id),
      // Ohne ID: Das Testbild kommt nicht aus dem Vorrat.
      bild: { id: '', punkt, art },
      ...(tag && { fuerJahr: tag.fuerJahr, alterZeigen: tag.alterZeigen }),
      ...(anlassZu(anlass).stoff && stoff),
      // Der erste gewählte Satz steht zur Ansicht unter dem ersten Plakat.
      ...(anlassZu(anlass).stoff && satz && { spruch: { [BAUSTEINE[0].id]: { text: satz } } }),
    },
    ...(jahr !== null && { jahr }),
  };
}
