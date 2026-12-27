'use server';

import { revalidatePath } from 'next/cache';
import { datenmodell, ladeKarte, loescheKarte, type Genannt, type Loeschergebnis } from '@/lib/daten';
import { istAngemeldet } from '@/lib/zugang';

export type Kartenergebnis =
  | Exclude<Loeschergebnis, { art: 'abgebrochen' }>
  /** `nochDa` ist `null`, wenn auch das Nachsehen scheiterte. */
  | { art: 'abgebrochen'; nochDa: boolean | null; grund: string };

const verweigert = (grund: string): Kartenergebnis => ({ art: 'abgebrochen', nochDa: true, grund });

/**
 * Löscht eine Karte samt Antwort, die Person bleibt. `genannt` ist, was die Rückfrage gezeigt hat. Wurde die Karte seitdem
 * verschickt oder geöffnet oder kam eine Antwort dazu, ist das Ergebnis `veraltet` und nichts gelöscht.
 */
export async function entferneKarte(id: number, genannt: Genannt): Promise<Kartenergebnis> {
  if (!(await istAngemeldet())) return verweigert('Nicht angemeldet.');
  if (datenmodell !== 'neu') return verweigert('Löschen geht nur im neuen Datenmodell.');
  if (!Number.isSafeInteger(id) || id <= 0) return verweigert('Diese Nummer ist ungültig.');
  const ergebnis = await loescheKarte(id, genannt);
  // Kein Neuladen: Die Rückfrage steht noch offen, und die neue Liste könnte die Zeile verbergen, an der sie hängt.
  if (ergebnis.art === 'veraltet') return ergebnis;
  if (ergebnis.art === 'abgebrochen') {
    const nochDa = await ladeKarte(id).then(Boolean, () => null);
    if (nochDa !== false) return { art: 'abgebrochen', nochDa, grund: ergebnis.grund };
  }
  revalidatePath('/versand', 'layout');
  // Verloren ging höchstens die Antwort von Baserow, gelöscht ist die Karte trotzdem.
  return ergebnis.art === 'geloescht' ? ergebnis : { art: 'geloescht', karten: 1, antworten: genannt.some((karte) => karte.id === id && karte.antwort) ? 1 : 0 };
}
