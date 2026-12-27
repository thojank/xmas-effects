// Zieht die alte Tabelle der Grüße in die neuen Tabellen Personen, Aussendungen und Karten um: npm run umzug
//
//   npm run umzug -- --trocken      liest und zählt, fragt nichts, schreibt nichts
//   npm run umzug                   stellt alle Fragen, zeigt dann, was es tun wird, schreibt und berichtet
//   npm run umzug -- --beispiel     dasselbe mit Beispieldaten im Arbeitsspeicher, ohne .env.local und ohne Netz
//   npm run umzug -- --neu-fragen   vergisst die gemerkten Antworten
//
// Die alte Tabelle wird nur gelesen. Der Umzug lässt sich beliebig oft wiederholen, solange noch nicht umgeschaltet ist.
// Hat in den neuen Tabellen jemand etwas geändert, schreibt er nichts. Namen und Angaben stehen nur in den Rückfragen.
//
// Endet mit 0, wenn die neuen Tabellen stimmen oder der Trockenlauf nichts gefunden hat, das den Umzug verhindert. Sonst
// mit 1, nach Strg+C mit 130.

import './lader.mjs';
import { Abgebrochen, Umzugsfehler, beschreibeUnerwartetes, menge, nenneMengen, nenneZeilen, zaehleAuf } from './umzug/meldung.mjs';
import { leseAufruf, leseZugang } from './umzug/zugang.mjs';
import { DATEINAME, liesEntscheidungen, sichereEntscheidungen, vergissAntworten } from './umzug/gedaechtnis.mjs';
import { baserowTabellen, beispielTabellen, pruefeNeueFelder, titelVon } from './umzug/tabellen.mjs';
import { ARTEN, findeVerschwundene, gerechneterBestand, loeschkennung, planeAbgleich, pruefeErgebnis, pruefeSchutz, schreibe, trenneLeere, zaehlePlan } from './umzug/abgleich.mjs';
import { frageLoeschen, frageSchreiben, hatTerminal, stelleFragen } from './umzug/fragen.mjs';
import { melde, meldeFehler, nenneGruende, nichtsZuTun, rechneBericht, stimmt, zeigeHinweise, zeigeMengen, zeigeOffene, zeigeZahlen } from './umzug/bericht.mjs';

const { BEISPIELE } = await import('@/daten/beispiel');
const { BEISPIEL_ENTSCHEIDUNGEN } = await import('@/daten/beispielbestand');
const { LEERE_ENTSCHEIDUNGEN, altzeileAusFeldern, rechneUmzug } = await import('@/lib/umzug');
const { heuteInBerlin } = await import('@/lib/text');

/** Wie weit der Lauf ist, für den letzten Satz nach einem Abbruch. */
const lauf = { schreibt: false, gemerkt: false };

// Außerhalb der Rückfragen, etwa beim Schreiben. Ein Stapel gilt ganz oder gar nicht, der nächste Lauf macht dort weiter.
process.on('SIGINT', () => {
  meldeFehler(`\nAbgebrochen.\n${nenneStand()}`);
  process.exit(130);
});

try {
  process.exitCode = await starte(leseAufruf(process.argv.slice(2)));
} catch (fehler) {
  process.exitCode = fehler instanceof Abgebrochen ? 130 : 1;
  const grund = fehler instanceof Abgebrochen ? 'Abgebrochen.' : fehler instanceof Umzugsfehler ? fehler.message : beschreibeUnerwartetes(fehler);
  meldeFehler(`\n${grund}\n${nenneStand()}`);
}

function nenneStand() {
  if (lauf.schreibt) return 'Der Umzug ist unterbrochen, ein Teil steht vielleicht schon in den neuen Tabellen. Bitte nach einer Minute noch einmal starten, er macht dort weiter und legt nichts doppelt an.';
  return `In Baserow wurde nichts geschrieben.${lauf.gemerkt ? ` Beantwortete Fragen stehen in ${DATEINAME}.` : ''}`;
}

/* ---------- Ablauf ---------- */

