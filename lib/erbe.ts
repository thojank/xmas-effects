// Vererbung und Einfrieren: Was eine Karte aus Person und Aussendung bekommt, was an ihr anders ist und ab wann sie
// alles selbst trägt. Hier stehen alle Regeln zu offenen und festen Karten, in der App wie im Umzug.
//
// Rein: kein Netz, keine Uhr, keine Umgebung. Läuft im Browser, auf dem Server und im Umzugsskript, siehe `lib/modell.ts`.

import { anlassZu, szenenOhneAngabe } from './anlass';
import { eigeneTexte, texteDerAbweichung } from './eigentexte';
import { FREITEXT_IDS } from './freitext';
import { ordneGeburtstag } from './geburtstag';
import { BAUSTEINE, alsKartenJson, bausteineFuer, leseEinstellung, ordneTag, type Einstellung, type Kartenstand, type Spruchwahl } from './karte';
import type { Abweichung, Aussendung, FesterStand, Person, Versandkarte } from './modell';
import { mitWohnort, ortInSprache, type Ort } from './ort';
import { ANREDEN, STANDARD_SPRACHE, anspracheVon, sprachName, type Sprache } from './sprache';
import { istVerschickt, type Empfaenger, type Kartenbezug } from './typen';
import { zahlForm } from './zahlform';

/** Der Teil einer Karte, der ihre Gestaltung trägt. */
export type Kartenteil = Pick<Versandkarte, 'sprache' | 'anschreiben' | 'gruss' | 'abweichung'>;

/** Was eine Karte zeigt, ohne die Angaben der Person. */
type Inhalt = Pick<Kartenstand, 'anschreiben' | 'gruss' | 'einstellung'>;

/* ---------- Offene Karten: was sie erben ---------- */

/**
 * Bringt einen Inhalt in die eine Form, in der diese Karte ihn zeigt. Geerbtes, Fertiges und Verglichenes gehen alle hier
 * durch, sonst gälte schon eine andere Schreibweise als Abweichung. Anlass und Jahr gibt immer die Aussendung vor, den
 * Rest die Person.
 */
function alsStand(p: Person, a: Aussendung, sprache: Sprache, { anschreiben, gruss, einstellung }: Inhalt): Kartenstand {
  // Der alte Instagram-Name ist im neuen Modell der Link der Person.
  const e = leseEinstellung({ ...einstellung, anlass: a.anlass, fuerJahr: a.jahr, wohnort: p.wohnort, insta: '' });
  return ordneTag({
    name: p.name, typ: p.typ, sprache, anschreiben, gruss, geburtstag: p.geburtstag,
    einstellung: { ...e, ort: e.ort && mitWohnort(e.ort, e.wohnort) },
    ...(a.jahr > 0 && { jahr: a.jahr }),
  });
}

/** Eigene Texte gelten nur in ihrer Sprache. Auch getippte Zeilen bei den Zahlen sind welche, gerechnete Zahlen nicht. */
function ohneEigeneTexte(e: Einstellung, sprache: Sprache): Einstellung {
  return {
    ...e,
    worte: [], saetze: [], grusswort: '', freitext: {},
    spruch: Object.fromEntries(Object.entries(e.spruch).filter(([, wahl]) => !('text' in wahl))),
    zahlen: e.zahlen.filter((wahl) => !('text' in wahl)),
    ort: e.ort && ortInSprache(e.ort, sprache),
  };
}

const hatSeite = (stand: Kartenstand) => bausteineFuer(stand).some(({ id }) => stand.einstellung.szenen.includes(id));

