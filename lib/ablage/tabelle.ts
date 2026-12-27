import 'server-only';
import { FELDER, type Feldart, type Felder, type Rohfelder, type Rohzeile } from '@/lib/modell';

// Eine Tabelle des neuen Datenmodells: lesen, anlegen, ändern, löschen. Es gibt zwei Fassungen, eine gegen Baserow und
// eine im Arbeitsspeicher, die sich gleich verhält. Welche läuft, entscheidet `lib/daten.ts`.
//
// Kein Fehler von hier nennt den Inhalt einer Antwort. In ihr und in der Meldung eines Parsers stehen Namen und Nummern.

export type Tabellenzugriff = {
  /** `fehlendeFelder` bleibt leer, solange die Tabelle keine Zeile hat: Die Felder verrät nur eine gelesene Zeile. */
  alle(): Promise<{ zeilen: Rohzeile[]; fehlendeFelder: string[] }>;
  eine(id: number): Promise<Rohzeile | null>;
  /** Genau gleich, auch bei Groß- und Kleinschreibung. Nur für Textfelder. */
  finde(feld: string, wert: string): Promise<Rohzeile[]>;
  /** Ein Stapel, höchstens 200. Ganz oder gar nicht, außer die Antwort geht verloren. */
  legeAn(felder: Rohfelder[]): Promise<Rohzeile[]>;
  /** Liefert die ganze Zeile, wie sie nach dem Schreiben dasteht. `null` heißt: Es gab nichts zu schreiben. */
  aendere(id: number, felder: Rohfelder): Promise<Rohzeile | null>;
  /** Ein Stapel, höchstens 200. Fehlt eine der Zeilen, bleibt alles stehen. */
  loesche(ids: number[]): Promise<void>;
  /** Löscht nichts. Wirft mit dem Namen der Tabelle, wenn das Recht fehlt. */
  pruefeLoeschrecht(): Promise<void>;
};

/* ---------- Die drei Tabellen ---------- */

export type Tabellenname = keyof typeof FELDER;

const TABELLEN: Readonly<Record<Tabellenname, { titel: string; variable: string }>> = {
  personen: { titel: 'Personen', variable: 'BASEROW_TABLE_PERSONEN' },
  aussendungen: { titel: 'Aussendungen', variable: 'BASEROW_TABLE_AUSSENDUNGEN' },
  karten: { titel: 'Karten', variable: 'BASEROW_TABLE_KARTEN' },
};

/** Wohin die Verknüpfungen zeigen. Nur die Karten haben welche. */
const VERWEISZIELE: Readonly<Record<string, Tabellenname>> = { Person: 'personen', Aussendung: 'aussendungen' };

const FELDARTEN: Readonly<Record<Feldart, string>> = { text: 'Einzeiliger Text', long_text: 'Langer Text', link_row: 'Link zu Tabelle' };

const felderVon = (name: Tabellenname): Felder => FELDER[name];

/** Ein Feld, das der Code kennt, die Tabelle aber nicht. `typ` heißt so wie in Baserow. */
export type Feldhinweis = { tabelle: string; feld: string; typ: string };

export function feldhinweis(name: Tabellenname, feld: string): Feldhinweis {
  const art = felderVon(name)[feld];
  const ziel = VERWEISZIELE[feld];
  const typ = art ? FELDARTEN[art] : 'unbekanntes Feld';
  return { tabelle: TABELLEN[name].titel, feld, typ: art === 'link_row' && ziel ? `${typ} „${TABELLEN[ziel].titel}“` : typ };
}

const istObjekt = (wert: unknown): wert is Record<string, unknown> => typeof wert === 'object' && wert !== null && !Array.isArray(wert);
const istZeilennummer = (wert: unknown): wert is number => typeof wert === 'number' && Number.isSafeInteger(wert) && wert > 0;

/* ---------- Fehler ---------- */

/** Zugleich die Namen der vier Rechte eines Tokens in Baserow. */
type Vorgang = 'Lesen' | 'Anlegen' | 'Ändern' | 'Löschen';

type Fehlerangaben = { status?: number; code?: string; ungewiss?: boolean };

