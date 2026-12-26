import { sucheOrte } from '@/lib/ortsdienst';
import { leseSprache } from '@/lib/sprache';
import { istAngemeldet } from '@/lib/zugang';

export const dynamic = 'force-dynamic';

/** Mehr als eine getippte Adresse braucht, liest niemand. */
const EINGABE_LAENGE = 200;

// Orte zu einem getippten Namen, für den Wohnort des Empfängers. Als POST, damit der Name in keiner Adresse und damit in
// keinem Protokoll steht. Gekürzt auf den Ort wird hier auf dem Server, daran kommt keine Anfrage vorbei. Nur für Angemeldete.
export async function POST(anfrage: Request) {
  if (!(await istAngemeldet())) return new Response(null, { status: 404 });
  const d = await anfrage.json().catch(() => null) as Record<string, unknown> | null;
  if (typeof d?.eingabe !== 'string' || !d.eingabe.trim() || d.eingabe.length > EINGABE_LAENGE) return new Response(null, { status: 400 });
  return Response.json(await sucheOrte(d.eingabe, leseSprache(d.sprache)), { headers: { 'Cache-Control': 'no-store' } });
}
