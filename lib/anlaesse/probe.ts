// Probe-Anlass für den Musterbogen. Er hat keine Texte: Überall steht sichtbar der Schlüssel, der noch fehlt. So fällt
// auf, wenn irgendwo noch ein Text eines anderen Anlasses fest im Code steckt. Eine Karte kann ihn nie haben.

import type { AnlassEintrag, Anlasstexte } from '../anlass';
import { datumForm, zahlForm } from '../zahlform';

const platzhalter = (schluessel: string) => `[${schluessel}]`;

const SPRUCH_IDS = ['p-kranz', 'p-worte', 'p-echo', 'p-kugel', 'p-finden', 'p-baum', 'p-zahlen'] as const;

const texte: Anlasstexte = {
  gruss: {
    ganz: platzhalter('gruss.ganz'), zeile1: platzhalter('zeile1'), zeile2: platzhalter('zeile2'), jahr: platzhalter('gruss.jahr'),
  },
  titel: platzhalter('titel'),
  linkBild: platzhalter('link.bild'),
  linkBeschreibung: { alle: platzhalter('link.beschreibung'), andere: `${platzhalter('link.beschreibung')} {absender}` },
  anschreiben: {
    mehrere: { person: platzhalter('anschreiben.mehrere.person'), mehrere: platzhalter('anschreiben.mehrere.mehrere') },
    einer: { person: platzhalter('anschreiben.einer.person'), mehrere: platzhalter('anschreiben.einer.mehrere') },
  },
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
  standardSpruch: { kranz: 'p-kranz', worte: 'p-worte', echo: 'p-echo', kugel: 'p-kugel', finden: 'p-finden', baum: 'p-baum', zahlen: 'p-zahlen' },
  ki: { karte: 'Karte zu einem Probe-Anlass' },
  stoff: {
    zahlen: ({ sprache }) => {
      const zahl = (wert: number, einheit: string, stellen = 0) => `${zahlForm(wert, sprache, stellen)}\u00a0${einheit}`;
      return [
        { id: 'hoehe', name: 'Probe Höhe', gross: zahl(568, 'm'), zeile: zahl(568, 'm') },
        { id: 'datum', name: 'Probe Datum', gross: '11.1.', zeile: datumForm({ tag: 11, monat: 1, jahr: 2026 }, sprache) },
        { id: 'weg', name: 'Probe Entfernung', gross: zahl(2140, 'km'), zeile: zahl(2140, 'km') },
        { id: 'lage', name: 'Probe Lage', gross: '', zeile: `${zahlForm(51.8, sprache, 2)} N · ${zahlForm(10.33, sprache, 2)} O` },
        { id: 'jahr', name: 'Probe Jahr', gross: '1987', zeile: '1987' },
      ];
    },
  },
  texte: { de: texte, en: texte, es: texte },
};
