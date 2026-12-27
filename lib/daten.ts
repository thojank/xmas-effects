import 'server-only';
import { cache } from 'react';
import { beispielBestand } from '@/daten/beispielbestand';
import { aussendungsablage, type Aussendungsablage } from './ablage/aussendungen';
import { kartenablage, type Kartenablage } from './ablage/karten';
import { personenablage, type Personenablage } from './ablage/personen';
import { Ablagefehler, baserowTabelle, feldhinweis, speicherTabelle, type Feldhinweis, type Tabellenname, type Tabellenzugriff } from './ablage/tabelle';
import { anlassZu } from './anlass';
import { leseAntwort } from './antwort';
import * as alt from './baserow';
import type { Tabelle } from './baserow';
import { eigeneTexte } from './eigentexte';
import { abweichungAus, alsEmpfaenger, friere, mussFest, setzeZurueck, standAus } from './erbe';
import { geburtstagsfehler, leseGeburtstag } from './geburtstag';
import { mitEntfernung } from './heimat';
import { alsKartenJson, fehltNoch, jahrDerKarte, leseEinstellung, ordneTag, standVon, standardFuer, type Einstellung, type Kartenstand } from './karte';
import { FELDER, type Aussendung, type FesterStand, type Person, type Versandkarte } from './modell';
import { landkennungZu, mitWohnort, ortInSprache, type Ort } from './ort';
import { STANDARD_SPRACHE, type Sprache } from './sprache';
import { heuteInBerlin, jetztInBerlin, neuerCode, planeUmzug } from './text';
import { CODE_MUSTER, ZUSTAENDE, zustand, type Empfaenger } from './typen';

// Die Schnittstelle zu den Daten. Seiten, Aktionen und Routen fragen nur hier, nie `lib/baserow.ts` oder `lib/ablage/`.
//
// `DATENMODELL` wählt zwischen der einen alten Tabelle und den drei neuen. Im alten Modell reicht diese Datei jeden Aufruf
// unverändert weiter. Im neuen stehen hier die Regeln, die mehr als eine Tabelle oder mehr als eine Anfrage brauchen:
// anlegen, einfrieren, löschen. Kein Fehler des neuen Modells nennt, was in einer Zeile steht.

/* ---------- Schalter ---------- */

const GEWUENSCHT = (process.env.DATENMODELL ?? '').trim();
const istNeu = GEWUENSCHT === 'neu';

export const datenmodell: 'alt' | 'neu' = istNeu ? 'neu' : 'alt';

/** Text für die Versandseite, wenn `DATENMODELL` einen unbekannten Wert hat. Sonst leer. */
export const modellHinweis = ['', 'alt', 'neu'].includes(GEWUENSCHT)
  ? ''
  : 'DATENMODELL hat einen unbekannten Wert. Erlaubt sind „alt“ und „neu“. Bis dahin gilt das alte Datenmodell.';

const TOKEN = process.env.BASEROW_TOKEN ?? '';

/** Im neuen Modell genügt das Token: Fehlt dann eine Tabellennummer, ist das ein Fehler und kein Grund für Beispieldaten. */
export const baserowAktiv = istNeu ? Boolean(TOKEN) : alt.baserowAktiv;

/** Alte Kürzel ersetzt nur die veröffentlichte Fassung, siehe `lib/baserow.ts`. */
const umzugErlaubt = !baserowAktiv || process.env.VERCEL_ENV === 'production';

const NUMMERN: Readonly<Record<Tabellenname, string>> = {
  personen: process.env.BASEROW_TABLE_PERSONEN ?? '',
  aussendungen: process.env.BASEROW_TABLE_AUSSENDUNGEN ?? '',
  karten: process.env.BASEROW_TABLE_KARTEN ?? '',
};

type Ablagen = { personen: Personenablage; aussendungen: Aussendungsablage; karten: Kartenablage };

function baueAblagen(): Ablagen {
  if (!istNeu) throw new Error('Das gibt es nur im neuen Datenmodell.');
  const vergeben = [...Object.values(NUMMERN), process.env.BASEROW_TABLE_GRUESSE ?? ''].filter(Boolean);
  // Anders als im alten Modell wird hier gelöscht. Zeigte eine Nummer auf die falsche Tabelle, träfe es fremde Zeilen.
  if (baserowAktiv && new Set(vergeben).size < vergeben.length) throw new Error('Zwei Baserow-Tabellen tragen dieselbe Nummer. Bitte die Variablen BASEROW_TABLE_… prüfen.');
  const beispiele = baserowAktiv ? null : beispielBestand();
  const adresse = (process.env.BASEROW_API_URL ?? 'https://api.baserow.io').replace(/\/$/, '');
  const zugriff = (name: Tabellenname): Tabellenzugriff =>
    beispiele ? speicherTabelle(name, beispiele[name]) : baserowTabelle(name, { adresse, token: TOKEN, nummer: NUMMERN[name] });
  return {
    personen: personenablage(zugriff('personen')),
    aussendungen: aussendungsablage(zugriff('aussendungen')),
    karten: kartenablage(zugriff('karten')),
  };
}

let gebaut: Ablagen | null = null;
/** Erst beim ersten Zugriff: Ein Fehler in den Variablen soll als Meldung erscheinen und nicht jede Seite beim Laden abbrechen. */
const ablagen = (): Ablagen => (gebaut ??= baueAblagen());

const grundVon = (fehler: unknown) => (fehler instanceof Error ? fehler.message : 'unbekannter Fehler');

/* ---------- Eine Karte und ihre Teile ---------- */

/** Woraus eine Karte besteht. `null` heißt: Die Verknüpfung ist leer, oder die Zeile gibt es nicht mehr. */
export type Kartenteile = { person: Person | null; aussendung: Aussendung | null; karte: Versandkarte };

type Herkunft = Kartenteile & { vollstaendig: boolean };

/**
 * Merkt zu jedem ausgegebenen `Empfaenger`, aus welchen Zeilen er entstand. Zum Einfrieren und Speichern braucht es die
 * Zeilen selbst, und ohne dieses Gedächtnis kostete jeder erste Aufruf einer Karte noch einmal drei Anfragen.
 */
const herkunft = new WeakMap<Empfaenger, Herkunft>();

/** Eine Person ohne Namen ist eine leere oder halb gelöschte Zeile. Ihre offenen Karten hätten nichts zu zeigen. */
const mitName = (person: Person | null | undefined): Person | null => (person?.name ? person : null);

function alsAusgabe(teile: Kartenteile, vollstaendig = true): Empfaenger {
  const e = alsEmpfaenger(teile.person, teile.aussendung, teile.karte);
  herkunft.set(e, { ...teile, vollstaendig });
  return e;
}

async function holeDazu(karte: Versandkarte): Promise<Kartenteile> {
  const { personen, aussendungen } = ablagen();
  const [person, aussendung] = await Promise.all([
    karte.personId === null ? null : personen.eine(karte.personId),
    karte.aussendungId === null ? null : aussendungen.eine(karte.aussendungId),
  ]);
  return { person: mitName(person), aussendung, karte };
}

