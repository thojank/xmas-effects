import { empfaengerPerKuerzel } from '@/lib/baserow';
import { allgemeineKarte, standVon } from '@/lib/karte';
import { STANDARD_SPRACHE } from '@/lib/sprache';
import { BILDGROESSE, BILDTEXT, vorschaubild } from '@/lib/vorschaubild';

export const alt = BILDTEXT;
export const size = BILDGROESSE;
export const contentType = 'image/png';

// Der Name ist schon zu sehen, bevor jemand den Link antippt, in den Farben, der Schrift und der Sprache dieser Karte.
// Ein unbekannter Code bekommt das Bild der allgemeinen Karte, auf Deutsch.
export default async function Bild({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const e = await empfaengerPerKuerzel(code).catch(() => null);
  return vorschaubild(e ? standVon(e) : allgemeineKarte(STANDARD_SPRACHE));
}
