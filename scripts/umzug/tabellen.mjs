// Zugriff auf die Tabellen, einmal gegen Baserow und einmal im Arbeitsspeicher für `--beispiel`.
//
// Die alte Tabelle hat ihre eigene Anfrage mit fest eingetragenem GET. Einen Weg, sie zu ändern, gibt es hier nicht.
// Kein Fehler nennt den Inhalt einer Antwort. Darin und in der Meldung eines Parsers stehen Namen und Nummern.

import '../lader.mjs';
import { Umzugsfehler, menge } from './meldung.mjs';

const { FELDER } = await import('@/lib/modell');

/** So viele Zeilen nimmt Baserow je Seite und je Stapel. */
export const STAPEL = 200;
const SEITEN = 50;

/** In ms. Bricht das Warten beim Schreiben ab, ist der Stand ungewiss, deshalb die große Geduld. */
const GEDULD = { lesen: 30_000, schreiben: 90_000 };

const TITEL = { alt: 'Grüße (alt)', personen: 'Personen', aussendungen: 'Aussendungen', karten: 'Karten' };
export const titelVon = (art) => TITEL[art];

/** Eine Anfrage ist gescheitert. `ungewiss` heißt: Geschrieben wurde vielleicht trotzdem. */
export class Anfragefehler extends Umzugsfehler {
  constructor(meldung, { ungewiss = false } = {}) {
    super(meldung);
    this.ungewiss = ungewiss;
  }
}

/* ---------- Anfragen ---------- */

const kopf = (token) => ({ Authorization: `Token ${token}`, 'Content-Type': 'application/json' });

async function leseFehlercode(antwort) {
  try {
    const code = (await antwort.json())?.error;
    return typeof code === 'string' && /^ERROR_[A-Z0-9_]{1,80}$/.test(code) ? code : '';
  } catch {
    // Etwa eine HTML-Seite vor Baserow. Der Status sagt dann genug.
    return '';
  }
}

/** Wartet auf die Antwort und gibt ihren Inhalt zurück. `null` bei 204. */
async function werteAus(anfrage, { art, vorgang }) {
  const schreibt = vorgang !== 'Lesen';
  const stelle = `Tabelle ${TITEL[art]}`;
  let antwort;
  try {
    antwort = await anfrage;
  } catch {
    // Keine Verbindung oder zu lange gewartet. Der Text des Fehlers kann die ganze Kopfzeile zitieren.
    throw new Anfragefehler(`Baserow antwortet beim ${vorgang} nicht: ${stelle}.`, { ungewiss: schreibt });
  }
  if (!antwort.ok) {
    const code = await leseFehlercode(antwort);
    const recht = antwort.status === 401 || antwort.status === 403 ? ` Hat das Token dort das Recht „${vorgang}“?` : '';
    // Ab 500 kann der Fehler von einem Server vor Baserow stammen, während Baserow noch schreibt.
    throw new Anfragefehler(`Baserow lehnt das ${vorgang} ab: HTTP ${antwort.status}${code && `, ${code}`}, ${stelle}.${recht}`, { ungewiss: schreibt && antwort.status >= 500 });
  }
  if (antwort.status === 204) return null;
  try {
    return await antwort.json();
  } catch {
    // Die Meldung des Parsers zitiert den Inhalt.
    throw new Anfragefehler(`Baserow gibt beim ${vorgang} keine brauchbare Antwort: HTTP ${antwort.status}, ${stelle}.`, { ungewiss: schreibt });
  }
}

const istZeile = (wert) => typeof wert === 'object' && wert !== null && Number.isSafeInteger(wert.id) && wert.id > 0;

function nimmZeilen(liste, { art, vorgang }) {
  if (Array.isArray(liste) && liste.every(istZeile)) return liste;
  throw new Anfragefehler(`Baserow gibt beim ${vorgang} etwas anderes zurück als Zeilen: Tabelle ${TITEL[art]}.`, { ungewiss: vorgang !== 'Lesen' });
}

