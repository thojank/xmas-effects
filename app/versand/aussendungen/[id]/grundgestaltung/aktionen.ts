'use server';

import { revalidatePath } from 'next/cache';
import { aendereAussendung, datenmodell, ladeAussendung } from '@/lib/daten';
import { pruefeStand, type Kartenstand } from '@/lib/karte';
import { istAngemeldet } from '@/lib/zugang';
import { BEISPIEL, beispielstand } from './beispiel';

const istObjekt = (wert: unknown): wert is Record<string, unknown> => typeof wert === 'object' && wert !== null && !Array.isArray(wert);

/**
 * Speichert die Grundgestaltung mit ihrer Textsprache. Leer heißt gespeichert. Name, Ansprache und Geburtstag aus der
 * Vorschau sind erfunden und bleiben hier. Entfernung und Landkennung rechnet `aendereAussendung` neu.
 */
export async function speichereGrundgestaltung(id: number, roh: Kartenstand): Promise<string> {
  if (!(await istAngemeldet())) return 'Nicht angemeldet.';
  if (datenmodell !== 'neu') return 'Aussendungen gibt es nur im neuen Datenmodell.';
  const eingaben: unknown = roh;
  if (!Number.isSafeInteger(id) || id < 1 || !istObjekt(eingaben) || !istObjekt(eingaben.einstellung)) return 'Damit lässt sich nichts speichern. Bitte die Seite neu laden.';
  try {
    const aussendung = await ladeAussendung(id);
    if (!aussendung) return 'Diese Aussendung gibt es nicht mehr. Bitte zurück zu den Aussendungen.';
    // Ort und Sprüche gehören zu einem Anlass. Unter einem anderen gelesen fielen sie wortlos weg.
    if (eingaben.einstellung.anlass !== aussendung.anlass) return 'Der Anlass der Aussendung ist inzwischen ein anderer. Es ist nichts gespeichert. Bitte die Seite neu laden.';
    // Der erfundene Geburtstag muss beim Prüfen dabei sein, ohne ihn gälte „Alter zeigen“ als ungültig.
    const { sprache, anschreiben, gruss, einstellung } = pruefeStand({ ...eingaben, geburtstag: BEISPIEL.geburtstag }, beispielstand(aussendung));
    // Was zu einer Person oder einer Karte gehört, nimmt `aendereAussendung` heraus.
    const abgelehnt = await aendereAussendung(id, { textsprache: sprache, anschreiben, gruss, gestaltung: einstellung });
    if (abgelehnt) return abgelehnt;
  } catch (fehler) {
    // Nicht neu laden: Ist Baserow nicht erreichbar, ersetzte die Fehlerseite diese Meldung und alles Ungespeicherte.
    return `Speichern fehlgeschlagen: ${fehler instanceof Error ? fehler.message : 'unbekannter Fehler'}`;
  }
  revalidatePath('/versand', 'layout');
  return '';
}
