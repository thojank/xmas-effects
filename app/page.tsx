import type { Metadata } from 'next';
import Karte from '@/components/Karte';
import { STANDARD, fuerKarte } from '@/lib/karte';
import { LINKTEXT } from '@/lib/text';

const TITEL = 'Für dich';
export const metadata: Metadata = { title: TITEL, description: LINKTEXT, openGraph: { title: TITEL, description: LINKTEXT, type: 'website' } };

// Allgemeine Karte ohne Namen, zum Beispiel zum Weiterleiten.
export default function Seite() {
  return <Karte karte={fuerKarte({ name: 'dich', typ: 'person', anschreiben: '', gruss: '', einstellung: STANDARD })} />;
}
