import 'server-only';
import { BEISPIELE } from '@/daten/beispiel';
import { STANDARD_SPRACHE, leseSprache } from './sprache';
import { planeUmzug } from './text';
import { CODE_MUSTER, KUERZEL_MUSTER, type Empfaenger, type Typ } from './typen';

const BASIS = (process.env.BASEROW_API_URL ?? 'https://api.baserow.io').replace(/\/$/, '');
const TOKEN = process.env.BASEROW_TOKEN ?? '';
const TABELLE = process.env.BASEROW_TABLE_GRUESSE ?? '';

/** Ohne Token und Tabelle läuft die App mit Beispieldaten im Arbeitsspeicher. */
export const baserowAktiv = Boolean(TOKEN && TABELLE);

/**
 * Alte Kürzel ziehen in der echten Tabelle nur aus der veröffentlichten Fassung heraus um. Eine
 * Vercel-Vorschau oder ein lokaler Start würde sonst Links ersetzen, die die noch laufende Fassung
 * nicht mehr findet. `VERCEL_ENV` setzt Vercel selbst.
 */
const umzugErlaubt = !baserowAktiv || process.env.VERCEL_ENV === 'production';

// Feldnamen in Baserow. Alle Felder als Text anlegen (siehe README).
const FELD = {
  name: 'Name',
  typ: 'Typ',
  sprache: 'Sprache',
  geburtstag: 'Geburtstag',
  vorgaenger: 'Vorgaenger',
  telefon: 'Telefon',
  link: 'Link',
  kuerzel: 'Kuerzel',
  kuerzelAlt: 'KuerzelAlt',
  anschreiben: 'Anschreiben',
  gruss: 'Gruss',
  status: 'Status',
  angeschrieben: 'Angeschrieben',
  geoeffnet: 'Geoeffnet',
  aufrufe: 'Aufrufe',
  danke: 'Danke',
  antwort: 'Antwort',
  notiz: 'Notiz',
  karte: 'Karte',
} as const;

const LANGE_FELDER: string[] = [FELD.anschreiben, FELD.gruss, FELD.antwort, FELD.notiz, FELD.karte];

/** Feldtyp, wie er in Baserow heißt, für Hinweise auf fehlende Felder. */
export function feldTyp(feld: string): string {
  return LANGE_FELDER.includes(feld) ? 'Langer Text' : 'Einzeiliger Text';
}

/** Was außer dem Typ noch zu einem Feld zu sagen ist, wenn es fehlt. */
const FELDHINWEISE: Record<string, string> = {
  [FELD.sprache]: 'Werte: de, en oder es, leer heißt Deutsch. Solange das Feld fehlt, bleiben alle Karten deutsch.',
  [FELD.geburtstag]: 'Form: 28.12. oder 28.12.1970, leer heißt unbekannt. Solange das Feld fehlt, gibt es keine Geburtstagskarten.',
  [FELD.vorgaenger]: 'Füllt die App: Es verbindet die Geburtstagskarten einer Person über die Jahre.',
};

export function feldHinweis(feld: string): string {
  return FELDHINWEISE[feld] ?? '';
}

type Zeile = Record<string, unknown> & { id: number };

function text(wert: unknown): string {
  if (wert == null) return '';
  if (typeof wert === 'object') {
    const v = (wert as { value?: unknown }).value;
    return v == null ? '' : String(v);
  }
  return String(wert).trim();
}

function leseTyp(wert: string): Typ {
  const anfang = wert.charAt(0).toLowerCase();
  return anfang === 'p' ? 'person' : anfang === 'f' ? 'familie' : '';
}

const TYP_IN_BASEROW: Record<Typ, string> = { person: 'Person', familie: 'Familie', '': '' };

function ausZeile(z: Zeile): Empfaenger {
  return {
    id: z.id,
    name: text(z[FELD.name]),
    typ: leseTyp(text(z[FELD.typ])),
    // Fehlt der Schlüssel, gibt es das Feld nicht, siehe `antwort`. Leer und Unbekanntes heißen Deutsch.
    sprache: FELD.sprache in z ? leseSprache(text(z[FELD.sprache])) : null,
    geburtstag: FELD.geburtstag in z ? text(z[FELD.geburtstag]) : null,
    vorgaenger: FELD.vorgaenger in z ? text(z[FELD.vorgaenger]) : null,
    telefon: text(z[FELD.telefon]),
    link: text(z[FELD.link]),
    kuerzel: text(z[FELD.kuerzel]),
    kuerzelAlt: text(z[FELD.kuerzelAlt]),
    anschreiben: text(z[FELD.anschreiben]),
    gruss: text(z[FELD.gruss]),
    status: text(z[FELD.status]),
    angeschrieben: text(z[FELD.angeschrieben]),
    geoeffnet: text(z[FELD.geoeffnet]),
    aufrufe: Number.parseInt(text(z[FELD.aufrufe]), 10) || 0,
    danke: text(z[FELD.danke]),
    // Baserow liefert jedes Feld der Tabelle mit, auch leer. Fehlt der Schlüssel, gibt es das Feld nicht.
    antwort: FELD.antwort in z ? text(z[FELD.antwort]) : null,
    notiz: text(z[FELD.notiz]),
    karte: text(z[FELD.karte]),
  };
}

