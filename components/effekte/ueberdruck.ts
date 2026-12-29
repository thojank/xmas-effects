// Überdruck: Wo sich zwei Formen decken, steht eine eigene Farbe, wie bei zwei Druckfarben übereinander. Kein Effekt,
// sondern gemeinsamer Bestand. Ohne sie würden große, überlappende Ziffern zu einem Klumpen.

import type { Farben } from '@/lib/farben';
import type { Ctx } from './vertrag';

/** Eine Form des Überdrucks. `pfad` hängt nur an den laufenden Pfad an, ohne `beginPath` und ohne zu füllen. */
export type Druckform = { farbe: string; pfad: (ctx: Ctx) => void };

/** Farbe der Überdeckung, gemischt aus Grund und Schrift. */
export function ueberschneidungsfarbe(farben: Farben): string {
  throw new Error(`Folgt: ${farben.grund}`);
}

/** Zeichnet die Formen der Reihe nach und färbt jede Überdeckung mit allem, was schon liegt, in `farbe`. */
export function zeichneUeberdruck(ctx: Ctx, formen: readonly Druckform[], farbe: string): void {
  throw new Error(`Folgt: ${formen.length} ${farbe}`);
}
