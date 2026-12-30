// Texte und Vorgaben für den Urlaubsgruß, wortgetreu aus `docs/texte-urlaub.md`. Hier wird nichts übersetzt und nichts
// geglättet, ein neuer Text kommt zuerst in jene Datei. Stoff ist der Ort, siehe `lib/ort.ts`.

import type { AnlassEintrag, Anlasstexte } from '../anlass';
import { ortsname, ortszahlen, ortszeile } from '../ort';

/** Die IDs der Sprüche. Gespeicherte Karten verweisen darauf, sie ändern sich nie. */
const SPRUCH_IDS = [
  'u-rundherum', 'u-zaehlt', 'u-von-weit', 'u-schneekugel', 'u-angekommen', 'u-hoch-hinaus',
  'u-postkarte', 'u-himmel', 'u-langsam', 'u-fernweh', 'u-bald', 'u-wetter',
  'u-horizont', 'u-rauschen',
] as const;

type Texte = Anlasstexte<(typeof SPRUCH_IDS)[number]>;

/** Einen festen Gruß gibt es nicht: An seiner Stelle steht der gewählte Gruß des Orts oder der Ortsname. */
const KEIN_GRUSS = { ganz: '', zeile1: '', zeile2: '', jahr: '' };

const de: Texte = {
  gruss: KEIN_GRUSS,
  titel: '{ort}',
  linkBild: '{ort} · {absender}',
  linkBeschreibung: { alle: 'Eine Postkarte von den Jankowskis', andere: 'Eine Postkarte von {absender}' },
  anschreiben: {
    mehrere: {
      person: 'Wir sind unterwegs und haben an dich gedacht. Hier kommt ein Stück Urlaub für dich.',
      mehrere: 'Wir sind unterwegs und haben an euch gedacht. Hier kommt ein Stück Urlaub für euch.',
    },
    einer: {
      person: 'Ich bin unterwegs und habe an dich gedacht. Hier kommt ein Stück Urlaub für dich.',
      mehrere: 'Ich bin unterwegs und habe an euch gedacht. Hier kommt ein Stück Urlaub für euch.',
    },
  },
  worte: ['Pause', 'Weite', 'Fernweh', 'Sonne', 'Luft', 'Zeit', 'Ausblick', 'Eis', 'Umwege', 'Postkarte'],
  sprueche: {
    'u-rundherum': 'Einmal rundherum. Dann weiter.',
    'u-zaehlt': 'Alles, was hier zählt.',
    'u-von-weit': 'Ein Gruß, der von weit her kommt.',
    'u-schneekugel': 'Einmal schütteln, bitte. Wie eine Schneekugel, nur ohne Schnee.',
    'u-angekommen': 'Erst durcheinander. Dann angekommen.',
    'u-hoch-hinaus': 'Hoch hinaus.',
    'u-postkarte': 'Eine Postkarte, die sich bewegt.',
    'u-himmel': 'Viel Himmel. Wenig Plan.',
    'u-langsam': 'Hier geht alles etwas langsamer. Gut so.',
    'u-fernweh': 'Fernweh, frisch gestillt.',
    'u-bald': 'Bald wieder da. Noch nicht.',
    'u-wetter': 'Wetter: egal. Laune: bestens.',
    'u-horizont': 'Hier ist es schön. Morgen auch.',
    'u-rauschen': 'Rauschen an. Rest aus.',
  },
};

const en: Texte = {
  gruss: KEIN_GRUSS,
  titel: '{ort}',
  linkBild: '{ort} · {absender}',
  linkBeschreibung: { alle: 'A postcard from the Jankowskis', andere: 'A postcard from {absender}' },
  anschreiben: {
    mehrere: {
      person: 'We’re away and thinking of you. Here’s a little bit of holiday, just for you.',
      mehrere: 'We’re away and thinking of you all. Here’s a little bit of holiday to share.',
    },
    einer: {
      person: 'I’m away and thinking of you. Here’s a little bit of holiday, just for you.',
      mehrere: 'I’m away and thinking of you all. Here’s a little bit of holiday to share.',
    },
  },
  worte: ['Time off', 'Open sky', 'Wanderlust', 'Sunshine', 'Fresh air', 'Time', 'The view', 'Ice cream', 'Detours', 'Postcards'],
  sprueche: {
    'u-rundherum': 'Once round, then onwards.',
    'u-zaehlt': 'All that matters here.',
    'u-von-weit': 'A hello from a long way off.',
    'u-schneekugel': 'Give it a shake. Like a snow globe, minus the snow.',
    'u-angekommen': 'A bit scattered at first. Then: arrived.',
    'u-hoch-hinaus': 'Onwards and upwards.',
    'u-postkarte': 'A postcard that moves.',
    'u-himmel': 'Lots of sky. Not much of a plan.',
    'u-langsam': 'Everything’s a little slower here. Good.',
    'u-fernweh': 'Itchy feet, scratched.',
    'u-bald': 'Back soon. Not yet, though.',
    'u-wetter': 'Weather: who cares. Mood: excellent.',
    'u-horizont': 'Lovely here. Tomorrow too.',
    'u-rauschen': 'Waves on. Everything else off.',
  },
};

