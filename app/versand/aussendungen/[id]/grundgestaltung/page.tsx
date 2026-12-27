import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { bildspeicher } from '@/lib/bildspeicher';
import { datenmodell, ladeAlles, loeschfolgen, type Bestand } from '@/lib/daten';
import { abweichendeTeile } from '@/lib/erbe';
import { kiAktiv } from '@/lib/ki';
import { SPRACHEN } from '@/lib/sprache';
import { heuteInBerlin } from '@/lib/text';
import { istAngemeldet } from '@/lib/zugang';
import Gestalten from '../../../[id]/Gestalten';
import { aussendungstitel } from '../../angaben';
import { beispielstand } from './beispiel';
import '../../../versand.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Grundgestaltung', robots: { index: false, follow: false } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, userScalable: true };

export default async function Seite({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (datenmodell !== 'neu') notFound();
  if (!(await istAngemeldet())) redirect('/versand');
  const [{ id }, { sprache }] = await Promise.all([params, searchParams]);

  let bestand: Bestand;
  try {
    bestand = await ladeAlles();
  } catch (fehler) {
    return (
      <div className="versand">
        <h1>Grundgestaltung</h1>
        <p className="meldung" role="alert">Baserow antwortet nicht wie erwartet: {fehler instanceof Error ? fehler.message : 'Unbekannter Fehler'}</p>
        <Link href="/versand/aussendungen" prefetch={false}>← Aussendungen</Link>
      </div>
    );
  }
  // Als Text verglichen, damit „1e0“ oder „01“ nicht als Nummer 1 durchgeht.
  const aussendung = bestand.aussendungen.find((a) => String(a.id) === id);
  if (!aussendung) redirect('/versand/aussendungen?hinweis=unbekannt');

  const karten = bestand.karten.filter(({ aussendungId }) => aussendungId === aussendung.id);
  const offene = karten.filter((karte) => loeschfolgen([karte]).verschickt === 0);
  // Von der Seite der Aussendung, wenn es eigene Texte gibt. Gespeichert ist damit noch nichts.
  const wunsch = SPRACHEN.find((s) => s.id === sprache)?.id;

  return (
    <Gestalten
      key={aussendung.id}
      id={aussendung.id}
      stand={beispielstand(aussendung)}
      heute={heuteInBerlin()}
      kiAktiv={kiAktiv}
      wunschsprache={wunsch && wunsch !== aussendung.textsprache ? wunsch : null}
      bilder={bildspeicher() !== null}
      fuer={{
        art: 'grund', titel: aussendungstitel(bestand.aussendungen).get(aussendung.id) ?? aussendung.titel, offene: offene.length, feste: karten.length - offene.length,
        abweichende: offene.filter((karte) => abweichendeTeile(karte).length > 0).length,
      }}
    />
  );
}
