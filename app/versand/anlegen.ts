'use server';

import { revalidatePath } from 'next/cache';
import { anlassZu } from '@/lib/anlass';
import { datenmodell, ladeAlles, legeKartenAn, legePersonAn, type Bestand } from '@/lib/daten';
import { GEBURTSTAG_LAENGE, ordneGeburtstag } from '@/lib/geburtstag';
import { LAENGEN } from '@/lib/karte';
import { namensform, unterscheide, vollerName, zweiteZeile } from '@/lib/personenname';
import { STANDARD_SPRACHE, leseSprache } from '@/lib/sprache';
import { heuteInBerlin } from '@/lib/text';
import { istAngemeldet } from '@/lib/zugang';
import { aussendungstitel } from './aussendungen/angaben';
import { angabenfehler, kartenzahl, type Angabenfehler } from './personen/angaben';
import { namensfelderVon } from './personen/laden';

/** Eine vorhandene Person mit demselben Namen und das, woran man sie erkennt. `voll` ist leer, wenn der volle Name nichts Neues sagt. */
export type Namensvetter = { id: number; name: string; voll: string; angaben: readonly string[] };

type Feld = Angabenfehler['feld'] | 'aussendung';

export type Anlageergebnis =
  /** Es ist nichts angelegt, außer der Text sagt etwas anderes. `feld` ist das Feld, um das es geht. */
  | { art: 'fehler'; fehler: string; feld: Feld }
  /** Es ist nichts angelegt. Weiter geht es, wenn alle diese Nummern in `genannt` stehen. */
  | { art: 'gleich'; name: string; gleiche: readonly Namensvetter[] }
  /** `karte` ist `keine`, wenn keine gewünscht war. Bei `gescheitert` ist nur die Person da. `grund` sagt, was fehlt. */
  | { art: 'angelegt'; personId: number; name: string; karte: 'da' | 'keine' | 'gescheitert' | 'unklar'; grund: string };

const fehlschlag = (fehler: string, feld: Feld = ''): Anlageergebnis => ({ art: 'fehler', fehler, feld });

function findeGleiche(name: string, { personen, karten }: Bestand): Namensvetter[] {
  const gleiche = personen.filter((person) => namensform(person.name) === namensform(name));
  // Unterscheiden sich zwei davon nicht am vollen Namen, steht hier dasselbe Merkmal wie in der Liste, notfalls die Nummer.
  const merkmale = unterscheide(gleiche.map((person) => ({ name: person.name, person })));
  return gleiche.map((person, i) => ({
    id: person.id,
    name: person.name,
    voll: zweiteZeile(person.name, vollerName(person)),
    angaben: [
      person.archiviert && 'archiviert', ...(merkmale[i] ? [merkmale[i]] : [person.geburtstag, person.wohnort?.name ?? '', person.telefon]),
      kartenzahl(karten.filter(({ personId }) => personId === person.id).length),
    ].filter(Boolean),
  }));
}

/**
 * Legt eine Person an und auf Wunsch gleich ihre Karte. Felder: `typ`, `vorname`, `nachname`, `name`, `sprache`, `telefon`,
 * `link`, `geburtstag` und `aussendung`, eine Nummer oder leer für „Noch keine Karte“. `genannt` sind die Personen gleichen
 * Namens, nach denen schon gefragt wurde.
 *
 * Genannt wird der erste Fehler in der Reihenfolge des Formulars. Ob der Vorname Pflicht ist, hängt daran, ob es sein Feld in
 * Baserow gibt. Deshalb wird zuerst gelesen und dann geprüft.
 *
 * Alles, woran die Karte scheitern kann, wird vor der Person geprüft. Danach bleibt nur ein Ausfall von Baserow.
 */
