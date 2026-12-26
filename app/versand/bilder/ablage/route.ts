import { BILDGRENZEN } from '@/lib/bild';
import { bildspeicher, type Vorratsbild } from '@/lib/bildspeicher';
import { pruefeJpeg, type JpegFehler } from '@/lib/jpeg';
import { istAngemeldet } from '@/lib/zugang';

export const dynamic = 'force-dynamic';

const KOPF = { 'Cache-Control': 'private, no-store' };

const ohneInhalt = (status: 404 | 503) => new Response(null, { status, headers: KOPF });

const STATUS = { 'zu-gross': 413, 'kein-jpeg': 415, masse: 422, fotodaten: 422 } as const satisfies Record<JpegFehler | 'zu-gross', number>;
const abgelehnt = (fehler: keyof typeof STATUS) => Response.json({ fehler }, { status: STATUS[fehler], headers: KOPF });

/** Liest den Körper und hört auf, sobald er zu groß ist. `Content-Length` kann fehlen oder lügen. `null` heißt: zu groß. */
async function liesKoerper(koerper: ReadableStream<Uint8Array> | null): Promise<Uint8Array | null> {
  const teile: Uint8Array[] = [];
  let laenge = 0;
  const leser = koerper?.getReader();
  for (let teil = await leser?.read(); teil?.value; teil = await leser?.read()) {
    laenge += teil.value.length;
    if (laenge > BILDGRENZEN.bytes) {
      await leser?.cancel();
      return null;
    }
    teile.push(teil.value);
  }
  return Buffer.concat(teile);
}

/** Der Dateiname steht kodiert in einer Kopfzeile, weil dort nur ASCII geht. */
function leseKopfzeile(wert: string | null): string {
  try {
    return decodeURIComponent(wert ?? '');
  } catch {
    // Falsch kodiert. Der Name ist nur Beschriftung, daran scheitert kein Bild.
    return '';
  }
}

// Nimmt ein fertig verkleinertes JPEG als Rohdaten an, der Name steht kodiert in `X-Bildname`. Vertraut dem Browser in
// nichts: Ein Foto mit Ortsdaten kommt hier nicht durch. Nur für Angemeldete.
export async function POST(anfrage: Request) {
  if (!(await istAngemeldet())) return ohneInhalt(404);
  const speicher = bildspeicher();
  if (!speicher) return ohneInhalt(404);
  if (Number(anfrage.headers.get('content-length')) > BILDGRENZEN.bytes) return abgelehnt('zu-gross');
  const jpeg = await liesKoerper(anfrage.body);
  if (!jpeg) return abgelehnt('zu-gross');
  const masse = pruefeJpeg(jpeg);
  if ('fehler' in masse) return abgelehnt(masse.fehler);

  let bild: Vorratsbild;
  try {
    bild = await speicher.lege(jpeg, { name: leseKopfzeile(anfrage.headers.get('x-bildname')), ...masse });
  } catch (fehler) {
    console.error('Bild nicht abgelegt', fehler);
    return ohneInhalt(503);
  }
  return Response.json(bild, { headers: KOPF });
}
