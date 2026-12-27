// Die Rückfragen im Terminal. Nur hier stehen Namen und Angaben, nirgends sonst in der Ausgabe des Umzugs.
//
// Jede Antwort ist eine Zahl. Die Eingabetaste allein wählt nichts, auch keinen Vorschlag: Ein Versehen legte sonst zwei
// Menschen zusammen.

import '../lader.mjs';
import { createInterface } from 'node:readline/promises';
import { Abgebrochen, fensterbreite, menge, nenneZeilen, passeEin, teileAbsatz } from './meldung.mjs';

const { anlassZu } = await import('@/lib/anlass');
const { leseEinstellung } = await import('@/lib/karte');
const { sprachName } = await import('@/lib/sprache');
const { angabenAus, merkeGruppe, merkeQuellen, sammelschluessel } = await import('@/lib/umzug');

/** Beide Seiten müssen ein Terminal sein: Bei `npm run umzug > datei` landeten die Namen sonst in der Datei. */
export const hatTerminal = () => Boolean(process.stdin.isTTY && process.stdout.isTTY);

/* ---------- Ein- und Ausgabe ---------- */

const zeige = (text = '') => process.stdout.write(`${passeEin(text, process.stdout)}\n`);
const zeigeStrich = () => zeige(`\n${'─'.repeat(Math.min(fensterbreite(process.stdout), 60))}`);

function oeffneTerminal() {
  const leser = createInterface({ input: process.stdin, output: process.stdout, historySize: 0 });
  let brichAb;
  const abbruch = new Promise((_, nein) => { brichAb = () => nein(new Abgebrochen()); });
  // Ist gerade keine Frage offen, wartet niemand auf dieses Versprechen. Node meldete es dann als unbehandelt.
  abbruch.catch(() => {});
  leser.on('SIGINT', brichAb);
  leser.on('close', brichAb);
  // Sonst hielte Strg+Z nur dieses Skript an, nicht npm davor, und das Fenster hinge.
  leser.on('SIGTSTP', () => {});
  return { frage: async (text) => (await Promise.race([leser.question(text), abbruch])).trim(), schliesse: () => leser.close() };
}

/** `optionen` sind `{ text, wert }`. Fragt, bis eine der Zahlen kommt. */
async function waehle(terminal, optionen) {
  optionen.forEach(({ text }, i) => zeige(`  ${String(i + 1).padStart(2)}  ${text}`));
  zeige();
  for (;;) {
    const antwort = await terminal.frage(`Antwort (1 bis ${optionen.length}): `);
    if (/^\d{1,3}$/.test(antwort) && optionen[Number(antwort) - 1]) return optionen[Number(antwort) - 1].wert;
    zeige(`Bitte eine Zahl von 1 bis ${optionen.length} eingeben. Strg+C bricht ab.`);
  }
}

/** `null` heißt überall: später entscheiden. */
const SPAETER = { text: 'später entscheiden', wert: null };

/* ---------- Nebeneinander ---------- */

