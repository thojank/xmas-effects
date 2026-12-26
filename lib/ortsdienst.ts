import 'server-only';
import { ORT_LAENGE, leseTreffer, type Ortstreffer, type Punkt } from './ort';
import type { Sprache } from './sprache';

// Der Name zu Koordinaten und die Orte zu einem Namen, von einem fremden Dienst ohne Schlüssel. Wer ihn tauscht, schreibt
// ein zweites Objekt vom Typ `Ortsdienst` und stellt es in `frage` ein.
//
// Photon (https://photon.komoot.io) läuft bei komoot und nutzt Daten von OpenStreetMap (ODbL). Gelegentliche Anfragen
// aus eigenen Projekten sind erlaubt, viele werden gebremst. Deshalb fragt die App nur in zwei Fällen: wenn jemand ein
// Foto auswählt, je Foto genau einmal, und wenn jemand beim Wohnort auf „Suchen“ drückt, je Klick genau einmal. Beim
// Tippen geht nichts hinaus. Die Quelle steht im Formular.

/** Vorschlag für die drei Felder. Leer ist, was der Dienst nicht weiß. */
export type Fundort = { name: string; region: string; land: string };

type Ortsdienst = {
  name: (adresse: string, punkt: Punkt, sprache: Sprache) => Promise<Fundort | null>;
  /** Der passendste zuerst, ungeprüft und mit Doppelten. `null` heißt: keine brauchbare Antwort. */
  orte: (adresse: string, name: string, sprache: Sprache) => Promise<unknown[] | null>;
};

/** So viele Treffer stehen höchstens zur Wahl. Gefragt wird nach mehr, weil Doppelte zusammenfallen. */
const TREFFER = { gezeigt: 5, gefragt: 15 } as const;

/** Photon spricht kein Spanisch. Dann kommen die Namen, wie sie vor Ort heißen. */
const PHOTON_SPRACHE: Readonly<Record<Sprache, string>> = { de: 'de', en: 'en', es: 'default' };

const istObjekt = (wert: unknown): wert is Record<string, unknown> => typeof wert === 'object' && wert !== null && !Array.isArray(wert);

/** Die Ebenen, die ein Wohnort sein können. Straßen, Häuser und ganze Länder sind keiner. */
const EBENEN = ['city', 'district', 'locality'];

