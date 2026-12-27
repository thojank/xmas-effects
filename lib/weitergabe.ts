import 'server-only';
import { createCipheriv, createDecipheriv, createHmac, timingSafeEqual } from 'node:crypto';
import { baserowAktiv, karteZuKuerzel } from './daten';
import { linktexte, neutralerStand, standVon, type Kartenstand } from './karte';
import { KUERZEL_MUSTER, type Empfaenger } from './typen';

// Der Link zum Weiterleiten, `/gruss/<marke>`. Die Marke ist das verschlüsselte Kürzel der Karte: Es ist in beiden
// Datenmodellen dasselbe, anders als die Nummer der Zeile. Ohne den Schlüssel verrät die Marke es nicht.

/**
 * Ohne eigenen Schlüssel gibt es mit echten Daten kein Weiterleiten, sonst könnte jeder mit diesem Quelltext die Links
 * entschlüsseln. Beispieldaten sind nicht geheim, dort reicht ein fester Text.
 */
const GEHEIMNIS = process.env.WEITERLEITEN_SCHLUESSEL?.trim() || (baserowAktiv ? '' : 'beispieldaten');

const ableiten = (zweck: string) => createHmac('sha256', GEHEIMNIS).update(`weiterleiten:${zweck}`).digest();
const PRUEFSCHLUESSEL = ableiten('pruefen');
const KARTENSCHLUESSEL = ableiten('verschluesseln');

const VERFAHREN = 'aes-256-ctr';
const PRUEFLAENGE = 16;
/**
 * Alle neuen Codes und alle alten Kürzel werden je auf eine Länge gefüllt, sonst verriete die Länge des Links etwas über
 * den Namen im alten Kürzel. Mit der Prüfsumme sind beide durch drei teilbar, base64url kennt dann nur eine Schreibweise.
 */
const LAENGEN = { kurz: 8, lang: 62 } as const;
const MARKE_MUSTER = /^(?:[A-Za-z0-9_-]{32}|[A-Za-z0-9_-]{104})$/;

/** Die Prüfsumme hängt am Inhalt und dient zugleich als Startwert. Dieselbe Karte ergibt so immer denselben Link. */
const pruefsumme = (klartext: Buffer) => createHmac('sha256', PRUEFSCHLUESSEL).update(klartext).digest().subarray(0, PRUEFLAENGE);

/** `null` heißt: Es fehlt der Schlüssel, oder das Kürzel ist keins. */
export function markeFuer(kuerzel: string): string | null {
  if (!GEHEIMNIS || !KUERZEL_MUSTER.test(kuerzel)) return null;
  const klartext = Buffer.alloc(kuerzel.length <= LAENGEN.kurz ? LAENGEN.kurz : LAENGEN.lang);
  klartext.write(kuerzel, 'ascii');
  const summe = pruefsumme(klartext);
  const chiffre = createCipheriv(VERFAHREN, KARTENSCHLUESSEL, summe);
  return Buffer.concat([summe, chiffre.update(klartext), chiffre.final()]).toString('base64url');
}

/** `null` bei allem, was `markeFuer` nicht mit diesem Schlüssel erzeugt hat. */
export function kuerzelAus(marke: string): string | null {
  if (!GEHEIMNIS || !MARKE_MUSTER.test(marke)) return null;
  const bytes = Buffer.from(marke, 'base64url');
  const summe = bytes.subarray(0, PRUEFLAENGE);
  const chiffre = createDecipheriv(VERFAHREN, KARTENSCHLUESSEL, summe);
  const klartext = Buffer.concat([chiffre.update(bytes.subarray(PRUEFLAENGE)), chiffre.final()]);
  if (!timingSafeEqual(summe, pruefsumme(klartext))) return null;
  const kuerzel = klartext.toString('ascii').replace(/\0+$/, '');
  return KUERZEL_MUSTER.test(kuerzel) ? kuerzel : null;
}

/** Was die Karte zum Teilen braucht. Steht im Quelltext der persönlichen Karte. */
export type Weiterleitung = { pfad: string; titel: string };

const alsWeiterleitung = (marke: string, neutral: Kartenstand): Weiterleitung => ({ pfad: `/gruss/${marke}`, titel: linktexte(neutral).beschreibung });

/** Der Link zur neutralen Fassung einer persönlichen Karte. `code` ist der aufgerufene. `null` heißt: kein Weiterleiten. */
export function weiterleitungZu(e: Empfaenger, code: string): Weiterleitung | null {
  const neutral = neutralerStand(standVon(e));
  // Wie in `app/fuer/`: Ist `Kuerzel` in Baserow geleert oder vertippt, führt der aufgerufene Code trotzdem zur Karte.
  const marke = markeFuer(KUERZEL_MUSTER.test(e.kuerzel) ? e.kuerzel : code);
  return neutral && marke ? alsWeiterleitung(marke, neutral) : null;
}

/** Die neutrale Fassung hinter einer Marke. Liest nur, gezählt oder festgehalten wird hier nie etwas. */
export async function neutraleKarte(marke: string): Promise<{ stand: Kartenstand; weiterleitung: Weiterleitung } | null> {
  const kuerzel = kuerzelAus(marke);
  const e = kuerzel && (await karteZuKuerzel(kuerzel));
  const stand = e ? neutralerStand(standVon(e)) : null;
  return stand && { stand, weiterleitung: alsWeiterleitung(marke, stand) };
}
