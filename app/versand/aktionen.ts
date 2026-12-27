'use server';

import { revalidatePath } from 'next/cache';
import { KARTENANLAESSE, anlassZu, leseAnlass } from '@/lib/anlass';
import { aendereEmpfaenger, empfaengerPerId, geburtstagsfeldDa, ladeTabelle, legeEmpfaengerAn } from '@/lib/baserow';
import { eigeneTexte } from '@/lib/eigentexte';
import { GEBURTSTAG_LAENGE, geburtstagsfehler, leseGeburtstag, naechsterGeburtstag, ordneGeburtstag } from '@/lib/geburtstag';
import { LAENGEN, folgekarte, leseEinstellung, neueKarte, standVon } from '@/lib/karte';
import type { Wohnort } from '@/lib/ort';
import { SPRACHEN, STANDARD_SPRACHE, leseSprache } from '@/lib/sprache';
import { heuteInBerlin, jetztInBerlin, neuerCode } from '@/lib/text';
import { ZUSTAENDE, zustand, type Empfaenger, type Typ } from '@/lib/typen';
import { istAngemeldet } from '@/lib/zugang';

const NICHT_ANGEMELDET = 'Nicht angemeldet.';
const UNBEKANNT = 'Diese Person gibt es in der Tabelle nicht mehr. Bitte die Seite neu laden.';

const OHNE_FELD = 'In Baserow fehlt das Feld „Geburtstag“. Bis dahin lassen sich keine Geburtstagskarten anlegen.';

const alsText = (fehler: unknown) => `Speichern fehlgeschlagen: ${fehler instanceof Error ? fehler.message : 'unbekannter Fehler'}`;

/** `angelegt` ist der Name nach Erfolg, sonst leer. */
export type AnlegeStand = { fehler: string; angelegt: string };

export async function neuerEmpfaenger(_vorher: AnlegeStand, daten: FormData): Promise<AnlegeStand> {
  if (!(await istAngemeldet())) return { fehler: NICHT_ANGEMELDET, angelegt: '' };
  const feld = (schluessel: string, laenge: number) =>
    String(daten.get(schluessel) ?? '').trim().replace(/\s+/g, ' ').slice(0, laenge);
  const name = feld('name', LAENGEN.name);
  if (!name) return { fehler: 'Bitte einen Namen eintragen.', angelegt: '' };
  const wahl = daten.get('typ');
  const typ: Typ = wahl === 'person' || wahl === 'familie' ? wahl : '';
  const sprache = leseSprache(daten.get('sprache'));
  const anlass = leseAnlass(daten.get('anlass'));
  const mitTag = anlassZu(anlass).braucht === 'geburtstag';
  const heute = heuteInBerlin();
  const geburtstag = mitTag ? ordneGeburtstag(feld('geburtstag', GEBURTSTAG_LAENGE)) : '';
  const falsch = geburtstagsfehler(geburtstag, heute);
  if (falsch) return { fehler: falsch, angelegt: '' };
  const karte = neueKarte(anlass, geburtstag, heute);
  const link = feld('link', LAENGEN.link);
  const telefon = feld('telefon', LAENGEN.telefon);
  try {
    const tabelle = await ladeTabelle();
    if (mitTag && !geburtstagsfeldDa(tabelle)) return { fehler: OHNE_FELD, angelegt: '' };
    // Leeres bleibt weg. So klappt das Anlegen nur mit Namen auch, solange ein neues Feld in Baserow fehlt.
    await legeEmpfaengerAn({
      name,
      kuerzel: neuerCode(tabelle.vergeben),
      ...(typ && { typ }),
      // Deutsch ist das leere Feld. Geschrieben wird nur eine andere Sprache.
      ...(sprache !== STANDARD_SPRACHE && { sprache }),
      ...(geburtstag && { geburtstag }),
      ...(link && { link }),
      ...(telefon && { telefon }),
      // Weihnachten ist die leere Karte. Geschrieben wird nur ein anderer Anlass.
      ...(karte && { karte }),
    });
  } catch (fehler) {
    // Fehlt nur ein Feld, ist die Zeile trotzdem entstanden. Die Liste soll sie zeigen, sonst legt man sie doppelt an.
    revalidatePath('/versand');
    return { fehler: alsText(fehler), angelegt: '' };
  }
  revalidatePath('/versand');
  return { fehler: '', angelegt: name };
}

