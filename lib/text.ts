import { texteZu, type Anlass } from './anlass';
import { STANDARD_SPRACHE, anspracheVon, type Sprache } from './sprache';
import { CODE_MUSTER, CODE_ZEICHEN, type Empfaenger, type Typ } from './typen';
import { WOERTERBUCH } from './woerterbuch';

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

export function jetztInBerlin(): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).format(new Date());
}

/** Je Sprache und Ansprache ausgeschrieben, damit niemand „euch“ per Ersetzung in „dir“ verwandelt. */
export function standardAnschreiben(anlass: Anlass, typ: Typ, sprache: Sprache): string {
  return texteZu(anlass, sprache).anschreiben[anspracheVon(typ)];
}

/** Frage nach dem Tipp auf „Danke“. Wie beim Anschreiben sind alle Fassungen ausgeschrieben. */
export function rueckfrage(typ: Typ, sprache: Sprache): string {
  return WOERTERBUCH[sprache].rueckfrage[anspracheVon(typ)];
}

/** Die deutsche Namenszeile. `NEXT_PUBLIC_ABSENDER` bleibt die Vorgabe für Deutsch, wie vor den Sprachen. */
export const ABSENDER = process.env.NEXT_PUBLIC_ABSENDER?.trim() || WOERTERBUCH[STANDARD_SPRACHE].absender;

/** Namenszeile einer Karte. Englisch und Spanisch kommen immer aus dem Wörterbuch: Die Variable kennt nur eine Sprache. */
export function absenderIn(sprache: Sprache): string {
  return sprache === STANDARD_SPRACHE ? ABSENDER : WOERTERBUCH[sprache].absender;
}

export type Absender = { gross: string; klein: string };

/** Trennt am ersten Doppelpunkt: „Die Jankowskis“ steht groß, die einzelnen Namen stehen klein. */
export function absenderTeile(text: string): Absender {
  const stelle = text.indexOf(':');
  if (stelle < 0) return { gross: text.trim(), klein: '' };
  return { gross: text.slice(0, stelle).trim(), klein: text.slice(stelle + 1).trim() };
}

/** Zerlegt einen Text in Sätze. Getrennt wird nach . ! ? … und folgendem Leerraum. */
export function saetze(text: string): string[] {
  // Kein Lookbehind: Ältere iPhones lesen das Muster nicht, und die ganze Karte bliebe leer.
  return text.trim().match(/\S[\s\S]*?(?:[.!?…](?=\s)|$)/g) ?? [];
}