export async function legeNeuePersonAn(daten: FormData, genannt: readonly number[]): Promise<Anlageergebnis> {
  if (!(await istAngemeldet())) return fehlschlag('Nicht angemeldet.');
  if (datenmodell !== 'neu') return fehlschlag('Personen gibt es nur im neuen Datenmodell.');
  const typ = daten.get('typ');
  if (typ !== 'person' && typ !== 'familie') return fehlschlag('Bitte bei „Ansprache“ Person oder Familie wählen.', 'typ');
  const ganz = (schluessel: string) => String(daten.get(schluessel) ?? '').trim().replace(/\s+/g, ' ');
  const feld = (schluessel: string, laenge: number) => ganz(schluessel).slice(0, laenge).trim();
  // Nicht gekürzt: Ein Name, dem das Ende fehlt, fiele niemandem auf.
  const name = ganz('name');
  const geburtstag = ordneGeburtstag(feld('geburtstag', GEBURTSTAG_LAENGE));
  const sprache = leseSprache(daten.get('sprache'));
  const telefon = feld('telefon', LAENGEN.telefon);
  const link = feld('link', LAENGEN.link);
  const ziel = feld('aussendung', 20);

  try {
    const bestand = await ladeAlles();
    const felder = namensfelderVon(bestand);
    const vorname = typ === 'person' && felder.vorname ? ganz('vorname') : '';
    const nachname = typ === 'person' && felder.nachname ? ganz('nachname') : '';
    if (typ === 'person' && felder.vorname && !vorname) return fehlschlag('Bitte einen Vornamen eintragen.', 'vorname');
    const falsch = angabenfehler({ vorname, nachname, name, geburtstag }, heuteInBerlin());
    if (falsch) return fehlschlag(falsch.fehler, falsch.feld);

    const aussendung = ziel ? bestand.aussendungen.find(({ id }) => String(id) === ziel) : undefined;
    if (ziel && !aussendung) return fehlschlag('Diese Aussendung gibt es nicht mehr. Bitte eine andere wählen oder die Seite neu laden.', 'aussendung');
    const titel = aussendung && aussendungstitel(bestand.aussendungen).get(aussendung.id);
    if (aussendung && !geburtstag && anlassZu(aussendung.anlass).braucht === 'geburtstag') {
      return fehlschlag(`Ohne Geburtstag gibt es keine Karte in „${titel}“, denn sie zeigt das Datum. Trag ihn ein oder wähle „Noch keine Karte“.`, 'geburtstag');
    }
    if (aussendung && !aussendung.jahr) return fehlschlag(`Der Aussendung „${titel}“ fehlt das Jahr. Bitte erst dort eintragen.`, 'aussendung');

    const gleiche = findeGleiche(name, bestand);
    // Auch wer zwischen Frage und Antwort dazukam, gehört genannt. Das fängt zugleich den zweiten Versuch nach einem Ausfall ab.
    const schonGenannt = new Set(Array.isArray(genannt) ? genannt : []);
    if (gleiche.some(({ id }) => !schonGenannt.has(id))) return { art: 'gleich', name, gleiche };

    const personId = await legePersonAn({
      name,
      typ,
      // Leeres bleibt weg. So klappt das Anlegen auch, solange in Baserow ein Feld fehlt, das hier niemand ausgefüllt hat.
      ...(vorname && { vorname }),
      ...(nachname && { nachname }),
      ...(sprache !== STANDARD_SPRACHE && { sprache }),
      ...(telefon && { telefon }),
      ...(link && { link }),
      ...(geburtstag && { geburtstag }),
    });
    // Wirft nie. Ab hier ist die Person da, und das muss jede Antwort sagen.
    const { angelegt, fehler } = aussendung ? await legeKartenAn(aussendung.id, [personId], []) : { angelegt: 0, fehler: '' };
    revalidatePath('/versand', 'layout');
    return { art: 'angelegt', personId, name, karte: !aussendung ? 'keine' : angelegt === null ? 'unklar' : angelegt ? 'da' : 'gescheitert', grund: fehler };
  } catch (fehler) {
    // Fehlt nur ein Feld, ist die Person trotzdem entstanden. Die Liste soll sie zeigen.
    revalidatePath('/versand', 'layout');
    return fehlschlag(`Anlegen fehlgeschlagen: ${fehler instanceof Error ? fehler.message : 'unbekannter Fehler'}`);
  }
}
