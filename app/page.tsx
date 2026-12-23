import Karte from '@/components/Karte';
import { STANDARD } from '@/lib/karte';
import { ABSENDER, standardGruss } from '@/lib/text';

// Allgemeine Karte ohne Namen, zum Beispiel zum Weiterleiten.
export default function Seite() {
  return <Karte name="dich" gruss={standardGruss('du')} absender={ABSENDER} einstellung={STANDARD} />;
}