async function starte(wahl) {
  const umgebung = wahl.beispiel ? richteBeispielEin(wahl) : richteBaserowEin(wahl);
  await pruefeNeueFelder(umgebung.tabellen.neu);
  const heute = heuteInBerlin();
  if (wahl.neuFragen) umgebung.gemerkt.entscheidungen = vergissAntworten(umgebung.gemerkt.entscheidungen, (await liesAlte(umgebung)).alteZeilen, heute);
  return wahl.trocken ? probiere(umgebung, heute) : zieheUm(umgebung, heute);
}

function richteBaserowEin({ trocken }) {
  const zugang = leseZugang();
  if (!trocken) {
    const ziele = ARTEN.map((art) => `${titelVon(art)} (Nummer ${zugang.nummern[art]})`);
    melde(`Das ist der echte Umzug. Er schreibt in Baserow in die drei neuen Tabellen: ${zaehleAuf(ziele)}. Die alte Tabelle liest er nur.`);
  }
  const hinweise = zugang.token.alt === zugang.token.neu
    ? ['BASEROW_TOKEN_UMZUG und BASEROW_TOKEN sind dasselbe Token. Sicherer ist ein eigenes, das die alte Tabelle nur lesen darf.'] : [];
  return { tabellen: baserowTabellen(zugang), gemerkt: liesEntscheidungen(), sichere: sichereEntscheidungen, hinweise };
}

function richteBeispielEin({ trocken }) {
  const vorbereitet = !trocken && !hatTerminal();
  melde('Beispieldaten im Arbeitsspeicher. Baserow bleibt unberührt, es entsteht keine Datei.');
  if (vorbereitet) melde('Ohne Terminal gelten vorbereitete Antworten.');
  return {
    tabellen: beispielTabellen(BEISPIELE), hinweise: [], sichere: () => {}, beispiel: true,
    gemerkt: { da: true, entscheidungen: vorbereitet ? BEISPIEL_ENTSCHEIDUNGEN : LEERE_ENTSCHEIDUNGEN },
  };
}

async function liesAlte({ tabellen }) {
  const { zeilen, fehlendeFelder } = await tabellen.alt.alle();
  const alteZeilen = zeilen.map((zeile) => altzeileAusFeldern(zeile.id, zeile));
  // Eine leere Antwort hieße sonst: Alles ist verschwunden und gehört gelöscht.
  if (!alteZeilen.some(({ name }) => name)) throw new Umzugsfehler('In der alten Tabelle steht keine Zeile mit Namen. Steht in BASEROW_TABLE_GRUESSE die richtige Nummer?');
  return { alteZeilen, fehlendeFelder };
}

async function liesBestand({ tabellen }) {
  const gelesen = await Promise.all(ARTEN.map(async (art) => trenneLeere(art, await tabellen.neu[art].alle())));
  return { bestand: Object.fromEntries(gelesen.map(({ art, inhalt }) => [art, inhalt])), leere: gelesen.filter(({ leere }) => leere.length) };
}

/** Alles frisch gelesen und gerechnet. `gruende` verhindern jedes Schreiben, keine Antwort ändert daran etwas. */
async function liesStand(umgebung, heute) {
  const [{ alteZeilen, fehlendeFelder }, { bestand, leere }] = await Promise.all([liesAlte(umgebung), liesBestand(umgebung)]);
  const { gemerkt } = umgebung;
  const soll = rechneUmzug(alteZeilen, gemerkt.entscheidungen, heute);
  return {
    alteZeilen, bestand, soll,
    plan: planeAbgleich(soll, bestand, gemerkt.entscheidungen.bezug),
    gruende: [...nenneGruende(soll.abbruch), ...pruefeSchutz(bestand, gemerkt, DATEINAME)],
    hinweise: [...umgebung.hinweise, ...sammleHinweise(alteZeilen, fehlendeFelder, leere), ...nenneGruende(soll.hinweise)],
  };
}