const es: Texte = {
  gruss: KEIN_GRUSS,
  titel: '{ort}',
  linkBild: '{ort} · {absender}',
  linkBeschreibung: { alle: 'Una postal de los Jankowski', andere: 'Una postal de {absender}' },
  anschreiben: {
    mehrere: {
      person: 'Estamos de viaje y nos hemos acordado de ti. Aquí va un trocito de vacaciones para ti.',
      mehrere: 'Estamos de viaje y nos hemos acordado de vosotros. Aquí va un trocito de vacaciones para vosotros.',
    },
    einer: {
      person: 'Estoy de viaje y me he acordado de ti. Aquí va un trocito de vacaciones para ti.',
      mehrere: 'Estoy de viaje y me he acordado de vosotros. Aquí va un trocito de vacaciones para vosotros.',
    },
  },
  worte: ['Descanso', 'Horizonte', 'Ganas de viajar', 'Sol', 'Aire', 'Tiempo', 'Vistas', 'Helado', 'Rodeos', 'Postales'],
  sprueche: {
    'u-rundherum': 'Una vuelta entera. Y a seguir.',
    'u-zaehlt': 'Todo lo que importa aquí.',
    'u-von-weit': 'Un saludo que viene de lejos.',
    'u-schneekugel': 'Agítala. Como una bola de nieve, pero sin nieve.',
    'u-angekommen': 'Primero, todo revuelto. Luego, en su sitio.',
    'u-hoch-hinaus': 'Cada vez más alto.',
    'u-postkarte': 'Una postal que se mueve.',
    'u-himmel': 'Mucho cielo. Poco plan.',
    'u-langsam': 'Aquí todo va más despacio. Mejor así.',
    'u-fernweh': 'Las ganas de viajar, por fin saciadas.',
    'u-bald': 'De vuelta pronto. Todavía no.',
    'u-wetter': 'El tiempo, da igual. El ánimo, inmejorable.',
    'u-horizont': 'Aquí se está bien. Mañana también.',
    'u-rauschen': 'Olas, sí. Todo lo demás, apagado.',
  },
};

export const urlaub: AnlassEintrag = {
  id: 'urlaub',
  name: 'Urlaub',
  schnee: false,
  // Der Textbaum ist wählbar, aber eine Tanne gehört nicht in jeden Urlaub.
  szenen: ['horizont', 'kranz', 'echo', 'worte', 'kugel', 'finden'],
  szenenOhneAngabe: ['kranz', 'echo', 'worte', 'kugel', 'finden'],
  eigene: ['horizont', 'brandung'],
  spruchIds: SPRUCH_IDS,
  standardSpruch: {
    kranz: 'u-rundherum', worte: 'u-zaehlt', echo: 'u-von-weit', kugel: 'u-schneekugel', finden: 'u-angekommen', baum: 'u-hoch-hinaus', fenster: 'u-postkarte',
    horizont: 'u-horizont', brandung: 'u-rauschen',
  },
  braucht: 'ort',
  fotoZuerst: true,
  ki: { karte: 'Urlaubskarte' },
  stoff: {
    auftakt: ({ einstellung: { ort } }) => (ort ? ortsname(ort) : ''),
    unterzeile: ({ sprache, einstellung: { ort } }) => (ort ? ortszeile(ort, sprache) : ''),
    // Vor dem ersten Speichern fehlt der Ort. Dann steht der Name da, damit die Vorschau nicht leer bleibt.
    gruss: ({ name, einstellung: { ort } }) => (ort ? ortsname(ort) : name),
    zahlen: ortszahlen,
  },
  texte: { de, en, es },
};
