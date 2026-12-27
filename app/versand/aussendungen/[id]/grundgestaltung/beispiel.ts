import { anlassZu } from '@/lib/anlass';
import type { Kartenstand } from '@/lib/karte';
import type { Aussendung } from '@/lib/modell';

/**
 * Wen die Vorschau einer Grundgestaltung anspricht. Diese Person gibt es nicht: Sie wird nie gespeichert und geht nie an
 * die KI. Der Tag liegt an keiner Grenze zweier Sternzeichen, und mit dem Jahr lässt sich „Alter zeigen“ ansehen.
 */
export const BEISPIEL = { name: 'Mara Muster', typ: 'person', geburtstag: '14.05.1985' } as const satisfies Partial<Kartenstand>;

/** Die Grundgestaltung als Karte an die erfundene Person. Ohne alles, was zu einer echten Person oder einer Karte gehört. */
export function beispielstand({ anlass, jahr, textsprache, anschreiben, gruss, gestaltung }: Aussendung): Kartenstand {
  const mitTag = anlassZu(anlass).braucht === 'geburtstag';
  return {
    name: BEISPIEL.name, typ: BEISPIEL.typ, sprache: textsprache, anschreiben, gruss, geburtstag: mitTag ? BEISPIEL.geburtstag : '',
    einstellung: { ...gestaltung, anlass, fuerJahr: mitTag && jahr > 0 ? jahr : null, wohnort: null, insta: '', notiz: '' },
    ...(jahr > 0 && { jahr }),
  };
}
