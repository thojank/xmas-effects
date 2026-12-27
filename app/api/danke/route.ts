import { NextResponse } from 'next/server';
import { karteZuKuerzel, zaehleStand } from '@/lib/daten';
import { jetztInBerlin } from '@/lib/text';

// Tipp auf „Danke“ am Schluss der Karte. Der erste Zeitpunkt bleibt, auch wenn jemand die Karte später noch einmal öffnet.
export async function POST(anfrage: Request) {
  try {
    const { code } = (await anfrage.json()) as { code?: string };
    const e = typeof code === 'string' ? await karteZuKuerzel(code) : null;
    if (e && !e.danke) await zaehleStand(e, { danke: jetztInBerlin() });
  } catch (fehler) {
    console.error('Danke nicht gespeichert', fehler);
  }
  return new NextResponse(null, { status: 204 });
}