/** Die Zeilen hinter einer Karte, ohne neue Anfrage, wenn `e` frisch aus dieser Datei kommt. Nur im neuen Modell. */
export async function teileVon(e: Empfaenger): Promise<Kartenteile> {
  const bekannt = herkunft.get(e);
  if (bekannt?.vollstaendig) return bekannt;
  const karte = await ablagen().karten.eine(e.id);
  if (!karte) throw new Error(`Die Karte ${e.id} gibt es nicht mehr.`);
  return holeDazu(karte);
}

const unlesbar = (id: number) => `Der feste Stand der Karte ${id} ist nicht lesbar. Bitte das Feld „Fest“ in Baserow prüfen.`;

/** Ob sich die Karte zeigen lässt, öffentlich wie in der Vorschau. Gilt dasselbe wie `standAus() !== null`. */
export function istZeigbar({ bezug }: Empfaenger): boolean {
  return !bezug?.hinweis || (bezug.fest && bezug.hinweis !== 'fest-unlesbar');
}

// Seite und Metadaten fragen beide nach derselben Karte. Die Anfragen des neuen Modells haben eine Zeitgrenze, und solche
// fasst Next.js nicht von selbst zusammen.
const sucheKarte = cache(async (kuerzel: string): Promise<Empfaenger | null> => {
  const karte = await ablagen().karten.zuKuerzel(kuerzel);
  if (!karte) return null;
  if (karte.festUnlesbar) throw new Error(unlesbar(karte.id));
  // Eine feste Karte trägt alles selbst. Nach dem Verschicken kostet ein Aufruf deshalb nur diese eine Anfrage.
  if (karte.fest) return alsAusgabe({ person: null, aussendung: null, karte }, false);
  const e = alsAusgabe(await holeDazu(karte));
  return istZeigbar(e) ? e : null;
});

/**
 * Die öffentliche Karte zu einem Code oder einem alten Kürzel. `null` heißt „Nicht gefunden“, auch wenn einer offenen Karte
 * Person oder Aussendung fehlt. Wirft bei unlesbarem festem Stand: Als offene Karte sähe sie beim Empfänger anders aus.
 * Bei festen Karten sagt `bezug` nichts über Person und Aussendung, die werden dafür nicht gelesen.
 */
export async function karteZuKuerzel(kuerzel: string): Promise<Empfaenger | null> {
  return istNeu ? sucheKarte(kuerzel) : alt.empfaengerPerKuerzel(kuerzel);
}

/** Für die Versandseite. Liefert auch Karten, die sich nicht zeigen lassen, siehe `istZeigbar`. */
export async function karteZuId(id: number): Promise<Empfaenger | null> {
  if (!istNeu) return alt.empfaengerPerId(id);
  const karte = await ablagen().karten.eine(id);
  return karte && alsAusgabe(await holeDazu(karte));
}

/* ---------- Übersicht ---------- */

export type { Tabelle };

export type Bestand = {
  /** Ohne Zeilen ohne Namen. */
  personen: Person[];
  /** Ohne Zeilen ohne Titel. */
  aussendungen: Aussendung[];
  /** Ohne ganz leere Zeilen. Karten ohne Person oder ohne Aussendung stehen darin. */
  karten: Versandkarte[];
  /** Alle vergebenen Codes und alten Kürzel, auch aus Zeilen, die oben fehlen. */
  vergeben: Set<string>;
  /** Bleibt leer, solange eine Tabelle keine Zeile hat. */
  fehlendeFelder: Feldhinweis[];
  /** Karten mit mehr als einer Person oder Aussendung. Es gilt die erste. */
  mehrfachVerknuepft: number[];
};

/** Baserow legt in neuen Tabellen leere Zeilen an. Alles andere zeigt die Übersicht, auch Unfertiges. */
const istLeer = (k: Versandkarte) => k.personId === null && k.aussendungId === null && !k.kuerzel && !k.kuerzelAlt && !k.fest && !k.festUnlesbar && !k.status && !k.antwort;

/** Alle drei Tabellen, ungefiltert. */
async function liesAlles(): Promise<Bestand> {
  const { personen, aussendungen, karten } = ablagen();
  const [p, a, k] = await Promise.all([personen.alle(), aussendungen.alle(), karten.alle()]);
  return {
    personen: p.liste, aussendungen: a.liste, karten: k.liste,
    vergeben: new Set(k.liste.flatMap(({ kuerzel, kuerzelAlt }) => [kuerzel, kuerzelAlt]).filter(Boolean)),
    fehlendeFelder: [...p.fehlendeFelder, ...a.fehlendeFelder, ...k.fehlendeFelder],
    mehrfachVerknuepft: k.mehrfach,
  };
}

export async function ladeAlles(): Promise<Bestand> {
  const bestand = await liesAlles();
  return {
    ...bestand,
    personen: bestand.personen.filter(({ name }) => name),
    aussendungen: bestand.aussendungen.filter(({ titel }) => titel),
    karten: bestand.karten.filter((karte) => !istLeer(karte)),
  };
}

function alsUebersicht({ personen, aussendungen, karten }: Bestand): Empfaenger[] {
  const personZu = new Map(personen.map((person) => [person.id, person]));
  const aussendungZu = new Map(aussendungen.map((aussendung) => [aussendung.id, aussendung]));
  return karten.filter((karte) => !istLeer(karte)).map((karte) => alsAusgabe({
    person: mitName(personZu.get(karte.personId ?? 0)),
    aussendung: aussendungZu.get(karte.aussendungId ?? 0) ?? null,
    karte,
  }));
}

/** Im neuen Modell heißt ein fehlendes Feld etwa „Karten: Fest“, denn gleiche Namen gibt es in mehreren Tabellen. */
const feldname = ({ tabelle, feld }: Pick<Feldhinweis, 'tabelle' | 'feld'>) => `${tabelle}: ${feld}`;

/** Was die Übersicht neben den Karten braucht, aus demselben Lesen. Im alten Modell ist alles davon leer. */
export type Uebersicht = Tabelle & Pick<Bestand, 'personen' | 'aussendungen' | 'mehrfachVerknuepft'>;

/** Die Liste der Übersicht, eine Zeile je Karte. Im neuen Modell auch Karten ohne Person, siehe `bezug.hinweis`. */
export async function ladeUebersicht(): Promise<Uebersicht> {
  if (!istNeu) return { ...(await alt.ladeTabelle()), personen: [], aussendungen: [], mehrfachVerknuepft: [] };
  const bestand = await liesAlles();
  const { personen, aussendungen, vergeben, mehrfachVerknuepft } = bestand;
  return { liste: alsUebersicht(bestand), fehlendeFelder: bestand.fehlendeFelder.map(feldname), vergeben, personen, aussendungen, mehrfachVerknuepft };
}

const FELDTYPEN: ReadonlyMap<string, string> = new Map((Object.keys(FELDER) as Tabellenname[])
  .flatMap((name) => Object.keys(FELDER[name]).map((feld) => feldhinweis(name, feld)))
  .map((hinweis) => [feldname(hinweis), hinweis.typ]));

/** Feldtyp, wie er in Baserow heißt, zu einem Namen aus `Tabelle.fehlendeFelder`. */
export const feldTyp = (feld: string): string => (istNeu ? FELDTYPEN.get(feld) ?? '' : alt.feldTyp(feld));

export const feldHinweis = (feld: string): string => (istNeu ? '' : alt.feldHinweis(feld));