/** Fehler einer Tabelle. Der Text darf auf die Versandseite und ins Protokoll. */
export class Ablagefehler extends Error {
  /** 0 heißt: Es kam keine brauchbare Antwort, oder der Fehler stammt nicht von Baserow. */
  readonly status: number;
  /** Fehlercode von Baserow, etwa `ERROR_ROW_DOES_NOT_EXIST`, sonst leer. */
  readonly code: string;
  /** Der Schreibvorgang kann trotz des Fehlers gelungen sein. Dann hilft nur Nachsehen. */
  readonly ungewiss: boolean;

  constructor(meldung: string, { status = 0, code = '', ungewiss = false }: Fehlerangaben = {}) {
    super(meldung);
    this.name = 'Ablagefehler';
    this.status = status;
    this.code = code;
    this.ungewiss = ungewiss;
  }
}

const ZEILE_FEHLT = 'ERROR_ROW_DOES_NOT_EXIST';
const TABELLE_FEHLT = 'ERROR_TABLE_DOES_NOT_EXIST';
const SEITE_FEHLT = 'ERROR_INVALID_PAGE';

/** Diese Codes kommen auch mit 401, betreffen aber die verknüpfte Tabelle oder das Token selbst. */
const VERWEIS_GESPERRT: readonly string[] = ['ERROR_NO_PERMISSION_TO_LINKED_TABLE', 'ERROR_CANNOT_READ_LINKED_TABLE'];
const TOKEN_UNGUELTIG: readonly string[] = ['ERROR_TOKEN_DOES_NOT_EXIST', 'ERROR_INVALID_TOKEN_HEADER', 'ERROR_TOKEN_GROUP_MISMATCH', 'ERROR_USER_NOT_ACTIVE'];

/** Bei einem Stapel genügen die ersten Nummern, sonst füllen zweihundert die Meldung. */
const NUMMERN_IN_MELDUNG = 10;

function nenneStelle(name: Tabellenname, zeilen: readonly number[] = []): string {
  const tabelle = `Tabelle „${TABELLEN[name].titel}“`;
  if (!zeilen.length) return tabelle;
  const rest = zeilen.length - NUMMERN_IN_MELDUNG;
  const nummern = zeilen.slice(0, NUMMERN_IN_MELDUNG).join(', ');
  return `${tabelle}, ${zeilen.length === 1 ? 'Zeile' : 'Zeilen'} ${nummern}${rest > 0 ? ` und ${rest} weitere` : ''}`;
}

function beschreibeAblehnung(name: Tabellenname, vorgang: Vorgang, zeilen: readonly number[] | undefined, status: number, code: string): string {
  const stelle = nenneStelle(name, zeilen);
  const kennung = [status, code].filter(Boolean).join(' ');
  if (status !== 401) return `Baserow meldet beim ${vorgang} einen Fehler: ${kennung}, ${stelle}.`;
  if (VERWEIS_GESPERRT.includes(code)) {
    return `Dem Baserow-Token fehlt das Recht „Lesen“ für eine verknüpfte Tabelle: ${kennung} beim ${vorgang}, ${stelle}.`;
  }
  if (TOKEN_UNGUELTIG.includes(code)) {
    return `Baserow nimmt das Token nicht an. Es braucht hier das Recht „${vorgang}“: ${kennung}, ${stelle}.`;
  }
  return `Dem Baserow-Token fehlt das Recht „${vorgang}“: ${kennung}, ${stelle}.`;
}

/** Leer heißt: Kein Feld fehlt. */
export function meldeFehlendeFelder(name: Tabellenname, felder: readonly string[]): string {
  if (!felder.length) return '';
  const namen = felder.map((feld) => `„${feld}“ (${feldhinweis(name, feld).typ})`).join(', ');
  return `In der Baserow-Tabelle „${TABELLEN[name].titel}“ fehlt: ${namen}. Dieser Teil ist nicht gespeichert, alles andere schon.`;
}

/**
 * Baserow nimmt unbekannte Felder an und lässt sie wortlos fallen. Ohne diesen Abgleich meldete die App Erfolg, obwohl
 * ein Feld in der Tabelle fehlt.
 */
function pruefeFelder(name: Tabellenname, gesendet: readonly string[], kommtAn: (feld: string) => boolean): void {
  const meldung = meldeFehlendeFelder(name, gesendet.filter((feld) => !kommtAn(feld)));
  if (meldung) throw new Ablagefehler(meldung);
}

