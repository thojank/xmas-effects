import { BEISPIELE } from '@/daten/beispiel';
import { personAlsFelder, type Person, type Rohfelder, type Rohzeile } from '@/lib/modell';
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

/**
 * Was die alte Tabelle nicht kennt und deshalb erst nach dem Umrechnen dazukommt, je Person über eine ihrer alten Zeilen.
 * Der Merktext nennt sein Feld, denn „merktext“ allein steht auch in Angaben, die weiter dürfen, etwa an die KI.
 * Alle anderen Personen bleiben ohne Vor- und Nachnamen, darunter Jette (11), Ylvi (20) und der zweite Jan Petersen (25).
 */
const NACHGETRAGEN: readonly { alteZeile: number; angaben: Partial<Pick<Person, 'vorname' | 'nachname' | 'archiviert'>> }[] = [
  // Mit offener Karte.
  { alteZeile: 1, angaben: { vorname: 'merktext-vorname-mara', nachname: 'merktext-nachname-mara' } },
  { alteZeile: 3, angaben: { vorname: 'merktext-vorname-jonas', nachname: 'merktext-nachname-jonas' } },
  // Nur ein Feld: Der volle Name ist der Nachname, und der Vorname fehlt trotzdem.
  { alteZeile: 4, angaben: { nachname: 'merktext-nachname-emily' } },
  // Eine Familie: Was hier noch gespeichert ist, zählt weder für die Anzeige noch für die Suche.
  { alteZeile: 9, angaben: { vorname: 'merktext-vorname-albers', nachname: 'merktext-nachname-albers' } },
  // Der volle Name ist der Name auf der Karte, nur anders geschrieben.
  { alteZeile: 12, angaben: { vorname: 'henrik', nachname: 'VOSSWINKEL' } },
  // Die Personen der vier festen Karten.
  { alteZeile: 14, angaben: { vorname: 'merktext-vorname-bjarne', nachname: 'merktext-nachname-bjarne' } },
  { alteZeile: 22, angaben: { vorname: 'merktext-vorname-ronja', nachname: 'merktext-nachname-ronja' } },
  { alteZeile: 24, angaben: { vorname: 'merktext-vorname-jan', nachname: 'merktext-nachname-jan', archiviert: '2026-12-27 12:00' } },
  { alteZeile: 26, angaben: { vorname: 'merktext-vorname-enno', nachname: 'merktext-nachname-enno' } },
];

function trageNach(zeilen: readonly number[], felder: Rohfelder): Rohfelder {
  const nachtrag = NACHGETRAGEN.find(({ alteZeile }) => zeilen.includes(alteZeile));
  return nachtrag ? mitPruefsumme({ ...felder, ...personAlsFelder(nachtrag.angaben) }) : felder;
}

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
    personen: nummeriere(personen.map(({ zeilen, felder }) => trageNach(zeilen, felder))),
    karten: nummeriere(karten.map((karte) => mitBezug(karte, nummerZu(personen, karte.person), nummerZu(aussendungen, karte.aussendung)))),
  };
}