async function liesSeiten(hole, art) {
  const zeilen = [];
  for (let seite = 1; seite <= SEITEN; seite += 1) {
    const daten = await hole(`?user_field_names=true&size=${STAPEL}&page=${seite}`);
    zeilen.push(...nimmZeilen(daten?.results, { art, vorgang: 'Lesen' }));
    if (daten.next) continue;
    // Kommt beim Blättern eine Zeile dazu oder fällt eine weg, verrutschen die Seiten. Eine übersehene Zeile gälte als gelöscht.
    if (new Set(zeilen.map(({ id }) => id)).size !== daten.count) throw new Umzugsfehler(`Die Tabelle ${TITEL[art]} hat sich beim Lesen verändert. Bitte noch einmal starten.`);
    return zeilen;
  }
  throw new Umzugsfehler(`Die Tabelle ${TITEL[art]} hat mehr als ${SEITEN * STAPEL} Zeilen. Dafür ist der Umzug nicht gebaut.`);
}

/* ---------- Alte Tabelle ---------- */

/** Ohne sie entstünden leere Karten. */
const PFLICHTFELDER = ['Name', 'Kuerzel', 'Status', 'Karte'];
/** Ohne sie läuft die App, zeigt aber einen Hinweis. Der Umzug hält es genauso. */
const WEITERE_FELDER = ['Typ', 'Sprache', 'Geburtstag', 'Vorgaenger', 'Telefon', 'Link', 'KuerzelAlt', 'Anschreiben', 'Gruss', 'Angeschrieben', 'Geoeffnet', 'Aufrufe', 'Danke', 'Antwort', 'Notiz'];

/** Prüft an der ersten Zeile: Baserow liefert jedes Feld der Tabelle mit, auch leer. */
function pruefeAltfelder(zeilen) {
  const fehlt = (felder) => (zeilen.length ? felder.filter((feld) => !(feld in zeilen[0])) : []);
  const noetig = fehlt(PFLICHTFELDER);
  if (noetig.length) throw new Umzugsfehler(`In der alten Tabelle fehlt: ${noetig.join(', ')}. Steht in BASEROW_TABLE_GRUESSE die richtige Nummer?`);
  return { zeilen, fehlendeFelder: fehlt(WEITERE_FELDER) };
}

/** Nur lesen. Hier steht die einzige Anfrage an die alte Tabelle. */
function alteTabelle({ basis, token, nummer }) {
  const hole = (abfrage) => werteAus(
    fetch(`${basis}/api/database/rows/table/${nummer}/${abfrage}`, { method: 'GET', headers: kopf(token), signal: AbortSignal.timeout(GEDULD.lesen) }),
    { art: 'alt', vorgang: 'Lesen' },
  );
  return { alle: async () => pruefeAltfelder(await liesSeiten(hole, 'alt')) };
}

/* ---------- Neue Tabellen ---------- */

const FELDTYPEN = { text: 'Einzeiliger Text', long_text: 'Langer Text', link_row: 'Link zu Tabelle' };
const ZIELE = { Person: 'personen', Aussendung: 'aussendungen' };

function findeMangel(name, typ, feld, nummern) {
  if (!feld) return `${name} fehlt (${FELDTYPEN[typ]})`;
  if (feld.type !== typ) return `${name} hat den falschen Typ (nötig: ${FELDTYPEN[typ]})`;
  // `link_row_table` ist der ältere Name desselben Werts.
  return typ === 'link_row' && (feld.link_row_table_id ?? feld.link_row_table) !== nummern[ZIELE[name]] ? `${name} zeigt nicht auf die Tabelle ${TITEL[ZIELE[name]]}` : null;
}

