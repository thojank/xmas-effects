import { schreiberVon, type AbsenderId } from './absender';
import { texteZu, type Anlass } from './anlass';
import { anspracheVon, type Sprache } from './sprache';
import { CODE_MUSTER, CODE_ZEICHEN, type Empfaenger, type Typ } from './typen';
import { WOERTERBUCH } from './woerterbuch';
import type { Tag } from './zahlform';

/** Sechs Zufallszeichen ohne Namen. Würfelt neu, solange der Code schon vergeben ist. */
export function neuerCode(vergeben: ReadonlySet<string>): string {
  for (;;) {
    const zufall = crypto.getRandomValues(new Uint32Array(6));
    const code = Array.from(zufall, (z) => CODE_ZEICHEN[z % CODE_ZEICHEN.length]).join('');
    if (!vergeben.has(code)) return code;
  }
}

/**
 * Entscheidet, ob eine Zeile einen neuen Kurzcode bekommt. `null` heißt: nichts ändern.
 *
 * Alte Kürzel stehen in Links, die schon verschickt sind. Sie werden deshalb nur ersetzt, wenn das
 * alte Kürzel sicher nach `KuerzelAlt` wandert. Ein gefülltes `KuerzelAlt` wird nie überschrieben.
 */
export function planeUmzug(
  e: Pick<Empfaenger, 'kuerzel' | 'kuerzelAlt'>,
  lage: { altFeldDa: boolean; erlaubt: boolean; vergeben: ReadonlySet<string> },
): { kuerzel: string; kuerzelAlt?: string } | null {
  if (!e.kuerzel) return { kuerzel: neuerCode(lage.vergeben) };
  if (CODE_MUSTER.test(e.kuerzel)) return null;
  if (!lage.altFeldDa || !lage.erlaubt || e.kuerzelAlt) return null;
  return { kuerzel: neuerCode(lage.vergeben), kuerzelAlt: e.kuerzel };
}

/** Zeitpunkt als „JJJJ-MM-TT HH:MM“, ohne Angabe jetzt. */
export function jetztInBerlin(zeit = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).format(zeit);
}

/** Der heutige Tag im Kalender, für alles rund um Geburtstage. */
export function heuteInBerlin(): Required<Tag> {
  const [jahr, monat, tag] = jetztInBerlin().slice(0, 10).split('-').map(Number);
  return { tag, monat, jahr };
}

/** Woran sich die Texte einer Karte neben Sprache und Ansprache unterscheiden. Jede Einstellung hat beides. */
type Herkunft = { anlass: Anlass; absender: AbsenderId };

/** Je Sprache, Absender und Ansprache ausgeschrieben, damit niemand „euch“ per Ersetzung in „dir“ verwandelt. */
export function standardAnschreiben({ anlass, absender }: Herkunft, typ: Typ, sprache: Sprache): string {
  return texteZu(anlass, sprache).anschreiben[schreiberVon(absender)][anspracheVon(typ)];
}

/** Frage nach dem Tipp auf „Danke“. Wie beim Anschreiben sind alle Fassungen ausgeschrieben. */
export function rueckfrage(absender: AbsenderId, typ: Typ, sprache: Sprache): string {
  return WOERTERBUCH[sprache].rueckfrage[schreiberVon(absender)][anspracheVon(typ)];
}

/** Dank auf der allgemeinen Karte, die keine Antwort annimmt. */
export function dankOhneAntwort(absender: AbsenderId, typ: Typ, sprache: Sprache): string {
  return WOERTERBUCH[sprache].dank.ohneAntwort[schreiberVon(absender)][anspracheVon(typ)];
}

/** Zerlegt einen Text in Sätze. Getrennt wird nach . ! ? … und folgendem Leerraum. */
export function saetze(text: string): string[] {
  // Kein Lookbehind: Ältere iPhones lesen das Muster nicht, und die ganze Karte bliebe leer.
  return text.trim().match(/\S[\s\S]*?(?:[.!?…](?=\s)|$)/g) ?? [];
}
