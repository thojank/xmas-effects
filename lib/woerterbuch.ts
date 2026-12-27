// Alle Texte, die zum Empfänger gehen und für jeden Anlass gleich sind, je Sprache mit denselben Schlüsseln. Was am
// Anlass hängt, also Gruß, Sprüche, Stichworte, Anschreiben und Linkvorschau, steht in `lib/anlass.ts`.
// Fehlt ein Schlüssel in einer Sprache, scheitert schon das Übersetzen des Codes, nicht erst die Karte im Browser.
//
// Englisch und Spanisch stammen wortgetreu aus `docs/texte-v2.md`, die Ich-Form aus `docs/texte-ich-form.md`, mit jedem Zeichen: ’ … ¡ ¿ « » und allen
// Akzenten. Hier wird nichts übersetzt und nichts geglättet. Ein neuer Text kommt zuerst in jene Datei.
// Platzhalter stehen in geschweiften Klammern und werden mit `fuelle` ersetzt.
//
// Läuft im Browser und auf dem Server, deshalb ohne Pakete.

import type { Schreiber } from './absender';
import type { Ansprache, Sprache } from './sprache';

/** Ein Text, der davon abhängt, ob er an eine Person oder an mehrere geht. Beide Fassungen sind ausgeschrieben. */
export type Je = Readonly<Record<Ansprache, string>>;

/** Ein Text, der außerdem davon abhängt, ob ihn eine Person schreibt oder mehrere. */
export type JeAbsender = Readonly<Record<Schreiber, Je>>;

export type Woerterbuch = {
  /** „Name der Familie: einzelne Namen“. Für Deutsch gilt stattdessen `NEXT_PUBLIC_ABSENDER`, wenn es gesetzt ist. */
  absender: string;
  /** Zwischen zwei Namen in der Absenderzeile. */
  und: string;
  titel: {
    /** Kleine Zeile am Auftakt. Platzhalter `{name}`. */
    fuer: string;
  };
  /** Name auf Karten ohne Empfänger: der allgemeinen, immer an eine Person, und der weitergeleiteten. */
  allgemeinName: Je;
  rueckfrage: JeAbsender;
  knopf: { weiter: string; nochmal: string; danke: string; senden: string; sendet: string; weiterleiten: string; kopiert: string };
  /** Fenster des Browsers mit dem Link, wenn sich nichts teilen und nichts kopieren lässt. */
  linkfenster: string;
  /** Fortschritt für Vorleser. Platzhalter `{n}` und `{m}`. */
  seite: string;
  hinweis: { schuetteln: string };
  dank: {
    ohneAntwort: JeAbsender;
    /** Platzhalter `{name}`. */
    angekommen: string;
  };
  rest: {
    /** Platzhalter `{rest}`. */
    viele: string;
    eins: string;
  };
  stoerung: { fehler: Je; zuOft: string };
  fehlt: { titel: string; text: string };
};

