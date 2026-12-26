// Probe-Anlass für den Musterbogen. Er hat keine Texte: Überall steht sichtbar der Schlüssel, der noch fehlt. So fällt
// auf, wenn irgendwo noch ein Text eines anderen Anlasses fest im Code steckt. Eine Karte kann ihn nie haben.

import type { AnlassEintrag, Anlasstexte } from '../anlass';

const platzhalter = (schluessel: string) => `[${schluessel}]`;

const SPRUCH_IDS = ['p-kranz', 'p-worte', 'p-echo', 'p-kugel', 'p-finden', 'p-baum'] as const;

const texte: Anlasstexte = {
  gruss: {
    ganz: platzhalter('gruss.ganz'), zeile1: platzhalter('zeile1'), zeile2: platzhalter('zeile2'), jahr: platzhalter('gruss.jahr'),
  },
  titel: platzhalter('titel'),
  linkBild: platzhalter('link.bild'),
  linkBeschreibung: platzhalter('link.beschreibung'),
  anschreiben: { person: platzhalter('anschreiben.person'), mehrere: platzhalter('anschreiben.mehrere') },
  worte: Array.from({ length: 10 }, (_, i) => platzhalter(`wort ${i + 1}`)),
  sprueche: Object.fromEntries(SPRUCH_IDS.map((id) => [id, platzhalter(`spruch.${id}`)])),
};

export const probe: AnlassEintrag = {
  id: 'probe',
  name: 'Probe',
  nurMuster: true,
  schnee: false,
  szenen: ['kranz', 'echo', 'worte', 'kugel', 'finden'],
  spruchIds: SPRUCH_IDS,
  standardSpruch: { kranz: 'p-kranz', worte: 'p-worte', echo: 'p-echo', kugel: 'p-kugel', finden: 'p-finden', baum: 'p-baum' },
  ki: { karte: 'Karte zu einem Probe-Anlass' },
  texte: { de: texte, en: texte, es: texte },
};
