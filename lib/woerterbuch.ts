// Alle Texte, die zum Empfänger gehen, je Sprache mit denselben Schlüsseln. Fehlt ein Schlüssel in einer Sprache,
// scheitert schon das Übersetzen des Codes, nicht erst die Karte im Browser.
//
// Englisch und Spanisch stammen wortgetreu aus `docs/texte-v2.md`, mit jedem Zeichen: ’ … ¡ ¿ « » und allen
// Akzenten. Hier wird nichts übersetzt und nichts geglättet. Ein neuer Text kommt zuerst in jene Datei.
// Platzhalter stehen in geschweiften Klammern und werden mit `fuelle` ersetzt.
//
// Läuft im Browser und auf dem Server, deshalb ohne Pakete.

import type { Ansprache, Sprache } from './sprache';

/** Ein Text, der davon abhängt, ob er an eine Person oder an mehrere geht. Beide Fassungen sind ausgeschrieben. */
type Je = Readonly<Record<Ansprache, string>>;

/** Die IDs der Sprüche. Gespeicherte Karten verweisen darauf, sie ändern sich nie. */
export const SPRUCH_IDS = [
  'schuetteln', 'lametta', 'alle-jahre', 'nachhall', 'zaehlt', 'tannenbaum', 'rundum', 'stillsteht', 'durchschuetteln',
  'laut-leise', 'nicht-stumm', 'januar', 'kein-anhang', 'plaetzchen', 'kerzen', 'zeit', 'pause', 'duerfen',
  'zwischen-den-jahren', 'ruhig', 'glanz', 'schrift', 'baum-welt', 'grossbuchstaben', 'naechstes-jahr',
] as const;

export type SpruchId = (typeof SPRUCH_IDS)[number];

export type Woerterbuch = {
  gruss: {
    /** Im Kreis, im Bild der Linkvorschau und als Titel der Seite. */
    ganz: string;
    /** Die beiden Wörter einzeln, für Textbaum und Zusammenfinden. */
    zeile1: string;
    zeile2: string;
    /** Zeile im Kreis, wenn eine Karte keine Stichworte hat. Platzhalter `{jahr}`. */
    jahr: string;
  };
  /** „Name der Familie: einzelne Namen“. Für Deutsch gilt stattdessen `NEXT_PUBLIC_ABSENDER`, wenn es gesetzt ist. */
  absender: string;
  titel: {
    /** Titel der Karte und kleine Zeile am Auftakt. Platzhalter `{name}`. */
    fuer: string;
    /** Titel einer Seite ohne Empfänger. */
    seite: string;
  };
  /** Name der allgemeinen Karte ohne Code. */
  allgemeinName: string;
  /** Beschreibung des Links im Messenger. */
  linkBeschreibung: string;
  anschreiben: Je;
  rueckfrage: Je;
  knopf: { weiter: string; nochmal: string; danke: string; senden: string; sendet: string };
  /** Fortschritt für Vorleser. Platzhalter `{n}` und `{m}`. */
  seite: string;
  hinweis: { schuetteln: string };
  dank: {
    ohneAntwort: Je;
    /** Platzhalter `{name}`. */
    angekommen: string;
  };
  rest: {
    /** Platzhalter `{rest}`. */
    viele: string;
    eins: string;
  };
  stoerung: { fehler: Je; zuOft: string };
  /** Die zehn Stichworte, wenn eine Karte keine eigenen hat, in fester Reihenfolge. */
  worte: readonly string[];
  /** `null` heißt: Diesen Spruch gibt es in dieser Sprache nicht. Er wird dann nicht angeboten. */
  sprueche: Readonly<Record<SpruchId, string | null>>;
  fehlt: { titel: string; text: string };
};

