import 'server-only';
import type { Punkt } from './ort';
import type { Sprache } from './sprache';

// Der Name zu Koordinaten, von einem fremden Dienst ohne Schlüssel. Wer ihn tauscht, schreibt eine zweite Funktion vom
// Typ `Ortsdienst` und stellt sie in `sucheOrt` ein.
//
// Photon (https://photon.komoot.io) läuft bei komoot und nutzt Daten von OpenStreetMap (ODbL). Gelegentliche Anfragen
// aus eigenen Projekten sind erlaubt, viele werden gebremst. Deshalb fragt die App nur, wenn jemand ein Foto auswählt,
// je Foto genau einmal. Die Quelle steht im Formular.

/** Vorschlag für die drei Felder. Leer ist, was der Dienst nicht weiß. */
export type Fundort = { name: string; region: string; land: string };

type Ortsdienst = (adresse: string, punkt: Punkt, sprache: Sprache) => Promise<Fundort | null>;

/** Photon spricht kein Spanisch. Dann kommen die Namen, wie sie vor Ort heißen. */
const PHOTON_SPRACHE: Readonly<Record<Sprache, string>> = { de: 'de', en: 'en', es: 'default' };

const istObjekt = (wert: unknown): wert is Record<string, unknown> => typeof wert === 'object' && wert !== null && !Array.isArray(wert);

const photon: Ortsdienst = async (adresse, { breite, laenge }, sprache) => {
  const antwort = await fetch(`${adresse}/reverse?lat=${breite}&lon=${laenge}&lang=${PHOTON_SPRACHE[sprache]}`, {
    cache: 'no-store',
    // Nur, was es ist. Wer hier fragt, geht den Dienst nichts an.
    headers: { Accept: 'application/json', 'User-Agent': 'digitale-postkarte/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!antwort.ok) return null;
  const daten: unknown = await antwort.json();
  const treffer: unknown = istObjekt(daten) && Array.isArray(daten.features) ? daten.features[0] : null;
  const p = istObjekt(treffer) && istObjekt(treffer.properties) ? treffer.properties : {};
  const feld = (...namen: string[]) => namen.map((name) => p[name]).find((wert): wert is string => typeof wert === 'string' && wert !== '') ?? '';
  const istOrt = ['city', 'district', 'locality'].includes(feld('type'));
  const name = feld('city') || (istOrt && feld('name')) || feld('district', 'locality', 'county');
  return name ? { name, region: feld('state', 'county'), land: landIn(feld('countrycode'), sprache) || feld('country') } : null;
};

/** „ES“ wird je Sprache „Spanien“, „Spain“ oder „España“. */
function landIn(kuerzel: string, sprache: Sprache): string {
  return /^[A-Z]{2}$/.test(kuerzel) ? new Intl.DisplayNames(sprache, { type: 'region', fallback: 'none' }).of(kuerzel) ?? '' : '';
}

/**
 * Fragt den Dienst mit den genauen Koordinaten. Sie stehen danach nirgends mehr, auch nicht in einer Fehlermeldung.
 * `null` heißt: unbekannt, gestört oder mit leerem `ORTSDIENST_URL` abgeschaltet. Dann wird getippt.
 */
export async function sucheOrt(punkt: Punkt, sprache: Sprache): Promise<Fundort | null> {
  const adresse = process.env.ORTSDIENST_URL ?? 'https://photon.komoot.io';
  if (!adresse) return null;
  try {
    return await photon(adresse.replace(/\/$/, ''), punkt, sprache);
  } catch {
    return null;
  }
}
