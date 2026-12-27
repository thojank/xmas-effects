import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import Karte from '@/components/Karte';
import { fuerKarte, linktexte } from '@/lib/karte';
import { spracheDesBrowsers } from '@/lib/sprache';
import { BILDGROESSE } from '@/lib/vorschaubild';
import { neutraleKarte } from '@/lib/weitergabe';
import { WOERTERBUCH } from '@/lib/woerterbuch';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ marke: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { marke } = await params;
  const gefunden = await neutraleKarte(marke).catch(() => null);
  if (!gefunden) {
    const { fehlt } = WOERTERBUCH[spracheDesBrowsers((await headers()).get('accept-language'))];
    return { title: fehlt.titel, description: fehlt.text };
  }
  const { titel, beschreibung, bildzeile } = linktexte(gefunden.stand);
  return {
    title: titel,
    description: beschreibung,
    openGraph: {
      title: titel,
      description: beschreibung,
      type: 'website',
      images: [{ url: `/gruss/${marke}/opengraph-image`, ...BILDGROESSE, alt: bildzeile }],
    },
  };
}

// Die weitergeleitete Karte: gestaltet wie die persönliche, ohne Name, eigene Texte und Bild. Ohne `code` zählt sie nichts
// und zeigt weder „Danke“ noch Textfeld. Zusätze an der Adresse wie `?vorschau` liest sie nicht.
export default async function Seite({ params }: Props) {
  const { marke } = await params;
  const gefunden = await neutraleKarte(marke);
  if (!gefunden) notFound();
  return <Karte karte={fuerKarte(gefunden.stand)} weiterleitung={gefunden.weiterleitung} />;
}
