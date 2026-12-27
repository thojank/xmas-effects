import { redirect } from 'next/navigation';
import { heuteInBerlin } from '@/lib/text';
import Blatt from '../Blatt';
import { alsBlatt, ladeKartei, pruefeZugang } from '../laden';
import NochEinmal from '../NochEinmal';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Personen' };

export default async function Seite({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await pruefeZugang();
  const [{ id }, { feld }, stand] = await Promise.all([params, searchParams, ladeKartei()]);
  if ('fehler' in stand) {
    return (
      <div className="per-blatt">
        <p className="meldung" role="alert">Baserow antwortet nicht wie erwartet: {stand.fehler}</p>
        <NochEinmal />
      </div>
    );
  }
  const blatt = alsBlatt(id, stand.bestand);
  if (!blatt) redirect('/versand/personen?unbekannt');
  return <Blatt key={blatt.person.id} {...blatt} heute={heuteInBerlin()} zumGeburtstag={feld === 'geburtstag'} />;
}
