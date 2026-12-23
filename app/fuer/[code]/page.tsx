import { notFound, redirect } from 'next/navigation';
import { empfaengerPerKuerzel } from '@/lib/baserow';
import { KUERZEL_MUSTER } from '@/lib/typen';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ code: string }>; searchParams: Promise<{ vorschau?: string | string[] }> };

// Adresse der Links, die vor den Kurzlinks verschickt wurden. Sie müssen für immer funktionieren.
export default async function Seite({ params, searchParams }: Props) {
  const { code } = await params;
  const { vorschau } = await searchParams;
  const e = await empfaengerPerKuerzel(code);
  if (!e) notFound();
  // Ist `Kuerzel` in Baserow geleert oder vertippt, führt das alte Kürzel trotzdem zur Karte.
  const ziel = KUERZEL_MUSTER.test(e.kuerzel) ? e.kuerzel : code;
  redirect(`/${ziel}${typeof vorschau === 'string' && vorschau ? `?vorschau=${encodeURIComponent(vorschau)}` : ''}`);
}