/** Was diese Karte zeigt, solange nichts an ihr abweicht. */
function geerbterStand(p: Person, a: Aussendung, sprache: Sprache): Kartenstand {
  const stand = alsStand(p, a, sprache, sprache === a.textsprache
    ? { anschreiben: a.anschreiben, gruss: a.gruss, einstellung: a.gestaltung }
    : { anschreiben: '', gruss: '', einstellung: ohneEigeneTexte(a.gestaltung, sprache) });
  if (hatSeite(stand)) return stand;
  // Etwa eine Grundgestaltung nur aus freien Seiten, die in dieser Sprache leer sind.
  return { ...stand, einstellung: { ...stand.einstellung, szenen: [...szenenOhneAngabe(a.anlass)] } };
}

/** Ein Eintrag `null` heißt: der Standardspruch des Bausteins. Der steht nie in der Einstellung. */
const ohneNull = (sprueche: Abweichung['spruch'] = {}): Record<string, Spruchwahl> =>
  Object.fromEntries(Object.entries(sprueche).flatMap(([id, wahl]) => (wahl ? [[id, wahl]] : [])));

function mitAbweichung(geerbt: Kartenstand, k: Kartenteil): Inhalt {
  const { anschreiben, gruss, schrift, spruch = {}, ...teile } = k.abweichung;
  const bleibt = Object.entries(geerbt.einstellung.spruch).filter(([id]) => !Object.hasOwn(spruch, id));
  return {
    // Ein Text im Feld geht vor: Der Adress-Skill schreibt es, ohne die Abweichung zu kennen.
    anschreiben: k.anschreiben || (anschreiben === null ? '' : geerbt.anschreiben),
    gruss: k.gruss || (gruss === null ? '' : geerbt.gruss),
    einstellung: { ...geerbt.einstellung, ...teile, ...schrift, spruch: { ...Object.fromEntries(bleibt), ...ohneNull(spruch) } },
  };
}

function ausFest({ name, typ, sprache, anschreiben, gruss, geburtstag = '', karte, jahr }: FesterStand): Kartenstand {
  return { name, typ, sprache, anschreiben, gruss, geburtstag, einstellung: leseEinstellung(karte), jahr };
}

/**
 * Der ganze Stand einer Karte. Eine feste liest weder Person noch Aussendung. `null` heißt: nicht zeigbar, weil einer
 * offenen Karte die Person oder die Aussendung fehlt oder weil der feste Stand nicht lesbar ist.
 */
export function standAus(p: Person | null, a: Aussendung | null, k: Versandkarte): Kartenstand | null {
  if (k.festUnlesbar) return null;
  if (k.fest) return ausFest(k.fest);
  if (!p || !a) return null;
  const sprache = k.sprache || p.sprache;
  return alsStand(p, a, sprache, mitAbweichung(geerbterStand(p, a, sprache), k));
}

/* ---------- Abweichung ---------- */

/** Teile, die eins zu eins aus der Einstellung kommen. Anders laufen Texte, Schrift, Ort und Sprüche. */
const EINFACHE_TEILE = [
  'absender', 'eigenschaften', 'farben', 'schnee', 'szenen', 'bild', 'zahlen', 'alterZeigen', 'sternzeichen', 'saat',
  'worte', 'saetze', 'grusswort', 'freitext', 'notiz',
] as const satisfies readonly (keyof Abweichung & keyof Einstellung)[];

// Beide Seiten kommen aus `alsStand`, die Schlüssel stehen also immer in derselben Reihenfolge.
const anders = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);

/** Die Entfernung zum Empfänger rechnet jede Karte neu. */
function ohneEntfernung(ort: Ort | null): Ort | null {
  if (!ort) return null;
  const { zumEmpfaenger: _gerechnet, ...rest } = ort;
  return rest;
}

/** Was vom Ort zu vergleichen ist. Die Kennung ist nicht zu sehen: Fehlt sie auf einer Seite, ist es trotzdem derselbe. */
function sichtbarerOrt(ort: Ort | null): Ort | null {
  if (!ort) return null;
  const { zumEmpfaenger: _gerechnet, landkennung: _unsichtbar, ...rest } = ort;
  return rest;
}

