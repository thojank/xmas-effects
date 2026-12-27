import { allgemeineKarte } from '@/lib/karte';
import { STANDARD_SPRACHE } from '@/lib/sprache';
import { BILDGROESSE, BILDTEXT, vorschaubild } from '@/lib/vorschaubild';
import { neutraleKarte } from '@/lib/weitergabe';

export const alt = BILDTEXT;
export const size = BILDGROESSE;
export const contentType = 'image/png';

// Das Bild der neutralen Fassung. Ein unbekannter Link bekommt das der allgemeinen Karte, wie bei `/<code>`.
export default async function Bild({ params }: { params: Promise<{ marke: string }> }) {
  const { marke } = await params;
  const gefunden = await neutraleKarte(marke).catch(() => null);
  return vorschaubild(gefunden?.stand ?? allgemeineKarte(STANDARD_SPRACHE));
}
