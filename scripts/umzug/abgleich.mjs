// Sollstand und neue Tabellen im Vergleich: Hat jemand etwas geändert, was fehlt noch, was ist zu viel? Und das Schreiben.

import '../lader.mjs';
import { setTimeout as warte } from 'node:timers/promises';
import { Umzugsfehler, menge, nenneZeilen } from './meldung.mjs';
import { Anfragefehler, STAPEL, titelVon } from './tabellen.mjs';

const { leseZeilenliste, mitBezug, pruefsumme } = await import('@/lib/umzug');

/** Reihenfolge des Schreibens. Eine Karte braucht die Nummern der beiden anderen. */
export const ARTEN = ['aussendungen', 'personen', 'karten'];

/** Das Feld, an dem der Umzug seine eigenen Zeilen wiederfindet. */
const MARKE = { aussendungen: 'Schluessel', personen: 'AlteZeilen', karten: 'AlteZeile' };

const text = (wert) => String(wert ?? '').trim();
const markeVon = (art, zeile) => text(zeile[MARKE[art]]);
const summeVon = (zeile) => text(zeile.Pruefsumme);
const istUnberuehrt = (zeile) => summeVon(zeile) === pruefsumme(zeile);

/** Baserow füllt eine neue Tabelle von selbst mit leeren Zeilen. Sie zählen nirgends. */
const istLeer = (zeile) => !summeVon(zeile) && pruefsumme(zeile) === pruefsumme({});

export function trenneLeere(art, zeilen) {
  return { art, inhalt: zeilen.filter((zeile) => !istLeer(zeile)), leere: zeilen.filter(istLeer).map(({ id }) => id) };
}

/* ---------- Schutz ---------- */

/** Zeilen einer Tabelle, an denen seit dem letzten Lauf jemand anderes war. */
function findeEingriffe(art, zeilen, bekannte) {
  const vorhanden = new Set(zeilen.map(({ id }) => id));
  const gehoertDazu = (zeile) => markeVon(art, zeile) !== '' || bekannte.has(zeile.id);
  return {
    art,
    geaendert: zeilen.filter((zeile) => gehoertDazu(zeile) && !istUnberuehrt(zeile)).map(({ id }) => id),
    geloescht: [...bekannte].filter((id) => !vorhanden.has(id)),
    // Nach dem Umschalten legt die App Zeilen ohne Marke an. Dann darf kein Lauf mehr etwas ändern.
    fremd: zeilen.filter((zeile) => !gehoertDazu(zeile)).map(({ id }) => id),
  };
}

const BEFUNDE = [
  { was: 'geaendert', satz: (n) => `${menge(n, 'umgezogene Zeile wurde', 'umgezogene Zeilen wurden')} seither geändert.` },
  { was: 'geloescht', satz: (n) => `${menge(n, 'umgezogene Zeile wurde', 'umgezogene Zeilen wurden')} seither gelöscht.` },
  { was: 'fremd', satz: (n) => `${menge(n, 'Zeile stammt', 'Zeilen stammen')} nicht vom Umzug.` },
];

/** Gründe, die neuen Tabellen nicht anzurühren. Leer heißt: Es ist alles so, wie der letzte Lauf es hinterlassen hat. */
export function pruefeSchutz(bestand, { da, entscheidungen }, dateiname) {
  // Ohne eine einzige Marke lief noch kein Umzug. Dann fehlt keine Datei, sondern es stehen fremde Zeilen da, etwa ein Muster.
  if (!da && ARTEN.some((art) => bestand[art].some((zeile) => markeVon(art, zeile)))) {
    return [
      `Die neuen Tabellen sind nicht leer (${ARTEN.map((art) => `${titelVon(art)}: ${bestand[art].length}`).join(', ')}), aber ${dateiname} fehlt.`,
      'Ohne die Datei lässt sich nicht erkennen, was seit dem letzten Lauf gelöscht wurde. Bitte aus einer Sicherung zurückholen.',
    ];
  }
  const eingriffe = ARTEN.map((art) => findeEingriffe(art, bestand[art], new Set(Object.values(entscheidungen.bezug[art]))));
  const gruende = BEFUNDE.flatMap(({ was, satz }) => {
    const betroffen = eingriffe.filter((eingriff) => eingriff[was].length);
    if (!betroffen.length) return [];
    const anzahl = betroffen.reduce((summe, eingriff) => summe + eingriff[was].length, 0);
    return [satz(anzahl), ...betroffen.map((eingriff) => `  ${titelVon(eingriff.art)}: ${nenneZeilen(eingriff[was])}`)];
  });
  if (!gruende.length) return [];
  return [
    'In den neuen Tabellen hat sich etwas geändert, das nicht vom Umzug stammt:', ...gruende,
    'Der Umzug überschreibt nichts und holt nichts Gelöschtes zurück. Ist schon umgeschaltet, dann bitte nicht mehr starten.',
  ];
}