const kennt = (tabelle: Tabelle, tabellenname: string, feld: string) => !tabelle.fehlendeFelder.includes(feldname({ tabelle: tabellenname, feld }));

/** Ob sich die Sprache einer Karte wählen lässt. */
export const sprachfeldDa = (tabelle: Tabelle): boolean => (istNeu ? kennt(tabelle, 'Karten', 'Sprache') : alt.sprachfeldDa(tabelle));

/** Ob es Geburtstagskarten geben kann. */
export const geburtstagsfeldDa = (tabelle: Tabelle): boolean => (istNeu ? kennt(tabelle, 'Personen', 'Geburtstag') : alt.geburtstagsfeldDa(tabelle));

/**
 * Gibt Karten ohne Code einen und zieht alte Kürzel um. Ruft nur die Übersicht auf. Beim ersten Fehler ist Schluss, der
 * nächste Aufruf macht weiter. `liste` zeigt nur, was wirklich gespeichert ist. Leer heißt: alles gelungen.
 */
export async function vergibCodes(tabelle: Tabelle): Promise<string> {
  if (!istNeu) return alt.vergibCodes(tabelle);
  const altFeldDa = kennt(tabelle, 'Karten', 'KuerzelAlt');
  // Was sich nicht zeigen lässt, braucht keinen Link. In eine Zeile mit unlesbarem festem Stand wird nie geschrieben.
  for (const e of tabelle.liste.filter(istZeigbar)) {
    const umzug = planeUmzug(e, { altFeldDa, erlaubt: umzugErlaubt, vergeben: tabelle.vergeben });
    if (!umzug) continue;
    try {
      // Beide Felder in einem PATCH, sonst könnte das alte Kürzel zwischen zwei Anfragen verloren gehen.
      await ablagen().karten.aendere(e.id, umzug);
    } catch (fehler) {
      return `Kurzlink für die Karte ${e.id} nicht vergeben. ${grundVon(fehler)}`;
    }
    Object.assign(e, umzug);
    tabelle.vergeben.add(umzug.kuerzel);
  }
  return '';
}

/** Sagt, wie viele alte Kürzel nicht umziehen dürfen und warum. `null` heißt: keine. */
export function umzugGesperrt(tabelle: Tabelle): { anzahl: number; grund: 'feld' | 'fassung' } | null {
  if (!istNeu) return alt.umzugGesperrt(tabelle);
  const feldFehlt = !kennt(tabelle, 'Karten', 'KuerzelAlt');
  const anzahl = tabelle.liste.filter((e) => e.kuerzel && !CODE_MUSTER.test(e.kuerzel) && !e.kuerzelAlt).length;
  if (!anzahl || (!feldFehlt && umzugErlaubt)) return null;
  return { anzahl, grund: feldFehlt ? 'feld' : 'fassung' };
}

/** Eine Stelle, an der Bilder stehen können. `bilder` sind ihre IDs, meist keine oder eine. */
export type Bildquelle = { art: 'karte' | 'aussendung'; id: number; name: string; bilder: readonly string[] };

/**
 * Alle Stellen, an denen Bilder stehen. Danach wird gelöscht, und Gelöschtes kommt nicht zurück. Wirft deshalb, sobald
 * auch nur eine Stelle nicht sicher zu lesen ist, statt ihr Bild als ungenutzt gelten zu lassen.
 */
export async function ladeBildquellen(): Promise<Bildquelle[]> {
  if (!istNeu) {
    const { liste } = await alt.ladeTabelle();
    return liste.map(({ id, name, karte }) => {
      const { bild } = leseEinstellung(karte);
      return { art: 'karte', id, name, bilder: bild ? [bild.id] : [] };
    });
  }
  const bestand = await liesAlles();
  verlangeFelder(bestand.fehlendeFelder, 'Karten', ['Abweichung', 'Fest']);
  verlangeFelder(bestand.fehlendeFelder, 'Aussendungen', ['Gestaltung']);
  const kaputt = bestand.karten.find(({ festUnlesbar }) => festUnlesbar);
  if (kaputt) throw new Error(unlesbar(kaputt.id));
  const karteUnklar = bestand.karten.find(({ bildUnklar }) => bildUnklar);
  if (karteUnklar) throw new Error(`Das Feld „Abweichung“ der Karte ${karteUnklar.id} ist beschädigt. Bitte in Baserow ansehen.`);
  const aussendungUnklar = bestand.aussendungen.find(({ bildUnklar }) => bildUnklar);
  if (aussendungUnklar) throw new Error(`Das Feld „Gestaltung“ der Aussendung ${aussendungUnklar.id} ist beschädigt. Bitte in Baserow ansehen.`);
  const personZu = new Map(bestand.personen.map((person) => [person.id, person]));
  return [
    ...bestand.aussendungen.map(({ id, titel, gestaltung }): Bildquelle => ({ art: 'aussendung', id, name: titel || `Aussendung ${id}`, bilder: gestaltung.bild ? [gestaltung.bild.id] : [] })),
    ...bestand.karten.map(({ id, personId, abweichung, fest }): Bildquelle => {
      // Eine feste Karte kann zwei Bilder brauchen: das, was sie zeigt, und das, was wieder gilt, sobald sie offen ist.
      const bilder = [fest && leseEinstellung(fest.karte).bild, abweichung.bild].flatMap((bild) => (bild ? [bild.id] : []));
      return { art: 'karte', id, name: fest?.name || personZu.get(personId ?? 0)?.name || `Karte ${id}`, bilder: [...new Set(bilder)] };
    }),
  ];
}

/* ---------- Stand der Karte, einfrieren und lösen ---------- */

export type Versandstand = Partial<Pick<Empfaenger, 'status' | 'angeschrieben' | 'geoeffnet' | 'aufrufe' | 'danke'>> & { antwort?: string };

/**
 * Was der neue Stand für das Feld `Fest` heißt. Leer, wenn es bleibt, wie es ist. Gelöst wird nur, wer mit dieser Änderung
 * offen wird: Trägt eine Karte aus anderem Grund noch einen festen Stand, soll „Link kopiert“ ihn nicht nebenbei löschen.
 */
function festNach({ person, aussendung, karte }: Kartenteile, teil: Versandstand): Pick<Versandkarte, 'fest'> | null {
  const danach = mussFest({ ...karte, ...teil });
  if (!danach) return karte.fest && mussFest(karte) ? { fest: null } : null;
  if (karte.fest) return null;
  if (!person || !aussendung) throw new Error(`Der Karte ${karte.id} fehlt die Person oder die Aussendung. So lässt sie sich nicht festhalten.`);
  return { fest: friere(person, aussendung, karte) };
}

async function holeSchreibbare(e: Empfaenger): Promise<Kartenteile> {
  const bekannt = herkunft.get(e);
  // Eine feste Karte aus `karteZuKuerzel` kennt Person und Aussendung nicht und braucht sie hier auch nicht.
  const teile = bekannt?.karte.fest ? bekannt : await teileVon(e);
  if (teile.karte.festUnlesbar) throw new Error(`${unlesbar(teile.karte.id)} Es ist nichts gespeichert.`);
  return teile;
}

/**
 * So viele ms nach dem Schreiben folgt der zweite Blick. Wer eine offene Karte öffnet, löst drei Anfragen an Baserow
 * hintereinander aus. Sähe die App sofort nach, wäre die letzte davon meist noch unterwegs.
 */
