// Vorschläge für den Probeanlass, an denen sich die Vorschlagsliste und die Plakate prüfen lassen. Die Grüße haben ein
// und zwei Wörter, mit zwei und mit zwölf Zeichen: Das sind die Grenzen aus `lib/stoff.ts`.

import type { Vorschlaege } from '@/lib/stoff';

const QUELLE = 'https://example.org/probe';

export const PROBEVORSCHLAEGE: Vorschlaege = {
  gruss: [{ text: 'Ja' }, { text: 'Zwölfzeichen' }, { text: 'So so' }, { text: 'Zwölfzeichen Zwölfzeichen' }, { text: 'Moin', quelle: QUELLE }],
  worte: ['Ebbe', 'Flut', 'Fischbrötchen', 'Leuchtturm', 'Watt'].map((text) => ({ text, quelle: QUELLE })),
  saetze: [{ text: 'Ein Probesatz mit Quelle.', quelle: QUELLE }, { text: 'Ein Probesatz ohne Quelle.' }],
};
