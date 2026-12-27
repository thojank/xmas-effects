// Schickt ein verkleinertes JPEG in den Vorrat. Läuft nur im Browser, die Gegenstelle ist `app/versand/bilder/ablage/route.ts`.

import { leseBildname } from './bild';
import type { Vorratsbild } from './bildspeicher';

/** In ms. Reicht für 600 KB in einem schlechten Netz. Ohne Grenze hinge eine tote Verbindung für immer. */
const GEDULD = 60_000;

/** Der Name eines neuen Bilds: der Dateiname ohne Endung. */
export const nameAusDatei = ({ name }: File) => leseBildname(name.replace(/\.[^.]+$/, '')) || 'Ohne Namen';

export const UNLESBAR = 'Der Browser kann diese Datei nicht lesen, HEIC bitte vorher als JPEG sichern.';

/** Was der Server sagt, wenn er das Bild nicht nimmt. */
const ABLEHNUNG: Readonly<Record<number, string>> = {
  404: 'Du bist nicht mehr angemeldet. Bitte die Seite neu laden.',
  413: 'Das Bild ist auch verkleinert noch zu groß.',
  415: 'Der Server hat das Bild abgelehnt, weil es kein lesbares JPEG ist.',
  422: 'Der Server hat das Bild abgelehnt, weil es zu groß ist oder noch Fotodaten trägt.',
  503: 'Der Bildspeicher antwortet gerade nicht.',
};

/** Gibt den Eintrag im Vorrat zurück oder einen Fehlertext. Dasselbe Bild noch einmal ergibt den alten Eintrag. */
export async function ladeHoch(jpeg: Uint8Array<ArrayBuffer>, name: string): Promise<Vorratsbild | string> {
  try {
    const antwort = await fetch('/versand/bilder/ablage', {
      method: 'POST',
      // In einer Kopfzeile geht nur ASCII, deshalb kodiert.
      headers: { 'Content-Type': 'image/jpeg', 'X-Bildname': encodeURIComponent(leseBildname(name)) },
      body: jpeg,
      signal: AbortSignal.timeout(GEDULD),
    });
    // Die eigene Route antwortet mit 200 nur in dieser Form.
    if (antwort.ok) return (await antwort.json()) as Vorratsbild;
    return ABLEHNUNG[antwort.status] ?? `Der Server antwortet mit einem Fehler (${antwort.status}).`;
  } catch {
    return 'Die Verbindung ist abgebrochen.';
  }
}
