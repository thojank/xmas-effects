import { allgemeineKarte } from '@/lib/karte';
import { STANDARD_SPRACHE } from '@/lib/sprache';
import { BILDGROESSE, BILDTEXT, vorschaubild } from '@/lib/vorschaubild';

export const alt = BILDTEXT;
export const size = BILDGROESSE;
export const contentType = 'image/png';

// Vorschaubild der allgemeinen Karte ohne Namen. Es entsteht einmal beim Bauen und bleibt deshalb deutsch:
// Wer den Link in einem Messenger sieht, hat noch keinen Browser, dessen Sprache zählen könnte.
export default function Bild() {
  return vorschaubild(allgemeineKarte(STANDARD_SPRACHE));
}
