import { NextResponse } from 'next/server';
import { aendereEmpfaenger, empfaengerPerKuerzel } from '@/lib/baserow';
import { jetztInBerlin } from '@/lib/text';
import { ZUSTAENDE, hatGeantwortet } from '@/lib/typen';

// Die Karte ruft das beim ersten Wechsel vom Auftakt auf, nicht beim Laden. So zählen Vorschau-Abrufe der Messenger nicht mit.
export async function POST(anfrage: Request) {
  try {
    const { code } = (await anfrage.json()) as { code?: string };
    const e = typeof code === 'string' ? await empfaengerPerKuerzel(code) : null;
    if (e) {
      await aendereEmpfaenger(e.id, {
        aufrufe: e.aufrufe + 1,
        geoeffnet: e.geoeffnet || jetztInBerlin(),
        // Wer schon geantwortet hat und die Karte noch einmal öffnet, bleibt „geantwortet“.
        status: ZUSTAENDE[hatGeantwortet(e) ? 'geantwortet' : 'geoeffnet'],
      });
    }
  } catch (fehler) {
    console.error('Zählen fehlgeschlagen', fehler);
  }
  return new NextResponse(null, { status: 204 });
}
