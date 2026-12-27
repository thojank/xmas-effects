import { BEISPIELE } from '@/daten/beispiel';
import type { Rohfelder, Rohzeile } from '@/lib/modell';
import { LEERE_ENTSCHEIDUNGEN, mitBezug, mitPruefsumme, rechneUmzug, type Entscheidungen } from '@/lib/umzug';

// Der Beispielbestand des neuen Datenmodells. Er entsteht aus `daten/beispiel.ts` auf demselben Weg wie der echte Umzug,
// damit der bei jeder Entwicklung mitläuft.

/** Was Thorsten zu den Beispielen antworten würde. Das Jahr zu Zeile 26 rechnet der Umzug selbst. */
export const BEISPIEL_ENTSCHEIDUNGEN: Entscheidungen = {
  ...LEERE_ENTSCHEIDUNGEN,
  gruppen: [
    // Wiebke Tanning, ihre Angaben stimmen überein.
    { personen: [{ zeilen: [16, 18], quellen: {} }] },
    // Ronja Feddersen spricht Deutsch. Ihre englische Karte behält damit eine eigene Sprache.
    { personen: [{ zeilen: [22, 23], quellen: { sprache: [22], telefon: [23], notiz: [22, 23] } }] },
    // Zwei verschiedene Menschen namens Jan Petersen.
    { personen: [{ zeilen: [24], quellen: {} }, { zeilen: [25], quellen: {} }] },
    // Enno Rickmers, verbunden über `Vorgaenger`.
    { personen: [{ zeilen: [26, 27], quellen: {} }] },
  ],
};

/** Ein fester Tag, damit der Bestand immer derselbe ist. */
const STICHTAG = { tag: 27, monat: 12, jahr: 2026 };

/** Die alte Tabelle kennt kein Archiv, deshalb kommt diese Person erst nach dem Umrechnen hinein. Ihre Karte ist verschickt. */
const ARCHIVIERT = { alteZeile: 24, seit: '2026-12-27 12:00' };

const nummeriere = (zeilen: readonly Rohfelder[]): Rohzeile[] => zeilen.map((felder, i) => ({ ...felder, id: i + 1 }));

/** Bei jedem Aufruf neue Zeilen. Wer sie ändert, ändert nicht die eines anderen. */
export function beispielBestand(): { personen: Rohzeile[]; aussendungen: Rohzeile[]; karten: Rohzeile[] } {
  const { aussendungen, personen, karten, offen, abbruch } = rechneUmzug(BEISPIELE, BEISPIEL_ENTSCHEIDUNGEN, STICHTAG);
  if (offen.length || abbruch.length) {
    throw new Error(`Die Beispieldaten lassen sich nicht umziehen: ${offen.length} offene Fragen, ${abbruch.length} Gründe zum Abbruch.`);
  }
  // Baserow zählt ab 1, in der Reihenfolge des Anlegens.
  const nummerZu = (liste: readonly { schluessel: string }[], gesucht: string) => liste.findIndex(({ schluessel }) => schluessel === gesucht) + 1;
  return {
    aussendungen: nummeriere(aussendungen.map(({ felder }) => felder)),
    personen: nummeriere(personen.map(({ zeilen, felder }) => (zeilen.includes(ARCHIVIERT.alteZeile) ? mitPruefsumme({ ...felder, Archiviert: ARCHIVIERT.seit }) : felder))),
    karten: nummeriere(karten.map((karte) => mitBezug(karte, nummerZu(personen, karte.person), nummerZu(aussendungen, karte.aussendung)))),
  };
}
