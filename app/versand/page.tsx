import { headers } from 'next/headers';
import { aendereEmpfaenger, alleEmpfaenger, baserowAktiv } from '@/lib/baserow';
import { kiAktiv } from '@/lib/ki';
import { neuesKuerzel } from '@/lib/text';
import { istAngemeldet, zugangEingerichtet } from '@/lib/zugang';
import type { Empfaenger } from '@/lib/typen';
import Anmeldung from './Anmeldung';
import VersandListe from './VersandListe';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Versand' };

async function basisAdresse(): Promise<string> {
  const fest = process.env.NEXT_PUBLIC_BASIS_URL;
  if (fest) return fest.replace(/\/$/, '');
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const protokoll = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  return `${protokoll}://${host}`;
}

export default async function Seite() {
  if (!(await istAngemeldet())) {
    return (
      <div className="versand">
        <h1>Versand</h1>
        {zugangEingerichtet ? <Anmeldung /> : <p className="meldung">VERSAND_CODE ist nicht gesetzt. Bitte in den Umgebungsvariablen anlegen.</p>}
      </div>
    );
  }

  let liste: Empfaenger[] = [];
  let fehler = '';
  try {
    liste = await alleEmpfaenger();
    // Zeilen, die direkt in Baserow angelegt wurden, bekommen hier ihr Kürzel.
    for (const e of liste) {
      if (!e.kuerzel) {
        e.kuerzel = neuesKuerzel(e.name);
        await aendereEmpfaenger(e.id, { kuerzel: e.kuerzel });
      }
    }
  } catch (f) {
    fehler = f instanceof Error ? f.message : 'Unbekannter Fehler';
  }

  return (
    <div className="versand">
      <h1>Versand</h1>
      <p>
        {baserowAktiv
          ? 'Empfänger kommen aus Baserow. Neue Zeilen dort erscheinen hier nach dem Neuladen.'
          : 'Baserow ist nicht eingerichtet. Du siehst Beispieldaten, Änderungen werden nicht gespeichert.'}
      </p>
      {fehler && <p className="meldung">Baserow antwortet nicht wie erwartet: {fehler}</p>}
      <VersandListe empfaenger={liste} basis={await basisAdresse()} kiAktiv={kiAktiv} />
    </div>
  );
}
