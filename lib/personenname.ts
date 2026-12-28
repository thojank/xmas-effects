// Vor- und Nachname einer Person: der volle Name, die Vorschläge für den Namen auf der Karte, und woran sich Personen
// gleichen Namens unterscheiden. Nur für die Versandseite. Auf die Karte kommt davon nichts.
//
// Läuft im Browser und auf dem Server, deshalb ohne Next.js und ohne `server-only`. Kein Grund nennt den Inhalt eines Felds.

import { LAENGEN } from './karte';
import type { Person } from './modell';

/** Die Länge des Namens selbst steht in `LAENGEN`, denn nur er gehört zur Karte. */
export const NAMENSLAENGEN = { vorname: 40, nachname: 60 } as const;

/** Wahr heißt: Das Feld gibt es in Baserow. */
export type Namensfelder = Readonly<{ vorname: boolean; nachname: boolean }>;

export type Namensteile = Pick<Person, 'typ' | 'vorname' | 'nachname'>;

/**
 * `text` ist der Name, den der Vorschlag einsetzt, nie gekürzt. `grund` leer heißt: wählbar. Ist der Vorschlag gesperrt, kann
 * `text` leer oder unvollständig sein.
 */
export type Namensvorschlag = { id: 'vorname' | 'beide'; text: string; grund: string };

const sauber = (text: string) => text.replace(/\s+/g, ' ').trim();

const verbinde = (...teile: string[]) => teile.map(sauber).filter(Boolean).join(' ');

/** Zum Vergleichen und Suchen: Groß- und Kleinschreibung und doppelte Leerzeichen zählen nicht als Unterschied. */
export const namensform = (text: string): string => sauber(text.normalize('NFC').toLocaleLowerCase('de'));

/** Nimmt Einträge wie `Personen: Vorname`, so wie `ladeUebersicht()` sie liefert. */
export function leseNamensfelder(fehlende: readonly string[]): Namensfelder {
  return { vorname: !fehlende.includes('Personen: Vorname'), nachname: !fehlende.includes('Personen: Nachname') };
}

/** Leer bei jeder anderen Ansprache als „Person“, auch wenn dort noch Namen gespeichert sind. */
export function vollerName({ typ, vorname, nachname }: Namensteile): string {
  return typ === 'person' ? verbinde(vorname, nachname) : '';
}

/** Was klein unter dem Namen steht. Leer heißt: Der volle Name sagt nichts Neues. */
export function zweiteZeile(name: string, voll: string): string {
  return namensform(voll) === namensform(name) ? '' : voll;
}

export function vornameFehlt({ typ, vorname }: Namensteile, felder: Namensfelder): boolean {
  return typ === 'person' && felder.vorname && !sauber(vorname);
}

/* ---------- Vorschläge ---------- */

/** Warum ein Vorschlag gesperrt ist. Leer heißt: Er ist wählbar. */
function sperrgrund(text: string, fehlt: string): string {
  if (fehlt) return fehlt;
  return text.length > LAENGEN.name ? `Zu lang: ${text.length} Zeichen, auf der Karte sind höchstens ${LAENGEN.name} erlaubt.` : '';
}

/**
 * Die Vorschläge für den Namen auf der Karte. Sie stehen auch gesperrt da, damit beim Tippen nichts springt. Fehlt in
 * Baserow ein Feld, das ein Vorschlag braucht, gibt es ihn nicht.
 */
export function namensvorschlaege({ vorname, nachname }: Pick<Person, 'vorname' | 'nachname'>, felder: Namensfelder): readonly Namensvorschlag[] {
  if (!felder.vorname) return [];
  const [vorn, hinten, beide] = [sauber(vorname), sauber(nachname), verbinde(vorname, nachname)];
  const ohneVornamen = vorn ? '' : 'Dafür fehlt der Vorname.';
  const vorschlag: Namensvorschlag = { id: 'vorname', text: vorn, grund: sperrgrund(vorn, ohneVornamen) };
  if (!felder.nachname) return [vorschlag];
  const unvollstaendig = hinten ? ohneVornamen : vorn ? 'Dafür fehlt der Nachname.' : 'Dafür fehlen Vor- und Nachname.';
  return [vorschlag, { id: 'beide', text: beide, grund: sperrgrund(beide, unvollstaendig) }];
}

/* ---------- Gleiche Namen ---------- */

const merkmale = ({ geburtstag, wohnort, telefon }: Person) => [geburtstag, wohnort?.name, telefon].filter(Boolean).join(' · ');

/**
 * Woran sich Personen gleichen Namens unterscheiden, je Eintrag in gleicher Reihenfolge. Leer heißt: nicht nötig, der Name
 * ist einmalig oder der volle Name genügt. Reichen Geburtstag, Wohnort und Telefon nicht, hilft die Nummer.
 *
 * `name` ist der Name, der groß dasteht. In der Übersicht ist das der auf der Karte, und eine Person kann mehrere Einträge
 * mit verschiedenen Namen haben. Braucht einer davon ein Merkmal, bekommen es alle.
 */
export function unterscheide(eintraege: readonly { name: string; person: Person }[]): string[] {
  const jeName = Map.groupBy(eintraege, ({ name }) => namensform(name));
  const vetternVon = new Map<number, Map<number, Person>>();
  const unklar = new Set<number>();
  for (const [form, gruppe] of jeName) {
    const personen = new Map(gruppe.map(({ person }) => [person.id, person]));
    if (personen.size < 2) continue;
    const jeVollerName = Map.groupBy(personen.values(), (person) => namensform(vollerName(person)));
    for (const [id, person] of personen) {
      const vettern = vetternVon.get(id) ?? new Map<number, Person>();
      for (const vetter of personen.values()) if (vetter.id !== id) vettern.set(vetter.id, vetter);
      vetternVon.set(id, vettern);
      const voll = namensform(vollerName(person));
      if (!voll || voll === form || (jeVollerName.get(voll)?.length ?? 0) > 1) unklar.add(id);
    }
  }
  return eintraege.map(({ person }) => {
    if (!unklar.has(person.id)) return '';
    const eigene = merkmale(person);
    const einmalig = eigene !== '' && ![...(vetternVon.get(person.id)?.values() ?? [])].some((vetter) => merkmale(vetter) === eigene);
    return einmalig ? eigene : [eigene, `Nr. ${person.id}`].filter(Boolean).join(' · ');
  });
}
