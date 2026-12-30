// Was Liste, Formulare und Aktionen der Aussendungen gemeinsam über Titel, Jahr und Zahlen wissen.
// Läuft im Browser und auf dem Server.

import { anlassZu, type Anlass } from '@/lib/anlass';
import type { Aussendung } from '@/lib/modell';
import { naechstesNeujahr, type Tag } from '@/lib/zahlform';

/** Länger wird kein Titel. Er steht auch in schmalen Spalten. */
export const TITEL_LAENGE = 80;

export const ordneTitel = (titel: string): string => titel.trim().replace(/\s+/g, ' ').slice(0, TITEL_LAENGE).trim();

/** Titel je Aussendung, so wie er überall zu lesen ist. Gleiche sind erlaubt und tragen dann ihre Nummer. */
export function aussendungstitel(aussendungen: readonly Pick<Aussendung, 'id' | 'titel'>[]): Map<number, string> {
  return new Map(aussendungen.map(({ id, titel }) => [id, aussendungen.some((a) => a.id !== id && a.titel === titel) ? `${titel} (Nr. ${id})` : titel]));
}

/** „Weihnachten 2027“, „Geburtstage 2027“. Das Jahr kommt so, wie es gerade im Feld steht. */
export function titelvorschlag(anlass: Anlass, jahr: string): string {
  const { braucht, name } = anlassZu(anlass);
  return `${braucht === 'geburtstag' ? 'Geburtstage' : name} ${jahr}`.trim();
}

/** Der Titel nach einem Wechsel von Anlass oder Jahr. Einen Vorschlag zieht er nach, etwas Eigenes bleibt stehen. */
export function folgetitel(titel: string, bisher: { anlass: Anlass; jahr: string }, neu: { anlass: Anlass; jahr: string }): string {
  const folgt = !titel.trim() || ordneTitel(titel) === titelvorschlag(bisher.anlass, bisher.jahr);
  return folgt ? titelvorschlag(neu.anlass, neu.jahr) : titel;
}

/**
 * Das erste Jahr ab heute, für das es zu diesem Anlass noch keine Aussendung gibt. Kurz nach Weihnachten 2026 ist das 2027.
 * Neujahr beginnt mit dem nächsten Jahreswechsel: Ab Juli 2026 ist 2027 das erste mögliche Jahr.
 * Urlaube gibt es mehrere im Jahr, da gilt immer das laufende.
 */
export function jahrvorschlag(anlass: Anlass, vorhandene: readonly Pick<Aussendung, 'anlass' | 'jahr'>[], heute: Required<Tag>): number {
  const { braucht, begruesst } = anlassZu(anlass);
  if (braucht === 'ort') return heute.jahr;
  const vergeben = new Set(vorhandene.filter((a) => a.anlass === anlass).map(({ jahr }) => jahr));
  let jahr = begruesst ? naechstesNeujahr(heute) : heute.jahr;
  while (vergeben.has(jahr)) jahr += 1;
  return jahr;
}

export const kartenwort = (anzahl: number): string => (anzahl === 0 ? 'keine Karte' : anzahl === 1 ? '1 Karte' : `${anzahl} Karten`);

/** Was eine Änderung bewirkt, im Wortlaut der Produktspec. */
export function wirkung(offene: number, feste: number): string {
  const aufOffene = offene === 0 ? 'Wirkt auf keine Karte.' : offene === 1 ? 'Wirkt auf 1 offene Karte.' : `Wirkt auf ${offene} offene Karten.`;
  if (!feste) return aufOffene;
  return `${aufOffene} ${feste === 1 ? '1 verschickte Karte bleibt, wie sie ist.' : `${feste} verschickte Karten bleiben, wie sie sind.`}`;
}
