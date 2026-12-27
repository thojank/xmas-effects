import { pruefeZugang } from './laden';
import Unbekannt from './Unbekannt';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Personen' };

/** Nur die Liste, sie steht im Rahmen. Auf dem Handy ist dieses Blatt nicht zu sehen. */
export default async function Seite({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await pruefeZugang();
  const { unbekannt } = await searchParams;
  return (
    <>
      <p className="per-leer">Links eine Person auswählen.</p>
      {unbekannt !== undefined && <Unbekannt />}
    </>
  );
}
