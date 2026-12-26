import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { EXPERIMENTE } from '@/components/labor/experimente';
import { leseSprache } from '@/lib/sprache';
import { istAngemeldet, zugangEingerichtet } from '@/lib/zugang';
import Anmeldung from '../Anmeldung';
import Labor from './Labor';
import { LABORPFAD, alsLaboradresse, leseEinzelstand, leseUebersicht } from './stand';
import '../versand.css';
import '../muster/muster.css';
import './labor.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Typo-Labor', robots: { index: false, follow: false } };

export default async function Seite({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const anfrage = await searchParams;
  // Alte Adressen der Großansicht (`gross=walze`) führen auf die Einzelseite, mit allem, was sonst in ihnen stand.
  const gross = EXPERIMENTE.find(({ id }) => id === anfrage.gross);
  if (gross) redirect(`${LABORPFAD}/${gross.id}${alsLaboradresse(leseEinzelstand(anfrage, EXPERIMENTE), EXPERIMENTE)}`);

  if (!(await istAngemeldet())) {
    return (
      <div className="versand">
        <h1>Typo-Labor</h1>
        {zugangEingerichtet ? <Anmeldung /> : <p className="meldung">VERSAND_CODE ist nicht gesetzt. Bitte in den Umgebungsvariablen anlegen.</p>}
      </div>
    );
  }
  return <Labor anfang={leseUebersicht(anfrage, EXPERIMENTE)} sprache={leseSprache(anfrage.sprache)} />;
}
