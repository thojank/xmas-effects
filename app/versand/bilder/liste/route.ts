import { bildspeicher, type Vorratsbild } from '@/lib/bildspeicher';
import { istAngemeldet } from '@/lib/zugang';

export const dynamic = 'force-dynamic';

const KOPF = { 'Cache-Control': 'private, no-store' };

const ohneInhalt = (status: 404 | 503) => new Response(null, { status, headers: KOPF });

// Der Vorrat für die Auswahl in der Gestaltung. Eine Route statt einer Aktion: Next.js führt Aktionen nacheinander aus,
// und die Auswahl hinge sonst fest, solange die KI nachdenkt. Nur für Angemeldete.
export async function GET() {
  if (!(await istAngemeldet())) return ohneInhalt(404);
  const speicher = bildspeicher();
  if (!speicher) return ohneInhalt(404);

  let bilder: Vorratsbild[];
  try {
    bilder = await speicher.liste();
  } catch (fehler) {
    console.error('Vorrat nicht gelesen', fehler);
    return ohneInhalt(503);
  }
  return Response.json(bilder, { headers: KOPF });
}
