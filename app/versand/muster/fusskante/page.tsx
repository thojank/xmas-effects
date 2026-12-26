import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { istAngemeldet } from '@/lib/zugang';
import { leseStand } from '../stand';
import Pruefung from './Pruefung';
import '../../versand.css';
import '../muster.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Fußkante prüfen', robots: { index: false, follow: false } };

// Höhenprüfung zum Musterbogen. Angemeldet wird dort.
export default async function Seite({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!(await istAngemeldet())) notFound();
  const stand = leseStand(await searchParams);
  // Je Sprache eine neue Prüfung, sonst blieben die Ergebnisse der vorigen stehen.
  return <Pruefung key={stand.sprache} stand={stand} />;
}