/** So viele Zeilen entstehen höchstens auf einmal. Jede ist eine eigene Anfrage an Baserow. */
const HOECHSTENS_UEBERNEHMEN = 100;

export type UebernahmeStand = { fehler: string; angelegt: number };

/**
 * Der Wohnort für eine neue Urlaubskarte: der aus der gewählten Zeile, sonst der aus den Urlaubskarten mit genau
 * demselben Namen. Trägt eine davon keinen oder einen anderen, bleibt er leer. Ein falscher wäre schlimmer als keiner.
 */
function wohnortFuer(quelle: Empfaenger, liste: readonly Empfaenger[]): Wohnort | null {
  const eigener = leseEinstellung(quelle.karte).wohnort;
  if (eigener) return eigener;
  const wohnorte = liste.filter(({ name }) => name === quelle.name).map(({ karte }) => leseEinstellung(karte))
    .filter(({ anlass }) => anlassZu(anlass).braucht === 'ort').map(({ wohnort }) => wohnort);
  return new Set(wohnorte.map((wohnort) => JSON.stringify(wohnort))).size === 1 ? wohnorte[0] : null;
}

/**
 * Legt für vorhandene Empfänger neue Zeilen zu einem anderen Anlass an. Übernommen wird nur, wer die Person ist und
 * wie man sie erreicht, zum Urlaub auch der Wohnort. Die vorhandenen Zeilen werden gelesen und nie geschrieben. Das Kürzel vergibt die Übersicht
 * beim nächsten Laden, wie bei jeder Zeile ohne Kürzel.
 */
export async function uebernimmEmpfaenger(ids: number[], anlass: string): Promise<UebernahmeStand> {
  if (!(await istAngemeldet())) return { fehler: NICHT_ANGEMELDET, angelegt: 0 };
  if (!KARTENANLAESSE.some(({ id }) => id === anlass)) return { fehler: 'Diesen Anlass gibt es nicht.', angelegt: 0 };
  const gewaehlt = new Set(Array.isArray(ids) ? ids : []);
  if (gewaehlt.size === 0) return { fehler: 'Bitte mindestens eine Person auswählen.', angelegt: 0 };
  if (gewaehlt.size > HOECHSTENS_UEBERNEHMEN) return { fehler: `Höchstens ${HOECHSTENS_UEBERNEHMEN} Personen auf einmal.`, angelegt: 0 };
  const ziel = leseAnlass(anlass);
  const heute = heuteInBerlin();
  let angelegt = 0;
  try {
    const tabelle = await ladeTabelle();
    if (anlassZu(ziel).braucht === 'geburtstag' && !geburtstagsfeldDa(tabelle)) return { fehler: OHNE_FELD, angelegt: 0 };
    const { liste } = tabelle;
    const quellen = liste.filter(({ id }) => gewaehlt.has(id));
    // Nacheinander: Baserow begrenzt gleichzeitige Anfragen, und so bleibt die Reihenfolge der Liste.
    for (const quelle of quellen) {
      const { name, typ, sprache, geburtstag, telefon, link, notiz } = quelle;
      const karte = neueKarte(ziel, geburtstag ?? '', heute, anlassZu(ziel).braucht === 'ort' ? wohnortFuer(quelle, liste) : null);
      await legeEmpfaengerAn({
        name,
        ...(typ && { typ }),
        ...(sprache && sprache !== STANDARD_SPRACHE && { sprache }),
        ...(geburtstag && { geburtstag }),
        ...(telefon && { telefon }),
        ...(link && { link }),
        ...(notiz && { notiz }),
        ...(karte && { karte }),
      });
      angelegt += 1;
    }
    revalidatePath('/versand');
    return { fehler: angelegt < gewaehlt.size ? UNBEKANNT : '', angelegt };
  } catch (fehler) {
    revalidatePath('/versand');
    return { fehler: `${alsText(fehler)} Bitte vor einem zweiten Versuch in der Liste nachsehen, wer schon angelegt ist.`, angelegt };
  }
}

/**
 * Legt aus einer Geburtstagskarte die für den nächsten Geburtstag an: dieselbe Person, eine neue Zeile, ein neuer Link.
 * Die alte Zeile wird gelesen und nie geschrieben. Gibt eine Fehlermeldung zurück, leer heißt: angelegt.
 */
