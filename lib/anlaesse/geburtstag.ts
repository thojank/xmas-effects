// Texte und Vorgaben für den Geburtstagsgruß, wortgetreu aus `docs/texte-geburtstag.md`. Hier wird nichts übersetzt und
// nichts geglättet, ein neuer Text kommt zuerst in jene Datei. Stoff ist der Tag, siehe `lib/geburtstag.ts`.

import type { AnlassEintrag, Anlasstexte } from '../anlass';
import { geburtstagszahlen } from '../geburtstag';

/** Die IDs der Sprüche. Gespeicherte Karten verweisen darauf, sie ändern sich nie. */
const SPRUCH_IDS = [
  'g-runde', 'g-zaehlt', 'g-nachhall', 'g-konfetti', 'g-findet-sich', 'g-dazu',
  'g-kerzen', 'g-kuchen', 'g-geschenk', 'g-laut-leise', 'g-datum', 'g-gesellschaft',
  'g-ringe', 'g-spirale', 'g-linie', 'g-charakter',
] as const;

type Texte = Anlasstexte<(typeof SPRUCH_IDS)[number]>;

const de: Texte = {
  gruss: { ganz: 'Alles Gute', zeile1: 'Alles', zeile2: 'Gute', jahr: 'Auf das neue Lebensjahr' },
  titel: 'Alles Gute zum Geburtstag',
  linkBild: '{gruss} · {absender}',
  linkBeschreibung: { alle: 'Alles Gute von den Jankowskis', andere: 'Alles Gute von {absender}' },
  anschreiben: {
    mehrere: {
      person: 'Alles Gute zum Geburtstag! Wir wünschen dir einen Tag ganz nach deinem Geschmack und ein Jahr, das hält, was es verspricht.',
      mehrere: 'Alles Gute zum Geburtstag! Wir wünschen euch einen Tag ganz nach eurem Geschmack und ein Jahr, das hält, was es verspricht.',
    },
    einer: {
      person: 'Alles Gute zum Geburtstag! Ich wünsche dir einen Tag ganz nach deinem Geschmack und ein Jahr, das hält, was es verspricht.',
      mehrere: 'Alles Gute zum Geburtstag! Ich wünsche euch einen Tag ganz nach eurem Geschmack und ein Jahr, das hält, was es verspricht.',
    },
  },
  worte: ['Kuchen', 'Kerzen', 'Konfetti', 'Glück', 'Freunde', 'Musik', 'Zeit', 'Tanzen', 'Wünsche', 'Lachen'],
  sprueche: {
    'g-runde': 'Wieder eine Runde um die Sonne. Gut gemacht.',
    'g-zaehlt': 'Alles, was heute zählt.',
    'g-nachhall': 'Ein Hoch mit Nachhall.',
    'g-konfetti': 'Bitte schütteln. Heute ist Konfetti erlaubt.',
    'g-findet-sich': 'Alles findet sich. Heute sogar von selbst.',
    'g-dazu': 'Jedes Jahr kommt etwas dazu.',
    'g-kerzen': 'Kerzen zählen ist freiwillig.',
    'g-kuchen': 'Erst der Kuchen. Dann alles andere.',
    'g-geschenk': 'Ein ganzer Tag als Geschenk. Mindestens.',
    'g-laut-leise': 'Laut gratuliert, leise gewünscht.',
    'g-datum': 'Ein gutes Datum. Schon immer.',
    'g-gesellschaft': 'In bester Gesellschaft.',
    'g-ringe': 'Für jedes Jahr ein Ring. Schön gewachsen.',
    'g-spirale': 'Jedes Jahr zählt. Und weiter geht’s.',
    'g-linie': 'Eine klare Linie. Von Anfang an.',
    'g-charakter': 'Jahr für Jahr mehr Charakter.',
  },
};

