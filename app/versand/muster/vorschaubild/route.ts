import { vorschaubild } from '@/lib/vorschaubild';
import { istAngemeldet } from '@/lib/zugang';
import { leseStand, musterkarte } from '../stand';

export const dynamic = 'force-dynamic';

// Das Vorschaubild für den Stand des Musterbogens: derselbe Weg wie bei einer echten Karte, nur mit freiem Namen,
// freien Farben und freier Schrift. Nur für Angemeldete.
export async function GET(anfrage: Request) {
  if (!(await istAngemeldet())) return new Response(null, { status: 404 });
  return vorschaubild(musterkarte(leseStand(Object.fromEntries(new URL(anfrage.url).searchParams))));
}
