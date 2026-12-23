import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Karte from '@/components/Karte';
import { empfaengerPerKuerzel } from '@/lib/baserow';
import { fuerKarte, leseEntwurf, standVon } from '@/lib/karte';
import { istAngemeldet } from '@/lib/zugang';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ vorschau?: string | string[]; entwurf?: string | string[]; ab?: string | string[] }>;
};

/** Mehrfach angegebene Parameter kommen als Liste an und werden ignoriert. */
const einzeln = (wert: string | string[] | undefined) => (typeof wert === 'string' ? wert : undefined);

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
  const anfrage = await searchParams;
  const vorschau = Boolean(einzeln(anfrage.vorschau));
  const entwurf = einzeln(anfrage.entwurf);
  const e = await empfaengerPerKuerzel(code);
  if (!e) notFound();

  let stand = standVon(e);
  // Ungespeicherte Entwürfe zeigt nur die Versandseite, also nur für Angemeldete.
  if (vorschau && entwurf && (await istAngemeldet())) stand = leseEntwurf(entwurf, stand);
  // `code` ist der aufgerufene Code, auch ein altes Kürzel. Beim Zählen wird er genauso gefunden wie hier.
  return <Karte karte={fuerKarte(stand)} code={vorschau ? undefined : code} vorschau={vorschau} ab={einzeln(anfrage.ab)} />;
}
