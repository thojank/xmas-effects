// Texte und Vorgaben für den Neujahrsgruß, wortgetreu aus `docs/texte-neujahr.md`. Hier wird nichts übersetzt und nichts
// geglättet, ein neuer Text kommt zuerst in jene Datei.

import type { AnlassEintrag, Anlasstexte } from '../anlass';

/** Die IDs der Sprüche. Gespeicherte Karten verweisen darauf, sie ändern sich nie. */
const SPRUCH_IDS = [
  'n-runde', 'n-zaehlt', 'n-nachhall', 'n-schuetteln', 'n-findet-sich', 'n-stufen',
  'n-weiter', 'n-montags', 'n-zwischen', 'n-gold', 'n-knall', 'n-countdown',
  'n-ausblick', 'n-vorsaetze', 'n-kalender', 'n-januar', 'n-wumms', 'n-seite',
] as const;

type Texte = Anlasstexte<(typeof SPRUCH_IDS)[number]>;

const de: Texte = {
  gruss: { ganz: 'Frohes Neues', zeile1: 'Frohes', zeile2: 'Neues', jahr: 'Hallo {jahr}' },
  titel: 'Für {name}',
  linkBild: '{gruss} · {absender}',
  linkBeschreibung: { alle: 'Frohes neues Jahr von den Jankowskis', andere: 'Frohes neues Jahr von {absender}' },
  anschreiben: {
    mehrere: {
      person: 'Frohes neues Jahr! Wir wünschen dir zwölf gute Monate, Zeit für alles, was dir Freude macht, und immer jemanden, der mitlacht.',
      mehrere: 'Frohes neues Jahr! Wir wünschen euch zwölf gute Monate, Zeit für alles, was euch Freude macht, und immer jemanden, der mitlacht.',
    },
    einer: {
      person: 'Frohes neues Jahr! Ich wünsche dir zwölf gute Monate, Zeit für alles, was dir Freude macht, und immer jemanden, der mitlacht.',
      mehrere: 'Frohes neues Jahr! Ich wünsche euch zwölf gute Monate, Zeit für alles, was euch Freude macht, und immer jemanden, der mitlacht.',
    },
  },
  worte: ['Glück', 'Zeit', 'Mut', 'Funkeln', 'Freunde', 'Vorfreude', 'Wunderkerzen', 'Neugier', 'Januar', 'Anstoßen'],
  sprueche: {
    'n-runde': 'Zwölf Monate. Alles wieder offen.',
    'n-zaehlt': 'Alles, was in ein gutes Jahr gehört.',
    'n-nachhall': 'Das alte Jahr klingt nach. Das neue legt los.',
    'n-schuetteln': 'Einmal schütteln, dann neu anfangen.',
    'n-findet-sich': 'Es fügt sich. Nicht alles sofort.',
    'n-stufen': 'Eins nach dem anderen. Zwölfmal.',
    'n-weiter': 'Einmal weiterrücken, bitte.',
    'n-montags': '* Gilt ab sofort. Auch montags.',
    'n-zwischen': 'Zwischen den Jahren ist auch ein Ort.',
    'n-gold': 'Es regnet Gold. Und gute Wünsche.',
    'n-knall': 'Einmal kräftig knallen. Ganz leise.',
    'n-countdown': 'Fünf, vier, drei, zwei, los.',
    'n-ausblick': 'Ausblick: gut.',
    'n-vorsaetze': 'Gute Vorsätze? Gute Leute reichen.',
    'n-kalender': 'Ein leerer Kalender. Wie schön.',
    'n-januar': 'Der Januar darf langsam machen.',
    'n-wumms': 'Ohne Böller. Mit Wumms.',
    'n-seite': 'Neues Jahr, erste Seite. Schöne Schrift.',
  },
};

const en: Texte = {
  gruss: { ganz: 'Happy New Year', zeile1: 'Happy', zeile2: 'New Year', jahr: 'Hello {jahr}' },
  titel: 'For {name}',
  linkBild: '{gruss} · {absender}',
  linkBeschreibung: { alle: 'Happy New Year from the Jankowskis', andere: 'Happy New Year from {absender}' },
  anschreiben: {
    mehrere: {
      person: 'Happy New Year! Here’s to twelve good months, time for the things you love and someone to laugh with along the way.',
      mehrere: 'Happy New Year to you all! Here’s to twelve good months, time for the things you love and plenty to laugh about along the way.',
    },
    einer: {
      person: 'Happy New Year! Here’s to twelve good months, time for the things you love and someone to laugh with along the way.',
      mehrere: 'Happy New Year to you all! Here’s to twelve good months, time for the things you love and plenty to laugh about along the way.',
    },
  },
  worte: ['Luck', 'Time', 'Courage', 'Sparkle', 'Friends', 'Fresh starts', 'Sparklers', 'Curiosity', 'January', 'Cheers'],
  sprueche: {
    'n-runde': 'Twelve months. All still to play for.',
    'n-zaehlt': 'Everything a good year needs.',
    'n-nachhall': 'The old year fades out. The new one strikes up.',
    'n-schuetteln': 'Shake things up. Start afresh.',
    'n-findet-sich': 'It’ll come together. Give it time.',
    'n-stufen': 'One at a time. Twelve times over.',
    'n-weiter': 'Move along, please.',
    'n-montags': '* Valid immediately. Even on Mondays.',
    'n-zwischen': 'Somewhere between Christmas and New Year.',
    'n-gold': 'It’s raining gold. And good wishes.',
    'n-knall': 'One big bang. Ever so quietly.',
    'n-countdown': 'Five, four, three, two, go.',
    'n-ausblick': 'Outlook: good.',
    'n-vorsaetze': 'Good resolutions? Good company will do.',
    'n-kalender': 'An empty diary. How lovely.',
    'n-januar': 'January can take its time.',
    'n-wumms': 'No fireworks. Still a bang.',
    'n-seite': 'New year, page one. Nice type.',
  },
};

