import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import Karte from '@/components/Karte';
import { empfaengerPerKuerzel } from '@/lib/baserow';
import { fuerKarte, leseEntwurf, standVon } from '@/lib/karte';
import { STANDARD_SPRACHE, spracheDesBrowsers } from '@/lib/sprache';
import { WOERTERBUCH, fuelle } from '@/lib/woerterbuch';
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
  if (!e) {
    // Ohne Karte gibt es keinen Empfänger, also zählt die Sprache des Browsers, wie auf der Seite „Nicht gefunden“.
    // Browser bekommen den Titel von hier, nicht aus `not-found.tsx`.
    const { fehlt } = WOERTERBUCH[spracheDesBrowsers((await headers()).get('accept-language'))];
    return { title: fehlt.titel, description: fehlt.text };
  }
  // Titel und Beschreibung des Links in der Sprache des Empfängers.
  const w = WOERTERBUCH[e.sprache ?? STANDARD_SPRACHE];
  const titel = fuelle(w.titel.fuer, { name: e.name });
  return { title: titel, description: w.linkBeschreibung, openGraph: { title: titel, description: w.linkBeschreibung, type: 'website' } };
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
  // Die Karte erfährt nur, ob es den Rückkanal gibt. Eine schon gespeicherte Antwort verlässt den Server nicht.
  return (
    <Karte karte={fuerKarte(stand)} code={vorschau ? undefined : code} vorschau={vorschau} rueckkanal={e.antwort !== null} ab={einzeln(anfrage.ab)} />
  );
}
