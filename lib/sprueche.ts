// Dünne Schicht über dem Wörterbuch: die Sprüche einer Sprache als Liste.
// Gespeicherte Karten verweisen auf die IDs. Texte lassen sich ändern, IDs nicht.

import { STANDARD_SPRACHE, type Sprache } from './sprache';
import { SPRUCH_IDS, WOERTERBUCH, type SpruchId } from './woerterbuch';

export type Spruch = { id: SpruchId; text: string };

function liste(sprache: Sprache): readonly Spruch[] {
  return SPRUCH_IDS.flatMap((id): Spruch[] => {
    const text = WOERTERBUCH[sprache].sprueche[id];
    return text ? [{ id, text }] : [];
  });
}

// Einmal je Sprache gebaut, die Gestaltung liest die Listen bei jedem Zeichnen.
const JE_SPRACHE: Readonly<Record<Sprache, readonly Spruch[]>> = { de: liste('de'), en: liste('en'), es: liste('es') };

/**
 * Die Sprüche, die es in dieser Sprache gibt, in der festen Reihenfolge der IDs. Ein Wortspiel lässt sich nicht
 * immer übertragen, deshalb darf ein Spruch in einer Sprache fehlen. Angeboten wird nur, was hier steht.
 */
export function spruecheIn(sprache: Sprache): readonly Spruch[] {
  return JE_SPRACHE[sprache];
}

/** Text eines Spruchs in dieser Sprache. Leer bei unbekannter ID und wenn es ihn in der Sprache nicht gibt. */
export function spruchText(id: string, sprache: Sprache): string {
  return JE_SPRACHE[sprache].find((s) => s.id === id)?.text ?? '';
}

/** Ob eine ID gilt, hängt nicht an der Sprache: Eine gespeicherte Wahl bleibt, auch wenn die Karte die Sprache wechselt. */
export function kenntSpruch(id: unknown): id is SpruchId {
  return SPRUCH_IDS.some((bekannt) => bekannt === id);
}

/**
 * Die deutsche Liste, vollständig und in der Reihenfolge von vor den Sprachen. Karten aus der Zeit vor Runde 3
 * werden damit umgerechnet (`ausAltenSpruechen` in lib/karte.ts): Sie waren deutsch und zählen ihre Sprüche der Reihe nach ab.
 */
export const SPRUECHE = spruecheIn(STANDARD_SPRACHE);
