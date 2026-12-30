// Texte und Vorgaben für Weihnachten. Deutsch hat Thorsten freigegeben, Englisch und Spanisch stammen wortgetreu aus
// `docs/texte-v2.md`, die Ich-Form aus `docs/texte-ich-form.md`. Hier wird nichts übersetzt und nichts geglättet, ein neuer Text kommt zuerst in jene Datei.

import type { AnlassEintrag, Anlasstexte } from '../anlass';

/** Die IDs der Sprüche. Gespeicherte Karten verweisen darauf, sie ändern sich nie. */
const SPRUCH_IDS = [
  'schuetteln', 'lametta', 'alle-jahre', 'nachhall', 'zaehlt', 'tannenbaum', 'rundum', 'stillsteht', 'durchschuetteln',
  'laut-leise', 'nicht-stumm', 'januar', 'kein-anhang', 'plaetzchen', 'kerzen', 'zeit', 'pause', 'duerfen',
  'zwischen-den-jahren', 'ruhig', 'glanz', 'schrift', 'baum-welt', 'grossbuchstaben', 'naechstes-jahr',
] as const;

type Texte = Anlasstexte<(typeof SPRUCH_IDS)[number]>;

const de: Texte = {
  gruss: { ganz: 'Frohe Weihnachten', zeile1: 'Frohe', zeile2: 'Weihnachten', jahr: '{jahr} kann kommen' },
  titel: 'Für {name}',
  linkBild: '{gruss} · {absender}',
  linkBeschreibung: { alle: 'Frohe Weihnachten von den Jankowskis', andere: 'Frohe Weihnachten von {absender}' },
  anschreiben: {
    mehrere: {
      person: 'Wir wünschen dir frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr.',
      mehrere: 'Wir wünschen euch frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr.',
    },
    einer: {
      person: 'Ich wünsche dir frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr.',
      mehrere: 'Ich wünsche euch frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr.',
    },
  },
  worte: ['Ruhe', 'Plätzchen', 'Lametta', 'Kerzen', 'Zeit', 'Schnee', 'Punsch', 'Freunde', 'Lichter', 'Pause'],
  // Von Thorsten freigegebene Sprüche, wortgetreu aus docs/briefing-p0.md, Abschnitt 14.
  sprueche: {
    schuetteln: 'Bitte nicht schütteln. Doch, schütteln.',
    lametta: 'Mehr Lametta. Mehr Zeit füreinander.',
    'alle-jahre': 'Alle Jahre wieder. Dieses Jahr besonders.',
    nachhall: 'Ein Gruß mit Nachhall.',
    zaehlt: 'Alles, was jetzt zählt.',
    tannenbaum: 'O Tannenbaum, und alle da.',
    rundum: 'Rundum gute Wünsche.',
    stillsteht: 'Schön, wenn mal alles stillsteht.',
    durchschuetteln: 'Kurz durchschütteln, dann wird es ruhig.',
    'laut-leise': 'Laut gedacht, leise gewünscht.',
    'nicht-stumm': 'Still. Nicht stumm.',
    januar: 'Frohes Fest und ein Januar, der warten kann.',
    'kein-anhang': 'Kein Anhang. Nur gute Wünsche.',
    plaetzchen: 'Das neue Jahr kann kommen. Erst mal Plätzchen.',
    kerzen: 'Kerzen an. Benachrichtigungen aus.',
    zeit: 'Zeit ist das schönste Geschenk.',
    pause: 'Einmal alles auf Pause.',
    duerfen: 'Weniger müssen. Mehr dürfen.',
    'zwischen-den-jahren': 'Zwischen den Jahren ist auch ein Ort.',
    ruhig: 'Es darf ruhig ruhig sein.',
    glanz: 'Glanz ja. Stress nein.',
    schrift: 'Die Schrift bewegt sich. Sonst heute nichts.',
    'baum-welt': 'Erst der Baum, dann die Welt.',
    grossbuchstaben: 'Von Herzen, in Großbuchstaben.',
    'naechstes-jahr': 'Bis nächstes Jahr. Wir freuen uns drauf.',
  },
};