/** Jeder Feldname einmal, der in einer der Zeilen vorkommt. */
export const feldnamen = (zeilen: readonly Rohfelder[]): string[] => [...new Set(zeilen.flatMap((zeile) => Object.keys(zeile)))];

/* ---------- Gemeinsame Grenzen ---------- */

/** So viele Zeilen nimmt Baserow je Seite und je Stapel. */
const STAPEL = 200;

/** Weiter reicht keine Liste dieser App. Ein Fehler ist besser als eine still gekürzte Liste: Ihr fehlten vergebene Codes. */
const SEITEN = 50;

function pruefeStapel(anzahl: number): void {
  if (anzahl > STAPEL) throw new Error(`Höchstens ${STAPEL} Zeilen auf einmal.`);
}

/** Die Nummer kommt aus der Adresse oder vom Browser und wird Teil des Pfads. */
function pruefeNummern(ids: readonly number[]): void {
  if (!ids.every(istZeilennummer)) throw new Error('Ungültige Zeilennummer.');
}

/** Bei leerem Wert filtert Baserow gar nicht und lieferte die ganze Tabelle. */
function pruefeSuche(name: Tabellenname, feld: string, wert: string): void {
  const art = felderVon(name)[feld];
  if (!art || art === 'link_row') throw new Error(`Nach dem Feld „${feld}“ lässt sich nicht suchen.`);
  if (!wert) throw new Error('Die Suche braucht einen Wert.');
}

// Next.js bündelt Seiten und Route Handler getrennt und lädt Module in der Entwicklung neu. Was es je Prozess nur einmal
// geben darf, hängt deshalb an `globalThis`, wie die Beispieldaten in `daten/beispiel.ts`.
type Speichertabelle = { zeilen: Map<number, Rohfelder>; naechste: number };
const prozess = globalThis as typeof globalThis & {
  ablagePlaetze?: { belegt: number; wartend: (() => void)[] };
  ablageSpeicher?: Partial<Record<Tabellenname, Speichertabelle>>;
};

/* ---------- Baserow ---------- */

/** Mehr Anfragen zugleich nimmt Baserow Cloud nicht an. */
const PLAETZE = 10;

/** Der Platz bleibt belegt, bis die Antwort ganz gelesen ist. Wer fertig ist, reicht ihn direkt an den Nächsten weiter. */
async function mitPlatz<T>(tu: () => Promise<T>): Promise<T> {
  const plaetze = (prozess.ablagePlaetze ??= { belegt: 0, wartend: [] });
  if (plaetze.belegt < PLAETZE) plaetze.belegt += 1;
  else await new Promise<void>((weiter) => { plaetze.wartend.push(weiter); });
  try {
    return await tu();
  } finally {
    const naechster = plaetze.wartend.shift();
    if (naechster) naechster();
    else plaetze.belegt -= 1;
  }
}

/** Nach so vielen ms gilt eine Anfrage als gescheitert. Schreiben darf länger dauern: Danach ist der Stand ungewiss. */
const GEDULD: Readonly<Record<Vorgang, number>> = { Lesen: 15_000, Anlegen: 30_000, Ändern: 30_000, Löschen: 30_000 };

type Auftrag = {
  vorgang: Vorgang;
  methode: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** Was nach der Tabellennummer kommt. */
  pfad: string;
  /** Betroffene Zeilen, nur für die Fehlermeldung. */
  zeilen?: readonly number[];
  inhalt?: Rohfelder;
};

/** Nur der Code. Daneben steht in `detail` manchmal, was gesendet wurde. */
async function leseFehlercode(antwort: Response): Promise<string> {
  try {
    const daten: unknown = await antwort.json();
    const code = istObjekt(daten) ? daten.error : '';
    return typeof code === 'string' && /^ERROR_[A-Z0-9_]{1,80}$/.test(code) ? code : '';
  } catch {
    // Etwa eine HTML-Seite vor Baserow. Der Status sagt dann genug.
    return '';
  }
}

export type Baserowzugang = {
  /** Ohne Schrägstrich am Ende. */
  adresse: string;
  token: string;
  /** Nummer der Tabelle. Fehlt sie, scheitert jeder Zugriff mit dem Namen der Variable. */
  nummer: string;
};

