import type { Metadata } from 'next';
import { istAngemeldet, zugangEingerichtet } from '@/lib/zugang';
import Anmeldung from '../Anmeldung';
import Muster from './Muster';
import { leseStand } from './stand';
import '../versand.css';
import './muster.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Musterbogen', robots: { index: false, follow: false } };

export default async function Seite({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!(await istAngemeldet())) {
    return (
      <div className="versand">
        <h1>Musterbogen</h1>
        {zugangEingerichtet ? <Anmeldung /> : <p className="meldung">VERSAND_CODE ist nicht gesetzt. Bitte in den Umgebungsvariablen anlegen.</p>}
      </div>
    );
  }
  return <Muster anfang={leseStand(await searchParams)} />;
}