/** Steuerzeichen aus einer Notiz könnten das Terminal verstellen oder Text verbergen. Zeilenumbrüche bleiben. */
const saeubere = (text) => String(text ?? '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(/[^\P{C}\n]/gu, '');
const einzeilig = (text) => saeubere(text).replace(/\s+/g, ' ').trim();

function brichUm(text, breite) {
  return saeubere(text).split('\n').flatMap((absatz) => teileAbsatz(absatz, breite));
}

const KOPFBREITE = 13;
const SPALTE = 26;

/** Je alte Zeile eine Spalte. Passen nicht alle ins Fenster, stehen sie in Blöcken untereinander. */
function zeigeNebeneinander(spalten) {
  const platz = Math.max(fensterbreite(process.stdout) - KOPFBREITE - 2, SPALTE);
  const jeBlock = Math.min(Math.max(Math.floor(platz / SPALTE), 1), spalten.length);
  const breite = Math.min(Math.floor(platz / jeBlock) - 2, 44);
  for (let i = 0; i < spalten.length; i += jeBlock) {
    const block = spalten.slice(i, i + jeBlock);
    for (const name of Object.keys(block[0])) {
      const zellen = block.map((spalte) => brichUm(spalte[name] || '–', breite));
      const hoehe = Math.max(...zellen.map(({ length }) => length));
      for (let z = 0; z < hoehe; z += 1) {
        zeige(`  ${(z ? '' : name).padEnd(KOPFBREITE)}${zellen.map((zelle) => (zelle[z] ?? '').padEnd(breite + 2)).join('')}`.trimEnd());
      }
    }
    zeige();
  }
}

function alsSpalte(alt) {
  const angaben = angabenAus(alt);
  const { anlass, ort } = leseEinstellung(alt.karte);
  return {
    '': `Zeile ${alt.id}`,
    Name: angaben.name,
    Anlass: [anlassZu(anlass).name, ort?.name].filter(Boolean).join(', '),
    Status: alt.status || 'neu',
    Telefon: angaben.telefon,
    Sprache: sprachName(angaben.sprache),
    Geburtstag: angaben.geburtstag,
    Notiz: angaben.notiz,
  };
}

/* ---------- Gleiche Namen ---------- */

const istGanzeGruppe = (vorschlag, zeilen) => vorschlag.length === 1 && vorschlag[0].length === zeilen.length;

async function frageGruppe(terminal, { frage, alte, entscheidungen }) {
  const { zeilen, vorschlag } = frage;
  zeige(`Ist das dieselbe Person? ${nenneZeilen(zeilen)} könnten zusammengehören.\n`);
  zeigeNebeneinander(zeilen.map((zeile) => alsSpalte(alte.get(zeile))));
  for (const kette of vorschlag) zeige(`${nenneZeilen(kette)} sind in der App schon als Geburtstagskarten derselben Person verbunden.\n`);
  const antwort = await waehle(terminal, [
    { text: `dieselbe Person${istGanzeGruppe(vorschlag, zeilen) ? ' (Vorschlag)' : ''}`, wert: 'dieselbe' },
    { text: 'verschiedene Personen, jede Zeile eine eigene', wert: 'verschiedene' },
    { text: `einzeln zuordnen${vorschlag.length && !istGanzeGruppe(vorschlag, zeilen) ? ' (Vorschlag, denn nur ein Teil ist verbunden)' : ''}`, wert: 'einzeln' },
    SPAETER,
  ]);
  if (antwort === null) return null;
  if (antwort === 'dieselbe') return merkeGruppe(entscheidungen, [zeilen]);
  if (antwort === 'verschiedene') return merkeGruppe(entscheidungen, zeilen.map((zeile) => [zeile]));
  const personen = await ordneEinzelnZu(terminal, { zeilen, vorschlag, alte });
  return personen && merkeGruppe(entscheidungen, personen);
}

const beschreibe = (personen) => personen.map((zeilen, i) => `  Person ${i + 1}: ${nenneZeilen(zeilen)}`).join('\n');

async function ordneEinzelnZu(terminal, { zeilen, vorschlag, alte }) {
  for (;;) {
    const personen = [[zeilen[0]]];
    for (const zeile of zeilen.slice(1)) {
      const verbunden = vorschlag.find((kette) => kette.includes(zeile)) ?? [];
      zeige(`\n${beschreibe(personen)}\n\nZu wem gehört Zeile ${zeile}?\n`);
      // Der Vergleich aller Zeilen ist hier oft schon aus dem Fenster gerollt.
      const { Anlass, Geburtstag, Telefon } = alsSpalte(alte.get(zeile));
      zeigeNebeneinander([{ Anlass, Geburtstag, Telefon }]);
      const stelle = await waehle(terminal, [
        ...personen.map((person, i) => ({ text: `Person ${i + 1}, wie ${nenneZeilen(person)}${person.some((nummer) => verbunden.includes(nummer)) ? ' (Vorschlag)' : ''}`, wert: i })),
        { text: 'eine eigene Person', wert: personen.length },
      ]);
      (personen[stelle] ??= []).push(zeile);
    }
    zeige(`\nDas ergibt:\n${beschreibe(personen)}\n`);
    const antwort = await waehle(terminal, [{ text: 'so übernehmen', wert: 'ja' }, { text: 'noch einmal zuordnen', wert: 'nein' }, SPAETER]);
    if (antwort !== 'nein') return antwort && personen;
  }
}

/* ---------- Widersprüche ---------- */

const ANGABEN = {
  name: { titel: 'Name', zeige: einzeilig },
  typ: { titel: 'Ansprache', zeige: (wert) => ({ person: 'Person („dir“)', familie: 'Familie („euch“)' })[wert] ?? '' },
  sprache: { titel: 'Sprache', zeige: sprachName },
  telefon: { titel: 'Telefon', zeige: einzeilig },
  link: { titel: 'Link', zeige: einzeilig },
  geburtstag: { titel: 'Geburtstag', zeige: einzeilig },
  wohnort: { titel: 'Wohnort', zeige: (wert) => (wert ? `${einzeilig(wert.name)} (${wert.breite}, ${wert.laenge})` : '') },
  notiz: { titel: 'Notiz', zeige: einzeilig },
};

export const titelVonAngabe = (angabe) => ANGABEN[angabe].titel;

/** Gleiches steht nur einmal zur Wahl, Leeres gar nicht. */
function sammleWerte(zeilen, angabe, alte) {
  const werte = new Map();
  for (const zeile of zeilen) {
    const text = ANGABEN[angabe].zeige(angabenAus(alte.get(zeile))[angabe]);
    if (text) werte.set(text, [...(werte.get(text) ?? []), zeile]);
  }
  return [...werte].map(([text, nummern]) => ({ text, nummern }));
}

async function frageAngabe(terminal, { frage, alte, entscheidungen }) {
  const [angabe] = frage.angaben;
  const werte = sammleWerte(frage.zeilen, angabe, alte);
  zeige(`${einzeilig(alte.get(frage.zeilen[0]).name)}, ${nenneZeilen(frage.zeilen)}: ${ANGABEN[angabe].titel} ist verschieden. Was gilt für die Person?`);
  zeige('Verschickte Karten bleiben in jedem Fall, wie sie sind.\n');
  const quelle = await waehle(terminal, [
    ...werte.map(({ text, nummern }) => ({ text: `${text}  (${nenneZeilen(nummern)})`, wert: [nummern[0]] })),
    ...(angabe === 'notiz' ? [{ text: 'alle Notizen aneinanderhängen', wert: werte.map(({ nummern }) => nummern[0]) }] : []),
    SPAETER,
  ]);
  return quelle && merkeQuellen(entscheidungen, frage, { [angabe]: quelle });
}

/* ---------- Jahr und Aussendung ---------- */

async function waehleJahr(terminal, heute) {
  const antwort = await waehle(terminal, [
    ...[heute.jahr - 1, heute.jahr, heute.jahr + 1].map((jahr) => ({ text: String(jahr), wert: jahr })),
    { text: 'ein anderes Jahr', wert: 'anderes' },
    SPAETER,
  ]);
  if (antwort !== 'anderes') return antwort;
  for (;;) {
    const jahr = await terminal.frage('Jahr, vier Ziffern: ');
    if (/^\d{4}$/.test(jahr) && Number(jahr) >= 1900 && Number(jahr) <= 2200) return Number(jahr);
    zeige('Bitte ein Jahr von 1900 bis 2200 eingeben.');
  }
}

async function frageJahr(terminal, { frage: { zeile, anlass }, alte, entscheidungen, heute }) {
  zeige(`Für welches Jahr ist diese Karte (${anlassZu(anlass).name})? Es steht nicht in Zeile ${zeile}.\n`);
  zeigeNebeneinander([alsSpalte(alte.get(zeile))]);
  const jahr = await waehleJahr(terminal, heute);
  return jahr && { ...entscheidungen, jahre: { ...entscheidungen.jahre, [zeile]: jahr } };
}

async function frageAussendung(terminal, { frage: { zeile, anlass, auswahl }, alte, entscheidungen, soll, heute }) {
  zeige(`Zu welcher Aussendung gehört diese Karte? Aus Zeile ${zeile} geht es nicht hervor.\n`);
  zeigeNebeneinander([alsSpalte(alte.get(zeile))]);
  const titel = new Map(soll.aussendungen.map(({ schluessel, felder }) => [schluessel, einzeilig(felder.Titel)]));
  const antwort = await waehle(terminal, [
    ...auswahl.map((schluessel) => ({ text: titel.get(schluessel) ?? schluessel, wert: schluessel })),
    { text: `eine allgemeine Aussendung „${anlassZu(anlass).name}“ mit Jahr`, wert: 'sammel' },
    SPAETER,
  ]);
  if (antwort === null) return null;
  if (antwort === 'sammel') zeige(`\nFür welches Jahr ist die allgemeine Aussendung „${anlassZu(anlass).name}“?\n`);
  const jahr = antwort === 'sammel' ? await waehleJahr(terminal, heute) : null;
  if (antwort === 'sammel' && jahr === null) return null;
  return { ...entscheidungen, aussendungen: { ...entscheidungen.aussendungen, [zeile]: jahr ? sammelschluessel(anlass, jahr) : antwort } };
}

/* ---------- Ablauf ---------- */

const FRAGEN = { gruppe: frageGruppe, angaben: frageAngabe, jahr: frageJahr, aussendung: frageAussendung };

/** Je Angabe eine eigene Entscheidung. */
export const einzelfragen = (offen) => offen.flatMap((frage) => (frage.art === 'angaben' ? frage.angaben.map((angabe) => ({ ...frage, angaben: [angabe] })) : [frage]));

const kennung = ({ art, zeile, zeilen, angaben }) => JSON.stringify([art, zeile ?? zeilen, angaben]);

async function mitTerminal(tue) {
  const terminal = oeffneTerminal();
  try {
    return await tue(terminal);
  } finally {
    terminal.schliesse();
  }
}

/**
 * Stellt alle offenen Fragen. Nach jeder Antwort wird neu gerechnet, denn auf „dieselbe Person“ folgen oft Fragen zu den
 * Angaben. Gibt die Entscheidungen zurück, auch wenn etwas auf später verschoben ist.
 */
export function stelleFragen({ alteZeilen, entscheidungen, rechne, heute }) {
  const alte = new Map(alteZeilen.map((alt) => [alt.id, alt]));
  const verschoben = new Set();
  return mitTerminal(async (terminal) => {
    let stand = entscheidungen;
    let erwartet = Infinity;
    for (;;) {
      const soll = rechne(stand);
      const offen = einzelfragen(soll.offen).filter((frage) => !verschoben.has(kennung(frage)));
      if (!offen.length) return soll.entscheidungen;
      const dazu = offen.length - erwartet;
      zeigeStrich();
      zeige(`Noch ${menge(offen.length, 'Entscheidung', 'Entscheidungen')}.${dazu > 0 ? ` Durch die letzte Antwort ${dazu === 1 ? 'ist eine' : `sind ${dazu}`} dazugekommen.` : ''}\n`);
      erwartet = offen.length - 1;
      const antwort = await FRAGEN[offen[0].art](terminal, { frage: offen[0], alte, entscheidungen: soll.entscheidungen, soll, heute });
      if (antwort) stand = antwort;
      else verschoben.add(kennung(offen[0]));
    }
  });
}

/** Die Frage selbst nennt nur Zahlen. */
export function frageLoeschen(erklaerung) {
  return mitTerminal(async (terminal) => {
    zeigeStrich();
    zeige(`${erklaerung}\n`);
    return waehle(terminal, [{ text: 'nicht löschen und beenden, es wird nichts geschrieben', wert: false }, { text: 'ja, in den neuen Tabellen löschen und weiter', wert: true }]);
  });
}

/** Nach allen Antworten, vor dem ersten Schreiben. Das Harmlose steht vorn, denn eine Taste zu viel trifft meist die 1. */
export function frageSchreiben(erklaerung) {
  return mitTerminal(async (terminal) => {
    zeige(`\n${erklaerung}\n`);
    return waehle(terminal, [{ text: 'beenden, nichts schreiben', wert: false }, { text: 'jetzt schreiben', wert: true }]);
  });
}