const NACHBLICK = 500;

/**
 * Schreibt und sieht nach, ob ein anderer Zugriff dazwischenkam, denn Baserow kennt kein „nur wenn unverändert“. Liefert die
 * Karte nur, wenn sie `faelltAuf`. Zuerst zählt, was schon die Antwort auf das Schreiben zeigt. Scheitert danach das
 * Nachsehen, bleibt es dabei: Geschrieben ist ja.
 */
async function schreibeUndSieh(id: number, teil: Partial<Omit<Versandkarte, 'id'>>, faelltAuf: (karte: Versandkarte) => boolean): Promise<Versandkarte | null> {
  const { karten } = ablagen();
  const danach = await karten.aendere(id, teil);
  if (danach && faelltAuf(danach)) return danach;
  await new Promise((weiter) => { setTimeout(weiter, NACHBLICK); });
  const jetzt = await karten.eine(id).catch(() => null);
  return jetzt && faelltAuf(jetzt) ? jetzt : null;
}

const gleicherStand = (a: FesterStand, b: FesterStand) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Ob eine eben gelöste Karte wieder festzuhalten ist, weil der Empfänger sie unterdessen geöffnet hat. Trägt sie dann schon
 * einen anderen festen Stand, entstand der erst nach dem Lösen, etwa mit einem neuen Namen der Person. Gesehen hat der
 * Empfänger `gesehen`: Zwischen Laden und erstem Blättern vergeht mehr Zeit als zwischen Lösen und Nachsehen.
 */
function mussZurueck(karte: Versandkarte, gesehen: FesterStand): boolean {
  if (karte.festUnlesbar) return false;
  if (!karte.fest) return mussFest(karte);
  // Hat nur jemand „Verschickt“ wieder eingeschaltet, gilt der neue Stand.
  return mussFest({ ...karte, status: '', angeschrieben: '' }) && !gleicherStand(karte.fest, gesehen);
}

/** Nimmt „Verschickt“ zurück. Öffnet der Empfänger die Karte gerade, bleibt sie fest, und zwar so, wie er sie gesehen hat. */
async function loeseKarte(id: number, teil: Versandstand, gesehen: FesterStand): Promise<void> {
  const geoeffnet = await schreibeUndSieh(id, { ...teil, fest: null }, (karte) => mussZurueck(karte, gesehen));
  if (!geoeffnet) return;
  const jetzt = zustand(alsEmpfaenger(null, null, geoeffnet));
  try {
    // Das Lösen hat auch den Status überschrieben. Geöffnet bleibt geöffnet.
    await ablagen().karten.aendere(id, { fest: gesehen, ...((jetzt === 'geoeffnet' || jetzt === 'geantwortet') && { status: ZUSTAENDE[jetzt] }) });
  } catch (fehler) {
    throw new Error(`Der Empfänger hat die Karte gerade geöffnet, sie ließ sich aber nicht wieder festhalten. Bitte die Seite neu laden und „Verschickt“ einschalten. ${grundVon(fehler)}`);
  }
}

/**
 * Schreibt Status, Zeitpunkte, Aufrufe, „Danke“ oder Antwort. Wird die Karte dadurch fest oder wieder offen, geht das
 * Feld `Fest` in denselben PATCH. Wirft, wenn etwas nicht gespeichert ist, auch wenn sich die Karte nicht festhalten lässt.
 */
export async function aendereStand(e: Empfaenger, teil: Versandstand): Promise<void> {
  if (!istNeu) return alt.aendereEmpfaenger(e.id, teil);
  const teile = await holeSchreibbare(e);
  const { id, fest: bisher } = teile.karte;
  const neu = festNach(teile, teil);
  if (bisher && neu?.fest === null) await loeseKarte(id, teil, bisher);
  else await ablagen().karten.aendere(id, { ...teil, ...neu });
}

/** Damit lehnt Baserow einen Inhalt ab. Bei allen anderen Fehlern hülfe es nicht, `Fest` wegzulassen. */
const INHALT_ABGELEHNT: readonly number[] = [400, 413];

/**
 * Wie `aendereStand`, für die öffentlichen Routen. Scheitert nur das Einfrieren, wird trotzdem gezählt: Eine Antwort ist
 * mehr wert als ein fester Stand, und der nächste Aufruf versucht es wieder.
 */
export async function zaehleStand(e: Empfaenger, teil: Versandstand): Promise<void> {
  if (!istNeu) return alt.aendereEmpfaenger(e.id, teil);
  const teile = await holeSchreibbare(e);
  const { karten } = ablagen();
  const { id, fest: gesehen } = teile.karte;
  // Nur die Nummer. Eine Meldung könnte sonst zitieren, was auf der Karte steht.
  const melde = () => console.error(`Karte ${id} ist gezählt, ließ sich aber nicht festhalten.`);
  let fest: ReturnType<typeof festNach> = null;
  try {
    fest = festNach(teile, teil);
  } catch {
    melde();
  }
  let danach: Versandkarte | null = null;
  try {
    danach = await karten.aendere(id, { ...teil, ...fest });
  } catch (fehler) {
    if (!fest || !(fehler instanceof Ablagefehler) || !INHALT_ABGELEHNT.includes(fehler.status)) throw fehler;
    await karten.aendere(id, teil);
    melde();
  }
  // Beim Lesen war die Karte fest, jetzt ist sie es nicht mehr: Dazwischen hat jemand „Verschickt“ zurückgenommen, und der
  // Blick in `loeseKarte` kam vielleicht zu früh. Die Antwort auf das Schreiben zeigt das ohne eine weitere Anfrage.
  if (gesehen && danach && !danach.fest && !danach.festUnlesbar) await karten.aendere(id, { fest: gesehen }).catch(melde);
}

/* ---------- Gestaltung und Sprache ---------- */

export type Gestaltungseingaben = Kartenstand & { link: string; telefon: string };

/**
 * `warFest` ist, was die Seite gezeigt hat. `uebernimmPerson` holt die Angaben der Person auf eine feste Karte, bei einer
 * offenen gelten sie ohnehin.
 */
export type Speicherwunsch = { warFest: boolean; uebernimmPerson: boolean };

/** Die Karte wurde fest, während jemand sie gestaltet hat. Eigener Text, damit die Aktion diesen Fall erkennt. */
export const INZWISCHEN_FEST = 'Diese Karte ist inzwischen verschickt oder geöffnet. Es ist noch nichts gespeichert. Speichern ändert sie auch beim Empfänger.';

/** Die Karte wurde fest, während das Speichern lief. Anders als bei `INZWISCHEN_FEST` ist die Änderung geschrieben. */
export const NUR_VORGEMERKT = 'Diese Karte wurde gerade verschickt oder geöffnet, während du gespeichert hast. Deine Änderung ist gespeichert, aber der Link zeigt weiter den Stand von vorher. Speichere noch einmal, um die Karte auch beim Empfänger zu ändern.';

const OHNE_PERSON = 'Dieser Karte fehlt die Person. Bitte die Verknüpfung in Baserow prüfen.';
const OHNE_AUSSENDUNG = 'Dieser Karte fehlt die Aussendung. Bitte die Verknüpfung in Baserow prüfen.';

