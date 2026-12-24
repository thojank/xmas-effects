import { empfaengerPerKuerzel } from '@/lib/baserow';
import { STANDARD, fuerKarte, standVon } from '@/lib/karte';
import { BILDGROESSE, BILDTEXT, vorschaubild } from '@/lib/vorschaubild';

export const alt = BILDTEXT;
export const size = BILDGROESSE;
export const contentType = 'image/png';

// Der Name ist schon zu sehen, bevor jemand den Link antippt, in den Farben und der Schrift dieser Karte.
// Ein unbekannter Code bekommt das Bild der allgemeinen Karte.
export default async function Bild({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const e = await empfaengerPerKuerzel(code).catch(() => null);
  const { name, look } = fuerKarte(e ? standVon(e) : { name: 'dich', typ: 'person', anschreiben: '', gruss: '', einstellung: STANDARD });
  return vorschaubild(name, look);
}
