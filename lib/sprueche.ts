// Dünne Schicht über den Texten der Anlässe: die Sprüche eines Anlasses in einer Sprache als Liste.
// Gespeicherte Karten verweisen auf die IDs. Texte lassen sich ändern, IDs nicht.

import type { Schreiber } from './absender';
import { STANDARD_ANLASS, anlassZu, texteZu, type Anlass } from './anlass';
import { STANDARD_SPRACHE, type Sprache } from './sprache';

export type Spruch = { id: string; text: string };

// Einmal je Anlass und Sprache gebaut, die Gestaltung liest die Listen bei jedem Zeichnen.
const GEBAUT = new Map<string, readonly Spruch[]>();

/**
 * Die Sprüche, die es für diesen Anlass in dieser Sprache gibt, in der festen Reihenfolge der IDs. Ein Wortspiel lässt
 * sich nicht immer übertragen, deshalb darf ein Spruch in einer Sprache fehlen. Schreibt nur eine Person, fehlen auch
 * die Sprüche mit „wir“. Angeboten wird nur, was hier steht.
 */
export function spruecheIn(anlass: Anlass, sprache: Sprache, schreiber: Schreiber): readonly Spruch[] {
  const schluessel = `${anlass} ${sprache} ${schreiber}`;
  const fertig = GEBAUT.get(schluessel);
  if (fertig) return fertig;
  const { sprueche } = texteZu(anlass, sprache);
  const { spruchIds, nurMehrere = [] } = anlassZu(anlass);
  const liste = spruchIds.flatMap((id): Spruch[] => {
    const text = sprueche[id];
    return text && !(schreiber === 'einer' && nurMehrere.includes(id)) ? [{ id, text }] : [];
  });
  GEBAUT.set(schluessel, liste);
  return liste;
}

/** Text eines Spruchs in dieser Sprache. Leer bei unbekannter ID und wenn er hier nicht zur Wahl steht. */
export function spruchText(anlass: Anlass, id: string, sprache: Sprache, schreiber: Schreiber): string {
  return spruecheIn(anlass, sprache, schreiber).find((s) => s.id === id)?.text ?? '';
}

/** Ob eine ID gilt, hängt nicht an der Sprache: Eine gespeicherte Wahl bleibt, auch wenn die Karte die Sprache oder den Absender wechselt. */
export function kenntSpruch(anlass: Anlass, id: unknown): id is string {
  return anlassZu(anlass).spruchIds.some((bekannt) => bekannt === id);
}

/**
 * Die deutsche Weihnachtsliste, vollständig und in der Reihenfolge von vor den Sprachen. Karten aus der Zeit vor Runde 3
 * werden damit umgerechnet (`ausAltenSpruechen` in lib/karte.ts): Sie waren deutsch und zählen ihre Sprüche der Reihe nach ab.
 */
export const alteSprueche = (): readonly Spruch[] => spruecheIn(STANDARD_ANLASS, STANDARD_SPRACHE, 'mehrere');
