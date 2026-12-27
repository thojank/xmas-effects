// Der Bericht: alt und neu nebeneinander, nur Zahlen, Zeilennummern und feste Texte.

import '../lader.mjs';
import { fensterbreite, menge, nenneMengen, nenneZeilen, passeEin, teileAbsatz } from './meldung.mjs';
import { einzelfragen, titelVonAngabe } from './fragen.mjs';

const { GRUENDE, leseZeilenliste, vergleicheBilder, zaehle } = await import('@/lib/umzug');
const { aussendungAusFeldern, karteAusFeldern, personAusFeldern } = await import('@/lib/modell');

export const melde = (text = '') => console.log(passeEin(text, process.stdout));
export const meldeFehler = (text) => console.error(passeEin(text, process.stderr));

/* ---------- Zahlen ---------- */

const zusammengelegte = (personen) => personen.reduce((summe, { AlteZeilen }) => summe + Math.max(leseZeilenliste(AlteZeilen).length - 1, 0), 0);

/** Karten, die nach dem Umzug anders aussehen, getrennt nach fest und offen. Gerechnet aus den gelesenen Zeilen. */
function vergleicheKarten(alteZeilen, bestand) {
  const alte = new Map(alteZeilen.map((alt) => [String(alt.id), alt]));
  const finde = (zeilen, id, lies) => {
    const zeile = zeilen.find((eine) => eine.id === id);
    return zeile ? lies(zeile.id, zeile) : null;
  };
  const anders = { fest: 0, offen: 0 };
  for (const zeile of bestand.karten) {
    const karte = karteAusFeldern(zeile.id, zeile);
    const alt = alte.get(String(zeile.AlteZeile));
    const person = finde(bestand.personen, karte.personId, personAusFeldern);
    const aussendung = finde(bestand.aussendungen, karte.aussendungId, aussendungAusFeldern);
    if (alt && vergleicheBilder(alt, { person, aussendung, karte }) === 'anders') anders[karte.fest ? 'fest' : 'offen'] += 1;
  }
  return anders;
}

/** Alles für den Bericht. `gleich: true` heißt Pflichtzahl: Weicht sie ab, ist der Umzug nicht in Ordnung. */
export function rechneBericht({ alteZeilen, soll, bestand }) {
  const [alt, neu] = [zaehle(alteZeilen), zaehle(bestand)];
  const zusammen = zusammengelegte(bestand.personen);
  const pflicht = (name, a, b) => ({ name, alt: a, neu: b, gleich: true });
  const zahlen = [
    { name: 'Zeilen', alt: alteZeilen.length, neu: null },
    { name: 'Zeilen ohne Namen, sie ziehen nicht um', alt: alteZeilen.length - alt.personen, neu: null },
    { name: 'Personen', alt: alt.personen, neu: neu.personen },
    { name: 'zusammengelegte Zeilen', alt: null, neu: zusammen },
    pflicht('Personen und zusammengelegte Zeilen', alt.personen, neu.personen + zusammen),
    { name: 'Aussendungen', alt: null, neu: neu.aussendungen },
    pflicht('Karten', alt.karten, neu.karten),
    pflicht('Codes', alt.codes, neu.codes),
    pflicht('alte Kürzel', alt.alteKuerzel, neu.alteKuerzel),
    pflicht('Aufrufe, Summe', alt.aufrufe, neu.aufrufe),
    ...Object.keys(alt.status).map((name) => pflicht(`Status „${name}“`, alt.status[name], neu.status[name])),
    pflicht('mit „Danke“', alt.danke, neu.danke),
    pflicht('mit Antwort', alt.antworten, neu.antworten),
    pflicht('verschickt oder geöffnet, also fest', alt.feste, neu.feste),
  ];
  return { zahlen, anders: vergleicheKarten(alteZeilen, bestand), offen: einzelfragen(soll.offen), hinweise: soll.hinweise, ohneKarte: alt.karten - soll.karten.length };
}

export const stimmt = ({ zahlen, anders }) => anders.fest === 0 && zahlen.every(({ gleich, alt, neu }) => !gleich || alt === neu);

/* ---------- Ausgabe ---------- */

const BREITE = 40;
/** Einzug, beide Zahlen und das längste Urteil. */
const DANEBEN = 31;
const zelle = (zahl) => String(zahl ?? '–').padStart(8);