function spruchAbweichung(eigen: Einstellung['spruch'], geerbt: Einstellung['spruch']): Abweichung['spruch'] {
  const anderer = BAUSTEINE.filter(({ id }) => anders(eigen[id], geerbt[id])).map(({ id }) => [id, eigen[id] ?? null]);
  return anderer.length ? Object.fromEntries(anderer) : undefined;
}

/** Ein eigener Text gehört ins Feld. `null` in der Abweichung braucht es nur, wo sonst der geerbte stünde. */
function textAbweichung(eigen: string, geerbt: string): { feld: string; leer: boolean } {
  // Der Browser kennt nur `\n`, in Baserow Getipptes kann `\r\n` tragen.
  const [soll, sonst] = [eigen, geerbt].map((text) => text.replace(/\r\n?/g, '\n').trim());
  return soll === sonst ? { feld: '', leer: false } : { feld: soll, leer: !soll };
}

/**
 * Was von einem Stand an der Karte bleiben muss, damit `standAus()` ihn wieder ergibt. Verglichen wird mit dem, was genau
 * diese Karte in dieser Sprache erbt, nicht mit der Grundgestaltung: Sonst gälte „Spain“ statt „Spanien“ als Abweichung.
 * Name, Ansprache, Geburtstag, Wohnort, Anlass und Jahr aus `stand` zählen nicht, die gehören Person und Aussendung.
 */
export function abweichungAus(p: Person, a: Aussendung, sprache: Sprache, stand: Kartenstand): Kartenteil {
  const geerbt = geerbterStand(p, a, sprache);
  const { einstellung: neu } = alsStand(p, a, sprache, stand);
  const alt = geerbt.einstellung;
  const anschreiben = textAbweichung(stand.anschreiben, geerbt.anschreiben);
  const gruss = textAbweichung(stand.gruss, geerbt.gruss);
  const spruch = spruchAbweichung(neu.spruch, alt.spruch);
  // Welcher Wert zu welchem Teil gehört, sichert die Liste. `fromEntries` verliert den Typ.
  const einfache = Object.fromEntries(EINFACHE_TEILE.filter((teil) => anders(neu[teil], alt[teil])).map((teil) => [teil, neu[teil]])) as Abweichung;
  return {
    // Die Standardsprache der Person ist keine eigene Wahl.
    sprache: sprache === p.sprache ? '' : sprache,
    anschreiben: anschreiben.feld,
    gruss: gruss.feld,
    abweichung: {
      ...(anschreiben.leer && { anschreiben: null }),
      ...(gruss.leer && { gruss: null }),
      ...einfache,
      ...((neu.schrift !== alt.schrift || neu.kursiv !== alt.kursiv) && { schrift: { schrift: neu.schrift, kursiv: neu.kursiv } }),
      ...(anders(sichtbarerOrt(neu.ort), sichtbarerOrt(alt.ort)) && { ort: ohneEntfernung(neu.ort) }),
      ...(spruch && { spruch }),
    },
  };
}

/** Die Teile in der Reihenfolge, in der sie genannt werden. Sprüche stehen einzeln dahinter, als `spruch:<Baustein>`. */
const TEILE = [
  { id: 'anschreiben', name: 'Anschreiben' },
  { id: 'gruss', name: 'Gruß am Schluss' },
  { id: 'absender', name: 'Absender' },
  { id: 'eigenschaften', name: 'Eigenschaften' },
  { id: 'farben', name: 'Farben' },
  { id: 'schrift', name: 'Schrift' },
  { id: 'schnee', name: 'Schnee' },
  { id: 'szenen', name: 'Szenen und Reihenfolge' },
  { id: 'bild', name: 'Foto' },
  { id: 'zahlen', name: 'Zahlen' },
  { id: 'ort', name: 'Ort' },
  { id: 'alterZeigen', name: 'Alter zeigen' },
  { id: 'sternzeichen', name: 'Sternzeichen' },
  { id: 'saat', name: 'Zufallszahl' },
  { id: 'grusswort', name: 'Gruß auf den Plakaten' },
  { id: 'worte', name: 'Stichworte' },
  { id: 'saetze', name: 'Eigene Sätze' },
  { id: 'freitext', name: 'Freie Seiten' },
  { id: 'notiz', name: 'Notizen für die KI' },
] as const satisfies readonly { id: Exclude<keyof Abweichung, 'spruch'>; name: string }[];