/**
 * Rechnet die Kennung des Landes neu, aus dem Browser zählt sie nicht. Steht das Land noch in der vorigen Sprache da,
 * wechselt es mit. Was in keiner von beiden ein Land ist, bleibt wie getippt.
 */
function ordneLand({ landkennung: _ungeprueft, ...ort }: Ort, sprache: Sprache, vorher: Sprache): Ort {
  const kennung = landkennungZu(ort.land, sprache);
  if (kennung) return { ...ort, landkennung: kennung };
  const alte = landkennungZu(ort.land, vorher);
  return alte ? ortInSprache({ ...ort, landkennung: alte }, sprache) : ort;
}

const selberPunkt = (a: Ort, b: Ort) => a.breite !== undefined && a.breite === b.breite && a.laenge === b.laenge;

/**
 * Die Entfernung nach Hause rechnet der Server. Liegt der Ort noch, wo `vorbild` liegt, gilt dessen Angabe: Sonst machte
 * ein geänderter `HEIMATORT` beim Speichern aus einem geerbten Ort eine Abweichung und aus einer verschickten Karte eine andere.
 */
function mitHeimweg(ort: Ort, vorbild: Ort | null | undefined): Ort {
  if (!vorbild || !selberPunkt(ort, vorbild)) return mitEntfernung(ort);
  const { entfernung: _vomBrowser, ...rest } = ort;
  return { ...rest, ...(vorbild.entfernung !== undefined && { entfernung: vorbild.entfernung }) };
}

async function speichereAlt(e: Empfaenger, eingaben: Gestaltungseingaben): Promise<string> {
  // Feld für Feld: Ein `jahr` aus dem Browser kennt die alte Tabelle nicht.
  const { name, typ, anschreiben, gruss, geburtstag, link, telefon } = eingaben;
  const einstellung = { ...eingaben.einstellung };
  const heute = heuteInBerlin();
  if (!name) return 'Bitte einen Namen eintragen.';
  const falsch = geburtstagsfehler(geburtstag, heute);
  if (falsch) return falsch;
  const fehlt = fehltNoch({ geburtstag, einstellung });
  if (fehlt) return `Zum Speichern fehlt noch ${fehlt}.`;
  einstellung.fuerJahr = jahrDerKarte({ geburtstag, einstellung }, heute);
  // Der Browser kennt den Heimatort nicht. Was er als Entfernung schickt, zählt deshalb nie.
  // Ebenso die zum Wohnort: Auf der Karte steht, was der Server aus beiden Orten rechnet.
  if (einstellung.ort) {
    // Die Landkennung gibt es nur im neuen Modell.
    const { landkennung: _neu, ...ort } = einstellung.ort;
    einstellung.ort = mitWohnort(mitEntfernung(ort), einstellung.wohnort);
  }
  // Ohne das Feld `Sprache` bleibt die Karte deutsch, und das Feld wird nie geschrieben: Baserow ließe es
  // wortlos fallen, und jedes Speichern endete mit der Meldung über ein fehlendes Feld.
  const feldDa = e.sprache !== null;
  const sprache = feldDa ? eingaben.sprache : STANDARD_SPRACHE;
  await alt.aendereEmpfaenger(e.id, {
    name, typ, anschreiben, gruss,
    ...(feldDa && { sprache }),
    // Ebenso der Geburtstag. Ohne das Feld kann ihn hier niemand eintragen.
    ...(e.geburtstag !== null && { geburtstag }),
    link, telefon,
    // Der alte Instagram-Name belegt einen leeren Link vor. Wer den Link leert, will ihn nicht zurückbekommen.
    karte: alsKartenJson(link ? einstellung : { ...einstellung, insta: '' }, sprache),
  });
  return '';
}

/** Name, Ansprache und Geburtstag kann in „Karte gestalten“ niemand ändern, sie gehören der Person. */
function fehltZumSpeichern(stand: Pick<Kartenstand, 'geburtstag' | 'einstellung'>): string {
  const fehlt = fehltNoch(stand);
  return fehlt && `Zum Speichern fehlt noch ${fehlt}.${fehlt === 'der Geburtstag' ? ' Er lässt sich auf der Seite der Person eintragen.' : ''}`;
}

async function speichereOffene(e: Empfaenger, { person, aussendung, karte }: Kartenteile, eingaben: Gestaltungseingaben): Promise<string> {
  if (!person) return OHNE_PERSON;
  if (!aussendung) return OHNE_AUSSENDUNG;
  const { sprache } = eingaben;
  const geerbt = standAus(person, aussendung, { ...karte, ...setzeZurueck(karte, 'alle'), sprache });
  const { ort: roherOrt } = eingaben.einstellung;
  const ort = roherOrt && ordneLand(mitHeimweg(roherOrt, geerbt?.einstellung.ort), sprache, e.sprache ?? sprache);
  const einstellung = { ...eingaben.einstellung, anlass: aussendung.anlass, ort };
  const fehlt = fehltZumSpeichern({ geburtstag: person.geburtstag, einstellung });
  if (fehlt) return fehlt;
  // Person, Anlass und Jahr nimmt `abweichungAus` aus den Zeilen, nicht aus den Eingaben.
  const teil = abweichungAus(person, aussendung, sprache, { ...eingaben, einstellung });
  // Ein früheres Einfrieren ist gescheitert. Die Karte ist trotzdem schon beim Empfänger, also jetzt nachholen.
  const nachgeholt = mussFest(karte) ? friere(person, aussendung, { ...karte, ...teil }) : null;
  const inzwischen = await schreibeUndSieh(karte.id, teil, ({ fest, festUnlesbar }) => fest !== null || festUnlesbar);
  if (!inzwischen) {
    // Erst jetzt und nicht im selben Zug: Hielte der Empfänger die Karte gerade selbst fest, ginge sein Stand verloren.
    if (nachgeholt) await ablagen().karten.aendere(karte.id, { fest: nachgeholt });
    return '';
  }
  // Fest wurde sie vielleicht erst mit dem neuen Inhalt. Dann zeigt der Link genau das, was hier gespeichert wurde.
  return inzwischen.fest && gleicherStand(inzwischen.fest, friere(person, aussendung, { ...inzwischen, fest: null })) ? '' : NUR_VORGEMERKT;
}

/**
 * Speichert eine Karte, die schon beim Empfänger ist. Was jemand nicht bewusst geändert hat, bleibt: das Jahr, der Anlass,
 * der Name und an demselben Ort auch beide Entfernungen, selbst wenn die Person inzwischen woanders wohnt.
 */
