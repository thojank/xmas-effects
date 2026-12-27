import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Karte from '@/components/Karte';
import { bildspeicher } from '@/lib/bildspeicher';
import { datenmodell } from '@/lib/daten';
import { allgemeineKarte, fuerKarte, leseEntwurf, ohneBild } from '@/lib/karte';
import { STANDARD_SPRACHE } from '@/lib/sprache';
import { istAngemeldet } from '@/lib/zugang';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Vorschau der Grundgestaltung', robots: { index: false, follow: false } };

const einzeln = (wert: string | string[] | undefined) => (typeof wert === 'string' ? wert : undefined);

/**
 * Die Karte im Rahmen der Grundgestaltung. Sie hat keinen Empfänger und keinen Kurzlink, und ohne `code` zählt die Karte
 * weder Aufruf noch „Danke“. Alles, was sie zeigt, steht im Entwurf, auch das Jahr der Aussendung.
 */
export default async function Seite({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Hier gibt es für niemanden sonst etwas zu sehen, auch keinen Hinweis auf eine Anmeldung.
  if (datenmodell !== 'neu' || !(await istAngemeldet())) notFound();
  const { entwurf, ab } = await searchParams;
  const leer = allgemeineKarte(STANDARD_SPRACHE);
  const stand = leseEntwurf(einzeln(entwurf), leer);
  if (stand === leer) notFound();
  // Ohne Speicher gibt es auch auf den Karten kein Bild. Ein Bild selbst schickt die Seite darum herum.
  return <Karte karte={fuerKarte(bildspeicher() ? stand : ohneBild(stand))} vorschau rueckkanal ab={einzeln(ab)} />;
}
