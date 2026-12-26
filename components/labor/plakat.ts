// Baut aus einem Experiment das Plakat, das `zeichneBild` aus `components/szenen.ts` zeichnet. So teilen Labor und
// Karte den einen Zeichenweg (Grund, Schnitt an der Fußkante, Standbild bei reduzierter Bewegung), ohne dass ein
// Experiment im Register der Karte steht.

import { baueErsatz } from '../effekte/ersatz';
import { nurZeichenbares, type Vorgabe } from '../effekte/vertrag';
import type { Plakat } from '../szenen';
import type { Umriss } from '../umriss';
import type { Experiment, Hilfen, Werte } from './vertrag';

type Laborvorgabe = Omit<Vorgabe, 'umriss' | 'zahlen' | 'zeilen'> & { umriss: Umriss | null };

export type Laborplakat = Plakat & { befund?: string };

/** Wie `bauePlakat` der Karte: Ohne Umrisse, oder wenn die Schrift kein Zeichen des Namens kennt, steht das Ersatzplakat. */
export function baueLaborplakat(experiment: Experiment, werte: Werte, hilfen: Hilfen, v: Laborvorgabe): Laborplakat {
  const { baue, ...zeiten } = experiment.effekt(werte, hilfen);
  const { feld, umriss } = v;
  const name = umriss ? nurZeichenbares(umriss, v.name) : '';
  if (!umriss || !name) return { feld, ...zeiten, ...baueErsatz(v.name, feld) };
  const worte = v.worte.map((wort) => nurZeichenbares(umriss, wort)).filter(Boolean);
  return { feld, ...zeiten, ...baue({ ...v, zahlen: [], zeilen: [], feld, umriss, name, worte, absender: nurZeichenbares(umriss, v.absender) }) };
}
