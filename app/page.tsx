import Karte from '@/components/Karte';
import { STANDARD, fuerKarte } from '@/lib/karte';

// Allgemeine Karte ohne Namen, zum Beispiel zum Weiterleiten.
export default function Seite() {
  return <Karte karte={fuerKarte({ name: 'dich', typ: 'person', anschreiben: '', gruss: '', einstellung: STANDARD })} />;
}