function sammleHinweise(alteZeilen, fehlendeFelder, leere) {
  const proben = alteZeilen.filter(({ name }) => name === 'Schreibprobe').map(({ id }) => id);
  return [
    ...(proben.length ? [`${nenneZeilen(proben)} der alten Tabelle ${proben.length === 1 ? 'heißt' : 'heißen'} „Schreibprobe“ und ${proben.length === 1 ? 'zieht' : 'ziehen'} als Person mit um. Das ist ein Rest von „npm run baserow:check“, am besten vorher in Baserow löschen.`] : []),
    ...(fehlendeFelder.length ? [`Der alten Tabelle ${fehlendeFelder.length === 1 ? 'fehlt das Feld' : 'fehlen die Felder'} ${fehlendeFelder.join(', ')}. Was dort stehen könnte, zieht nicht mit um.`] : []),
    ...(leere.length ? [`Leere Zeilen in den neuen Tabellen bleiben stehen und zählen nicht: ${leere.map(({ art, leere: nummern }) => `${titelVon(art)} ${nummern.length}`).join(', ')}.`] : []),
  ];
}

function zaehleMengen(plan) {
  return Object.fromEntries(['neu', 'geaendert', 'ueberzaehlig'].map((was) => [was, zaehlePlan(plan, was)]));
}

function brichAbBei(gruende) {
  if (gruende.length) throw new Umzugsfehler(gruende.join('\n'));
}

/* ---------- Trockenlauf ---------- */

async function probiere(umgebung, heute) {
  const { alteZeilen, bestand, soll, plan, gruende, hinweise } = await liesStand(umgebung, heute);
  const bericht = rechneBericht({ alteZeilen, soll, bestand: gerechneterBestand(soll) });
  zeigeZahlen(bericht, 'Trockenlauf. Die Spalte „neu“ ist gerechnet, nicht gelesen.');
  zeigeOffene(bericht);
  zeigeHinweise(hinweise);
  if (!gruende.length) {
    const mengen = zaehleMengen(plan);
    zeigeMengen(mengen, { titel: `Ein Umzug hätte jetzt zu tun${soll.offen.length ? ', vor den offenen Entscheidungen' : ''}:`, nichts: 'Die neuen Tabellen sind schon auf diesem Stand.' });
    if (Object.values(mengen.ueberzaehlig).some(Boolean)) melde(`\n${erklaereLoeschen({ soll, plan, bestand, alteZeilen })}\nVor dem Löschen fragt der Umzug.`);
  }
  if (soll.entscheidungen.unbestaetigt) melde('\nDie gemerkten Antworten sind noch nicht bestätigt. Der Umzug zeigt sie vor dem Schreiben und fragt.');
  // Fehlt eine Karte nur, weil ihr Jahr oder ihre Aussendung offen ist, verhindert das den Umzug nicht.
  const inOrdnung = !gruende.length && (stimmt(bericht) || bericht.ohneKarte > 0);
  if (!inOrdnung) meldeFehler(`\nSo kann der Umzug nicht laufen.\n${gruende.length ? gruende.join('\n') : 'Eine Zahl weicht ab, die gleich sein muss.'}`);
  melde('\nNichts geschrieben, nichts gefragt.');
  return inOrdnung ? 0 : 1;
}

/* ---------- Umzug ---------- */

/** Liest nach jeder Antwort alles noch einmal: Während jemand überlegt, läuft die App weiter. */
async function zieheUm(umgebung, heute) {
  let bestaetigt = '';
  let gesehen = '';
  for (;;) {
    const stand = await liesStand(umgebung, heute);
    brichAbBei(stand.gruende);
    if (stand.soll.offen.length) {
      if (!hatTerminal()) return lasseOffen(stand, 'Ohne Terminal stellt der Umzug keine Fragen. Bitte in einem eigenen Terminalfenster starten, ohne die Ausgabe umzuleiten.');
      if (!(await klaereOffenes(umgebung, stand, heute))) {
        return lasseOffen(await liesStand(umgebung, heute), `Der Umzug schreibt erst, wenn alles entschieden ist. ${umgebung.beispiel ? 'Diese Übung merkt sich nichts, der nächste Lauf fragt wieder alles.' : 'Beim nächsten Lauf kommen nur noch diese Fragen.'}`);
      }
      continue;
    }
    // Auch aus einem früheren Lauf, der in der Übersicht beendet wurde.
    const ausstehend = stand.soll.entscheidungen.unbestaetigt;
    if (ausstehend && !hatTerminal()) {
      throw new Umzugsfehler('Der Umzug schreibt nichts, denn die gemerkten Antworten sind noch nicht mit „jetzt schreiben“ bestätigt, und das geht nur in einem eigenen Terminalfenster.');
    }
    const kennung = loeschkennung(stand.plan);
    if (ARTEN.some((art) => stand.plan[art].ueberzaehlig.length) && kennung !== bestaetigt) {
      if (!(await bestaetigeLoeschen(stand))) return 1;
      bestaetigt = kennung;
      continue;
    }
    const vorhaben = beschreibeVorhaben(stand);
    // Ohne Antworten hält hier nichts auf: Der letzte Lauf vor dem Umschalten soll schnell gehen.
    if ((ausstehend || bestaetigt) && !nichtsZuTun(vorhaben.mengen) && JSON.stringify(vorhaben) !== gesehen) {
      if (gesehen) melde('\nSeit deiner Antwort hat sich in den Tabellen etwas geändert. Das ist der neue Stand.');
      if (!(await bestaetigeSchreiben(umgebung, vorhaben))) return 1;
      gesehen = JSON.stringify(vorhaben);
      continue;
    }
    return schreibeUndBerichte(umgebung, stand);
  }
}

