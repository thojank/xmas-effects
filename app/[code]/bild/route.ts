import { empfaengerPerKuerzel } from '@/lib/baserow';
import { bildspeicher } from '@/lib/bildspeicher';
import { etagFuer, hatSchon } from '@/lib/etag';
import { gezeigtesBild, leseEinstellung } from '@/lib/karte';

export const dynamic = 'force-dynamic';

type Angaben = { params: Promise<{ code: string }> };

const ohneInhalt = (status: 404 | 503) => new Response(null, { status, headers: { 'Cache-Control': 'private, no-store' } });

/** ID des Bilds, das hinter diesem Kürzel auf der Karte zu sehen ist. Sie bleibt auf dem Server. */
async function bildIdZu(code: string): Promise<string | null> {
  const e = await empfaengerPerKuerzel(code);
  return (e && gezeigtesBild(leseEinstellung(e.karte))?.id) ?? null;
}

async function antworte(anfrage: Request, { params }: Angaben, nurKopf: boolean): Promise<Response> {
  const { code } = await params;
  try {
    const speicher = bildspeicher();
    const id = speicher && await bildIdZu(code);
    if (!id) return ohneInhalt(404);

    const etag = etagFuer(id);
    const kopf = {
      // Immer nachfragen: Ein getauschtes oder von der Karte genommenes Bild soll sofort gelten.
      'Cache-Control': 'private, no-cache',
      ETag: etag,
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
    };
    // Beides vor der Frage an den Store, denn jedes Lesen dort zählt.
    if (hatSchon(anfrage.headers.get('if-none-match'), etag)) return new Response(null, { status: 304, headers: kopf });
    if (nurKopf) return new Response(null, { headers: { ...kopf, 'Content-Type': 'image/jpeg' } });

    const jpeg = await speicher.hole(id);
    return jpeg ? new Response(jpeg, { headers: { ...kopf, 'Content-Type': 'image/jpeg' } }) : ohneInhalt(404);
  } catch (fehler) {
    // Die Karte zeigt dann volle Buchstaben. Anders als 404 heißt das: später vielleicht wieder.
    console.error('Bild der Karte nicht gelesen', fehler);
    return ohneInhalt(503);
  }
}

// Das Bild einer Karte, für jeden mit ihrem Link. Gezählt wird hier kein Aufruf, das macht nur `/api/geoeffnet`.
export const GET = (anfrage: Request, angaben: Angaben) => antworte(anfrage, angaben, false);

// Ohne diese Zeile beantwortete Next.js HEAD über GET und läse dafür das ganze Bild. Der Preis: Ist das Bild nur im
// Vorrat gelöscht, sagt HEAD noch 200.
export const HEAD = (anfrage: Request, angaben: Angaben) => antworte(anfrage, angaben, true);
