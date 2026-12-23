import type { Viewport } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { basisAdresse } from '@/lib/adresse';
import { empfaengerPerId } from '@/lib/baserow';
import { standVon } from '@/lib/karte';
import { kiAktiv } from '@/lib/ki';
import { istVerschickt, zustand, type Empfaenger } from '@/lib/typen';
import { istAngemeldet } from '@/lib/zugang';
import Gestalten from './Gestalten';
import '../versand.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Karte gestalten' };
// Die Karte sperrt das Zoomen, hier muss es gehen.
export const viewport: Viewport = { maximumScale: 5 };

export default async function Seite({ params }: { params: Promise<{ id: string }> }) {
  if (!(await istAngemeldet())) redirect('/versand');
  const { id } = await params;

  let e: Empfaenger | null;
  try {
    e = await empfaengerPerId(Number(id));
  } catch (fehler) {
    return (
      <div className="versand">
        <h1>Karte gestalten</h1>
        <p className="meldung" role="alert">Baserow antwortet nicht wie erwartet: {fehler instanceof Error ? fehler.message : 'Unbekannter Fehler'}</p>
        <Link href="/versand">← Übersicht</Link>
      </div>
    );
  }
  // Ohne Kürzel gäbe es weder Vorschau noch Link. Die Übersicht vergibt beim Laden eines.
  if (!e?.kuerzel) redirect('/versand');

  // Feld für Feld, damit die Notiz aus Baserow nicht im Browser landet.
  return (
    <Gestalten
      key={e.id}
      id={e.id}
      kuerzel={e.kuerzel}
      kurzlink={`${await basisAdresse()}/${e.kuerzel}`}
      zustand={zustand(e)}
      verschickt={istVerschickt(e)}
      stand={standVon(e)}
      link={e.link}
      telefon={e.telefon}
      kiAktiv={kiAktiv}
    />
  );
}