async function speichereFeste({ person, aussendung, karte }: Kartenteile, fest: FesterStand, eingaben: Gestaltungseingaben, uebernimmPerson: boolean): Promise<string> {
  if (uebernimmPerson && !person) return OHNE_PERSON;
  const quelle = uebernimmPerson ? person : null;
  const { name, typ, geburtstag = '' } = quelle ?? fest;
  // Eine eigene Sprache hat jemand für diese Karte gewählt. Sie geht nicht mit den Angaben der Person verloren.
  const sprache = quelle && !karte.sprache ? quelle.sprache : eingaben.sprache;
  const bisher = leseEinstellung(fest.karte);
  const mitTag = anlassZu(bisher.anlass).braucht === 'geburtstag';

  const wohin = (ort: Ort): Ort => {
    if (quelle || !bisher.ort || !selberPunkt(ort, bisher.ort)) return mitWohnort(ort, person?.wohnort ?? null);
    const { zumEmpfaenger: _vomBrowser, ...rest } = ort;
    return { ...rest, ...(bisher.ort.zumEmpfaenger !== undefined && { zumEmpfaenger: bisher.ort.zumEmpfaenger }) };
  };
  const { ort } = eingaben.einstellung;
  const stand = ordneTag({
    name, typ, sprache, geburtstag, anschreiben: eingaben.anschreiben, gruss: eingaben.gruss, jahr: fest.jahr,
    einstellung: leseEinstellung({
      ...eingaben.einstellung,
      ort: ort && ordneLand(wohin(mitHeimweg(ort, bisher.ort)), sprache, fest.sprache),
      anlass: bisher.anlass, fuerJahr: bisher.fuerJahr ?? fest.jahr,
      // Beides gehört der Person und steht in keinem festen Stand, den diese App schreibt.
      wohnort: null, insta: '',
    }),
  });
  const fehlt = fehltZumSpeichern(stand);
  if (fehlt) return fehlt;

  const teil = person && aussendung && abweichungAus(person, aussendung, sprache, stand);
  await ablagen().karten.aendere(karte.id, {
    fest: {
      fassung: 1, jahr: fest.jahr, name, typ, sprache, anschreiben: stand.anschreiben, gruss: stand.gruss,
      ...(mitTag && { geburtstag }),
      karte: alsKartenJson(stand.einstellung, sprache),
    },
    ...teil,
    // Wechselt die Person ihre Sprache, unterscheidet sich die feste Karte von ihr, ohne dass das jemand gewählt hätte.
    ...(teil && sprache === fest.sprache && !quelle && { sprache: karte.sprache }),
  });
  return '';
}

/**
 * Speichert „Karte gestalten“. Leer heißt gespeichert, sonst steht da, warum nicht. Wirft bei Fehlern von Baserow. Die
 * Eingaben müssen schon durch `pruefeStand()` gegangen sein.
 *
 * Im neuen Modell bleiben Name, Ansprache, Geburtstag, Link und Telefon aus den Eingaben unbeachtet, und die Tabelle
 * Personen ändert sich nie.
 */
export async function speichereGestaltung(e: Empfaenger, eingaben: Gestaltungseingaben, neu: Speicherwunsch = { warFest: false, uebernimmPerson: false }): Promise<string> {
  if (!istNeu) return speichereAlt(e, eingaben);
  const teile = await teileVon(e);
  const { fest, festUnlesbar, id } = teile.karte;
  if (festUnlesbar) return `${unlesbar(id)} Es ist nichts gespeichert.`;
  if (!fest) return speichereOffene(e, teile, eingaben);
  return neu.warFest ? speichereFeste(teile, fest, eingaben, neu.uebernimmPerson) : INZWISCHEN_FEST;
}

/**
 * Wechselt die Sprache einer Karte ohne eigene Texte. Leer als Sprache heißt „wie die Person“. Leer als Antwort heißt
 * gespeichert. Wirft bei Fehlern von Baserow. Eine feste Karte ändert sich nur bewusst, also in der Gestaltung.
 */
export async function setzeKartensprache(e: Empfaenger, sprache: Sprache | ''): Promise<string> {
  if (e.bezug?.hinweis === 'fest-unlesbar') return unlesbar(e.id);
  if (e.bezug && (e.bezug.fest || mussFest({ ...e, antwort: e.antwort ?? '' }))) return 'Diese Karte ist schon verschickt oder geöffnet. Ihre Sprache lässt sich nur in der Gestaltung ändern.';
  if (e.bezug ? e.bezug.eigeneTexte : eigeneTexte(standVon(e)).length) {
    return 'Die Karte hat inzwischen eigene Texte. Bitte noch einmal wählen, dann geht es in der Gestaltung weiter.';
  }
  if (!istNeu) {
    await alt.aendereEmpfaenger(e.id, { sprache: sprache || STANDARD_SPRACHE });
    return '';
  }
  const { person, karte } = await teileVon(e);
  if (!person) return OHNE_PERSON;
  const { ort } = karte.abweichung;
  await ablagen().karten.aendere(karte.id, {
    // Die Standardsprache der Person ist keine eigene Wahl.
    sprache: sprache === person.sprache ? '' : sprache,
    // Ein eigener Ort trägt sein Land als Text und bliebe sonst in der alten Sprache stehen.
    ...(ort && { abweichung: { ...karte.abweichung, ort: ordneLand(ort, sprache || person.sprache, e.sprache ?? person.sprache) } }),
  });
  return '';
}

/* ---------- Nur im alten Modell ---------- */

const NUR_ALT = 'Im neuen Datenmodell gibt es Personen und Karten getrennt. So lässt sich hier nichts mehr anlegen oder ändern.';

export async function aendereEmpfaenger(id: number, aenderung: alt.Aenderung): Promise<void> {
  if (istNeu) throw new Error(NUR_ALT);
  await alt.aendereEmpfaenger(id, aenderung);
}

export async function legeEmpfaengerAn(neu: alt.Aenderung): Promise<void> {
  if (istNeu) throw new Error(NUR_ALT);
  await alt.legeEmpfaengerAn(neu);
}

/* ---------- Nur im neuen Modell: einzelne Zeilen ---------- */

// Alle Funktionen ab hier werfen im alten Modell oder melden dort denselben Satz als Fehler.

export async function ladePerson(id: number): Promise<Person | null> {
  return ablagen().personen.eine(id);
}

export async function ladeAussendung(id: number): Promise<Aussendung | null> {
  return ablagen().aussendungen.eine(id);
}

export async function ladeKarte(id: number): Promise<Versandkarte | null> {
  return ablagen().karten.eine(id);
}

/**
 * Bricht ab, wenn eine Tabelle ein Feld nicht hat, an dem eine Entscheidung hängt. Nach einem Umbenennen in Baserow sähe
 * es sonst aus, als hätte niemand eine Karte, und das Löschen träfe eine Person, deren Karten stehen bleiben.
 */
function verlangeFelder(fehlende: readonly Feldhinweis[], tabelle: string, felder: readonly string[]): void {
  const fehlt = fehlende.find((hinweis) => hinweis.tabelle === tabelle && felder.includes(hinweis.feld));
  if (fehlt) throw new Error(`In der Baserow-Tabelle „${tabelle}“ fehlt das Feld „${fehlt.feld}“ (${fehlt.typ}). Bis dahin geht das nicht.`);
}

/** Alle Karten, frisch gelesen und mit sicher lesbaren Verknüpfungen. */
async function liesKarten(): Promise<Versandkarte[]> {
  const { liste, fehlendeFelder } = await ablagen().karten.alle();
  verlangeFelder(fehlendeFelder, 'Karten', ['Person', 'Aussendung', 'Antwort']);
  return liste;
}

/* ---------- Personen ---------- */

/** Was sich an einer Person pflegen lässt. Längen und Geburtstag prüft die Aktion, hier zählt nur der Name. */
export type Personenangaben = Omit<Person, 'id' | 'archiviert'>;

