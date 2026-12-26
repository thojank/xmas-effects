import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Karte from '@/components/Karte';
import { STANDARD, fuerKarte } from '@/lib/karte';
import { spracheDesBrowsers, type Sprache } from '@/lib/sprache';
import { WOERTERBUCH, fuelle } from '@/lib/woerterbuch';

/** Ohne Code gibt es keinen Empfänger, der eine Sprache hätte. Es gilt die des Browsers: Englisch, Spanisch, sonst Deutsch. */
async function sprache(): Promise<Sprache> {
  return spracheDesBrowsers((await headers()).get('accept-language'));
}

export async function generateMetadata(): Promise<Metadata> {
  const w = WOERTERBUCH[await sprache()];
  const titel = fuelle(w.titel.fuer, { name: w.allgemeinName });
  return { title: titel, description: w.linkBeschreibung, openGraph: { title: titel, description: w.linkBeschreibung, type: 'website' } };
}

// Allgemeine Karte ohne Namen, zum Beispiel zum Weiterleiten.
export default async function Seite() {
  const gewaehlt = await sprache();
  return (
    <Karte
      karte={fuerKarte({
        name: WOERTERBUCH[gewaehlt].allgemeinName, typ: 'person', sprache: gewaehlt, anschreiben: '', gruss: '', einstellung: STANDARD,
      })}
    />
  );
}