/** Dieselben Wörter wie in `eigeneTexte()`. */
const SPRUCHTEILE = BAUSTEINE.map(({ id, name }) => {
  const seite = FREITEXT_IDS.findIndex((frei) => frei === id) + 1;
  return { id: `spruch:${id}`, baustein: id, name: `Spruch der Szene „${seite ? `Freie Seite ${seite}` : name}“` };
});

/** Wie ein Teil auf der Versandseite heißt, etwa zu einer ID aus `Kartenbezug.abweichend`. Leer bei unbekannter ID. */
export function teilname(id: string): string {
  return [...TEILE, ...SPRUCHTEILE].find((teil) => teil.id === id)?.name ?? '';
}

/** Was an der Karte anders ist. Bei einer festen ist es das, was wieder gilt, sobald sie offen ist. */
export function abweichendeTeile(k: Versandkarte): readonly { id: string; name: string }[] {
  const { abweichung } = k;
  const weichtAb = (id: keyof Abweichung) => abweichung[id] !== undefined || (id === 'anschreiben' && k.anschreiben !== '') || (id === 'gruss' && k.gruss !== '');
  return [
    ...TEILE.filter(({ id }) => weichtAb(id)),
    ...SPRUCHTEILE.filter(({ baustein }) => abweichung.spruch?.[baustein] !== undefined),
  ].map(({ id, name }) => ({ id, name }));
}

/** Foto und Seite „Fenster“ gehören zusammen: Allein zurückgesetzt bliebe ein Foto ohne Seite oder eine Seite ohne Foto. */
function fotoHaengtAnSzenen({ bild, szenen }: Abweichung, geerbt?: Kartenstand): boolean {
  if (bild === undefined || szenen === undefined) return false;
  return !geerbt || szenen.includes('fenster') !== geerbt.einstellung.szenen.includes('fenster');
}

/**
 * Nimmt Teile aus der Abweichung, die Karte folgt dort wieder der Grundgestaltung. `teile` sind IDs aus
 * `abweichendeTeile()`. Die Sprache bleibt auch bei „alle“: Sie richtet sich nach der Person, nicht nach der Aussendung.
 *
 * Ob sich die Seite „Fenster“ unterscheidet, zeigt erst der geerbte Stand, also `standAus()` der ganz zurückgesetzten
 * Karte. Ohne ihn gehen Foto und Szenen vorsichtshalber immer zusammen zurück.
 */
export function setzeZurueck(k: Versandkarte, teile: readonly string[] | 'alle', geerbt?: Kartenstand): Kartenteil {
  if (teile === 'alle') return { sprache: k.sprache, anschreiben: '', gruss: '', abweichung: {} };
  const weg = new Set(teile);
  if ((weg.has('bild') || weg.has('szenen')) && fotoHaengtAnSzenen(k.abweichung, geerbt)) weg.add('bild').add('szenen');
  const { spruch = {}, ...andere } = k.abweichung;
  const sprueche = Object.entries(spruch).filter(([id]) => !weg.has(`spruch:${id}`));
  return {
    sprache: k.sprache,
    anschreiben: weg.has('anschreiben') ? '' : k.anschreiben,
    gruss: weg.has('gruss') ? '' : k.gruss,
    abweichung: {
      ...Object.fromEntries(Object.entries(andere).filter(([teil]) => !weg.has(teil))),
      ...(sprueche.length > 0 && { spruch: Object.fromEntries(sprueche) }),
    },
  };
}

