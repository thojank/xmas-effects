import { STANDARD, fuerKarte } from '@/lib/karte';
import { vorschaubild } from '@/lib/vorschaubild';
import { istAngemeldet } from '@/lib/zugang';
import { gezeigterName, leseStand } from '../stand';

export const dynamic = 'force-dynamic';

// Das Vorschaubild für den Stand des Musterbogens: derselbe Weg wie bei einer echten Karte, nur mit freiem Namen,
// freien Farben und freier Schrift. Nur für Angemeldete.
export async function GET(anfrage: Request) {
  if (!(await istAngemeldet())) return new Response(null, { status: 404 });
  const { name, schrift, sprache, farben } = leseStand(Object.fromEntries(new URL(anfrage.url).searchParams));
  const karte = fuerKarte({ name: gezeigterName(name), typ: '', sprache, anschreiben: '', gruss: '', einstellung: { ...STANDARD, farben, schrift } });
  return vorschaubild(karte.name, karte.look, karte.sprache);
}
