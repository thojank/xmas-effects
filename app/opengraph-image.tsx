import { STANDARD, fuerKarte } from '@/lib/karte';
import { BILDGROESSE, BILDTEXT, vorschaubild } from '@/lib/vorschaubild';

export const alt = BILDTEXT;
export const size = BILDGROESSE;
export const contentType = 'image/png';

// Vorschaubild der allgemeinen Karte ohne Namen.
export default function Bild() {
  const { name, look } = fuerKarte({ name: 'dich', typ: 'person', anschreiben: '', gruss: '', einstellung: STANDARD });
  return vorschaubild(name, look);
}