export function baserowTabelle(name: Tabellenname, { adresse, token, nummer }: Baserowzugang): Tabellenzugriff {
  const ohneAntwort = ({ vorgang, zeilen }: Auftrag, status = 0) => new Ablagefehler(
    `Baserow gibt beim ${vorgang} keine brauchbare Antwort: ${status ? `${status}, ` : ''}${nenneStelle(name, zeilen)}.`,
    { status, ungewiss: vorgang !== 'Lesen' },
  );

  async function sende(auftrag: Auftrag): Promise<unknown> {
    const { vorgang, methode, pfad, zeilen, inhalt } = auftrag;
    let antwort: Response;
    try {
      antwort = await fetch(`${adresse}/api/database/rows/table/${nummer}/${pfad}`, {
        method: methode,
        cache: 'no-store',
        headers: { Authorization: `Token ${token}`, 'Content-Type': 'application/json' },
        ...(inhalt && { body: JSON.stringify(inhalt) }),
        signal: AbortSignal.timeout(GEDULD[vorgang]),
      });
    } catch {
      // Zeit abgelaufen oder keine Verbindung. Für die App ist beides dasselbe.
      throw ohneAntwort(auftrag);
    }
    if (!antwort.ok) {
      const code = await leseFehlercode(antwort);
      // Ab 500 kann der Fehler von einem Server vor Baserow stammen, während Baserow noch schreibt.
      const ungewiss = vorgang !== 'Lesen' && antwort.status >= 500;
      throw new Ablagefehler(beschreibeAblehnung(name, vorgang, zeilen, antwort.status, code), { status: antwort.status, code, ungewiss });
    }
    if (antwort.status === 204) return null;
    try {
      return await antwort.json();
    } catch {
      // Die Meldung des Parsers zitiert den Inhalt.
      throw ohneAntwort(auftrag, antwort.status);
    }
  }

  async function frage(auftrag: Auftrag): Promise<unknown> {
    if (!/^\d+$/.test(nummer)) throw new Ablagefehler(`Die Nummer der Baserow-Tabelle „${TABELLEN[name].titel}“ fehlt oder ist keine Zahl. Sie steht in ${TABELLEN[name].variable}.`);
    return mitPlatz(() => sende(auftrag));
  }

  function leseZeile(wert: unknown, auftrag: Auftrag): Rohzeile {
    if (!istObjekt(wert) || !istZeilennummer(wert.id)) throw ohneAntwort(auftrag);
    return { ...wert, id: wert.id };
  }

  function leseZeilen(daten: unknown, unter: 'results' | 'items', auftrag: Auftrag): Rohzeile[] {
    const liste = istObjekt(daten) ? daten[unter] : null;
    if (!Array.isArray(liste)) throw ohneAntwort(auftrag);
    return liste.map((zeile) => leseZeile(zeile, auftrag));
  }

  /**
   * Alle Seiten einmal. `null` heißt: Die Tabelle hat sich dabei verändert. Kommt beim Blättern eine Zeile dazu oder fällt
   * eine weg, verrutschen die Seiten, und eine Zeile fehlt oder kommt doppelt.
   *
   * Die Summe am Ende allein genügt nicht: Fällt vorn eine Zeile weg, fehlt eine andere, und beide Zahlen stimmen wieder
   * überein. Deshalb muss Baserow auch auf jeder Seite dieselbe Zahl melden.
   */
  async function leseEinmal(filter: string): Promise<Rohzeile[] | null> {
    const zeilen: Rohzeile[] = [];
    let gemeldet: number | undefined;
    for (let seite = 1; seite <= SEITEN; seite += 1) {
      const auftrag: Auftrag = { vorgang: 'Lesen', methode: 'GET', pfad: `?user_field_names=true&size=${STAPEL}&page=${seite}${filter}` };
      let daten: unknown;
      try {
        daten = await frage(auftrag);
      } catch (fehler) {
        // Die vorige Seite nannte noch eine nächste. Inzwischen sind ihre Zeilen weg.
        if (seite > 1 && fehler instanceof Ablagefehler && fehler.code === SEITE_FEHLT) return null;
        throw fehler;
      }
      zeilen.push(...leseZeilen(daten, 'results', auftrag));
      if (!istObjekt(daten) || typeof daten.count !== 'number') throw ohneAntwort(auftrag);
      gemeldet ??= daten.count;
      if (daten.count !== gemeldet) return null;
      if (!daten.next) return new Set(zeilen.map(({ id }) => id)).size === gemeldet ? zeilen : null;
    }
    throw new Ablagefehler(`Die Baserow-Tabelle „${TABELLEN[name].titel}“ hat mehr als ${SEITEN * STAPEL} Zeilen.`);
  }

  /** Eine übersehene Zeile gälte als gelöscht, ihr Code als frei und ihr Bild als ungenutzt. Dann lieber gar keine Liste. */
  async function leseSeiten(filter = ''): Promise<Rohzeile[]> {
    const zeilen = await leseEinmal(filter) ?? await leseEinmal(filter);
    if (!zeilen) throw new Ablagefehler(`Die Baserow-Tabelle „${TABELLEN[name].titel}“ hat sich beim Lesen zweimal verändert. Bitte gleich noch einmal versuchen.`);
    return zeilen;
  }

  return {
    async alle() {
      const zeilen = await leseSeiten();
      const erste = zeilen[0];
      // Baserow liefert jedes Feld der Tabelle mit, auch leer. Fehlt der Schlüssel, gibt es das Feld nicht.
      return { zeilen, fehlendeFelder: erste ? Object.keys(felderVon(name)).filter((feld) => !(feld in erste)) : [] };
    },

    async eine(id) {
      if (!istZeilennummer(id)) return null;
      const auftrag: Auftrag = { vorgang: 'Lesen', methode: 'GET', pfad: `${id}/?user_field_names=true`, zeilen: [id] };
      try {
        return leseZeile(await frage(auftrag), auftrag);
      } catch (fehler) {
        // Fehlt die ganze Tabelle, meldet Baserow auch das mit 404. Das heißt nicht, dass es die Zeile nicht gibt.
        if (fehler instanceof Ablagefehler && fehler.status === 404 && fehler.code !== TABELLE_FEHLT) return null;
        throw fehler;
      }
    },

    async finde(feld, wert) {
      pruefeSuche(name, feld, wert);
      const zeilen = await leseSeiten(`&filter__${feld}__equal=${encodeURIComponent(wert)}`);
      // Baserow vergleicht schon genau. Der zweite Vergleich fängt ab, dass es einen Filter übergeht.
      return zeilen.filter((zeile) => String(zeile[feld] ?? '').trim() === wert);
    },

    async legeAn(felder) {
      pruefeStapel(felder.length);
      if (!felder.length) return [];
      const auftrag: Auftrag = { vorgang: 'Anlegen', methode: 'POST', pfad: 'batch/?user_field_names=true', inhalt: { items: felder } };
      const zeilen = leseZeilen(await frage(auftrag), 'items', auftrag);
      if (zeilen.length !== felder.length) throw ohneAntwort(auftrag);
      pruefeFelder(name, feldnamen(felder), (feld) => zeilen.every((zeile) => feld in zeile));
      return zeilen;
    },

    async aendere(id, felder) {
      pruefeNummern([id]);
      const gesendet = Object.keys(felder);
      if (!gesendet.length) return null;
      const auftrag: Auftrag = { vorgang: 'Ändern', methode: 'PATCH', pfad: `${id}/?user_field_names=true`, zeilen: [id], inhalt: felder };
      const zeile = leseZeile(await frage(auftrag), auftrag);
      pruefeFelder(name, gesendet, (feld) => feld in zeile);
      return zeile;
    },

    async loesche(ids) {
      const zeilen = [...new Set(ids)];
      pruefeNummern(zeilen);
      pruefeStapel(zeilen.length);
      if (!zeilen.length) return;
      await frage({ vorgang: 'Löschen', methode: 'POST', pfad: 'batch-delete/', zeilen, inhalt: { items: zeilen } });
    },

    async pruefeLoeschrecht() {
      try {
        // Baserow prüft erst das Recht und sucht dann die Zeile. Die Nummern beginnen bei 1, eine Zeile 0 gibt es nie.
        await frage({ vorgang: 'Löschen', methode: 'DELETE', pfad: '0/' });
      } catch (fehler) {
        // Nur dieser Code belegt das Recht. Ein 404 ohne ihn kommt nicht von der Tabelle, etwa bei falscher Adresse.
        if (fehler instanceof Ablagefehler && fehler.code === ZEILE_FEHLT) return;
        throw fehler;
      }
    },
  };
}

