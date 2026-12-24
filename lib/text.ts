import { CODE_MUSTER, CODE_ZEICHEN, type Empfaenger, type Typ } from './typen';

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

/** Beide Fassungen sind ausgeschrieben, damit niemand „euch“ per Ersetzung in „dir“ verwandelt. */
export function standardAnschreiben(typ: Typ): string {
  return typ === 'person'
    ? 'Wir wünschen dir frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr.'
    : 'Wir wünschen euch frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr.';
}

/** Frage nach dem Tipp auf „Danke“. Wie beim Anschreiben sind beide Fassungen ausgeschrieben. */
export function rueckfrage(typ: Typ): string {
  return typ === 'person' ? 'Magst du uns etwas zurückschreiben?' : 'Mögt ihr uns etwas zurückschreiben?';
}

export const ABSENDER = process.env.NEXT_PUBLIC_ABSENDER?.trim() || 'Die Jankowskis: Claudia, Thorsten, Arthur, Richard';

/** Beschreibung des Links im Messenger, unter dem Titel „Für {Name}“. */
export const LINKTEXT = 'Frohe Weihnachten von den Jankowskis';

export type Absender = { gross: string; klein: string };

/** Trennt am ersten Doppelpunkt: „Die Jankowskis“ steht groß, die einzelnen Namen stehen klein. */
export function absenderTeile(text: string = ABSENDER): Absender {
  const stelle = text.indexOf(':');
  if (stelle < 0) return { gross: text.trim(), klein: '' };
  return { gross: text.slice(0, stelle).trim(), klein: text.slice(stelle + 1).trim() };
}

/** Zerlegt einen Text in Sätze. Getrennt wird nach . ! ? … und folgendem Leerraum. */
export function saetze(text: string): string[] {
  // Kein Lookbehind: Ältere iPhones lesen das Muster nicht, und die ganze Karte bliebe leer.
  return text.trim().match(/\S[\s\S]*?(?:[.!?…](?=\s)|$)/g) ?? [];
}
