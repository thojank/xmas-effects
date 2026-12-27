import { datenmodell, istZeigbar, karteZuId, ladeUebersicht } from '@/lib/daten';
import { miniaturSchluessel, zeichneMiniatur } from '@/lib/miniatur';
import type { Empfaenger } from '@/lib/typen';
import { istAngemeldet } from '@/lib/zugang';

export const dynamic = 'force-dynamic';

/** So lange gilt eine gelesene Tabelle, in ms. Reicht für eine Übersicht voller Miniaturen und kurzes Weiterrollen. */
const HALTEN = 15_000;
/** Nach dieser Zeit in ms wartet niemand Neues mehr auf ein Lesen, das hängt. */
const GEDULD = 30_000;
/** Baserow Cloud erlaubt 10 gleichzeitige Anfragen. Der Rest bleibt für die Tabelle, die Seite selbst und die Karten. */
const HOECHSTENS_ZEILEN = 5;

type Vorrat = { nr: number; zeilen: Promise<Map<number, Empfaenger>>; bis: number };

// Je Serverprozess. Laufen auf Vercel mehrere, liest jeder für sich.
let vorrat: Vorrat | null = null;
/** Nummer des letzten begonnenen Lesens. Eine Uhr reichte nicht, in einer Millisekunde kommt oft mehr als eine Anfrage an. */
let begonnen = 0;

/**
 * Alle gleichzeitigen Anfragen teilen sich ein Lesen der Tabelle. Ein Fehler bleibt nicht gemerkt. `nach` verlangt ein
 * Lesen mit höherer Nummer, also eines, das später begonnen hat.
 */
function holeZeilen(nach = 0): Promise<Map<number, Empfaenger>> {
  if (vorrat && vorrat.nr > nach && Date.now() < vorrat.bis) return vorrat.zeilen;
  const zeilen = ladeUebersicht().then(({ liste }) => new Map(liste.map((e) => [e.id, e])));
  begonnen += 1;
  const neu: Vorrat = { nr: begonnen, zeilen, bis: Date.now() + GEDULD };
  vorrat = neu;
  zeilen.then(
    () => { neu.bis = Date.now() + HALTEN; },
    // Den Fehler selbst bekommt, wer auf `zeilen` wartet.
    () => { if (vorrat === neu) vorrat = null; },
  );
  return zeilen;
}

let laufend = 0;
const wartend: (() => void)[] = [];

/** Liest eine Zeile neu, höchstens `HOECHSTENS_ZEILEN` gleichzeitig. Wer fertig ist, gibt seinen Platz direkt weiter. */
async function liesZeile(id: number): Promise<Empfaenger | null> {
  if (laufend < HOECHSTENS_ZEILEN) laufend += 1;
  else await new Promise<void>((weiter) => { wartend.push(weiter); });
  try {
    return await karteZuId(id);
  } finally {
    const naechster = wartend.shift();
    if (naechster) naechster();
    else laufend -= 1;
  }
}

/**
 * Die Zeile zum Schlüssel aus dem Vorrat, sonst frisch: Eine gerade gespeicherte Karte erscheint so sofort richtig.
 * `angekommen` ist das letzte Lesen, das bei Ankunft der Anfrage schon begonnen hatte.
 */
async function findeEmpfaenger(id: number, schluessel: string | null, angekommen: number): Promise<Empfaenger | null> {
  const zeilen = await holeZeilen();
  const gemerkt = zeilen.get(id);
  if (gemerkt && miniaturSchluessel(gemerkt) === schluessel) return gemerkt;
  // Eine Änderung an Person oder Grundgestaltung trifft im neuen Datenmodell viele Karten auf einmal, und jede einzeln zu
  // lesen kostet drei Anfragen. Alle warten deshalb auf dasselbe Lesen. Begann es nach der Ankunft, kennt es die Änderung.
  if (datenmodell === 'neu') return (await holeZeilen(angekommen)).get(id) ?? null;
  const frisch = await liesZeile(id);
  if (frisch) zeilen.set(id, frisch);
  else zeilen.delete(id);
  return frisch;
}

const ohneInhalt = (status: 404 | 503) => new Response(null, { status, headers: { 'Cache-Control': 'private, no-store' } });

// Miniatur einer Karte für die Übersicht. Liest nur und zählt nie als Aufruf. Nur für Angemeldete.
export async function GET(anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const angekommen = begonnen;
  if (!(await istAngemeldet())) return ohneInhalt(404);
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id)) return ohneInhalt(404);
  const schluessel = new URL(anfrage.url).searchParams.get('s');

  let e: Empfaenger | null;
  try {
    e = await findeEmpfaenger(Number(id), schluessel, angekommen);
  } catch (fehler) {
    console.error('Miniatur: Baserow nicht gelesen', fehler);
    return ohneInhalt(503);
  }
  // Ohne `istZeigbar` stünde hier das Bild einer leeren Karte in den Vorgaben, als gehörte es zu dieser.
  if (!e?.name || !istZeigbar(e)) return ohneInhalt(404);

  // Dauerhaft merken darf der Browser nur ein Bild, das zu seiner Adresse gehört.
  const passt = miniaturSchluessel(e) === schluessel;
  return new Response(await zeichneMiniatur(e), {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': passt ? 'private, max-age=31536000, immutable' : 'private, no-store',
    },
  });
}