function pruefeName(name: string | undefined): void {
  if (name !== undefined && !name.trim()) throw new Error('Bitte einen Namen eintragen.');
}

/** Liefert die Nummer der neuen Person. */
export async function legePersonAn(neu: Partial<Personenangaben> & Pick<Personenangaben, 'name'>): Promise<number> {
  pruefeName(neu.name);
  return ablagen().personen.legeAn(neu);
}

/** Wirkt auf alle offenen Karten der Person, nie auf feste. Schreibt nur, was angegeben ist. */
export async function aenderePerson(id: number, teil: Partial<Personenangaben>): Promise<void> {
  pruefeName(teil.name);
  await ablagen().personen.aendere(id, teil);
}

/** Archiviert oder holt zurück. Ein zweiter Klick verschiebt den Zeitpunkt nicht. */
export async function archivierePerson(id: number, an: boolean): Promise<void> {
  const { personen } = ablagen();
  const person = await personen.eine(id);
  if (!person) throw new Error('Diese Person gibt es nicht mehr. Bitte die Seite neu laden.');
  if (Boolean(person.archiviert) === an) return;
  await personen.aendere(id, { archiviert: an ? jetztInBerlin() : '' });
}

/* ---------- Aussendungen ---------- */

export type Aussendungsangaben = Omit<Aussendung, 'id'>;

const AUSSENDUNG_FEHLT = 'Diese Aussendung gibt es nicht mehr. Bitte die Seite neu laden.';

/** Ohne lesbares Jahr ließe sich keine Karte der Aussendung festhalten. Dieselben Grenzen wie in `lib/modell.ts`. */
const istJahr = (jahr: number) => Number.isInteger(jahr) && jahr >= 1900 && jahr <= 2200;

function aussendungsfehler({ titel, jahr }: Pick<Aussendungsangaben, 'titel' | 'jahr'>): string {
  if (!titel.trim()) return 'Bitte einen Titel eintragen.';
  return istJahr(jahr) ? '' : 'Bitte ein Jahr mit vier Ziffern eintragen.';
}

/** Die Grundgestaltung, wie sie in die Tabelle geht: ohne alles, was zu einer Person oder zu einer Karte gehört. */
function ordneGestaltung(roh: Einstellung, { anlass, textsprache }: Pick<Aussendungsangaben, 'anlass' | 'textsprache'>, vorher: Sprache, rechneNeu: boolean): Einstellung {
  const gestaltung = leseEinstellung({ ...roh, anlass, fuerJahr: null, wohnort: null, insta: '', notiz: '', sternzeichen: '' });
  const ort = gestaltung.ort && mitWohnort(gestaltung.ort, null);
  return { ...gestaltung, ort: ort && ordneLand(rechneNeu ? mitEntfernung(ort) : ort, textsprache, vorher) };
}

/** Liefert die Nummer der neuen Aussendung. Ohne Gestaltung gelten die Vorgaben des Anlasses. */
export async function legeAussendungAn(neu: Partial<Aussendungsangaben> & Pick<Aussendungsangaben, 'titel' | 'anlass' | 'jahr'>): Promise<number> {
  const fehler = aussendungsfehler(neu);
  if (fehler) throw new Error(fehler);
  const { anlass, textsprache = STANDARD_SPRACHE, gestaltung = standardFuer(anlass) } = neu;
  return ablagen().aussendungen.legeAn({ ...neu, textsprache, gestaltung: ordneGestaltung(gestaltung, { anlass, textsprache }, textsprache, true) });
}

/** Leer heißt gespeichert, sonst steht da, warum nicht. Wirft bei Fehlern von Baserow. Wirkt nur auf offene Karten. */
export async function aendereAussendung(id: number, teil: Partial<Aussendungsangaben>): Promise<string> {
  const { aussendungen } = ablagen();
  const bisher = await aussendungen.eine(id);
  if (!bisher) return AUSSENDUNG_FEHLT;
  const neu = { ...bisher, ...teil };
  const fehler = aussendungsfehler(neu);
  if (fehler) return fehler;
  const andererAnlass = neu.anlass !== bisher.anlass;
  if (andererAnlass && (await liesKarten()).some(({ aussendungId }) => aussendungId === id)) {
    return 'Der Anlass steht fest, sobald die Aussendung eine Karte hat.';
  }
  // Auch ohne neue Gestaltung: Das Land am Ort steht in der Textsprache, und nicht jeder Spruch passt zu jedem Anlass.
  const auchGestaltung = teil.gestaltung !== undefined || andererAnlass || neu.textsprache !== bisher.textsprache;
  await aussendungen.aendere(id, {
    ...teil,
    ...(auchGestaltung && { gestaltung: ordneGestaltung(neu.gestaltung, neu, bisher.textsprache, teil.gestaltung !== undefined) }),
  });
  return '';
}

/** Leer heißt gelöscht, sonst steht da, warum nicht. Wirft bei Fehlern von Baserow, auch wenn das Löschrecht fehlt. */
export async function loescheAussendung(id: number): Promise<string> {
  const anzahl = (await liesKarten()).filter(({ aussendungId }) => aussendungId === id).length;
  if (anzahl) return `Diese Aussendung hat noch ${anzahl === 1 ? 'eine Karte' : `${anzahl} Karten`}. Löschen geht erst, wenn sie keine mehr hat.`;
  await ablagen().aussendungen.loesche(id);
  return '';
}

/* ---------- Karten anlegen ---------- */

/** So viele Karten entstehen höchstens auf einmal. */
export const HOECHSTENS_KARTEN = 100;

export type Anlegeergebnis = {
  /** Karten, die da sind, auch nach einem Fehler nachgezählt. `null` heißt: Auch das Nachzählen ist gescheitert. */
  angelegt: number | null;
  /** Personen, die hier schon eine Karte haben und nicht in `zweiteErlaubt` stehen. Dann ist nichts entstanden. */
  schon: readonly number[];
  /** Personen ohne Geburtstag bei einem Geburtstag, archivierte und gelöschte. Dann ist nichts entstanden. */
  gesperrt: readonly number[];
  /** Nur der Grund, die Zahl steht in `angelegt`. Bleibt leer, wenn nur `schon` gefüllt ist: Dann ist nachzufragen. */
  fehler: string;
};

/** Alles aus dem Browser. Doppelte und Ungültiges fallen weg. */
const leseNummern = (roh: readonly number[]) => [...new Set(Array.isArray(roh) ? roh : [])].filter((id) => Number.isSafeInteger(id) && id > 0);

/**
 * Legt je Person eine Karte an, samt Kurzlink. Geprüft wird am frischen Stand der Tabellen. Passt eine Person nicht,
 * entsteht keine einzige Karte. Wirft nicht, ein Ausfall steht in `fehler`.
 */