/** Fragt und sichert die Antworten sofort. `false` heißt: Etwas ist auf später verschoben. */
async function klaereOffenes(umgebung, { alteZeilen, soll }, heute) {
  melde([
    '', 'Vor dem Umzug sind einige Dinge zu entscheiden. Jede Antwort ist eine Zahl, die Eingabetaste allein wählt nichts.',
    '„Später entscheiden“ überspringt eine Frage und behält die anderen Antworten. Strg+C bricht ab und verwirft, was du in dieser Runde geantwortet hast.',
    ...(umgebung.beispiel ? ['Diese Übung merkt sich keine Antwort für den nächsten Lauf.'] : []),
  ].join('\n'));
  const rechne = (entscheidungen) => rechneUmzug(alteZeilen, entscheidungen, heute);
  const entscheidungen = { ...await stelleFragen({ alteZeilen, entscheidungen: soll.entscheidungen, rechne, heute }), unbestaetigt: true };
  umgebung.sichere(entscheidungen);
  umgebung.gemerkt = { da: true, entscheidungen };
  lauf.gemerkt = !umgebung.beispiel;
  return rechne(entscheidungen).offen.length === 0;
}

function lasseOffen({ alteZeilen, soll }, satz) {
  zeigeOffene(rechneBericht({ alteZeilen, soll, bestand: gerechneterBestand(soll) }));
  meldeFehler(`\n${satz}\n${nenneStand()}`);
  return 1;
}

function erklaereLoeschen({ soll, plan, bestand, alteZeilen }) {
  const verschwunden = findeVerschwundene(bestand, alteZeilen);
  const { zusammen } = beschreibeVorhaben({ soll, plan });
  const feste = plan.karten.ueberzaehlig.filter(({ Fest }) => Fest).length;
  return [
    ...(verschwunden.length ? [`${menge(verschwunden.length, 'umgezogene Zeile fehlt', 'umgezogene Zeilen fehlen')} inzwischen in der alten Tabelle oder ${verschwunden.length === 1 ? 'hat' : 'haben'} dort keinen Namen mehr: ${nenneZeilen(verschwunden)}.`] : [
      'Deine Antworten sind andere als beim letzten Schreiben, oder ein Lauf wurde beim Schreiben unterbrochen.',
      ...(zusammen.length ? ['Zusammengelegt zu je einer Person sind jetzt:', ...zusammen.map((zeilen) => `  ${nenneZeilen(zeilen)}`)] : ['Es werden keine Zeilen zusammengelegt.']),
    ]),
    `In den neuen Tabellen ${verschwunden.length ? 'wird damit' : 'wird'} überflüssig: ${nenneMengen(zaehlePlan(plan, 'ueberzaehlig'))}.`,
    ...(feste ? [`Darunter ${menge(feste, 'verschickte oder geöffnete Karte. Ihr Link öffnet', 'verschickte oder geöffnete Karten. Ihre Links öffnen')} nach dem Umschalten nichts mehr.`] : []),
  ].join('\n');
}