/* ---------- Arbeitsspeicher ---------- */

/** Versteht beide Formen einer Verknüpfung: `{ id, value }` wie gelesen und die bloße Nummer wie geschrieben. */
const leseVerweise = (wert: unknown): number[] =>
  Array.isArray(wert) ? wert.map((eintrag: unknown) => (istObjekt(eintrag) ? eintrag.id : eintrag)).filter(istZeilennummer) : [];

/** Behält nur Felder der Tabelle, wie Baserow. */
const nimmFelder = (name: Tabellenname, felder: Rohfelder): Rohfelder =>
  Object.fromEntries(Object.entries(felderVon(name)).flatMap(([feld, art]) =>
    feld in felder ? [[feld, art === 'link_row' ? leseVerweise(felder[feld]) : String(felder[feld] ?? '')]] : []));

function legeSpeicherAn(name: Tabellenname, start: readonly Rohzeile[]): Speichertabelle {
  const zeilen = new Map(start.map((zeile) => [zeile.id, nimmFelder(name, zeile)]));
  return { zeilen, naechste: Math.max(0, ...zeilen.keys()) + 1 };
}

/**
 * Dieselbe Tabelle im Arbeitsspeicher, für Beispieldaten. Änderungen gelten bis zum Neustart. Die Startzeilen zählen nur
 * beim ersten Aufruf je Prozess, danach gilt der gemerkte Stand.
 */
