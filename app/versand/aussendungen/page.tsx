import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { anlassZu } from '@/lib/anlass';
import { bildspeicher } from '@/lib/bildspeicher';
import { datenmodell, ladeAlles, loeschfolgen, type Bestand } from '@/lib/daten';
import { heuteInBerlin } from '@/lib/text';
import { istAngemeldet } from '@/lib/zugang';
import Navigation from '../Navigation';
import { aussendungstitel, kartenwort } from './angaben';
import Feldwarnung from './Feldwarnung';
import { brauchtOrt } from './gestaltung';
import Listenhinweis from './Listenhinweis';
import NeueAussendung from './NeueAussendung';
import '../versand.css';
import './aussendungen.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Aussendungen', robots: { index: false, follow: false } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, userScalable: true };

/** Die jüngste zuerst. */
const ordne = ({ aussendungen }: Bestand) => [...aussendungen].sort((a, b) => b.jahr - a.jahr || b.id - a.id);

const offenwort = (offene: number, alle: number) => (!offene ? '' : offene < alle ? `, davon ${offene} offen` : alle === 1 ? ', offen' : ', alle offen');

export default async function Seite({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (datenmodell !== 'neu') notFound();
  if (!(await istAngemeldet())) redirect('/versand');
  const { hinweis } = await searchParams;

  let bestand: Bestand | null = null;
  let fehler = '';
  try {
    bestand = await ladeAlles();
  } catch (f) {
    fehler = f instanceof Error ? f.message : 'Unbekannter Fehler';
  }
  const liste = bestand ? ordne(bestand) : [];
  const titelZu = aussendungstitel(liste);
  const heute = heuteInBerlin();

  return (
    <div className="versand aussendungen">
      <header className="bau-kopf">
        <h1 id="aus-titel" tabIndex={-1}>Versand</h1>
        <Navigation hier="aussendungen" bilder={Boolean(bildspeicher())} />
      </header>
      {(hinweis === 'unbekannt' || hinweis === 'geloescht') && <Listenhinweis key={hinweis} art={hinweis} />}
      <div className="aus-kopfzeile">
        <p>Eine Aussendung bündelt Karten zu einem Anlass, etwa „Weihnachten {heute.jahr}“. Alle beginnen mit derselben Grundgestaltung.</p>
        {/* Steht auch bei einem Ausfall da: Sonst verschwände mit dem Neuladen die Meldung im offenen Formular. */}
        <NeueAussendung vorhandene={liste.map(({ id, anlass, jahr, titel }) => ({ anlass, jahr, titel: titelZu.get(id) ?? titel }))} heute={heute} />
      </div>
      {fehler && <p className="meldung" role="alert">Baserow antwortet nicht wie erwartet: {fehler}</p>}
      {bestand && <Feldwarnung felder={bestand.fehlendeFelder} />}
      {bestand && liste.length === 0 && <p className="aus-leere">Noch gibt es keine Aussendung. Leg die erste an, danach wählst du die Empfänger aus.</p>}
      {bestand && liste.length > 0 && (
        <ul className="aus-liste" role="list">
          {liste.map((aussendung) => {
            const { id, anlass, jahr } = aussendung;
            const karten = bestand.karten.filter(({ aussendungId }) => aussendungId === id);
            const offene = karten.length - loeschfolgen(karten).verschickt;
            return (
              <li key={id}>
                {/* Ohne Vorausladen, wie in der Navigation: Jede dieser Seiten fragt Baserow. */}
                <Link href={`/versand/aussendungen/${id}`} prefetch={false}>{titelZu.get(id)}</Link>
                <span>{anlassZu(anlass).name}, {jahr || 'ohne Jahr'}{brauchtOrt(aussendung, karten) && <> · <strong>Es fehlt noch der Ort</strong></>}</span>
                <span className="aus-zahl">{kartenwort(karten.length)}{offenwort(offene, karten.length)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