/* ---------- Feste Karten ---------- */

/** Ob eine Karte alles selbst tragen muss: verschickt, geöffnet, bedankt oder beantwortet. „Link kopiert“ zählt nicht. */
export function mussFest(k: Pick<Versandkarte, 'status' | 'angeschrieben' | 'geoeffnet' | 'aufrufe' | 'danke' | 'antwort'>): boolean {
  // `istVerschickt` verlangt einen ganzen `Empfaenger`, liest aber nur `angeschrieben` und `status`.
  return istVerschickt(k as Empfaenger) || k.aufrufe > 0 || Boolean(k.geoeffnet || k.danke || k.antwort);
}

/**
 * Der feste Stand einer Karte, wie sie jetzt aussieht. Ist sie schon fest, bleibt es bei dem, was sie trägt. Wirft, wenn
 * dabei eine Karte entstünde, die niemand mehr richtig lesen kann. Die Meldung nennt nur Nummern.
 */
export function friere(p: Person, a: Aussendung, k: Versandkarte): FesterStand {
  if (k.fest) return k.fest;
  const stand = standAus(p, a, k);
  if (!stand) throw new Error(`Der feste Stand der Karte ${k.id} ist nicht lesbar und wird nicht überschrieben.`);
  if (stand.jahr === undefined) throw new Error(`Der Aussendung ${a.id} fehlt das Jahr. Karte ${k.id} lässt sich so nicht festhalten.`);
  const { name, typ, sprache, anschreiben, gruss, geburtstag, jahr, einstellung } = stand;
  return {
    fassung: 1, jahr, name, typ, sprache, anschreiben, gruss,
    ...(anlassZu(a.anlass).braucht === 'geburtstag' && { geburtstag }),
    // Der Wohnort bleibt bei der Person. Die Entfernung dorthin steht schon gerechnet am Ort.
    karte: alsKartenJson({ ...einstellung, wohnort: null }, sprache),
  };
}

/** Eine Angabe, die auf der festen Karte anders steht als bei der Person. Beide Werte sind fertig zum Anzeigen. */
export type Unterschied = { id: string; name: string; karte: string; person: string };

/** `null` heißt: Es gibt einen Wohnort, aber keine Angabe. Ohne Wohnort bleibt der Text leer. */
const entfernungstext = (km: number | null | undefined) => (km === undefined ? '' : km === null ? 'ohne Angabe' : `${zahlForm(km, STANDARD_SPRACHE)} km`);

/**
 * Worin die Person inzwischen von ihrer festen Karte abweicht. Geburtstag nur bei Geburtstagskarten, Entfernung nur bei
 * Karten mit Ort. Eine eigene Sprache der Karte kennt der feste Stand nicht, sie erscheint hier als Unterschied.
 */
export function unterschiede(p: Person, fest: FesterStand): readonly Unterschied[] {
  const { ort } = leseEinstellung(fest.karte);
  const angaben: Unterschied[] = [
    { id: 'name', name: 'Name', karte: fest.name, person: p.name },
    // „Familie“ und „nicht gewählt“ sprechen gleich an, das ist kein Unterschied.
    { id: 'typ', name: 'Ansprache', karte: ANREDEN.de[anspracheVon(fest.typ)], person: ANREDEN.de[anspracheVon(p.typ)] },
    { id: 'sprache', name: 'Sprache', karte: sprachName(fest.sprache), person: sprachName(p.sprache) },
    ...(fest.geburtstag === undefined ? [] : [
      { id: 'geburtstag', name: 'Geburtstag', karte: ordneGeburtstag(fest.geburtstag), person: ordneGeburtstag(p.geburtstag) },
    ]),
    // Ohne Koordinaten gibt es keine Entfernung, egal wo jemand wohnt.
    ...(ort?.breite === undefined ? [] : [
      { id: 'entfernung', name: 'Entfernung', karte: entfernungstext(ort.zumEmpfaenger), person: entfernungstext(mitWohnort(ort, p.wohnort).zumEmpfaenger) },
    ]),
  ];
  return angaben.filter(({ karte, person }) => karte !== person);
}

