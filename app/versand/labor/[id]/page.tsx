import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { EXPERIMENTE } from '@/components/labor/experimente';
import { leseSprache } from '@/lib/sprache';
import { istAngemeldet, zugangEingerichtet } from '@/lib/zugang';
import Anmeldung from '../../Anmeldung';
import Einzelseite from '../Einzelseite';
import { leseEinzelstand } from '../stand';
import '../../versand.css';
import '../../muster/muster.css';
import '../labor.css';

export const dynamic = 'force-dynamic';

type Angaben = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const experimentZu = (id: string) => EXPERIMENTE.find((experiment) => experiment.id === id);

export async function generateMetadata({ params }: Pick<Angaben, 'params'>): Promise<Metadata> {
  const experiment = experimentZu((await params).id);
  return { title: experiment ? `${experiment.name} · Typo-Labor` : 'Typo-Labor', robots: { index: false, follow: false } };
}

// Ein Experiment allein, in voller Kartengröße, mit Bewegung und Reglern. Die Prüfseite `unschaerfe` hat ihren eigenen Ordner.
export default async function Seite({ params, searchParams }: Angaben) {
  const experiment = experimentZu((await params).id);
  if (!experiment) notFound();
  if (!(await istAngemeldet())) {
    return (
      <div className="versand">
        <h1>Typo-Labor</h1>
        {zugangEingerichtet ? <Anmeldung /> : <p className="meldung">VERSAND_CODE ist nicht gesetzt. Bitte in den Umgebungsvariablen anlegen.</p>}
      </div>
    );
  }
  const anfrage = await searchParams;
  // Das Experiment selbst trägt Funktionen und kann nicht zum Browser. Dort findet die Seite es über die `id` wieder.
  return <Einzelseite key={experiment.id} id={experiment.id} anfang={leseEinzelstand(anfrage, EXPERIMENTE)} sprache={leseSprache(anfrage.sprache)} />;
}
