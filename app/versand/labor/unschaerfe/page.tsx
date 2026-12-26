import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PRUEFSZENEN } from '@/components/labor/unschaerfe/pruefszenen';
import { istAngemeldet } from '@/lib/zugang';
import { leseLaborstand } from '../stand';
import Pruefseite from './Pruefseite';
import '../../versand.css';
import '../../muster/muster.css';
import '../labor.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Unschärfe prüfen', robots: { index: false, follow: false } };

// Prüfseite zum Labor. Angemeldet wird dort.
export default async function Seite({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!(await istAngemeldet())) notFound();
  return <Pruefseite anfang={leseLaborstand(await searchParams, PRUEFSZENEN)} />;
}