// Britisches Englisch. „you“ gilt für eine Person und für mehrere, die Texte sind trotzdem je Ansprache ausgeschrieben.
const en: Texte = {
  gruss: { ganz: 'Merry Christmas', zeile1: 'Merry', zeile2: 'Christmas', jahr: 'Bring on {jahr}' },
  titel: 'For {name}',
  linkBild: '{gruss} · {absender}',
  linkBeschreibung: { alle: 'Merry Christmas from the Jankowskis', andere: 'Merry Christmas from {absender}' },
  anschreiben: {
    mehrere: {
      person: 'Merry Christmas from all of us. Here’s to a few quiet days and a very happy New Year.',
      mehrere: 'Merry Christmas to all of you, from all of us. Here’s to a few quiet days and a very happy New Year.',
    },
    einer: {
      person: 'Wishing you a merry Christmas, a few quiet days and a very happy New Year.',
      mehrere: 'Wishing you all a merry Christmas, a few quiet days and a very happy New Year.',
    },
  },
  worte: ['Calm', 'Mince pies', 'Tinsel', 'Candles', 'Time', 'Snow', 'Mulled wine', 'Friends', 'Fairy lights', 'Pause'],
  sprueche: {
    schuetteln: 'Please do not shake. Oh, go on then.',
    lametta: 'More tinsel. More time for each other.',
    'alle-jahre': 'Same time every year. Especially this year.',
    nachhall: 'A hello with an echo.',
    zaehlt: 'All that matters right now.',
    tannenbaum: 'O Christmas tree, and everyone’s here.',
    rundum: 'Good wishes all round.',
    stillsteht: 'Lovely when everything stands still for once.',
    durchschuetteln: 'A quick shake, then it all settles.',
    'laut-leise': 'Loud letters. Quiet wishes.',
    'nicht-stumm': 'Quiet. Not silent.',
    januar: 'Happy Christmas, and a January that can wait.',
    'kein-anhang': 'No attachments. Just good wishes.',
    plaetzchen: 'Bring on the new year. Mince pies first.',
    kerzen: 'Candles on. Notifications off.',
    zeit: 'Time is the best present.',
    pause: 'Everything on pause, just this once.',
    duerfen: 'Less must. More may.',
    'zwischen-den-jahren': 'Somewhere between Christmas and New Year.',
    ruhig: 'Quiet is quite all right.',
    glanz: 'Sparkle, yes. Stress, no.',
    schrift: 'Only the letters are moving today.',
    'baum-welt': 'First the tree, then the world.',
    grossbuchstaben: 'From the heart, in capitals.',
    'naechstes-jahr': 'See you next year. We can’t wait.',
  },
};

// Spanisch in der Form Spaniens: „tú“ für eine Person, „vosotros“ für mehrere. Kein „usted“, kein „ustedes“.
const es: Texte = {
  gruss: { ganz: 'Feliz Navidad', zeile1: 'Feliz', zeile2: 'Navidad', jahr: 'Que venga {jahr}' },
  titel: 'Para {name}',
  linkBild: '{gruss} · {absender}',
  linkBeschreibung: { alle: 'Feliz Navidad de parte de los Jankowski', andere: 'Feliz Navidad de parte de {absender}' },
  anschreiben: {
    mehrere: {
      person: 'Feliz Navidad de parte de todos. Que tengas unos días tranquilos y un año nuevo estupendo.',
      mehrere: 'Feliz Navidad de parte de todos. Que tengáis unos días tranquilos y un año nuevo estupendo.',
    },
    einer: {
      person: 'Feliz Navidad de mi parte. Que tengas unos días tranquilos y un año nuevo estupendo.',
      mehrere: 'Feliz Navidad de mi parte. Que tengáis unos días tranquilos y un año nuevo estupendo.',
    },
  },
  worte: ['Calma', 'Turrón', 'Espumillón', 'Velas', 'Tiempo', 'Nieve', 'Cava', 'Amigos', 'Luces', 'Sobremesa'],
  sprueche: {
    schuetteln: 'Por favor, no agitar. Bueno, venga, sí.',
    lametta: 'Más espumillón. Más tiempo juntos.',
    'alle-jahre': 'Como cada año. Este año, más.',
    nachhall: 'Un saludo con eco.',
    zaehlt: 'Todo lo que importa ahora.',
    tannenbaum: 'El árbol puesto y todos en casa.',
    rundum: 'Buenos deseos por los cuatro costados.',
    stillsteht: 'Qué gusto cuando todo se para un rato.',
    durchschuetteln: 'Una sacudida y luego, calma.',
    'laut-leise': 'Pensado en voz alta, deseado en voz baja.',
    'nicht-stumm': 'En calma. No en silencio.',
    januar: 'Felices fiestas. Y que enero espere.',
    'kein-anhang': 'Sin adjuntos. Solo buenos deseos.',
    plaetzchen: 'Que venga el año nuevo. Pero antes, turrón.',
    kerzen: 'Velas encendidas. Notificaciones apagadas.',
    zeit: 'El tiempo es el mejor regalo.',
    pause: 'Todo en pausa, por una vez.',
    duerfen: 'Menos «tengo que». Más «me apetece».',
    'zwischen-den-jahren': 'En algún lugar entre Navidad y Reyes.',
    ruhig: 'Hoy toca calma.',
    glanz: 'Brillo, sí. Estrés, no.',
    schrift: 'Hoy solo se mueven las letras.',
    'baum-welt': 'Primero el árbol, luego el mundo.',
    grossbuchstaben: 'De corazón, en mayúsculas.',
    'naechstes-jahr': 'Hasta el año que viene. Ya tenemos ganas.',
  },
};

export const weihnachten: AnlassEintrag = {
  id: 'weihnachten',
  name: 'Weihnachten',
  schnee: true,
  // Alle sechs Stile, abwählen lässt sich jeder. Die Folge endet bei „Frohe Weihnachten“, direkt vor dem Schluss.
  szenen: ['baum', 'kranz', 'echo', 'worte', 'kugel', 'finden'],
  spruchIds: SPRUCH_IDS,
  // Der Spruch, der am besten zum Effekt passt.
  nurMehrere: ['naechstes-jahr'],
  standardSpruch: { kranz: 'alle-jahre', worte: 'zaehlt', echo: 'nachhall', kugel: 'schuetteln', finden: 'tannenbaum', baum: 'lametta', fenster: 'zwischen-den-jahren' },
  ki: { karte: 'Weihnachtskarte', fest: 'alles' },
  texte: { de, en, es },
};
