import 'server-only';
import { createHmac } from 'node:crypto';

// Die Marke eines Kartenbilds im Browser des Empfängers. Sie entsteht aus der ID, ohne den Bildspeicher zu fragen: So
// kostet ein zweiter Besuch keine Operation am Store.

/**
 * Die ID selbst gehört nicht in eine Antwort an Empfänger. Ein einfacher Hash genügte nicht: Wer die Bilddatei hat, kann
 * die ID ausrechnen. Mit `VERSAND_CODE` als Schlüssel ließe sich dann ein kurzer Zugangscode an der Marke durchprobieren,
 * deshalb das lange Token. Ohne Token laufen nur Beispieldaten, dann reicht ein fester Text.
 */
export function etagFuer(bildId: string): string {
  const schluessel = process.env.BASEROW_TOKEN || 'beispieldaten';
  return `"${createHmac('sha256', schluessel).update(`kartenbild:${bildId}`).digest('hex').slice(0, 32)}"`;
}

/**
 * Ob der Browser die Fassung mit dieser Marke schon hat. `If-None-Match` ist eine Liste von Marken oder `*` für jede
 * Fassung. Ein `W/` davor zählt hier nicht (RFC 9110, 13.1.2): Unterwegs darf ein Zwischenrechner es ergänzen.
 */
export function hatSchon(ifNoneMatch: string | null, etag: string): boolean {
  if (ifNoneMatch === null) return false;
  const marken: string[] = ifNoneMatch.match(/"[^"]*"/g) ?? [];
  return ifNoneMatch.trim() === '*' || marken.includes(etag);
}
