import { istBildId } from '@/lib/bild';
import { bildspeicher } from '@/lib/bildspeicher';
import { istAngemeldet } from '@/lib/zugang';

export const dynamic = 'force-dynamic';

const ohneInhalt = (status: 404 | 503) => new Response(null, { status, headers: { 'Cache-Control': 'private, no-store' } });

// Ein Bild aus dem Vorrat, für Raster und Auswahl. Nur für Angemeldete.
export async function GET(_anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await istAngemeldet())) return ohneInhalt(404);
  const { id } = await params;
  const speicher = istBildId(id) ? bildspeicher() : null;
  if (!speicher) return ohneInhalt(404);

  let jpeg: Uint8Array<ArrayBuffer> | null;
  try {
    jpeg = await speicher.hole(id);
  } catch (fehler) {
    console.error('Bild nicht gelesen', fehler);
    return ohneInhalt(503);
  }
  if (!jpeg) return ohneInhalt(404);
  return new Response(jpeg, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Content-Type-Options': 'nosniff',
      // Der Name ist die Prüfsumme des Inhalts. Unter dieser Adresse kommt nie ein anderes Bild.
      'Cache-Control': 'private, max-age=31536000, immutable',
    },
  });
}
