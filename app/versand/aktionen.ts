'use server';

import { revalidatePath } from 'next/cache';
import { KARTENANLAESSE, anlassZu, leseAnlass } from '@/lib/anlass';
import { aendereStand, datenmodell, geburtstagsfeldDa, karteZuId, ladeUebersicht, legeAussendungAn, legeEmpfaengerAn, legeKartenAn, setzeKartensprache } from '@/lib/daten';
import { GEBURTSTAG_LAENGE, geburtstagsfehler, leseGeburtstag, naechsterGeburtstag, ordneGeburtstag } from '@/lib/geburtstag';
import { LAENGEN, fehltNoch, folgekarte, leseEinstellung, neueKarte, standVon } from '@/lib/karte';
import type { Wohnort } from '@/lib/ort';
import { SPRACHEN, STANDARD_SPRACHE, leseSprache } from '@/lib/sprache';
import { heuteInBerlin, jetztInBerlin, neuerCode } from '@/lib/text';
import { ZUSTAENDE, zustand, type Empfaenger, type Typ } from '@/lib/typen';
import { istAngemeldet } from '@/lib/zugang';
import { aussendungstitel } from './aussendungen/angaben';
import { istGeburtstagskarte, kartenjahr } from './zeilen';

const NICHT_ANGEMELDET = 'Nicht angemeldet.';
const UNBEKANNT = datenmodell === 'neu'
  ? 'Diese Karte gibt es nicht mehr. Bitte die Seite neu laden.'
  : 'Diese Person gibt es in der Tabelle nicht mehr. Bitte die Seite neu laden.';

const OHNE_FELD = 'In Baserow fehlt das Feld „Geburtstag“. Bis dahin lassen sich keine Geburtstagskarten anlegen.';

const alsText = (fehler: unknown) => `Speichern fehlgeschlagen: ${fehler instanceof Error ? fehler.message : 'unbekannter Fehler'}`;

/** Im neuen Modell hängen auch die Seiten der Personen und Aussendungen am Stand einer Karte. */
function aktualisiere() {
  if (datenmodell === 'neu') revalidatePath('/versand', 'layout');
  else revalidatePath('/versand');
}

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
    const tabelle = await ladeUebersicht();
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
    const tabelle = await ladeUebersicht();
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
    const { liste } = await ladeUebersicht();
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

/** `fehler` ist leer, wenn die Karte da ist. Sonst sind die anderen Angaben leer. */
export type Folgeergebnis = { fehler: string; text: string; personId: number; jahr: number };

/** Fehlt eines dieser Felder, sähe es aus, als gäbe es weder Aussendung noch Karte, und jeder Klick legte beides neu an. */
const NOETIGE_FELDER: readonly string[] = ['Karten: Person', 'Karten: Aussendung', 'Aussendungen: Titel', 'Aussendungen: Anlass', 'Aussendungen: Jahr'];

let letzterLauf: Promise<unknown> = Promise.resolve();

/**
 * Reiht Läufe auf. Baserow kennt kein „nur wenn es das noch nicht gibt“, also muss der zweite Klick sehen, was der erste
 * angelegt hat. Gilt je Serverprozess.
 */
function nacheinander<T>(tu: () => Promise<T>): Promise<T> {
  const lauf = letzterLauf.then(tu);
  letzterLauf = lauf.catch(() => undefined);
  return lauf;
}

/**
 * Legt zu einer Geburtstagskarte die für den nächsten Geburtstag derselben Person an, nur im neuen Datenmodell. Sie kommt in
 * die Aussendung des Zieljahrs, bei mehreren in die älteste, und beginnt mit deren Grundgestaltung. Fehlt die Aussendung,
 * entsteht sie hier.
 */