/** Die Fundstellen einer Antwort, `null` bei einem Fehler oder einer unlesbaren Antwort. */
async function fragePhoton(adresse: string, weg: 'api' | 'reverse', angaben: URLSearchParams): Promise<unknown[] | null> {
  const antwort = await fetch(`${adresse}/${weg}?${angaben}`, {
    cache: 'no-store',
    // Nur, was es ist. Wer hier fragt, geht den Dienst nichts an.
    headers: { Accept: 'application/json', 'User-Agent': 'digitale-postkarte/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!antwort.ok) return null;
  const daten: unknown = await antwort.json();
  return istObjekt(daten) && Array.isArray(daten.features) ? daten.features : null;
}

/** Liest Textfelder einer Fundstelle: das erste, in dem etwas steht. */
function felderVon(stelle: unknown): (...namen: string[]) => string {
  const p = istObjekt(stelle) && istObjekt(stelle.properties) ? stelle.properties : {};
  return (...namen) => namen.map((name) => p[name]).find((wert): wert is string => typeof wert === 'string' && wert !== '') ?? '';
}

const photon: Ortsdienst = {
  async name(adresse, { breite, laenge }, sprache) {
    const stellen = await fragePhoton(adresse, 'reverse', new URLSearchParams({ lat: String(breite), lon: String(laenge), lang: PHOTON_SPRACHE[sprache] }));
    const feld = felderVon(stellen?.[0]);
    const name = feld('city') || (EBENEN.includes(feld('type')) && feld('name')) || feld('district', 'locality', 'county');
    return name ? { name, region: feld('state', 'county'), land: landIn(feld('countrycode'), sprache) || feld('country') } : null;
  },
  async orte(adresse, name, sprache) {
    const angaben = new URLSearchParams({ q: name, limit: String(TREFFER.gefragt), lang: PHOTON_SPRACHE[sprache] });
    for (const ebene of EBENEN) angaben.append('layer', ebene);
    const stellen = await fragePhoton(adresse, 'api', angaben);
    return stellen && stellen.map((stelle) => {
      const feld = felderVon(stelle);
      const lage: unknown = istObjekt(stelle) && istObjekt(stelle.geometry) ? stelle.geometry.coordinates : null;
      // GeoJSON nennt die Länge zuerst.
      const [laenge, breite]: unknown[] = Array.isArray(lage) ? lage : [];
      const region = [...new Set([feld('city'), feld('county'), feld('state')])].filter((teil) => teil && teil !== feld('name')).join(', ');
      return { name: feld('name'), breite, laenge, region, land: landIn(feld('countrycode'), sprache) || feld('country') };
    });
  },
};

/** „ES“ wird je Sprache „Spanien“, „Spain“ oder „España“. */
function landIn(kuerzel: string, sprache: Sprache): string {
  return /^[A-Z]{2}$/.test(kuerzel) ? new Intl.DisplayNames(sprache, { type: 'region', fallback: 'none' }).of(kuerzel) ?? '' : '';
}

/** `null` heißt: gestört oder mit leerem `ORTSDIENST_URL` abgeschaltet. Was gefragt wurde, steht in keiner Meldung. */
async function frage<T>(wie: (dienst: Ortsdienst, adresse: string) => Promise<T | null>): Promise<T | null> {
  const adresse = process.env.ORTSDIENST_URL ?? 'https://photon.komoot.io';
  if (!adresse) return null;
  try {
    return await wie(photon, adresse.replace(/\/$/, ''));
  } catch {
    return null;
  }
}

/**
 * Fragt den Dienst mit den genauen Koordinaten. Sie stehen danach nirgends mehr, auch nicht in einer Fehlermeldung.
 * `null` heißt: unbekannt, gestört oder mit leerem `ORTSDIENST_URL` abgeschaltet. Dann wird getippt.
 */
export const sucheOrt = (punkt: Punkt, sprache: Sprache): Promise<Fundort | null> => frage((dienst, adresse) => dienst.name(adresse, punkt, sprache));

/** Womit deutsche Straßennamen enden. Nur ein Hinweis: Auch „Neustadt an der Weinstraße“ endet so. */
const STRASSE = /(?:stra(?:ß|ss)e|str\.?|weg|gasse|allee|platz)$/i;

/**
 * Kürzt eine Eingabe auf den Ort, damit von einer Adresse weder Straße noch Hausnummer hinausgehen: der Teil nach dem
 * letzten Komma ohne Postleitzahl, ohne Komma der Teil nach einer fünfstelligen Zahl, sonst alles. Klingt der letzte Teil
 * nach einer Straße und einer davor nicht („Berlin, Musterstraße“), gilt der davor. Leer heißt: Es steht noch eine Ziffer
 * da, der Ort lässt sich nicht sicher erkennen. Dann geht nichts hinaus.
 */
export function nurOrt(eingabe: string): string {
  const text = eingabe.normalize('NFC').replace(/\s+/g, ' ').trim();
  const teile = text.split(',').map((teil) => teil.trim()).filter(Boolean);
  const ohnePlz = teile.map((teil) => teil.replace(/^(?:[A-Z]{1,3}-)?\d{4,5}\s+/, ''));
  const letzter = ohnePlz.at(-1) ?? '';
  const davor = STRASSE.test(letzter) ? ohnePlz.findLast((teil) => !STRASSE.test(teil) && !/\p{N}/u.test(teil)) : undefined;
  const teil = teile.length > 1 ? davor ?? letzter : text.replace(/[\s,]+$/, '').replace(/^.*(?<!\d)\d{5}\s+/, '');
  return /\p{N}/u.test(teil) ? '' : teil.slice(0, ORT_LAENGE).trim();
}

/** `gesucht` ist, was an den Dienst ging. Leer heißt: nichts, siehe `nurOrt`. `treffer` ist `null`, wenn der Dienst abgeschaltet oder gestört ist. */
export type Ortssuche = { gesucht: string; treffer: Ortstreffer[] | null };

/** Sucht Orte zu einem getippten Namen. Fragt den Dienst höchstens einmal. */
export async function sucheOrte(eingabe: string, sprache: Sprache): Promise<Ortssuche> {
  const gesucht = nurOrt(eingabe);
  if (!gesucht) return { gesucht, treffer: [] };
  const stellen = await frage((dienst, adresse) => dienst.orte(adresse, gesucht, sprache));
  if (!stellen) return { gesucht, treffer: null };
  const treffer = new Map<string, Ortstreffer>();
  for (const stelle of stellen) {
    const ort = leseTreffer(stelle);
    const schluessel = ort && JSON.stringify([ort.name, ort.region, ort.land]);
    if (ort && schluessel && !treffer.has(schluessel)) treffer.set(schluessel, ort);
  }
  return { gesucht, treffer: [...treffer.values()].slice(0, TREFFER.gezeigt) };
}
