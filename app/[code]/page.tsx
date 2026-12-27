import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import Karte from '@/components/Karte';
import { STANDARD_ANLASS } from '@/lib/anlass';
import { bildspeicher } from '@/lib/bildspeicher';
import { karteZuKuerzel } from '@/lib/daten';
import { fuerKarte, leseEntwurf, linktexte, ohneBild, standVon } from '@/lib/karte';
import { spracheDesBrowsers } from '@/lib/sprache';
import { BILDGROESSE } from '@/lib/vorschaubild';
import { weiterleitungZu } from '@/lib/weitergabe';
import { WOERTERBUCH } from '@/lib/woerterbuch';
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
  const e = await karteZuKuerzel(code).catch(() => null);
  if (!e) {
    // Ohne Karte gibt es keinen Empfänger, also zählt die Sprache des Browsers, wie auf der Seite „Nicht gefunden“.
    // Browser bekommen den Titel von hier, nicht aus `not-found.tsx`.
    const { fehlt } = WOERTERBUCH[spracheDesBrowsers((await headers()).get('accept-language'))];
    return { title: fehlt.titel, description: fehlt.text };
  }
  // Titel und Beschreibung des Links in der Sprache des Empfängers.
  const stand = standVon(e);
  const { titel, beschreibung, bildzeile } = linktexte(stand);
  return {
    title: titel,
    description: beschreibung,
    openGraph: {
      title: titel,
      description: beschreibung,
      type: 'website',
      // Der feste Alt-Text aus `opengraph-image.tsx` ist der Weihnachtsgruß. Andere Anlässe nennen dasselbe Bild selbst.
      ...(stand.einstellung.anlass !== STANDARD_ANLASS && { images: [{ url: `/${code}/opengraph-image`, ...BILDGROESSE, alt: bildzeile }] }),
    },
  };
}

export default async function Seite({ params, searchParams }: Props) {
  const { code } = await params;
  const anfrage = await searchParams;
  const vorschau = Boolean(einzeln(anfrage.vorschau));
  const entwurf = einzeln(anfrage.entwurf);
  const e = await karteZuKuerzel(code);
  if (!e) notFound();

  const gespeichert = standVon(e);
  // Ungespeicherte Entwürfe zeigt nur die Versandseite, also nur für Angemeldete.
  const gezeigt = vorschau && entwurf && (await istAngemeldet()) ? leseEntwurf(entwurf, gespeichert) : gespeichert;
  // Ohne Speicher kann kein Bild kommen. Dann entfällt „Fenster“, statt immer nur volle Buchstaben zu zeigen.
  const karte = fuerKarte(bildspeicher() ? gezeigt : ohneBild(gezeigt));
  // Unter der Adresse liegt das gespeicherte Bild. Das eines Entwurfs schickt die Versandseite selbst an die Karte. Ohne
  // Bild fehlt die Angabe ganz, damit der Quelltext aller anderen Karten bleibt, wie er war.
  const bild = karte.bild && gezeigt === gespeichert && { bildadresse: `/${code}/bild` };
  const weiterleitung = weiterleitungZu(e, code) ?? undefined;
  // `code` ist der aufgerufene Code, auch ein altes Kürzel. Beim Zählen wird er genauso gefunden wie hier.
  // Die Karte erfährt nur, ob es den Rückkanal gibt. Eine schon gespeicherte Antwort verlässt den Server nicht.
  return (
    <Karte
      karte={karte}
      code={vorschau ? undefined : code}
      vorschau={vorschau}
      rueckkanal={e.antwort !== null}
      ab={einzeln(anfrage.ab)}
      weiterleitung={weiterleitung}
      {...bild}
    />
  );
}