function urteil({ gleich, alt, neu }, ohneKarte) {
  if (!gleich) return '';
  if (alt === neu) return 'gleich';
  return ohneKarte ? 'noch offen' : 'WEICHT AB';
}

export function zeigeZahlen({ zahlen, anders, ohneKarte }, ueberschrift) {
  melde(`\n${ueberschrift}\n`);
  // In einem schmalen Fenster bricht der Name um, damit das Urteil neben seinen Zahlen bleibt.
  const breite = process.stdout.isTTY ? Math.max(Math.min(BREITE, fensterbreite(process.stdout) - DANEBEN), 16) : BREITE;
  melde(`  ${''.padEnd(breite)}${'alt'.padStart(8)}${'neu'.padStart(8)}`);
  for (const zahl of zahlen) {
    const [name, ...rest] = teileAbsatz(zahl.name, breite);
    melde(`  ${name.padEnd(breite)}${zelle(zahl.alt)}${zelle(zahl.neu)}   ${urteil(zahl, ohneKarte)}`.trimEnd());
    for (const teil of rest) melde(`    ${teil}`);
  }
  melde(`\n  Feste Karten, die anders aussähen:   ${anders.fest}`);
  melde(`  Offene Karten, die anders aussehen:  ${anders.offen}`);
}

const FRAGENARTEN = {
  gruppe: ['Gruppe mit gleichem Namen', 'Gruppen mit gleichem Namen'],
  angaben: ['Angabe, die sich widerspricht', 'Angaben, die sich widersprechen'],
  jahr: ['Karte ohne Jahr', 'Karten ohne Jahr'],
  aussendung: ['Karte ohne erkennbare Aussendung', 'Karten ohne erkennbare Aussendung'],
};

/** Zwei Angaben derselben Gruppe haben dieselben Zeilen. Der Name der Angabe unterscheidet sie. */
const nenneFrage = ({ zeile, zeilen, angaben }) => `${nenneZeilen(zeilen ?? [zeile])}${angaben ? ` (${angaben.map(titelVonAngabe).join(', ')})` : ''}`;

export function zeigeOffene({ offen, ohneKarte }) {
  melde(`\nOffene Entscheidungen: ${offen.length}`);
  for (const [art, woerter] of Object.entries(FRAGENARTEN)) {
    const fragen = offen.filter((frage) => frage.art === art);
    if (fragen.length) melde(`  ${menge(fragen.length, ...woerter)}: ${fragen.map(nenneFrage).join('; ')}`);
  }
  if (offen.some(({ art }) => art === 'gruppe')) {
    melde('  Unentschiedene Zeilen zählen hier als einzelne Personen. Nach „dieselbe Person“ können Fragen zu einzelnen Angaben dazukommen.');
  }
  if (ohneKarte) melde(`  ${menge(ohneKarte, 'Karte fehlt', 'Karten fehlen')} deshalb noch in der Spalte „neu“, samt Code, Aufrufen und Status.`);
}

/** Je Grund die Zeilennummern. */
export function nenneGruende(hinweise) {
  return Object.keys(GRUENDE).flatMap((grund) => {
    const zeilen = hinweise.filter((hinweis) => hinweis.grund === grund).map(({ zeile }) => zeile);
    return zeilen.length ? [`${GRUENDE[grund]} (${nenneZeilen(zeilen)})`] : [];
  });
}

export function zeigeHinweise(saetze) {
  if (saetze.length) melde(`\nHinweise:\n${saetze.map((satz) => `  ${satz}`).join('\n')}`);
}

const nichts = (mengen) => Object.values(mengen).every((anzahl) => anzahl === 0);
export const nichtsZuTun = ({ neu, geaendert, ueberzaehlig }) => [neu, geaendert, ueberzaehlig].every(nichts);

/** `mengen` ist `{ neu, geaendert, ueberzaehlig }`, je Tabelle eine Zahl. */
export function zeigeMengen(mengen, woerter) {
  const { neu, geaendert, ueberzaehlig } = mengen;
  if (nichtsZuTun(mengen)) return melde(`\n${woerter.nichts}`);
  melde(`\n${woerter.titel}`);
  melde(`  angelegt:  ${nenneMengen(neu)}`);
  melde(`  geändert:  ${nenneMengen(geaendert)}`);
  return melde(`  gelöscht:  ${nenneMengen(ueberzaehlig)}`);
}