/* ---------- Brücke zur heutigen Form ---------- */

/** Bei offenen Karten zählen nur Texte aus der Abweichung. Geerbte rechnet `standAus()` nach einem Sprachwechsel neu. */
const zaehleEigeneTexte = (k: Versandkarte, stand: Kartenstand): number => (k.fest ? eigeneTexte(stand) : texteDerAbweichung(stand, k)).length;

function hinweisZu(p: Person | null, a: Aussendung | null, k: Versandkarte): Kartenbezug['hinweis'] {
  if (k.festUnlesbar) return 'fest-unlesbar';
  if (!p) return 'ohne-person';
  return a ? '' : 'ohne-aussendung';
}

/** Das Feld `Karte` in der heutigen Form. Bei einer festen Karte der ungelesene Text, siehe `FesterStand`. */
function kartentext(a: Aussendung | null, k: Versandkarte, stand: Kartenstand | null): string {
  if (k.fest) return k.fest.karte;
  if (stand) return alsKartenJson(stand.einstellung, stand.sprache);
  // Nicht zeigbar. Der Anlass allein reicht, damit die Übersicht die Karte richtig einordnet.
  return a ? JSON.stringify({ anlass: a.anlass }) : '';
}

/**
 * Die Karte in der heutigen Form, damit Kartenseite, Linkvorschau, Miniatur und Übersicht ihren Weg über `standVon()`
 * behalten. `id` ist die Nummer der Karte.
 *
 * Liefert auch für nicht zeigbare Karten etwas, weil die Übersicht sie nennt. Ob eine Karte öffentlich sein darf, sagt
 * deshalb nur `standAus()`: Bei `null` stünde hier eine Karte mit den Vorgaben.
 */
export function alsEmpfaenger(p: Person | null, a: Aussendung | null, k: Versandkarte): Empfaenger {
  const stand = standAus(p, a, k);
  const jahr = stand?.jahr;
  return {
    id: k.id,
    name: stand?.name ?? p?.name ?? '',
    typ: stand?.typ ?? p?.typ ?? '',
    telefon: p?.telefon ?? '',
    link: p?.link ?? '',
    kuerzel: k.kuerzel,
    kuerzelAlt: k.kuerzelAlt,
    sprache: stand?.sprache ?? (k.sprache || (p?.sprache ?? STANDARD_SPRACHE)),
    geburtstag: stand?.geburtstag ?? p?.geburtstag ?? '',
    // Frühere Geburtstagskarten ergeben sich aus Person, Anlass und Jahr.
    vorgaenger: '',
    anschreiben: stand?.anschreiben ?? k.anschreiben,
    gruss: stand?.gruss ?? k.gruss,
    status: k.status,
    angeschrieben: k.angeschrieben,
    geoeffnet: k.geoeffnet,
    aufrufe: k.aufrufe,
    danke: k.danke,
    antwort: k.antwort,
    notiz: p?.notiz ?? '',
    karte: kartentext(a, k, stand),
    ...(jahr !== undefined && { jahr }),
    bezug: {
      personId: k.personId,
      aussendungId: k.aussendungId,
      aussendung: a?.titel ?? '',
      jahr: a?.jahr || (jahr ?? 0),
      // Auch ein unlesbarer Stand ist keine offene Karte.
      fest: k.fest !== null || k.festUnlesbar,
      archiviert: Boolean(p?.archiviert),
      abweichend: abweichendeTeile(k).map(({ id }) => id),
      eigeneTexte: stand ? zaehleEigeneTexte(k, stand) : 0,
      hinweis: hinweisZu(p, a, k),
    },
  };
}