function neueTabelle(art, { basis, token, nummern }) {
  const nummer = nummern[art];
  // `leseNummern()` hat das schon geprüft. Diese Zeile gilt auch, wenn dort jemand etwas ändert.
  if (nummer === nummern.alt) throw new Umzugsfehler('Eine neue Tabelle hat die Nummer der alten.');

  const sende = (pfad, vorgang, methode, inhalt) => werteAus(
    fetch(`${basis}/api/database/${pfad}`, {
      method: methode, headers: kopf(token), signal: AbortSignal.timeout(vorgang === 'Lesen' ? GEDULD.lesen : GEDULD.schreiben),
      ...(inhalt && { body: JSON.stringify(inhalt) }),
    }),
    { art, vorgang },
  );
  const zeilen = `rows/table/${nummer}/`;
  const schreibe = async (vorgang, methode, items) => nimmZeilen((await sende(`${zeilen}batch/?user_field_names=true`, vorgang, methode, { items }))?.items, { art, vorgang });

  return {
    /** Baserow lässt unbekannte Felder wortlos fallen. Fehlte eines, gälte jede Zeile beim nächsten Lauf als geändert. */
    async pruefeFelder() {
      const vorhanden = await sende(`fields/table/${nummer}/`, 'Lesen', 'GET');
      if (!Array.isArray(vorhanden)) throw new Anfragefehler(`Baserow gibt keine Felder zurück: Tabelle ${TITEL[art]}.`);
      return Object.entries(FELDER[art]).map(([name, typ]) => findeMangel(name, typ, vorhanden.find((feld) => feld?.name === name), nummern)).filter(Boolean);
    },
    alle: () => liesSeiten((abfrage) => sende(`${zeilen}${abfrage}`, 'Lesen', 'GET'), art),
    legeAn: (items) => schreibe('Anlegen', 'POST', items),
    aendere: (items) => schreibe('Ändern', 'PATCH', items),
    loesche: (ids) => sende(`${zeilen}batch-delete/`, 'Löschen', 'POST', { items: ids }),
  };
}

export function baserowTabellen({ basis, token, nummern }) {
  const neue = (art) => neueTabelle(art, { basis, token: token.neu, nummern });
  return {
    alt: alteTabelle({ basis, token: token.alt, nummer: nummern.alt }),
    neu: { aussendungen: neue('aussendungen'), personen: neue('personen'), karten: neue('karten') },
  };
}

/** Bricht ab, bevor eine Zeile gelesen ist. Vertauschte Nummern fallen hier auf: Der alten Tabelle fehlen die neuen Felder. */
export async function pruefeNeueFelder(neu) {
  const maengel = await Promise.all(Object.entries(neu).map(async ([art, tabelle]) => {
    const liste = await tabelle.pruefeFelder();
    return liste.length ? `  ${TITEL[art]}: ${liste.join(', ')}` : '';
  }));
  const zeilen = maengel.filter(Boolean);
  if (zeilen.length) throw new Umzugsfehler(`${menge(zeilen.length, 'neue Tabelle stimmt', 'neue Tabellen stimmen')} noch nicht:\n${zeilen.join('\n')}\nBitte in Baserow ändern, Schreibweise genau so. Stimmen auch die Tabellennummern in .env.local?`);
}

/* ---------- Arbeitsspeicher ---------- */

function speichertabelle(art) {
  const inhalt = new Map();
  let naechste = 1;
  const leer = Object.fromEntries(Object.entries(FELDER[art]).map(([feld, typ]) => [feld, typ === 'link_row' ? [] : '']));
  // Verknüpfungen kommen auch aus Baserow als Objekte zurück, nicht als Nummern.
  const alsGelesen = (felder) => Object.fromEntries(Object.entries(felder).map(([feld, wert]) => [feld, Array.isArray(wert) ? wert.map((id) => (typeof id === 'number' ? { id, value: '' } : id)) : wert]));
  const lege = (id, felder) => {
    inhalt.set(id, { ...leer, ...inhalt.get(id), ...alsGelesen(felder), id });
    return inhalt.get(id);
  };
  return {
    pruefeFelder: async () => [],
    alle: async () => [...inhalt.values()],
    legeAn: async (items) => items.map((felder) => lege(naechste++, felder)),
    aendere: async (items) => items.map(({ id, ...felder }) => lege(id, felder)),
    loesche: async (ids) => ids.forEach((id) => inhalt.delete(id)),
  };
}

/** Die Zeilen aus `daten/beispiel.ts`, unter den Feldnamen der alten Tabelle. */
export function beispielTabellen(beispiele) {
  const gross = (name) => name.charAt(0).toUpperCase() + name.slice(1);
  const zeilen = beispiele.map(({ id, ...angaben }) => ({ ...Object.fromEntries(Object.entries(angaben).map(([name, wert]) => [gross(name), wert ?? ''])), id }));
  return {
    alt: { alle: async () => pruefeAltfelder(zeilen) },
    neu: { aussendungen: speichertabelle('aussendungen'), personen: speichertabelle('personen'), karten: speichertabelle('karten') },
  };
}
