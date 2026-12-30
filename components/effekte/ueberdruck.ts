// Überdruck: Wo sich zwei Formen decken, steht eine eigene Farbe, wie bei zwei Druckfarben übereinander. Kein Effekt,
// sondern gemeinsamer Bestand. Ohne sie würden große, überlappende Ziffern zu einem Klumpen.

import { kontrast, type Farben } from '@/lib/farben';
import { mischeFarbe } from '@/lib/farbmischung';
import type { Ctx } from './vertrag';

/** Eine Form des Überdrucks. `pfad` hängt nur an den laufenden Pfad an, ohne `beginPath` und ohne zu füllen. */
export type Druckform = { farbe: string; pfad: (ctx: Ctx) => void };

/** Ab diesem Kontrast hebt sich eine Fläche von ihrer Nachbarin ab. */
const KONTRAST = 1.5;
/** Anteil der Schrift an der Mischung in Prozent: gesucht wird nur, wenn die Mitte nicht reicht. */
const MISCHUNG = { von: 30, mitte: 50, bis: 70 };

// Farben kommen mit jedem Bild und wechseln fast nie. Gemerkt wird nur das letzte Ergebnis einer reinen Rechnung,
// deshalb dürfen sich mehrere Kacheln die Stelle teilen.
let gemerkt = { grund: '', schrift: '', akzent: '', farbe: '' };

/**
 * Farbe der Überdeckung: Grund und Schrift zu gleichen Teilen. Hebt sie sich nicht von Grund, Schrift und Akzent ab, gilt
 * die Mischung mit dem größten kleinsten Kontrast. Darf in jedem Bild aufgerufen werden.
 */
export function ueberschneidungsfarbe({ grund, schrift, akzent }: Farben): string {
  if (gemerkt.grund === grund && gemerkt.schrift === schrift && gemerkt.akzent === akzent) return gemerkt.farbe;
  const abstand = (farbe: string) => Math.min(kontrast(farbe, grund), kontrast(farbe, schrift), kontrast(farbe, akzent));
  let farbe = mischeFarbe(grund, schrift, MISCHUNG.mitte / 100);
  let bester = abstand(farbe);
  if (bester < KONTRAST) {
    for (let prozent = MISCHUNG.von; prozent <= MISCHUNG.bis; prozent++) {
      const probe = mischeFarbe(grund, schrift, prozent / 100);
      const wert = abstand(probe);
      if (wert > bester) [farbe, bester] = [probe, wert];
    }
  }
  gemerkt = { grund, schrift, akzent, farbe };
  return farbe;
}

function fuelle(ctx: Ctx, { pfad }: Druckform): void {
  ctx.beginPath();
  pfad(ctx);
  ctx.fill();
}

/**
 * Zeichnet die Formen der Reihe nach und färbt jede Überdeckung mit allem, was schon liegt, in `farbe`. Auch wo drei
 * Formen übereinander liegen, bleibt es bei dieser einen Farbe. Braucht keine zweite Leinwand und lässt Grund und
 * Schnee unberührt. Erwartet `globalAlpha` 1 und hinterlässt `farbe` in `fillStyle`.
 */
export function zeichneUeberdruck(ctx: Ctx, formen: readonly Druckform[], farbe: string): void {
  for (const form of formen) {
    ctx.fillStyle = form.farbe;
    fuelle(ctx, form);
  }
  // Erst wenn alle Formen liegen: Sonst schimmerte die Kante der dritten als Haarlinie durch die Überdeckung.
  ctx.fillStyle = farbe;
  for (let i = 1; i < formen.length; i++) {
    ctx.save();
    ctx.beginPath();
    formen[i].pfad(ctx);
    ctx.clip();
    // Jede Form einzeln gefüllt: In Fraunces läuft die 1 andersherum als die übrigen Ziffern, in Cinzel auch die 7. In
    // einem gemeinsamen Pfad stanzten sie sich gegenseitig aus.
    for (let j = 0; j < i; j++) fuelle(ctx, formen[j]);
    ctx.restore();
  }
}
