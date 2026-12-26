import { leseEinstellung } from '@/lib/karte';
import type { Empfaenger } from '@/lib/typen';

/** Eine Karte, auf der ein Bild steht: die Nummer der Zeile und der Name. */
export type Bildkarte = { id: number; name: string };

/** Zu jeder Bild-ID die Karten. Wer fehlt, steht auf keiner. */
export type Nutzung = Readonly<Record<string, readonly Bildkarte[]>>;

export function leseNutzung(liste: readonly Empfaenger[]): Nutzung {
  const nutzung: Record<string, Bildkarte[]> = {};
  for (const { id, name, karte } of liste) {
    const bild = leseEinstellung(karte).bild;
    if (bild) (nutzung[bild.id] ??= []).push({ id, name });
  }
  return nutzung;
}