const de: Woerterbuch = {
  gruss: { ganz: 'Frohe Weihnachten', zeile1: 'Frohe', zeile2: 'Weihnachten', jahr: '{jahr} kann kommen' },
  absender: 'Die Jankowskis: Claudia, Thorsten, Arthur, Richard',
  titel: { fuer: 'Für {name}', seite: 'Frohe Weihnachten' },
  allgemeinName: 'dich',
  linkBeschreibung: 'Frohe Weihnachten von den Jankowskis',
  anschreiben: {
    person: 'Wir wünschen dir frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr.',
    mehrere: 'Wir wünschen euch frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr.',
  },
  rueckfrage: { person: 'Magst du uns etwas zurückschreiben?', mehrere: 'Mögt ihr uns etwas zurückschreiben?' },
  knopf: { weiter: 'Weiter', nochmal: 'Nochmal', danke: 'Danke', senden: 'Senden', sendet: 'Sendet …' },
  seite: 'Seite {n} von {m}',
  hinweis: { schuetteln: 'Schütteln oder mit dem Finger rühren' },
  dank: {
    ohneAntwort: { person: 'Danke zurück! Wir freuen uns.', mehrere: 'Danke zurück! Wir freuen uns.' },
    angekommen: 'Angekommen. Danke, {name}!',
  },
  rest: { viele: 'Noch {rest} Zeichen', eins: 'Noch 1 Zeichen' },
  stoerung: {
    fehler: {
      person: 'Das hat nicht geklappt. Bitte gleich noch einmal senden.',
      mehrere: 'Das hat nicht geklappt. Bitte gleich noch einmal senden.',
    },
    zuOft: 'Das waren viele Nachrichten. In einer Stunde geht es wieder.',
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
  fehlt: {
    titel: 'Nicht gefunden',
    text: 'Unter diesem Link liegt keine Karte. Vielleicht fehlt ein Zeichen, der ganze Link hilft meistens weiter.',
  },
};

// Britisches Englisch. „you“ gilt für eine Person und für mehrere, die Texte sind trotzdem je Ansprache ausgeschrieben.
const en: Woerterbuch = {
  gruss: { ganz: 'Merry Christmas', zeile1: 'Merry', zeile2: 'Christmas', jahr: 'Bring on {jahr}' },
  absender: 'The Jankowskis: Claudia, Thorsten, Arthur, Richard',
  titel: { fuer: 'For {name}', seite: 'Merry Christmas' },
  allgemeinName: 'you',
  linkBeschreibung: 'Merry Christmas from the Jankowskis',
  anschreiben: {
    person: 'Merry Christmas from all of us. Here’s to a few quiet days and a very happy New Year.',
    mehrere: 'Merry Christmas to all of you, from all of us. Here’s to a few quiet days and a very happy New Year.',
  },
  rueckfrage: { person: 'Fancy writing back?', mehrere: 'Fancy writing back?' },
  knopf: { weiter: 'Next', nochmal: 'Again', danke: 'Thanks', senden: 'Send', sendet: 'Sending…' },
  seite: 'Page {n} of {m}',
  hinweis: { schuetteln: 'Give it a shake, or stir with a finger' },
  dank: {
    ohneAntwort: { person: 'Thanks right back! That’s made our day.', mehrere: 'Thanks right back! That’s made our day.' },
    angekommen: 'Got it. Thank you, {name}!',
  },
  rest: { viele: '{rest} characters left', eins: '1 character left' },
  stoerung: {
    fehler: { person: 'That didn’t send. Please try again.', mehrere: 'That didn’t send. Please try again.' },
    zuOft: 'That’s quite a few messages. Try again in an hour.',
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
  fehlt: {
    titel: 'Not found',
    text: 'There’s no card at this link. A character may be missing – the full link usually does the trick.',
  },
};

// Spanisch in der Form Spaniens: „tú“ für eine Person, „vosotros“ für mehrere. Kein „usted“, kein „ustedes“.
const es: Woerterbuch = {
  gruss: { ganz: 'Feliz Navidad', zeile1: 'Feliz', zeile2: 'Navidad', jahr: 'Que venga {jahr}' },
  absender: 'Los Jankowski: Claudia, Thorsten, Arthur, Richard',
  titel: { fuer: 'Para {name}', seite: 'Feliz Navidad' },
  allgemeinName: 'ti',
  linkBeschreibung: 'Feliz Navidad de parte de los Jankowski',
  anschreiben: {
    person: 'Feliz Navidad de parte de todos. Que tengas unos días tranquilos y un año nuevo estupendo.',
    mehrere: 'Feliz Navidad de parte de todos. Que tengáis unos días tranquilos y un año nuevo estupendo.',
  },
  rueckfrage: { person: '¿Te apetece escribirnos algo?', mehrere: '¿Os apetece escribirnos algo?' },
  knopf: { weiter: 'Siguiente', nochmal: 'Otra vez', danke: 'Gracias', senden: 'Enviar', sendet: 'Enviando…' },
  seite: 'Página {n} de {m}',
  hinweis: { schuetteln: 'Agitar o remover con el dedo' },
  dank: {
    ohneAntwort: { person: '¡Gracias a ti! Nos hace mucha ilusión.', mehrere: '¡Gracias a vosotros! Nos hace mucha ilusión.' },
    angekommen: 'Recibido. ¡Gracias, {name}!',
  },
  rest: { viele: 'Quedan {rest} caracteres', eins: 'Queda 1 carácter' },
  stoerung: {
    fehler: { person: 'No se ha enviado. Inténtalo otra vez.', mehrere: 'No se ha enviado. Intentadlo otra vez.' },
    zuOft: 'Demasiados mensajes seguidos. En una hora se puede enviar otra vez.',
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
  fehlt: {
    titel: 'Tarjeta no encontrada',
    text: 'En este enlace no hay ninguna tarjeta. Puede que falte algún carácter: con el enlace completo suele funcionar.',
  },
};

export const WOERTERBUCH: Readonly<Record<Sprache, Woerterbuch>> = { de, en, es };

/** Setzt Werte in die Platzhalter eines Texts ein: `fuelle('Für {name}', { name: 'Mara' })`. */
export function fuelle(text: string, werte: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (ganz, schluessel: string) => (Object.hasOwn(werte, schluessel) ? String(werte[schluessel]) : ganz));
}
