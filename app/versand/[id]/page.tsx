import Link from 'next/link';
import { redirect } from 'next/navigation';
import { basisAdresse } from '@/lib/adresse';
import { empfaengerPerId } from '@/lib/baserow';
import { bildspeicher } from '@/lib/bildspeicher';
import { jahrDerKarte, standVon } from '@/lib/karte';
import { kiAktiv } from '@/lib/ki';
import { SPRACHEN } from '@/lib/sprache';
import { heuteInBerlin } from '@/lib/text';
import { istVerschickt, zustand, type Empfaenger } from '@/lib/typen';
import { istAngemeldet } from '@/lib/zugang';
import Gestalten from './Gestalten';
import '../versand.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Karte gestalten' };

export default async function Seite({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!(await istAngemeldet())) redirect('/versand');
  const [{ id }, { sprache }] = await Promise.all([params, searchParams]);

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

  const heute = heuteInBerlin();
  const stand = standVon(e);
  // Eine in Baserow angelegte Karte weiß noch nicht, für welches Jahr sie gilt. Fest wird es mit dem Speichern.
  stand.einstellung.fuerJahr = jahrDerKarte(stand, heute);

  // Aus der Übersicht, wenn die Karte eigene Texte hat. Gespeichert ist damit noch nichts.
  const wunsch = e.sprache === null ? undefined : SPRACHEN.find((s) => s.id === sprache)?.id;

  // Feld für Feld, damit die Notiz aus Baserow nicht im Browser landet.
  return (
    <Gestalten
      key={e.id}
      id={e.id}
      kuerzel={e.kuerzel}
      kurzlink={`${await basisAdresse()}/${e.kuerzel}`}
      zustand={zustand(e)}
      verschickt={istVerschickt(e)}
      stand={stand}
      heute={heute}
      link={e.link}
      telefon={e.telefon}
      kiAktiv={kiAktiv}
      sprachfeld={e.sprache !== null}
      wunschsprache={wunsch && wunsch !== stand.sprache ? wunsch : null}
      geburtstagsfeld={e.geburtstag !== null}
      // Nur ob es einen Vorrat gibt. Gelesen wird er erst, wenn jemand „Aus meinen Bildern“ aufklappt.
      bilder={bildspeicher() !== null}
    />
  );
}
