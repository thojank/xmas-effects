import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ladeTabelle } from '@/lib/baserow';
import { bildspeicher } from '@/lib/bildspeicher';
import { istAngemeldet, zugangEingerichtet } from '@/lib/zugang';
import Anmeldung from '../Anmeldung';
import { leseNutzung } from './nutzung';
import Vorrat from './Vorrat';
import '../versand.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Bilder', robots: { index: false, follow: false } };
/** Hier sieht sich jemand Fotos an. Vergrößern bleibt erlaubt, auch wenn das Layout es für die Karte einmal sperrt. */
export const viewport: Viewport = { width: 'device-width', initialScale: 1, userScalable: true };

const alsText = (fehler: unknown) => (fehler instanceof Error ? fehler.message : 'Unbekannter Fehler');

export default async function Seite() {
  const angemeldet = await istAngemeldet();
  const speicher = bildspeicher();
  // Ohne Speicher gibt es die Seite nicht, auch nicht nach dem Anmelden.
  if (!speicher) notFound();
  if (!angemeldet) {
    return (
      <div className="versand">
        <h1>Bilder</h1>
        {zugangEingerichtet ? <Anmeldung /> : <p className="meldung">VERSAND_CODE ist nicht gesetzt. Bitte in den Umgebungsvariablen anlegen.</p>}
      </div>
    );
  }

  const [bilder, nutzung] = await Promise.all([
    speicher.liste().catch(alsText),
    // Ohne die Tabelle bleibt der Vorrat zu sehen, nur das Aufräumen ruht.
    ladeTabelle().then(({ liste }) => leseNutzung(liste)).catch((fehler: unknown) => {
      console.error('Nutzung der Bilder nicht gelesen', fehler);
      return null;
    }),
  ]);

  return (
    <div className="versand bilder">
      <header className="kopf">
        <Link href="/versand" prefetch={false}>← Übersicht</Link>
        <h1>Bilder</h1>
        <p>Auf eine Karte kommt ein Foto in ihrer Gestaltung: Reiter „Auftakt“, Abschnitt „Foto“, „Aus meinen Bildern“.</p>
      </header>
      {typeof bilder === 'string' ? (
        <>
          <p className="meldung" role="alert">Der Bildspeicher antwortet nicht wie erwartet: {bilder}</p>
          <a className="taste" href="/versand/bilder">Erneut versuchen</a>
        </>
      ) : <Vorrat lieferung={{ bilder, nutzung }} />}
    </div>
  );
}
