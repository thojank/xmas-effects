import { leseOrt, lesePunkt } from '@/lib/ort';
import { sucheOrt } from '@/lib/ortsdienst';
import { leseSprache } from '@/lib/sprache';
import { istAngemeldet } from '@/lib/zugang';

export const dynamic = 'force-dynamic';

// Der Ortsname zu den Koordinaten eines Fotos. Als POST, damit die genauen Koordinaten in keiner Adresse und damit in
// keinem Protokoll stehen. Gespeichert werden sie auch hier nicht. Nur für Angemeldete.
export async function POST(anfrage: Request) {
  if (!(await istAngemeldet())) return new Response(null, { status: 404 });
  const d = await anfrage.json().catch(() => null) as Record<string, unknown> | null;
  const punkt = lesePunkt(d?.breite, d?.laenge);
  if (!punkt) return new Response(null, { status: 400 });
  const ort = leseOrt(await sucheOrt(punkt, leseSprache(d?.sprache)));
  return Response.json(ort && { name: ort.name, region: ort.region, land: ort.land }, { headers: { 'Cache-Control': 'no-store' } });
}