/* ---------- Zuordnen ---------- */

/** Der Sollstand einer Tabelle als Zeilen mit Marke. `ids` nennt die Nummern von Personen und Aussendungen, 0 heißt: noch keine. */
function sollzeilen(art, soll, ids) {
  if (art !== 'karten') return soll[art].map(({ schluessel, zeilen, felder }) => ({ marke: schluessel, alte: zeilen, felder }));
  return soll.karten.map((karte) => ({
    marke: String(karte.zeile), alte: [karte.zeile],
    felder: mitBezug(karte, ids.personen.get(karte.person) ?? 0, ids.aussendungen.get(karte.aussendung) ?? 0),
  }));
}

/** Wie gut eine vorhandene Zeile passt, 0 heißt gar nicht. Personen findet man auch wieder, wenn sich ihre Gruppe geändert hat. */
function passung(art, { marke, alte }, zeile) {
  if (markeVon(art, zeile) === marke) return Infinity;
  if (art !== 'personen') return 0;
  const vorhanden = new Set(leseZeilenliste(zeile[MARKE.personen]));
  return alte.filter((nummer) => vorhanden.has(nummer)).length;
}

/**
 * Welche vorhandene Zeile zu welcher Sollzeile gehört, die beste Passung zuerst. Was übrig bleibt, ist überzählig: weil die
 * alte Zeile verschwunden ist, Personen zusammengelegt wurden oder ein verspäteter Stapel eine Zeile doppelt anlegte.
 */
function ordneZu(art, sollliste, vorhandene, bekannte) {
  const paare = sollliste.flatMap((soll) => vorhandene.map((zeile) => ({ soll, zeile, guete: passung(art, soll, zeile) })).filter(({ guete }) => guete > 0));
  const rang = ({ guete }, andere) => (guete === andere.guete ? 0 : andere.guete > guete ? 1 : -1);
  const bekannt = ({ zeile }) => (bekannte.has(zeile.id) ? 0 : 1);
  paare.sort((a, b) => rang(a, b) || bekannt(a) - bekannt(b) || a.zeile.id - b.zeile.id);
  const zuMarke = new Map();
  const vergeben = new Set();
  for (const { soll, zeile } of paare) {
    if (zuMarke.has(soll.marke) || vergeben.has(zeile.id)) continue;
    zuMarke.set(soll.marke, zeile);
    vergeben.add(zeile.id);
  }
  return { zuMarke, ueberzaehlig: vorhandene.filter(({ id }) => !vergeben.has(id)) };
}

function planeTabelle(art, soll, bestand, bezug, ids) {
  const liste = sollzeilen(art, soll, ids);
  const { zuMarke, ueberzaehlig } = ordneZu(art, liste, bestand[art], new Set(Object.values(bezug[art])));
  const mitNummer = liste.map((zeile) => ({ ...zeile, id: zuMarke.get(zeile.marke)?.id, stand: zuMarke.get(zeile.marke) }));
  return {
    neu: mitNummer.filter(({ id }) => id === undefined),
    geaendert: mitNummer.filter(({ stand, felder }) => stand && summeVon(stand) !== felder.Pruefsumme),
    ueberzaehlig,
    ids: new Map(mitNummer.filter(({ id }) => id !== undefined).map(({ marke, id }) => [marke, id])),
  };
}

