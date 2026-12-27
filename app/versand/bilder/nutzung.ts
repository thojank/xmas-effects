import type { Bildquelle } from '@/lib/daten';
import { aussendungstitel } from '../aussendungen/angaben';

/**
 * Eine Stelle, an der ein Bild steht: eine Karte oder eine Grundgestaltung. Der Schlüssel nennt die Art mit, denn Karte 3
 * und Aussendung 3 sind zweierlei. `name` ist der Name auf der Karte oder der Titel der Aussendung.
 */
export type Bildstelle = { schluessel: string; art: Bildquelle['art']; name: string; pfad: string };

/** Zu jeder Bild-ID die Stellen. Wer fehlt, wird nirgends genutzt. */
export type Nutzung = Readonly<Record<string, readonly Bildstelle[]>>;

const PFADE: Readonly<Record<Bildquelle['art'], (id: number) => string>> = {
  karte: (id) => `/versand/${id}`,
  aussendung: (id) => `/versand/aussendungen/${id}/grundgestaltung`,
};

export function leseNutzung(quellen: readonly Bildquelle[]): Nutzung {
  const nutzung: Record<string, Bildstelle[]> = {};
  const titel = aussendungstitel(quellen.filter(({ art }) => art === 'aussendung').map(({ id, name }) => ({ id, titel: name })));
  for (const { art, id, name, bilder } of quellen) {
    for (const bild of bilder) (nutzung[bild] ??= []).push({ schluessel: `${art}-${id}`, art, name: art === 'aussendung' ? titel.get(id) ?? name : name, pfad: PFADE[art](id) });
  }
  return nutzung;
}

/** Ob nur Karten gemeint sind. Dann reicht das Wort „Karte“, wie immer im alten Datenmodell. */
export const nurKarten = (stellen: readonly Bildstelle[]) => stellen.every(({ art }) => art === 'karte');