export async function legeKartenAn(aussendungId: number, personIds: readonly number[], zweiteErlaubt: readonly number[]): Promise<Anlegeergebnis> {
  const nichts = (fehler: string, betroffen: Partial<Pick<Anlegeergebnis, 'schon' | 'gesperrt'>> = {}): Anlegeergebnis => ({ angelegt: 0, schon: [], gesperrt: [], ...betroffen, fehler });
  const gewaehlt = leseNummern(personIds);
  if (!gewaehlt.length) return nichts('Bitte mindestens eine Person auswählen.');
  if (gewaehlt.length > HOECHSTENS_KARTEN) return nichts(`Höchstens ${HOECHSTENS_KARTEN} Karten auf einmal.`);
  try {
    const { personen, aussendungen, karten, vergeben, fehlendeFelder } = await liesAlles();
    verlangeFelder(fehlendeFelder, 'Karten', ['Person', 'Aussendung', 'Kuerzel', 'KuerzelAlt']);
    verlangeFelder(fehlendeFelder, 'Personen', ['Archiviert']);
    const aussendung = aussendungen.find(({ id }) => id === aussendungId);
    if (!aussendung) return nichts(AUSSENDUNG_FEHLT);
    if (!istJahr(aussendung.jahr)) return nichts('Der Aussendung fehlt das Jahr. Bitte erst eintragen.');

    const brauchtTag = anlassZu(aussendung.anlass).braucht === 'geburtstag';
    const passende = new Set(personen.filter((p) => p.name && !p.archiviert && (!brauchtTag || leseGeburtstag(p.geburtstag))).map(({ id }) => id));
    const gesperrt = gewaehlt.filter((id) => !passende.has(id));
    const mitKarte = new Set(karten.filter((karte) => karte.aussendungId === aussendungId).map(({ personId }) => personId));
    const erlaubt = new Set(leseNummern(zweiteErlaubt));
    const schon = gewaehlt.filter((id) => mitKarte.has(id) && !erlaubt.has(id));
    if (gesperrt.length) {
      const wer = gesperrt.length === 1 ? 'Eine Person ist' : `${gesperrt.length} Personen sind`;
      return nichts(`Es ist nichts angelegt. ${wer} archiviert oder gelöscht${brauchtTag ? ', oder der Geburtstag fehlt' : ''}.`, { schon, gesperrt });
    }
    if (schon.length) return nichts('', { schon });

    const neue = gewaehlt.map((personId) => {
      const kuerzel = neuerCode(vergeben);
      vergeben.add(kuerzel);
      return { kuerzel, personId, aussendungId };
    });
    const { anzahl, fehler } = await ablagen().karten.legeAn(neue);
    return { ...nichts(fehler), angelegt: anzahl };
  } catch (fehler) {
    return nichts(grundVon(fehler));
  }
}

/* ---------- Löschen ---------- */

/** Was der Dialog gezeigt hat: die Karten und je Karte, ob jemand den Link hatte und ob eine Antwort da war. */
export type Genannt = readonly { id: number; verschickt: boolean; antwort: boolean }[];

export type Loeschfolgen = {
  karten: Genannt;
  /** Karten, deren Link jemand hat. */
  verschickt: number;
  antworten: number;
};

export type Loeschergebnis =
  /** Auch wenn schon vorher nichts mehr da war, dann mit 0. */
  | { art: 'geloescht'; karten: number; antworten: number }
  /** Es kam etwas dazu, das niemand genannt hat. Nichts ist gelöscht. */
  | ({ art: 'veraltet' } & Loeschfolgen)
  | { art: 'abgebrochen'; geloeschteKarten: number; personDa: boolean; grund: string };

const hatAntwort = ({ antwort }: Versandkarte) => Boolean(leseAntwort(antwort).text);
const hatLink = (karte: Versandkarte) => karte.fest !== null || karte.festUnlesbar || mussFest(karte);

/** Was mit diesen Karten verloren geht, für den Dialog vor dem Löschen. `karten` geht danach als `genannt` zurück. */
export function loeschfolgen(karten: readonly Versandkarte[]): Loeschfolgen {
  return {
    karten: karten.map((karte) => ({ id: karte.id, verschickt: hatLink(karte), antwort: hatAntwort(karte) })),
    verschickt: karten.filter(hatLink).length,
    antworten: karten.filter(hatAntwort).length,
  };
}

/**
 * Ob jede Karte, jeder verschickte Link und jede Antwort im Dialog stand. Ist inzwischen weniger da, bleibt die Zustimmung
 * gültig. Fehlt eine Angabe, etwa aus einem Fenster mit einer älteren Fassung der App, gilt sie als nicht genannt.
 */
function istGenannt(karten: Genannt, genannt: Genannt): boolean {
  const zugestimmt = new Map((Array.isArray(genannt) ? genannt as Genannt : []).map((eintrag) => [eintrag?.id, eintrag]));
  return karten.every(({ id, verschickt, antwort }) => {
    const gezeigt = zugestimmt.get(id);
    return gezeigt !== undefined && (!verschickt || gezeigt.verschickt === true) && (!antwort || gezeigt.antwort === true);
  });
}

const abgebrochen = (grund: string, geloeschteKarten = 0): Loeschergebnis => ({ art: 'abgebrochen', geloeschteKarten, personDa: true, grund });

/** Löscht eine Karte samt Antwort, die Person bleibt. Wirft nicht, ein Ausfall kommt als `abgebrochen` zurück. */
export async function loescheKarte(id: number, genannt: Genannt): Promise<Loeschergebnis> {
  try {
    const { karten } = ablagen();
    await karten.pruefeLoeschrecht();
    // Erst jetzt lesen: Zwischen diesem Blick und dem Löschen soll keine andere Anfrage liegen.
    const karte = await karten.eine(id);
    if (!karte) return { art: 'geloescht', karten: 0, antworten: 0 };
    const folgen = loeschfolgen([karte]);
    if (!istGenannt(folgen.karten, genannt)) return { art: 'veraltet', ...folgen };
    const { anzahl, fehler } = await karten.loesche([id]);
    return fehler ? abgebrochen(fehler, anzahl ?? 0) : { art: 'geloescht', karten: 1, antworten: folgen.antworten };
  } catch (fehler) {
    return abgebrochen(grundVon(fehler));
  }
}

/**
 * Löscht eine archivierte Person mit allen Karten und Antworten. Zuerst gehen die Karten: Bricht es dazwischen ab, ist die
 * Person noch da, und ein zweiter Aufruf räumt den Rest auf. Wirft nicht, ein Ausfall kommt als `abgebrochen` zurück.
 */
export async function loeschePerson(id: number, genannt: Genannt): Promise<Loeschergebnis> {
  let geloeschteKarten = 0;
  try {
    const { personen, karten } = ablagen();
    await Promise.all([karten.pruefeLoeschrecht(), personen.pruefeLoeschrecht()]);
    const [person, alle] = await Promise.all([personen.eine(id), liesKarten()]);
    if (!person) return { art: 'geloescht', karten: 0, antworten: 0 };
    if (!person.archiviert) return abgebrochen('Endgültig löschen geht nur bei archivierten Personen.');
    const folgen = loeschfolgen(alle.filter(({ personId }) => personId === id));
    if (!istGenannt(folgen.karten, genannt)) return { art: 'veraltet', ...folgen };
    if (folgen.karten.length) {
      const { anzahl, fehler } = await karten.loesche(folgen.karten.map((karte) => karte.id));
      geloeschteKarten = anzahl ?? 0;
      if (fehler) return abgebrochen(fehler, geloeschteKarten);
    }
    await personen.loesche(id);
    return { art: 'geloescht', karten: folgen.karten.length, antworten: folgen.antworten };
  } catch (fehler) {
    return abgebrochen(grundVon(fehler), geloeschteKarten);
  }
}