export async function legeFolgekarteAn(id: number): Promise<string> {
  if (!(await istAngemeldet())) return NICHT_ANGEMELDET;
  try {
    const { liste } = await ladeTabelle();
    const alt = liste.find((e) => e.id === id);
    if (!alt) return UNBEKANNT;
    if (alt.geburtstag === null || alt.vorgaenger === null) return 'In Baserow fehlt das Feld „Geburtstag“ oder „Vorgaenger“.';
    const einstellung = leseEinstellung(alt.karte);
    const tag = leseGeburtstag(alt.geburtstag);
    if (anlassZu(einstellung.anlass).braucht !== 'geburtstag' || !tag) return 'Das geht nur mit einer Geburtstagskarte, deren Geburtstag eingetragen ist.';
    const { jahr } = naechsterGeburtstag(tag, heuteInBerlin());
    if (einstellung.fuerJahr !== null && einstellung.fuerJahr >= jahr) return 'Diese Karte gilt schon für den nächsten Geburtstag.';
    // Ein zweiter Klick aus einem alten Fenster soll keine zweite Karte anlegen.
    if (liste.some((e) => e.vorgaenger === String(id))) {
      revalidatePath('/versand');
      return 'Die Karte für den nächsten Geburtstag gibt es schon.';
    }
    const { name, typ, sprache, geburtstag, telefon, link, notiz } = alt;
    await legeEmpfaengerAn({
      name, geburtstag, vorgaenger: String(id), karte: folgekarte(einstellung, jahr),
      ...(typ && { typ }),
      ...(sprache && sprache !== STANDARD_SPRACHE && { sprache }),
      ...(telefon && { telefon }),
      ...(link && { link }),
      ...(notiz && { notiz }),
    });
  } catch (fehler) {
    revalidatePath('/versand');
    return alsText(fehler);
  }
  revalidatePath('/versand');
  return '';
}

export async function merkeKopiert(id: number): Promise<string> {
  if (!(await istAngemeldet())) return NICHT_ANGEMELDET;
  try {
    const e = await empfaengerPerId(id);
    if (!e) return UNBEKANNT;
    if (zustand(e) !== 'neu') return '';
    await aendereEmpfaenger(e.id, { status: ZUSTAENDE.kopiert });
  } catch (fehler) {
    return alsText(fehler);
  }
  revalidatePath('/versand');
  return '';
}

export async function setzeVerschickt(id: number, an: boolean): Promise<string> {
  if (!(await istAngemeldet())) return NICHT_ANGEMELDET;
  try {
    const e = await empfaengerPerId(id);
    if (!e) return UNBEKANNT;
    // Geöffnet bleibt geöffnet und geantwortet bleibt geantwortet, auch wenn „verschickt“ zurückgenommen wird.
    const bisher = zustand(e);
    const status = ZUSTAENDE[bisher === 'geoeffnet' || bisher === 'geantwortet' ? bisher : an ? 'verschickt' : 'kopiert'];
    await aendereEmpfaenger(e.id, {
      // Ein zweiter Klick aus einem alten Fenster verschiebt den Zeitpunkt nicht.
      angeschrieben: an ? e.angeschrieben || jetztInBerlin() : '',
      ...(status !== e.status && { status }),
    });
  } catch (fehler) {
    return alsText(fehler);
  }
  revalidatePath('/versand');
  return '';
}

/**
 * Wechselt die Sprache einer Karte ohne eigene Texte. Geschrieben wird nur das Feld `Sprache`. Hat die Karte eigene Texte,
 * auch erst seit dem Laden der Übersicht, bleibt alles, wie es ist: Dann geht der Wechsel nur in der Gestaltung.
 */
export async function setzeSprache(id: number, sprache: string): Promise<string> {
  if (!(await istAngemeldet())) return NICHT_ANGEMELDET;
  const neu = SPRACHEN.find((s) => s.id === sprache)?.id;
  if (!neu) return 'Diese Sprache gibt es nicht.';
  try {
    const e = await empfaengerPerId(id);
    if (!e) return UNBEKANNT;
    if (e.sprache === null) return 'In Baserow fehlt das Feld „Sprache“. Bis dahin sind alle Karten deutsch.';
    if (e.sprache === neu) return '';
    if (eigeneTexte(standVon(e)).length) {
      revalidatePath('/versand');
      return 'Die Karte hat inzwischen eigene Texte. Bitte noch einmal wählen, dann geht es in der Gestaltung weiter.';
    }
    await aendereEmpfaenger(e.id, { sprache: neu });
  } catch (fehler) {
    return alsText(fehler);
  }
  revalidatePath('/versand');
  return '';
}