class BaserowFehler extends Error {
  constructor(readonly status: number, inhalt: string) {
    super(`Baserow ${status}: ${inhalt.slice(0, 300)}`);
  }
}

async function anfrage<T>(pfad: string, init?: RequestInit): Promise<T> {
  const antwort = await fetch(`${BASIS}/api/database/rows/table/${TABELLE}/${pfad}`, {
    ...init,
    cache: 'no-store',
    headers: { Authorization: `Token ${TOKEN}`, 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!antwort.ok) throw new BaserowFehler(antwort.status, await antwort.text().catch(() => ''));
  return (await antwort.json()) as T;
}

/**
 * Baserow nimmt unbekannte Felder an und lässt sie wortlos fallen. Ohne diesen Abgleich meldete die
 * App Erfolg, obwohl ein Feld in der Tabelle fehlt.
 */
async function schreibe(pfad: string, methode: 'PATCH' | 'POST', aenderung: Aenderung): Promise<void> {
  const felder = alsFelder(aenderung);
  const zeile = await anfrage<Zeile>(`${pfad}?user_field_names=true`, { method: methode, body: JSON.stringify(felder) });
  const fehlt = Object.keys(felder).filter((feld) => !(feld in zeile));
  if (fehlt.length) {
    const namen = fehlt.map((feld) => `„${feld}“ (${feldTyp(feld)})`).join(', ');
    throw new Error(`In der Baserow-Tabelle fehlt: ${namen}. Dieser Teil ist nicht gespeichert, alles andere schon.`);
  }
}

export type Tabelle = {
  liste: Empfaenger[];
  /** Felder, die der Code kennt, die Tabelle aber nicht. */
  fehlendeFelder: string[];
  /** Alle vergebenen Codes und Kürzel, auch alte und solche aus Zeilen ohne Namen. */
  vergeben: Set<string>;
};

export async function ladeTabelle(): Promise<Tabelle> {
  let alle: Empfaenger[];
  let fehlendeFelder: string[] = [];
  if (baserowAktiv) {
    const zeilen: Zeile[] = [];
    let seite = 1;
    for (;;) {
      const daten = await anfrage<{ results: Zeile[]; next: string | null }>(
        `?user_field_names=true&size=200&page=${seite}`,
      );
      zeilen.push(...daten.results);
      if (!daten.next || seite > 50) break;
      seite += 1;
    }
    const erste = zeilen[0];
    if (erste) fehlendeFelder = Object.values(FELD).filter((feld) => !(feld in erste));
    alle = zeilen.map(ausZeile);
  } else {
    alle = BEISPIELE.map((e) => ({ ...e }));
  }
  return {
    liste: alle.filter((e) => e.name),
    fehlendeFelder,
    vergeben: new Set(alle.flatMap((e) => [e.kuerzel, e.kuerzelAlt]).filter(Boolean)),
  };
}

/** Ob sich die Sprache einer Karte wählen lässt. Ohne das Feld `Sprache` ließe Baserow die Angabe wortlos fallen. */
export function sprachfeldDa(tabelle: Tabelle): boolean {
  return !tabelle.fehlendeFelder.includes(FELD.sprache);
}

/** Ob es Geburtstagskarten geben kann. Ohne das Feld `Geburtstag` ginge der Tag beim Anlegen wortlos verloren. */
export function geburtstagsfeldDa(tabelle: Tabelle): boolean {
  return !tabelle.fehlendeFelder.includes(FELD.geburtstag);
}

/**
 * Gibt Zeilen ohne Kürzel einen Code und zieht alte Kürzel um. Beim ersten Fehler ist Schluss, der
 * nächste Aufruf macht weiter. `liste` zeigt nur, was wirklich gespeichert ist.
 */
export async function vergibCodes(tabelle: Tabelle): Promise<string> {
  const altFeldDa = !tabelle.fehlendeFelder.includes(FELD.kuerzelAlt);
  for (const e of tabelle.liste) {
    const umzug = planeUmzug(e, { altFeldDa, erlaubt: umzugErlaubt, vergeben: tabelle.vergeben });
    if (!umzug) continue;
    try {
      // Beide Felder in einem PATCH, sonst könnte das alte Kürzel zwischen zwei Anfragen verloren gehen.
      await aendereEmpfaenger(e.id, umzug);
    } catch (fehler) {
      const grund = fehler instanceof Error ? fehler.message : 'unbekannter Fehler';
      return `Kurzlink für „${e.name}“ nicht vergeben${e.kuerzel ? ` (bisheriges Kürzel: ${e.kuerzel})` : ''}. ${grund}`;
    }
    Object.assign(e, umzug);
    tabelle.vergeben.add(umzug.kuerzel);
  }
  return '';
}

/** Sagt, wie viele alte Kürzel nicht umziehen dürfen und warum. `null` heißt: keine. */
export function umzugGesperrt(tabelle: Tabelle): { anzahl: number; grund: 'feld' | 'fassung' } | null {
  const feldFehlt = tabelle.fehlendeFelder.includes(FELD.kuerzelAlt);
  const anzahl = tabelle.liste.filter((e) => e.kuerzel && !CODE_MUSTER.test(e.kuerzel) && !e.kuerzelAlt).length;
  if (!anzahl || (!feldFehlt && umzugErlaubt)) return null;
  return { anzahl, grund: feldFehlt ? 'feld' : 'fassung' };
}

const istZeilenId = (id: number) => Number.isSafeInteger(id) && id > 0;

export async function empfaengerPerId(id: number): Promise<Empfaenger | null> {
  // Die ID kommt aus der Adresse oder vom Browser und wird Teil des Pfads.
  if (!istZeilenId(id)) return null;
  if (!baserowAktiv) {
    const treffer = BEISPIELE.find((e) => e.id === id);
    return treffer ? { ...treffer } : null;
  }
  try {
    return ausZeile(await anfrage<Zeile>(`${id}/?user_field_names=true`));
  } catch (fehler) {
    if (fehler instanceof BaserowFehler && fehler.status === 404) return null;
    throw fehler;
  }
}

async function suche(schluessel: 'kuerzel' | 'kuerzelAlt', kuerzel: string): Promise<Empfaenger | null> {
  const passt = (e: Empfaenger) => e[schluessel] === kuerzel;
  if (!baserowAktiv) {
    const treffer = BEISPIELE.find(passt);
    return treffer ? { ...treffer } : null;
  }
  const daten = await anfrage<{ results: Zeile[] }>(
    `?user_field_names=true&size=2&filter__${FELD[schluessel]}__equal=${encodeURIComponent(kuerzel)}`,
  );
  return daten.results.map(ausZeile).find(passt) ?? null;
}

/** Findet eine Person über ihren Code oder über das alte Kürzel aus einem schon verschickten Link. */
export async function empfaengerPerKuerzel(kuerzel: string): Promise<Empfaenger | null> {
  if (!KUERZEL_MUSTER.test(kuerzel)) return null;
  const treffer = await suche('kuerzel', kuerzel);
  if (treffer) return treffer;
  try {
    return await suche('kuerzelAlt', kuerzel);
  } catch (fehler) {
    // Solange das Feld in Baserow fehlt, scheitert diese Suche. Das darf keine Karte lahmlegen.
    console.error('Suche nach altem Kürzel fehlgeschlagen', fehler);
    return null;
  }
}

export type Aenderung = Partial<Omit<Empfaenger, 'id'>>;

function alsFelder(a: Aenderung): Record<string, string> {
  const felder: Record<string, string> = {};
  for (const [schluessel, wert] of Object.entries({ ...a, typ: a.typ === undefined ? undefined : TYP_IN_BASEROW[a.typ] })) {
    if (wert === undefined || wert === null) continue;
    felder[FELD[schluessel as keyof typeof FELD]] = String(wert);
  }
  return felder;
}

export async function aendereEmpfaenger(id: number, a: Aenderung): Promise<void> {
  if (!istZeilenId(id)) throw new Error('Ungültige Zeilennummer.');
  if (!baserowAktiv) {
    const e = BEISPIELE.find((b) => b.id === id);
    if (!e) throw new Error('Diese Zeile gibt es nicht.');
    Object.assign(e, a);
    return;
  }
  await schreibe(`${id}/`, 'PATCH', a);
}

export async function legeEmpfaengerAn(neu: Aenderung): Promise<void> {
  if (!baserowAktiv) {
    BEISPIELE.push({
      id: Math.max(0, ...BEISPIELE.map((b) => b.id)) + 1,
      name: '', typ: '', sprache: STANDARD_SPRACHE, geburtstag: '', vorgaenger: '', telefon: '', link: '', kuerzel: '', kuerzelAlt: '', anschreiben: '', gruss: '', status: '',
      angeschrieben: '', geoeffnet: '', aufrufe: 0, danke: '', antwort: '', notiz: '', karte: '',
      ...neu,
    });
    return;
  }
  await schreibe('', 'POST', neu);
}
