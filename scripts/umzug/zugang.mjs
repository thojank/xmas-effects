// Aufruf und Umgebungsvariablen. Alles hier wird geprüft, bevor die erste Anfrage hinausgeht.

import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Umzugsfehler, zaehleAuf } from './meldung.mjs';

const UMGEBUNG = fileURLToPath(new URL('../../.env.local', import.meta.url));
const SCHALTER = { '--trocken': 'trocken', '--beispiel': 'beispiel', '--neu-fragen': 'neuFragen' };

/**
 * Ohne die zwei Striche behält npm eine Angabe für sich und reicht sie nur als `npm_config_trocken` weiter, auch bei
 * `--trocken=ja`. Der Anfang genügt, damit auch ein vertipptes „--troken“ auffällt. npm selbst hat keine solchen Namen.
 */
const VERSCHLUCKT = { '--trocken': /^npm_config_tro/i, '--beispiel': /^npm_config_bei/i, '--neu-fragen': /^npm_config_neu/i };

/** Andere geläufige Wörter für eine Probe. Auch sie verschluckt npm, und wer sie tippt, will sicher keinen echten Umzug. */
const PROBEWORT = /^npm_config_(dry|test$|prob|check$|pruef|simul)/i;

const AUFRUFE = `Aufrufe:
  npm run umzug -- --trocken      liest und zählt, fragt nichts, schreibt nichts
  npm run umzug                   fragt, schreibt und berichtet
  npm run umzug -- --beispiel     dasselbe mit Beispieldaten im Arbeitsspeicher, ohne Netz
  npm run umzug -- --neu-fragen   vergisst die gemerkten Antworten und fragt noch einmal`;

export function leseAufruf(angaben) {
  const verschluckt = Object.keys(VERSCHLUCKT).filter((angabe) => Object.keys(process.env).some((name) => VERSCHLUCKT[angabe].test(name)));
  if (verschluckt.length) {
    const gemeint = Object.keys(SCHALTER).filter((angabe) => verschluckt.includes(angabe) || angaben.includes(angabe));
    throw new Umzugsfehler(`Vor ${zaehleAuf(verschluckt)} fehlen zwei einzelne Striche, deshalb startet der Umzug nicht.\nRichtig ist:\n\n  npm run umzug -- ${gemeint.join(' ')}\n`);
  }
  if (Object.keys(process.env).some((name) => PROBEWORT.test(name))) throw new Umzugsfehler(`Diesen Aufruf gibt es nicht, deshalb startet der Umzug nicht. Eine Probe heißt hier „--trocken“.\n${AUFRUFE}`);
  // Ein vertipptes „--troken“ darf nicht als echter Umzug laufen. Zitiert wird es nicht, es könnte alles Mögliche sein.
  if (!angaben.every((angabe) => Object.hasOwn(SCHALTER, angabe))) throw new Umzugsfehler(`Diesen Aufruf gibt es nicht.\n${AUFRUFE}`);
  return Object.fromEntries(Object.entries(SCHALTER).map(([angabe, name]) => [name, angaben.includes(angabe)]));
}

const NUMMERN = {
  alt: 'BASEROW_TABLE_GRUESSE',
  personen: 'BASEROW_TABLE_PERSONEN',
  aussendungen: 'BASEROW_TABLE_AUSSENDUNGEN',
  karten: 'BASEROW_TABLE_KARTEN',
};

const wert = (variable) => process.env[variable]?.trim() ?? '';

/** Liest `.env.local` selbst: Mit `--env-file-if-exists` meldete Node bei `--beispiel` jedes Mal, dass die Datei fehlt. */
export function leseZugang() {
  if (existsSync(UMGEBUNG)) process.loadEnvFile(UMGEBUNG);
  const token = leseToken();
  const nummern = leseNummern();
  const basis = (wert('BASEROW_API_URL') || 'https://api.baserow.io').replace(/\/$/, '');
  if (!URL.canParse(basis)) throw new Umzugsfehler('BASEROW_API_URL ist keine Adresse.');
  return { basis, token, nummern };
}

function leseToken() {
  if (!wert('BASEROW_TOKEN_UMZUG')) {
    throw new Umzugsfehler([
      'In .env.local fehlt BASEROW_TOKEN_UMZUG.',
      'Das ist ein zweites Datenbank-Token, das die alte Tabelle nur lesen darf. Anlegen: Baserow → Konto → Datenbank-Token, bei der',
      'Tabelle der Grüße nur „Lesen“ einschalten, sonst nichts. Es gehört allein in .env.local und nie zu Vercel.',
    ].join('\n'));
  }
  if (!wert('BASEROW_TOKEN')) throw new Umzugsfehler('In .env.local fehlt BASEROW_TOKEN. Damit schreibt der Umzug in die drei neuen Tabellen.');
  const falsch = ['BASEROW_TOKEN_UMZUG', 'BASEROW_TOKEN'].filter((variable) => !/^[\x21-\x7e]+$/.test(wert(variable)));
  // Solche Zeichen passen in keine Kopfzeile, `fetch` meldete sie mit dem ganzen Token im Fehlertext.
  if (falsch.length) throw new Umzugsfehler(`${falsch.join(' und ')} enthält Zeichen, die in keinem Token vorkommen. Bitte neu kopieren.`);
  return { alt: wert('BASEROW_TOKEN_UMZUG'), neu: wert('BASEROW_TOKEN') };
}

function leseNummern() {
  const nummern = Object.entries(NUMMERN).map(([art, variable]) => ({ art, variable, nummer: wert(variable) }));
  const fehlend = nummern.filter(({ nummer }) => !nummer);
  if (fehlend.length) throw new Umzugsfehler(`In .env.local fehlt: ${fehlend.map(({ variable }) => variable).join(', ')}.`);
  const falsch = nummern.filter(({ nummer }) => !/^\d+$/.test(nummer) || Number(nummer) < 1);
  if (falsch.length) throw new Umzugsfehler(`Keine Tabellennummer: ${falsch.map(({ variable }) => variable).join(', ')}. In Baserow steht sie in der Adresse hinter „table“.`);
  // Als Zahl verglichen, denn für Baserow ist 0123 dieselbe Tabelle wie 123.
  const gleiche = nummern.filter(({ nummer }) => nummern.filter((andere) => Number(andere.nummer) === Number(nummer)).length > 1);
  if (gleiche.length) throw new Umzugsfehler(`Dieselbe Tabellennummer steht mehrfach in .env.local: ${gleiche.map(({ variable }) => variable).join(', ')}. Jede Tabelle braucht ihre eigene.`);
  return Object.fromEntries(nummern.map(({ art, nummer }) => [art, Number(nummer)]));
}