const es: Texte = {
  gruss: { ganz: 'Feliz año nuevo', zeile1: 'Feliz', zeile2: 'Año nuevo', jahr: 'Hola, {jahr}' },
  titel: 'Para {name}',
  linkBild: '{gruss} · {absender}',
  linkBeschreibung: { alle: 'Feliz año nuevo de parte de los Jankowski', andere: 'Feliz año nuevo de parte de {absender}' },
  anschreiben: {
    mehrere: {
      person: '¡Feliz año nuevo! Que tengas doce meses buenos, tiempo para lo que te gusta y siempre alguien con quien reírte.',
      mehrere: '¡Feliz año nuevo! Que tengáis doce meses buenos, tiempo para lo que os gusta y siempre alguien con quien reíros.',
    },
    einer: {
      person: '¡Feliz año nuevo! Que tengas doce meses buenos, tiempo para lo que te gusta y siempre alguien con quien reírte.',
      mehrere: '¡Feliz año nuevo! Que tengáis doce meses buenos, tiempo para lo que os gusta y siempre alguien con quien reíros.',
    },
  },
  worte: ['Suerte', 'Tiempo', 'Ganas', 'Chispa', 'Amigos', 'Ilusión', 'Bengalas', 'Curiosidad', 'Enero', 'Doce uvas'],
  sprueche: {
    'n-runde': 'Doce meses. Todo por estrenar.',
    'n-zaehlt': 'Todo lo que pide un buen año.',
    'n-nachhall': 'El viejo aún resuena. El nuevo ya arranca.',
    'n-schuetteln': 'Una sacudida y a empezar de nuevo.',
    'n-findet-sich': 'Todo irá encajando. Poco a poco.',
    'n-stufen': 'Uno a uno. Hasta doce.',
    'n-weiter': 'Un pasito más, por favor.',
    'n-montags': '* Válido desde ya. Incluso los lunes.',
    'n-zwischen': 'En algún lugar entre Navidad y Reyes.',
    'n-gold': 'Llueve oro. Y buenos deseos.',
    'n-knall': 'Un buen petardazo. Sin hacer ruido.',
    'n-countdown': 'Cinco, cuatro, tres, dos, ya.',
    'n-ausblick': 'Perspectivas: buenas.',
    'n-vorsaetze': '¿Buenos propósitos? Con buena gente basta.',
    'n-kalender': 'Una agenda vacía. Qué gusto.',
    'n-januar': 'Enero, sin prisa.',
    'n-wumms': 'Sin petardos. Con chispa.',
    'n-seite': 'Año nuevo, primera página. Buena letra.',
  },
};

export const neujahr: AnlassEintrag = {
  id: 'neujahr',
  name: 'Neujahr',
  schnee: true,
  begruesst: 'aussendungsjahr',
  // Der Textbaum ist wählbar, steht aber für Weihnachten und fehlt deshalb in neuen Karten.
  szenen: ['jahr', 'sterne', 'monate', 'kranz', 'finden'],
  // „Zwölf Monate“ trägt `n-runde`, der Kreis neuer Karten deshalb einen anderen Spruch.
  startSpruch: { kranz: 'n-januar' },
  fruehere: [{ szenen: ['jahr', 'sterne', 'kranz', 'worte', 'finden'] }],
  szenenOhneAngabe: ['kranz', 'echo', 'worte', 'kugel', 'finden'],
  eigene: ['jahr', 'jahr-fein', 'jahr-gegensatz', 'sterne', 'zwischen', 'monate', 'goldregen', 'funken', 'feuerwerk', 'countdown'],
  spruchIds: SPRUCH_IDS,
  // Eine Vorgabe steht nie in der Karte. Ein anderer Spruch bei `kranz` änderte also auch verschickte Karten, siehe `startSpruch`.
  standardSpruch: {
    kranz: 'n-runde', worte: 'n-zaehlt', echo: 'n-nachhall', kugel: 'n-schuetteln', finden: 'n-findet-sich', baum: 'n-stufen', fenster: 'n-ausblick',
    jahr: 'n-weiter', 'jahr-fein': 'n-weiter', 'jahr-gegensatz': 'n-weiter', sterne: 'n-montags',
    zwischen: 'n-zwischen', monate: 'n-runde', goldregen: 'n-gold', funken: 'n-knall', feuerwerk: 'n-wumms', countdown: 'n-countdown',
  },
  ki: { karte: 'Neujahrskarte', fest: 'jahreswechsel' },
  texte: { de, en, es },
};