export async function legeGeburtstagskarteAn(id: number): Promise<Folgeergebnis> {
  const nichts = (fehler: string): Folgeergebnis => ({ fehler, text: '', personId: 0, jahr: 0 });
  if (!(await istAngemeldet())) return nichts(NICHT_ANGEMELDET);
  if (datenmodell !== 'neu') return nichts('Das geht nur im neuen Datenmodell.');
  return nacheinander(async () => {
    try {
      const { liste, personen, aussendungen, fehlendeFelder } = await ladeUebersicht();
      const fehlt = fehlendeFelder.find((feld) => NOETIGE_FELDER.includes(feld));
      if (fehlt) return nichts(`In Baserow fehlt ein Feld (${fehlt}). Bis dahin geht das nicht.`);
      const karte = liste.find((e) => e.id === id);
      if (!karte) return nichts(UNBEKANNT);
      const person = personen.find((p) => p.name && p.id === karte.bezug?.personId);
      if (!person) return nichts('Dieser Karte fehlt die Person.');
      if (person.archiviert) return nichts(`${person.name} ist archiviert und bekommt keine neue Karte.`);
      const tag = leseGeburtstag(person.geburtstag);
      if (!istGeburtstagskarte(karte) || !tag) return nichts('Das geht nur mit einer Geburtstagskarte und einer Person, deren Geburtstag eingetragen ist.');
      const { jahr } = naechsterGeburtstag(tag, heuteInBerlin());
      // In allen Aussendungen des Jahrs, nicht nur in der, in die sie käme.
      if (liste.some((e) => e.bezug?.personId === person.id && istGeburtstagskarte(e) && (kartenjahr(e) ?? 0) >= jahr)) {
        aktualisiere();
        return nichts(`Die Karte für ${jahr} gibt es schon.`);
      }
      const [vorhandene] = aussendungen.filter((a) => a.titel && a.jahr === jahr && anlassZu(a.anlass).braucht === 'geburtstag').sort((a, b) => a.id - b.id);
      const titel = vorhandene?.titel ?? `Geburtstage ${jahr}`;
      const aussendungId = vorhandene?.id ?? await legeAussendungAn({ titel, anlass: 'geburtstag', jahr });
      // Wirft nie. Ab hier kann eine neue Aussendung da sein, und das muss jede Antwort sagen.
      const { angelegt, schon, fehler } = await legeKartenAn(aussendungId, [person.id], []);
      aktualisiere();
      if (schon.length) return nichts(`Die Karte für ${jahr} gibt es schon.`);
      if (!angelegt) {
        const karteFehlt = angelegt === null ? 'ob die Karte da ist, ist unbekannt' : 'die Karte noch nicht';
        return nichts(`${vorhandene ? '' : `Die Aussendung „${titel}“ ist angelegt, ${karteFehlt}. `}${fehler}`);
      }
      const text = `Die Karte für ${person.name} ist angelegt, in ${vorhandene ? '' : 'der neuen Aussendung '}„${aussendungstitel(aussendungen).get(aussendungId) ?? titel}“.${fehler && ` ${fehler}`}`;
      return { fehler: '', text, personId: person.id, jahr };
    } catch (fehler) {
      aktualisiere();
      return nichts(`Anlegen fehlgeschlagen: ${fehler instanceof Error ? fehler.message : 'unbekannter Fehler'}`);
    }
  });
}

/**
 * Warum niemand den Link einer offenen Karte verschicken soll, leer heißt: nichts spricht dagegen. Im alten Modell blendet
 * nur die Übersicht den Link aus.
 */
function nochNicht(e: Empfaenger): string {
  if (e.bezug && !e.bezug.fest && e.bezug.hinweis) return `Dieser Karte fehlt die ${e.bezug.hinweis === 'ohne-person' ? 'Person' : 'Aussendung'}. Ihr Link zeigt „Nicht gefunden“.`;
  const fehlt = e.bezug && !e.bezug.fest && fehltNoch(standVon(e));
  return fehlt ? `Zum Verschicken fehlt noch ${fehlt}.` : '';
}

export async function merkeKopiert(id: number): Promise<string> {
  if (!(await istAngemeldet())) return NICHT_ANGEMELDET;
  try {
    const e = await karteZuId(id);
    if (!e) return UNBEKANNT;
    if (zustand(e) !== 'neu') return '';
    const grund = nochNicht(e);
    if (grund) return grund;
    await aendereStand(e, { status: ZUSTAENDE.kopiert });
  } catch (fehler) {
    return alsText(fehler);
  }
  aktualisiere();
  return '';
}

export async function setzeVerschickt(id: number, an: boolean): Promise<string> {
  if (!(await istAngemeldet())) return NICHT_ANGEMELDET;
  try {
    const e = await karteZuId(id);
    if (!e) return UNBEKANNT;
    const grund = an && nochNicht(e);
    if (grund) return grund;
    // Geöffnet bleibt geöffnet und geantwortet bleibt geantwortet, auch wenn „verschickt“ zurückgenommen wird.
    const bisher = zustand(e);
    const status = ZUSTAENDE[bisher === 'geoeffnet' || bisher === 'geantwortet' ? bisher : an ? 'verschickt' : 'kopiert'];
    await aendereStand(e, {
      // Ein zweiter Klick aus einem alten Fenster verschiebt den Zeitpunkt nicht.
      angeschrieben: an ? e.angeschrieben || jetztInBerlin() : '',
      ...(status !== e.status && { status }),
    });
  } catch (fehler) {
    return alsText(fehler);
  }
  aktualisiere();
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
    const e = await karteZuId(id);
    if (!e) return UNBEKANNT;
    if (e.sprache === null) return 'In Baserow fehlt das Feld „Sprache“. Bis dahin sind alle Karten deutsch.';
    if (e.sprache === neu) return '';
    const abgelehnt = await setzeKartensprache(e, neu);
    // Auch dann: Die Übersicht hat etwas anderes gezeigt, als jetzt gilt.
    aktualisiere();
    return abgelehnt;
  } catch (fehler) {
    return alsText(fehler);
  }
}