/** Was zu tun wäre, ohne etwas zu tun. */
export function planeAbgleich(soll, bestand, bezug) {
  const plan = {};
  const ids = {};
  for (const art of ARTEN) {
    plan[art] = planeTabelle(art, soll, bestand, bezug, ids);
    ids[art] = plan[art].ids;
  }
  return plan;
}

export const zaehlePlan = (plan, was) => Object.fromEntries(ARTEN.map((art) => [art, plan[art][was].length]));

/** Alte Zeilen, die schon umgezogen waren und jetzt fehlen oder keinen Namen mehr haben. */
export function findeVerschwundene(bestand, alteZeilen) {
  const da = new Set(alteZeilen.filter(({ name }) => name).map(({ id }) => id));
  return [...new Set(bestand.karten.flatMap((zeile) => leseZeilenliste(zeile.AlteZeile)))].filter((nummer) => !da.has(nummer)).sort((a, b) => a - b);
}

/** Woran sich erkennen lässt, ob ein Ja zum Löschen noch für dieselben Zeilen gilt. */
export const loeschkennung = (plan) => JSON.stringify(ARTEN.map((art) => plan[art].ueberzaehlig.map(({ id }) => id).sort((a, b) => a - b)));

/* ---------- Schreiben ---------- */

const stapele = (liste) => Array.from({ length: Math.ceil(liste.length / STAPEL) }, (_, i) => liste.slice(i * STAPEL, (i + 1) * STAPEL));

/** Wartezeiten in ms vor dem Nachsehen, wenn unklar ist, ob Baserow noch schreibt. */
const NACHSEHEN = [0, 2_000, 5_000];

/**
 * Sieht nach einem Fehler nach, was wirklich in der Tabelle steht. Nie wird ein Stapel zweimal geschickt: Käme der erste
 * verspätet an, gäbe es alles doppelt. Den Rest macht der nächste Lauf.
 */
async function siehNach(tabelle, fehler, fehltNoch) {
  let offen = Infinity;
  for (const pause of fehler.ungewiss ? NACHSEHEN : [0]) {
    await warte(pause);
    const zeilen = await tabelle.alle();
    offen = fehltNoch(zeilen).length;
    if (!offen) return zeilen;
  }
  throw new Umzugsfehler(`${fehler.message}\nIn diesem Stapel ${offen === 1 ? 'ist eine Zeile' : `sind ${offen} Zeilen`} noch nicht erledigt.`);
}

async function schickeStapel(tabelle, tue, fehltNoch) {
  try {
    return await tue();
  } catch (fehler) {
    if (!(fehler instanceof Anfragefehler)) throw fehler;
    return siehNach(tabelle, fehler, fehltNoch);
  }
}

/** Schreibt einen Stapel und gibt die Nummern der Zeilen zurück, je Marke eine. */
async function schreibeStapel(art, tabelle, stapel, tue) {
  const finde = (zeilen, { marke, id, felder }) => zeilen.find((zeile) => (id === undefined ? markeVon(art, zeile) === marke : zeile.id === id) && summeVon(zeile) === felder.Pruefsumme && istUnberuehrt(zeile));
  const fehltIn = (zeilen) => stapel.filter((soll) => !finde(zeilen, soll));
  const zeilen = await schickeStapel(tabelle, tue, fehltIn);
  const fehlend = fehltIn(zeilen);
  if (fehlend.length) {
    const alte = fehlend.flatMap((soll) => soll.alte ?? []);
    throw new Umzugsfehler(`Baserow hat in der Tabelle ${titelVon(art)} ${menge(fehlend.length, 'Zeile', 'Zeilen')} anders gespeichert als geschickt${alte.length ? ` (alte ${nenneZeilen(alte)})` : ''}.`);
  }
  return new Map(stapel.map((soll) => [soll.marke, finde(zeilen, soll).id]));
}

