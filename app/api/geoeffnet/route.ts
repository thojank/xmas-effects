import { NextResponse } from 'next/server';
import { aendereEmpfaenger, empfaengerPerKuerzel } from '@/lib/baserow';
import { jetztInBerlin } from '@/lib/text';

// Wird von der Karte beim Tipp auf „Öffnen“ aufgerufen. So zählen Vorschau-Abrufe der Messenger nicht mit.
export async function POST(anfrage: Request) {
  try {
    const { code } = (await anfrage.json()) as { code?: string };
    const e = typeof code === 'string' ? await empfaengerPerKuerzel(code) : null;
    if (e) {
      await aendereEmpfaenger(e.id, {
        aufrufe: e.aufrufe + 1,
        geoeffnet: e.geoeffnet || jetztInBerlin(),
        status: 'geöffnet',
      });
    }
  } catch (fehler) {
    console.error('Zählen fehlgeschlagen', fehler);
  }
  return new NextResponse(null, { status: 204 });
}
