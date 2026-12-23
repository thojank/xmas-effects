import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Karte from '@/components/Karte';
import { empfaengerPerKuerzel } from '@/lib/baserow';
import { leseEinstellung } from '@/lib/karte';
import { ABSENDER, standardGruss } from '@/lib/text';
import { istAngemeldet } from '@/lib/zugang';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ code: string }>; searchParams: Promise<{ vorschau?: string; entwurf?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const e = await empfaengerPerKuerzel(code).catch(() => null);
  if (!e) return { title: 'Frohe Weihnachten' };
  const titel = `Für ${e.name}`;
  const text = 'Ein kleiner Weihnachtsgruß zum Antippen.';
  return { title: titel, description: text, openGraph: { title: titel, description: text, type: 'website' } };
}

export default async function Seite({ params, searchParams }: Props) {
  const { code } = await params;
  const { vorschau, entwurf } = await searchParams;
  const e = await empfaengerPerKuerzel(code);
  if (!e) notFound();

  let einstellung = leseEinstellung(e.karte);
  let gruss = e.gruss;
  // Ungespeicherte Entwürfe zeigt nur die Versandseite, also nur für Angemeldete.
  if (vorschau && entwurf && (await istAngemeldet())) {
    try {
      const d = JSON.parse(entwurf) as { e?: unknown; gruss?: unknown };
      einstellung = leseEinstellung(d.e);
      gruss = typeof d.gruss === 'string' ? d.gruss.slice(0, 400) : '';
    } catch {
      /* kaputter Entwurf: gespeicherte Karte zeigen */
    }
  }
  return (
    <Karte
      name={e.name}
      gruss={gruss || standardGruss(e.anrede)}
      absender={ABSENDER}
      einstellung={einstellung}
      code={vorschau ? undefined : e.kuerzel}
    />
  );
}