export function speicherTabelle(name: Tabellenname, start: readonly Rohzeile[]): Tabellenzugriff {
  const speicher = (prozess.ablageSpeicher ??= {});
  const tabelle = (speicher[name] ??= legeSpeicherAn(name, start));

  /** Eine Verknüpfung zu einer gelöschten Zeile verschwindet auch in Baserow. `value` ist das Hauptfeld der anderen Zeile. */
  function zeigeVerweise(feld: string, ids: readonly number[]): { id: number; value: string }[] {
    const zielname = VERWEISZIELE[feld];
    const ziel = zielname && speicher[zielname];
    if (!zielname || !ziel) return ids.map((id) => ({ id, value: '' }));
    const [hauptfeld = ''] = Object.keys(felderVon(zielname));
    return ids.filter((id) => ziel.zeilen.has(id)).map((id) => ({ id, value: String(ziel.zeilen.get(id)?.[hauptfeld] ?? '') }));
  }

  /** Baserow liefert jedes Feld mit, auch leer. Daran erkennt `karteAusFeldern()`, dass es das Feld `Fest` gibt. */
  const zeige = (id: number, felder: Rohfelder): Rohzeile => ({
    ...Object.fromEntries(Object.entries(felderVon(name)).map(([feld, art]) =>
      [feld, art === 'link_row' ? zeigeVerweise(feld, leseVerweise(felder[feld])) : felder[feld] ?? ''])),
    id,
  });

  const zeigeAlle = () => [...tabelle.zeilen].map(([id, felder]) => zeige(id, felder));
  const kenntFeld = (feld: string) => feld in felderVon(name);

  function verlange(vorgang: Vorgang, ids: readonly number[]): void {
    if (ids.every((id) => tabelle.zeilen.has(id))) return;
    throw new Ablagefehler(beschreibeAblehnung(name, vorgang, ids, 404, ZEILE_FEHLT), { status: 404, code: ZEILE_FEHLT });
  }

  return {
    async alle() {
      return { zeilen: zeigeAlle(), fehlendeFelder: [] };
    },

    async eine(id) {
      const felder = tabelle.zeilen.get(id);
      return felder ? zeige(id, felder) : null;
    },

    async finde(feld, wert) {
      pruefeSuche(name, feld, wert);
      return zeigeAlle().filter((zeile) => String(zeile[feld]).trim() === wert);
    },

    async legeAn(felder) {
      pruefeStapel(felder.length);
      const ids = felder.map((eine) => {
        const id = tabelle.naechste;
        tabelle.naechste += 1;
        tabelle.zeilen.set(id, nimmFelder(name, eine));
        return id;
      });
      pruefeFelder(name, feldnamen(felder), kenntFeld);
      return ids.map((id) => zeige(id, tabelle.zeilen.get(id) ?? {}));
    },

    async aendere(id, felder) {
      pruefeNummern([id]);
      if (!Object.keys(felder).length) return null;
      verlange('Ändern', [id]);
      const danach = { ...tabelle.zeilen.get(id), ...nimmFelder(name, felder) };
      tabelle.zeilen.set(id, danach);
      pruefeFelder(name, Object.keys(felder), kenntFeld);
      return zeige(id, danach);
    },

    async loesche(ids) {
      pruefeNummern(ids);
      pruefeStapel(new Set(ids).size);
      verlange('Löschen', ids);
      for (const id of ids) tabelle.zeilen.delete(id);
    },

    async pruefeLoeschrecht() {
      // Im Arbeitsspeicher gibt es keine Rechte.
    },
  };
}

