// Rechnet aus dem Bestand das Raster „Empfänger auswählen“: Personen als Zeilen, frühere Aussendungen als Spalten.
// Läuft auf dem Server. In den Browser gehen nur die Typen und das fertige Raster, ohne Telefon und Notiz.

import { anlassZu } from '@/lib/anlass';
import type { Bestand } from '@/lib/daten';
import { alsEmpfaenger } from '@/lib/erbe';
import { leseGeburtstag } from '@/lib/geburtstag';
import type { Aussendung, Versandkarte } from '@/lib/modell';
import { unterscheide, vollerName, zweiteZeile } from '@/lib/personenname';
import { sprachName } from '@/lib/sprache';
import { ZUSTAENDE, zustand, type Zustand } from '@/lib/typen';
import { aussendungstitel } from './angaben';

export type Rasterspalte = Pick<Aussendung, 'id' | 'titel'>;

export type Rasterperson = {
  id: number;
  name: string;
  /** Der volle Name, leer, wenn er nichts Neues sagt. */
  voll: string;
  /** So nennen Vorlesetexte, Fragen und Meldungen die Person: „Mara (Mara Beispiel)“. Dort steht keine zweite Zeile daneben. */
  genannt: string;
  /** Sprache. Bei gleichen Namen steht dabei, woran man die Person erkennt. */
  angabe: string;
  /** Karten in dieser Aussendung. */
  hier: number;
  /** Ihr fehlt der Geburtstag, ohne den es hier keine Karte gibt. */
  gesperrt: boolean;
  /** Je früherer Aussendung ihr Stand. Bei mehreren Karten zählt die, die am weitesten ist. */
  frueher: Readonly<Record<number, { stand: Zustand; anzahl: number }>>;
};

export type Raster = { spalten: Rasterspalte[]; personen: Rasterperson[] };

const DEUTSCH = new Intl.Collator('de', { numeric: true });
const REIHENFOLGE = Object.keys(ZUSTAENDE) as Zustand[];

const weiter = (a: Zustand, b: Zustand): Zustand => (REIHENFOLGE.indexOf(a) >= REIHENFOLGE.indexOf(b) ? a : b);

/** Der Stand hängt nur an der Karte selbst, deshalb ohne Person und Aussendung. */
const standVon = (karte: Versandkarte): Zustand => zustand(alsEmpfaenger(null, null, karte));

/**
 * Die Spalten: alles bis zu diesem Jahr, was Karten hat. Vorn steht derselbe Anlass, das jüngste Jahr zuerst. Wer
 * „Weihnachten 2027“ vorbereitet, hat „Weihnachten 2026“ so gleich neben den Namen.
 */
function waehleSpalten({ aussendungen, karten }: Bestand, ziel: Aussendung): Rasterspalte[] {
  const titel = aussendungstitel(aussendungen);
  const mitKarten = new Set(karten.map(({ aussendungId }) => aussendungId));
  const fremd = ({ anlass }: Aussendung) => Number(anlass !== ziel.anlass);
  return aussendungen
    .filter(({ id, jahr }) => id !== ziel.id && mitKarten.has(id) && (!ziel.jahr || jahr <= ziel.jahr))
    .sort((a, b) => fremd(a) - fremd(b) || b.jahr - a.jahr || b.id - a.id)
    .map((a) => ({ id: a.id, titel: titel.get(a.id) ?? a.titel }));
}

export function baueRaster(bestand: Bestand, ziel: Aussendung): Raster {
  const spalten = waehleSpalten(bestand, ziel);
  const gezeigt = new Set(spalten.map(({ id }) => id));
  const brauchtTag = anlassZu(ziel.anlass).braucht === 'geburtstag';
  const aktive = bestand.personen.filter(({ archiviert }) => !archiviert);

  // Archivierte stehen hier nicht und sind deshalb auch nicht zu verwechseln.
  const merkmale = unterscheide(aktive.map((person) => ({ name: person.name, person })));

  const kartenVon = new Map<number, Versandkarte[]>();
  for (const karte of bestand.karten) {
    if (karte.personId !== null) kartenVon.set(karte.personId, [...(kartenVon.get(karte.personId) ?? []), karte]);
  }

  const personen = aktive.map((person, i): Rasterperson => {
    const karten = kartenVon.get(person.id) ?? [];
    const frueher: Record<number, { stand: Zustand; anzahl: number }> = {};
    for (const karte of karten) {
      const { aussendungId } = karte;
      if (aussendungId === null || !gezeigt.has(aussendungId)) continue;
      const bisher = frueher[aussendungId];
      const stand = standVon(karte);
      frueher[aussendungId] = { stand: bisher ? weiter(bisher.stand, stand) : stand, anzahl: (bisher?.anzahl ?? 0) + 1 };
    }
    const voll = zweiteZeile(person.name, vollerName(person));
    const naeher = [voll, merkmale[i]].filter(Boolean).join(' · ');
    return {
      id: person.id,
      name: person.name,
      voll,
      genannt: naeher ? `${person.name} (${naeher})` : person.name,
      angabe: [sprachName(person.sprache), merkmale[i]].filter(Boolean).join(' · '),
      hier: karten.filter(({ aussendungId }) => aussendungId === ziel.id).length,
      gesperrt: brauchtTag && !leseGeburtstag(person.geburtstag),
      frueher,
    };
  });
  return { spalten, personen: personen.sort((a, b) => DEUTSCH.compare(a.name, b.name) || a.id - b.id) };
}