/** Der Bezug von Alt zu Neu, wie ihn die Entscheidungen festhalten. */
function bezugAus(art, soll, ids) {
  const eintraege = {
    aussendungen: () => soll.aussendungen.map(({ schluessel }) => [schluessel, ids.get(schluessel)]),
    personen: () => soll.personen.flatMap(({ schluessel, zeilen }) => zeilen.map((zeile) => [zeile, ids.get(schluessel)])),
    karten: () => soll.karten.map(({ zeile }) => [zeile, ids.get(String(zeile))]),
  }[art]();
  return Object.fromEntries(eintraege.filter(([, id]) => id !== undefined));
}

/**
 * Bringt die neuen Tabellen auf den Sollstand. `sichere` bekommt nach jedem Stapel den Bezug: Bricht der Lauf ab, weiß der
 * nächste, welche Zeilen es geben muss.
 */
export async function schreibe(tabellen, soll, bestand, sichere) {
  let { bezug } = soll.entscheidungen;
  const ids = {};
  const plan = {};
  const merke = (neu) => {
    bezug = neu;
    sichere({ ...soll.entscheidungen, bezug });
  };
  for (const art of ARTEN) {
    // Erst hier geplant: Für die Karten stehen jetzt alle Nummern fest.
    plan[art] = planeTabelle(art, soll, bestand, soll.entscheidungen.bezug, ids);
    ids[art] = plan[art].ids;
    const erledige = async (liste, tue) => {
      for (const stapel of stapele(liste)) {
        for (const [marke, id] of await schreibeStapel(art, tabellen[art], stapel, () => tue(stapel))) ids[art].set(marke, id);
        merke({ ...bezug, [art]: { ...bezug[art], ...bezugAus(art, soll, ids[art]) } });
      }
    };
    await erledige(plan[art].neu, (stapel) => tabellen[art].legeAn(stapel.map(({ felder }) => felder)));
    await erledige(plan[art].geaendert, (stapel) => tabellen[art].aendere(stapel.map(({ id, felder }) => ({ id, ...felder }))));
  }
  // Vor dem Löschen aus dem Bezug genommen, sonst sähe ein abgebrochener Lauf wie eine Löschung von Hand aus.
  merke(Object.fromEntries(ARTEN.map((art) => [art, bezugAus(art, soll, ids[art])])));
  // Rückwärts: Ginge die Person zuerst, verlöre ihre Karte die Verknüpfung und gälte als geändert.
  for (const art of [...ARTEN].reverse()) {
    for (const stapel of stapele(plan[art].ueberzaehlig.map(({ id }) => id))) {
      await schickeStapel(tabellen[art], () => tabellen[art].loesche(stapel), (zeilen) => zeilen.filter(({ id }) => stapel.includes(id)));
    }
  }
  return Object.fromEntries(['neu', 'geaendert', 'ueberzaehlig'].map((was) => [was, zaehlePlan(plan, was)]));
}

/* ---------- Ergebnis ---------- */

/** Sollzeilen, die so nicht in der frisch gelesenen Tabelle stehen, und Zeilen, die dort zu viel sind. */
export function pruefeErgebnis(soll, bestand) {
  const plan = planeAbgleich(soll, bestand, soll.entscheidungen.bezug);
  const summe = (was) => Object.values(zaehlePlan(plan, was)).reduce((a, b) => a + b, 0);
  const beschaedigt = ARTEN.flatMap((art) => bestand[art].filter((zeile) => !istUnberuehrt(zeile))).length;
  return summe('neu') + summe('geaendert') + summe('ueberzaehlig') + beschaedigt;
}

/** Die Zeilen, wie sie nach dem Umzug dastünden, für den Bericht des Trockenlaufs. */
export function gerechneterBestand(soll) {
  const ids = Object.fromEntries(['personen', 'aussendungen'].map((art) => [art, new Map(soll[art].map(({ schluessel }, i) => [schluessel, i + 1]))]));
  return Object.fromEntries(ARTEN.map((art) => [art, sollzeilen(art, soll, ids).map(({ felder }, i) => ({ ...felder, id: i + 1 }))]));
}