const en: Texte = {
  gruss: { ganz: 'Happy Birthday', zeile1: 'Happy', zeile2: 'Birthday', jahr: 'Here’s to the year ahead' },
  titel: 'Happy Birthday',
  linkBild: '{gruss} · {absender}',
  linkBeschreibung: { alle: 'Happy Birthday from the Jankowskis', andere: 'Happy Birthday from {absender}' },
  anschreiben: {
    mehrere: {
      person: 'Happy birthday! Here’s to a day that’s exactly your kind of day, and a year that lives up to it.',
      mehrere: 'Happy birthday! Here’s to a day that’s exactly your kind of day, and a year that lives up to it.',
    },
    einer: {
      person: 'Happy birthday! Here’s to a day that’s exactly your kind of day, and a year that lives up to it.',
      mehrere: 'Happy birthday! Here’s to a day that’s exactly your kind of day, and a year that lives up to it.',
    },
  },
  worte: ['Cake', 'Candles', 'Confetti', 'Luck', 'Friends', 'Music', 'Time', 'Dancing', 'Wishes', 'Laughter'],
  sprueche: {
    'g-runde': 'Another lap round the sun. Nicely done.',
    'g-zaehlt': 'All that matters today.',
    'g-nachhall': 'Three cheers, with an echo.',
    'g-konfetti': 'Shake well. Confetti’s allowed today.',
    'g-findet-sich': 'Everything falls into place. Today, all by itself.',
    'g-dazu': 'A little more every year.',
    'g-kerzen': 'Counting the candles is optional.',
    'g-kuchen': 'Cake first. Everything else after.',
    'g-geschenk': 'A whole day as a present. At the very least.',
    'g-laut-leise': 'Loud cheers. Quiet wishes.',
    'g-datum': 'A good date. Always was.',
    'g-gesellschaft': 'In excellent company.',
    'g-ringe': 'A ring for every year. Beautifully grown.',
    'g-spirale': 'Every year counts. And on it goes.',
    'g-linie': 'A clear line. Right from the start.',
    'g-charakter': 'More character, year after year.',
  },
};

const es: Texte = {
  gruss: { ganz: 'Feliz cumpleaños', zeile1: 'Feliz', zeile2: 'Cumpleaños', jahr: 'Por otro año estupendo' },
  titel: 'Feliz cumpleaños',
  linkBild: '{gruss} · {absender}',
  linkBeschreibung: { alle: 'Feliz cumpleaños de parte de los Jankowski', andere: 'Feliz cumpleaños de parte de {absender}' },
  anschreiben: {
    mehrere: {
      person: '¡Feliz cumpleaños! Que tengas un día a tu gusto y un año que esté a la altura.',
      mehrere: '¡Feliz cumpleaños! Que tengáis un día a vuestro gusto y un año que esté a la altura.',
    },
    einer: {
      person: '¡Feliz cumpleaños! Que tengas un día a tu gusto y un año que esté a la altura.',
      mehrere: '¡Feliz cumpleaños! Que tengáis un día a vuestro gusto y un año que esté a la altura.',
    },
  },
  worte: ['Tarta', 'Velas', 'Confeti', 'Suerte', 'Amigos', 'Música', 'Tiempo', 'Baile', 'Deseos', 'Risas'],
  sprueche: {
    'g-runde': 'Otra vuelta al sol. Bien hecho.',
    'g-zaehlt': 'Todo lo que importa hoy.',
    'g-nachhall': 'Un brindis con eco.',
    'g-konfetti': 'Agítese bien. Hoy se permite confeti.',
    'g-findet-sich': 'Todo encaja. Hoy, hasta solo.',
    'g-dazu': 'Cada año, un poco más.',
    'g-kerzen': 'Contar las velas es opcional.',
    'g-kuchen': 'Primero la tarta. Luego, lo demás.',
    'g-geschenk': 'Un día entero de regalo. Como mínimo.',
    'g-laut-leise': 'Felicitado en voz alta, deseado en voz baja.',
    'g-datum': 'Una buena fecha. Desde siempre.',
    'g-gesellschaft': 'En muy buena compañía.',
    'g-ringe': 'Un anillo por cada año. Buena madera.',
    'g-spirale': 'Cada año cuenta. Y esto sigue.',
    'g-linie': 'Una línea clara. Desde el principio.',
    'g-charakter': 'Cada año, con más carácter.',
  },
};

export const geburtstag: AnlassEintrag = {
  id: 'geburtstag',
  name: 'Geburtstag',
  schnee: false,
  // Der Textbaum ist wählbar, steht aber für Weihnachten und fehlt deshalb in neuen Karten.
  // Ebenso fehlen die vier Plakate zum Alter: Die wählt immer ein Mensch.
  szenen: ['kerzen', 'kranz', 'echo', 'worte', 'kugel', 'finden'],
  szenenOhneAngabe: ['kranz', 'echo', 'worte', 'kugel', 'finden'],
  eigene: ['kerzen', 'ringe', 'spirale', 'linien', 'zaehlwerk'],
  spruchIds: SPRUCH_IDS,
  standardSpruch: {
    kranz: 'g-runde', worte: 'g-zaehlt', echo: 'g-nachhall', kugel: 'g-konfetti', finden: 'g-findet-sich', baum: 'g-dazu', fenster: 'g-geschenk',
    kerzen: 'g-kerzen', ringe: 'g-ringe', spirale: 'g-spirale', linien: 'g-linie', zaehlwerk: 'g-charakter',
  },
  braucht: 'geburtstag',
  ki: { karte: 'Geburtstagskarte' },
  stoff: { zahlen: geburtstagszahlen },
  texte: { de, en, es },
};
