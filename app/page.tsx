import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Karte from '@/components/Karte';
import { allgemeineKarte, fuerKarte, linktexte } from '@/lib/karte';
import { spracheDesBrowsers, type Sprache } from '@/lib/sprache';

/** Ohne Code gibt es keinen Empfänger, der eine Sprache hätte. Es gilt die des Browsers: Englisch, Spanisch, sonst Deutsch. */
async function sprache(): Promise<Sprache> {
  return spracheDesBrowsers((await headers()).get('accept-language'));
}

export async function generateMetadata(): Promise<Metadata> {
  const { titel, beschreibung } = linktexte(allgemeineKarte(await sprache()));
  return { title: titel, description: beschreibung, openGraph: { title: titel, description: beschreibung, type: 'website' } };
}

// Allgemeine Karte ohne Namen, zum Beispiel zum Weiterleiten.
export default async function Seite() {
  return <Karte karte={fuerKarte(allgemeineKarte(await sprache()))} />;
}