/* ---------- Zeilen als Typen ---------- */

type Umwandlung<T> = { ausFeldern: (id: number, felder: Rohfelder) => T; alsFelder: (teil: Partial<T>) => Rohfelder };

/** Was Personen, Aussendungen und Karten gemeinsam haben. */
export type Zeilenablage<T extends { id: number }> = {
  /** Alle Zeilen, auch leere und solche ohne Namen. */
  alle(): Promise<{ liste: T[]; fehlendeFelder: Feldhinweis[] }>;
  eine(id: number): Promise<T | null>;
  /** Liefert die Nummer der neuen Zeile. */
  legeAn(neu: Partial<Omit<T, 'id'>>): Promise<number>;
  /** Schreibt nur, was angegeben ist. Liefert die ganze Zeile danach, `null` heißt: Es gab nichts zu schreiben. */
  aendere(id: number, teil: Partial<Omit<T, 'id'>>): Promise<T | null>;
  /** Gelingt auch, wenn die Zeile schon weg ist. */
  loesche(id: number): Promise<void>;
  pruefeLoeschrecht(): Promise<void>;
};

export function zeilenablage<T extends { id: number }>(name: Tabellenname, zugriff: Tabellenzugriff, { ausFeldern, alsFelder }: Umwandlung<T>): Zeilenablage<T> {
  // TypeScript erkennt nicht, dass `Partial<Omit<T, 'id'>>` in `Partial<T>` passt, solange T offen ist.
  const felderAus = (teil: Partial<Omit<T, 'id'>>) => alsFelder(teil as Partial<T>);

  return {
    async alle() {
      const { zeilen, fehlendeFelder } = await zugriff.alle();
      return { liste: zeilen.map((zeile) => ausFeldern(zeile.id, zeile)), fehlendeFelder: fehlendeFelder.map((feld) => feldhinweis(name, feld)) };
    },

    async eine(id) {
      const zeile = await zugriff.eine(id);
      return zeile && ausFeldern(zeile.id, zeile);
    },

    async legeAn(neu) {
      try {
        const [zeile] = await zugriff.legeAn([felderAus(neu)]);
        if (!zeile) throw new Error('Es ist keine Zeile entstanden.');
        return zeile.id;
      } catch (fehler) {
        // Anders als Karten haben diese Zeilen keinen Code, an dem sich die neue wiedererkennen ließe.
        if (!(fehler instanceof Ablagefehler) || !fehler.ungewiss) throw fehler;
        const { status, code, ungewiss } = fehler;
        throw new Ablagefehler(`${fehler.message} Vielleicht ist die Zeile trotzdem angelegt. Bitte erst nachsehen, dann noch einmal versuchen.`, { status, code, ungewiss });
      }
    },

    async aendere(id, teil) {
      const zeile = await zugriff.aendere(id, felderAus(teil));
      return zeile && ausFeldern(zeile.id, zeile);
    },

    async loesche(id) {
      try {
        await zugriff.loesche([id]);
      } catch (fehler) {
        if (!(fehler instanceof Ablagefehler)) throw fehler;
        // Ging nur die Antwort verloren oder war jemand schneller, ist das Ziel erreicht. Scheitert auch das Nachsehen,
        // zählt der erste Fehler.
        const nochDa = await zugriff.eine(id).then(Boolean, () => true);
        if (nochDa) throw fehler;
      }
    },

    pruefeLoeschrecht: () => zugriff.pruefeLoeschrecht(),
  };
}
