import { NextResponse } from 'next/server';
import { aendereEmpfaenger, empfaengerPerKuerzel } from '@/lib/baserow';
import { jetztInBerlin } from '@/lib/text';

// Tipp auf „Danke“ am Schluss der Karte. Der erste Zeitpunkt bleibt, auch wenn jemand die Karte später noch einmal öffnet.
export async function POST(anfrage: Request) {
  try {
    const { code } = (await anfrage.json()) as { code?: string };
    const e = typeof code === 'string' ? await empfaengerPerKuerzel(code) : null;
    if (e && !e.danke) await aendereEmpfaenger(e.id, { danke: jetztInBerlin() });
  } catch (fehler) {
    console.error('Danke nicht gespeichert', fehler);
  }
  return new NextResponse(null, { status: 204 });
}