async function bestaetigeLoeschen(stand) {
  const erklaerung = erklaereLoeschen(stand);
  if (!hatTerminal()) throw new Umzugsfehler(`${erklaerung}\nGelöscht wird nur nach einem Ja im Terminal.`);
  if (await frageLoeschen(erklaerung)) return true;
  meldeFehler(`\nBeendet ohne Löschen.\n${nenneStand()}`);
  return false;
}

/** Was gleich geschrieben wird, nur mit Zeilennummern und Zahlen. */
function beschreibeVorhaben({ soll, plan }) {
  return { zusammen: soll.personen.filter(({ zeilen }) => zeilen.length > 1).map(({ zeilen }) => zeilen), mengen: zaehleMengen(plan) };
}

async function bestaetigeSchreiben(umgebung, { zusammen, mengen }) {
  // Für den letzten Satz, falls die Antworten aus einem früheren Lauf stammen.
  lauf.gemerkt = umgebung.gemerkt.entscheidungen.unbestaetigt && !umgebung.beispiel;
  const personen = zusammen.map((zeilen) => `  ${nenneZeilen(zeilen)}`);
  melde('\nBitte ansehen, bevor geschrieben wird.\n');
  melde(personen.length ? `Zusammengelegt zu je einer Person:\n${personen.join('\n')}` : 'Es werden keine Zeilen zusammengelegt.');
  zeigeMengen(mengen, { titel: 'In den neuen Tabellen werden:' });
  if (await frageSchreiben(nenneVerbleib(umgebung, mengen))) return true;
  meldeFehler(`\nBeendet, ohne zu schreiben.\n${nenneStand()}`);
  return false;
}

/** Was aus den Antworten wird, wenn er hier beendet. */
function nenneVerbleib({ beispiel }, { ueberzaehlig }) {
  if (beispiel) return 'Das ist die Übung: Geschrieben wird nur in den Arbeitsspeicher. Deine Antworten sind danach in jedem Fall vergessen.';
  const loescht = Object.values(ueberzaehlig).some(Boolean);
  if (!lauf.gemerkt) return 'Dein Ja zum Löschen gilt nur für diesen Lauf.';
  return [
    `Deine Antworten sind gemerkt, auch wenn du jetzt beendest. Der nächste Lauf ${loescht ? 'fragt wieder nach dem Löschen und ' : ''}zeigt dann diese Übersicht wieder.`,
    'Stimmt etwas nicht, dann beende und antworte neu mit:', '  npm run umzug -- --neu-fragen',
  ].join('\n');
}

async function schreibeUndBerichte(umgebung, { alteZeilen, bestand, soll: gerechnet, hinweise }) {
  const soll = { ...gerechnet, entscheidungen: { ...gerechnet.entscheidungen, unbestaetigt: false } };
  // Vor dem ersten Schreiben, damit ein abgebrochener Lauf nichts noch einmal fragt.
  umgebung.sichere(soll.entscheidungen);
  lauf.gemerkt = !umgebung.beispiel;
  lauf.schreibt = true;
  const mengen = await schreibe(umgebung.tabellen.neu, soll, bestand, umgebung.sichere);
  const { bestand: danach } = await liesBestand(umgebung);

  const bericht = rechneBericht({ alteZeilen, soll, bestand: danach });
  const abweichend = pruefeErgebnis(soll, danach);
  zeigeZahlen(bericht, 'Bericht. Beide Spalten sind gelesen, „neu“ nach dem Schreiben.');
  zeigeOffene(bericht);
  zeigeHinweise(hinweise);
  zeigeMengen(mengen, { titel: 'In den neuen Tabellen wurden:', nichts: 'Es war nichts zu tun, die neuen Tabellen waren schon auf diesem Stand.' });
  if (stimmt(bericht) && !abweichend) {
    melde('\nAlles stimmt überein.');
    return 0;
  }
  meldeFehler(`\nDer Umzug stimmt nicht.${stimmt(bericht) ? '' : ' Eine Zahl weicht ab, die gleich sein muss.'}${abweichend ? ` ${menge(abweichend, 'Zeile steht', 'Zeilen stehen')} anders in den neuen Tabellen als gerechnet.` : ''}\nBitte nicht umschalten, sondern erst noch einmal starten.`);
  return 1;
}
