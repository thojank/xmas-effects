import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { bildspeicher } from '@/lib/bildspeicher';
import { HOECHSTENS_KARTEN, datenmodell, ladeAlles, loeschfolgen, type Bestand } from '@/lib/daten';
import { istAngemeldet } from '@/lib/zugang';
import Navigation from '../../Navigation';
import Angabenfelder from '../Angabenfelder';
import { aussendungstitel, kartenwort } from '../angaben';
import AussendungLoeschen from '../AussendungLoeschen';
import Auswahl from '../Auswahl';
import Feldwarnung from '../Feldwarnung';
import { eigeneTexteVon, ohneOrt } from '../gestaltung';
import { baueRaster } from '../raster';
import '../../versand.css';
import '../aussendungen.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Aussendung', robots: { index: false, follow: false } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, userScalable: true };

export default async function Seite({ params }: { params: Promise<{ id: string }> }) {
  if (datenmodell !== 'neu') notFound();
  if (!(await istAngemeldet())) redirect('/versand');
  const { id } = await params;

  const kopf = (
    <header className="bau-kopf">
      <h1>Versand</h1>
      <Navigation hier="aussendungen" bilder={Boolean(bildspeicher())} />
    </header>
  );

  let bestand: Bestand;
  try {
    bestand = await ladeAlles();
  } catch (fehler) {
    return (
      <div className="versand aussendungen">
        {kopf}
        <p className="meldung" role="alert">Baserow antwortet nicht wie erwartet: {fehler instanceof Error ? fehler.message : 'Unbekannter Fehler'}</p>
        {/* Ein echter Link statt `Link`: Er lädt die Seite wirklich neu. */}
        <a className="taste" href={`/versand/aussendungen/${encodeURIComponent(id)}`}>Erneut versuchen</a>
      </div>
    );
  }
  // Als Text verglichen, damit „1e0“ oder „01“ nicht als Nummer 1 durchgeht.
  const aussendung = bestand.aussendungen.find((a) => String(a.id) === id);
  if (!aussendung) redirect('/versand/aussendungen?hinweis=unbekannt');

  const { titel, anlass, jahr, textsprache } = aussendung;
  /** Zum Lesen. Im Feld „Titel“ steht er ohne Nummer. */
  const anzeigetitel = aussendungstitel(bestand.aussendungen).get(aussendung.id) ?? titel;
  const karten = bestand.karten.filter(({ aussendungId }) => aussendungId === aussendung.id);
  const feste = loeschfolgen(karten).verschickt;
  const raster = baueRaster(bestand, aussendung);
  const ohneKarte = raster.personen.filter(({ hier }) => hier === 0).length;
  const gestaltung = `/versand/aussendungen/${aussendung.id}/grundgestaltung`;
  const uebersicht = `/versand?aussendung=${aussendung.id}`;

  return (
    <div className="versand aussendungen">
      {kopf}
      <div className="aus-band">
        <div>
          <h2>{anzeigetitel}</h2>
          <p>
            {karten.length ? `${kartenwort(karten.length)} angelegt` : 'Noch keine Karte angelegt'}, {ohneKarte === 1 ? '1 Person' : `${ohneKarte} Personen`} ohne Karte.
            {karten.length > 0 && <>{' '}<Link href={uebersicht} prefetch={false}>In der Übersicht zeigen</Link></>}
          </p>
        </div>
        <Link className="taste" href={gestaltung} prefetch={false}>Grundgestaltung bearbeiten</Link>
      </div>
      {ohneOrt(aussendung) && (
        <div className="aus-ort">
          <p><strong>In der Grundgestaltung fehlt noch der Ort.</strong> Offene Karten ohne eigenen Ort haben bis dahin keinen Kurzlink.</p>
          <Link className="taste haupt" href={gestaltung} prefetch={false}>Ort eintragen</Link>
        </div>
      )}
      <Feldwarnung felder={bestand.fehlendeFelder} />
      {/* Nur was die Felder brauchen. Die Grundgestaltung bleibt auf dem Server. */}
      <Angabenfelder key={`angaben-${aussendung.id}`} aussendung={{ id: aussendung.id, titel, anlass, jahr, textsprache }} offene={karten.length - feste} feste={feste} eigene={eigeneTexteVon(aussendung)} />
      <Auswahl key={`auswahl-${aussendung.id}`} id={aussendung.id} titel={anzeigetitel} raster={raster} hoechstens={HOECHSTENS_KARTEN} uebersicht={uebersicht} />
      <AussendungLoeschen key={`loeschen-${aussendung.id}`} id={aussendung.id} titel={anzeigetitel} karten={karten.length} />
    </div>
  );
}