const de: Woerterbuch = {
  absender: 'Die Jankowskis: Claudia, Thorsten, Arthur, Richard',
  und: 'und',
  titel: { fuer: 'Für {name}' },
  allgemeinName: { person: 'dich', mehrere: 'euch' },
  rueckfrage: {
    mehrere: { person: 'Magst du uns etwas zurückschreiben?', mehrere: 'Mögt ihr uns etwas zurückschreiben?' },
    einer: { person: 'Magst du mir etwas zurückschreiben?', mehrere: 'Mögt ihr mir etwas zurückschreiben?' },
  },
  knopf: { weiter: 'Weiter', nochmal: 'Nochmal', danke: 'Danke', senden: 'Senden', sendet: 'Sendet …', weiterleiten: 'Weiterleiten', kopiert: 'Link kopiert' },
  linkfenster: 'Link zum Weiterleiten',
  seite: 'Seite {n} von {m}',
  hinweis: { schuetteln: 'Schütteln oder mit dem Finger rühren' },
  dank: {
    ohneAntwort: {
      mehrere: { person: 'Danke zurück! Wir freuen uns.', mehrere: 'Danke zurück! Wir freuen uns.' },
      einer: { person: 'Danke zurück! Ich freue mich.', mehrere: 'Danke zurück! Ich freue mich.' },
    },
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
  fehlt: {
    titel: 'Nicht gefunden',
    text: 'Unter diesem Link liegt keine Karte. Vielleicht fehlt ein Zeichen, der ganze Link hilft meistens weiter.',
  },
};

// Britisches Englisch. „you“ gilt für eine Person und für mehrere, die Texte sind trotzdem je Ansprache ausgeschrieben.
const en: Woerterbuch = {
  absender: 'The Jankowskis: Claudia, Thorsten, Arthur, Richard',
  und: 'and',
  titel: { fuer: 'For {name}' },
  allgemeinName: { person: 'you', mehrere: 'you' },
  rueckfrage: {
    mehrere: { person: 'Fancy writing back?', mehrere: 'Fancy writing back?' },
    einer: { person: 'Fancy writing back?', mehrere: 'Fancy writing back?' },
  },
  knopf: { weiter: 'Next', nochmal: 'Again', danke: 'Thanks', senden: 'Send', sendet: 'Sending…', weiterleiten: 'Pass it on', kopiert: 'Link copied' },
  linkfenster: 'Link to pass on',
  seite: 'Page {n} of {m}',
  hinweis: { schuetteln: 'Give it a shake, or stir with a finger' },
  dank: {
    ohneAntwort: {
      mehrere: { person: 'Thanks right back! That’s made our day.', mehrere: 'Thanks right back! That’s made our day.' },
      einer: { person: 'Thanks right back! That’s made my day.', mehrere: 'Thanks right back! That’s made my day.' },
    },
    angekommen: 'Got it. Thank you, {name}!',
  },
  rest: { viele: '{rest} characters left', eins: '1 character left' },
  stoerung: {
    fehler: { person: 'That didn’t send. Please try again.', mehrere: 'That didn’t send. Please try again.' },
    zuOft: 'That’s quite a few messages. Try again in an hour.',
  },
  fehlt: {
    titel: 'Not found',
    text: 'There’s no card at this link. A character may be missing – the full link usually does the trick.',
  },
};

// Spanisch in der Form Spaniens: „tú“ für eine Person, „vosotros“ für mehrere. Kein „usted“, kein „ustedes“.
const es: Woerterbuch = {
  absender: 'Los Jankowski: Claudia, Thorsten, Arthur, Richard',
  und: 'y',
  titel: { fuer: 'Para {name}' },
  allgemeinName: { person: 'ti', mehrere: 'vosotros' },
  rueckfrage: {
    mehrere: { person: '¿Te apetece escribirnos algo?', mehrere: '¿Os apetece escribirnos algo?' },
    einer: { person: '¿Te apetece escribirme algo?', mehrere: '¿Os apetece escribirme algo?' },
  },
  knopf: { weiter: 'Siguiente', nochmal: 'Otra vez', danke: 'Gracias', senden: 'Enviar', sendet: 'Enviando…', weiterleiten: 'Compartir', kopiert: 'Enlace copiado' },
  linkfenster: 'Enlace para compartir',
  seite: 'Página {n} de {m}',
  hinweis: { schuetteln: 'Agitar o remover con el dedo' },
  dank: {
    ohneAntwort: {
      mehrere: { person: '¡Gracias a ti! Nos hace mucha ilusión.', mehrere: '¡Gracias a vosotros! Nos hace mucha ilusión.' },
      einer: { person: '¡Gracias a ti! Me hace mucha ilusión.', mehrere: '¡Gracias a vosotros! Me hace mucha ilusión.' },
    },
    angekommen: 'Recibido. ¡Gracias, {name}!',
  },
  rest: { viele: 'Quedan {rest} caracteres', eins: 'Queda 1 carácter' },
  stoerung: {
    fehler: { person: 'No se ha enviado. Inténtalo otra vez.', mehrere: 'No se ha enviado. Intentadlo otra vez.' },
    zuOft: 'Demasiados mensajes seguidos. En una hora se puede enviar otra vez.',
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
