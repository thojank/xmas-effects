import 'server-only';
import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';
import { anlassZu } from '@/lib/anlass';
import { leseAntwort } from '@/lib/antwort';
import { datenmodell, ladeAlles, loeschfolgen, type Bestand, type Loeschfolgen } from '@/lib/daten';
import { alsEmpfaenger } from '@/lib/erbe';
import { fehltNoch, leseEinstellung } from '@/lib/karte';
import { miniaturbild, type Miniaturbild } from '@/lib/miniatur';
import type { Person, Versandkarte } from '@/lib/modell';
import { leseNamensfelder, unterscheide, vollerName, vornameFehlt, zweiteZeile, type Namensfelder } from '@/lib/personenname';
import { sprachName } from '@/lib/sprache';
import { zustand, type Zustand } from '@/lib/typen';
import { istAngemeldet } from '@/lib/zugang';
import { aussendungstitel } from '../aussendungen/angaben';
import { kartenzahl, type Angaben } from './angaben';

/** Steht vor jedem Laden. Rahmen und Seite rufen beide hier an: Beim Wechsel der Person läuft nur noch die Seite. */
export async function pruefeZugang(): Promise<void> {
  if (datenmodell !== 'neu') notFound();
  if (!(await istAngemeldet())) redirect('/versand');
}

/** Der ganze Bestand, einmal je Anfrage für Rahmen und Seite zusammen. */
export const ladeKartei = cache(async (): Promise<{ bestand: Bestand } | { fehler: string }> => {
  try {
    return { bestand: await ladeAlles() };
  } catch (fehler) {
    return { fehler: fehler instanceof Error ? fehler.message : 'Unbekannter Fehler' };
  }
});

/** Welche Namensfelder es in Baserow gibt. Ohne eine einzige Person ist das nicht zu erkennen, dann gelten beide als da. */
export const namensfelderVon = ({ fehlendeFelder }: Pick<Bestand, 'fehlendeFelder'>): Namensfelder =>
  leseNamensfelder(fehlendeFelder.map(({ tabelle, feld }) => `${tabelle}: ${feld}`));

/* ---------- Liste ---------- */

/** Eine Person in der Liste. Telefon und Notiz sind dabei, weil die Suche im Browser läuft. */
export type Listeneintrag = Pick<Person, 'id' | 'name' | 'telefon' | 'notiz'> & {
  archiviert: boolean;
  /** Der volle Name, leer, wenn er nichts Neues sagt. Die Suche braucht dann auch nur `name`. */
  voll: string;
  ohneVornamen: boolean;
  zeile: string;
};

const DEUTSCH = new Intl.Collator('de', { numeric: true });

export function alsListe(bestand: Bestand): Listeneintrag[] {
  const { personen, karten } = bestand;
  const felder = namensfelderVon(bestand);
  const anzahl = Map.groupBy(karten, ({ personId }) => personId);
  // Archivierte zählen mit: Die Suche nennt beide Gruppen, und zurückgeholt stünden sie nebeneinander.
  const merkmale = unterscheide(personen.map((person) => ({ name: person.name, person })));
  return personen.map((person, i) => {
    const { id, name, telefon, notiz, archiviert, sprache } = person;
    return {
      id, name, telefon, notiz, archiviert: Boolean(archiviert),
      voll: zweiteZeile(name, vollerName(person)),
      ohneVornamen: vornameFehlt(person, felder),
      zeile: [sprachName(sprache), kartenzahl(anzahl.get(id)?.length ?? 0), merkmale[i]].filter(Boolean).join(' · '),
    };
  }).sort((a, b) => DEUTSCH.compare(a.name, b.name) || a.id - b.id);
}

/* ---------- Blatt ---------- */

export type Blattkarte = {
  id: number;
  /** Titel der Aussendung, bei gleichen mit Nummer. */
  titel: string;
  stand: Zustand;
  kuerzel: string;
  /** Name auf der Karte. Bei einer festen kann er ein früherer sein. */
  name: string;
  bild: Miniaturbild;
  /** Text der Antwort, leer ohne. */
  antwort: string;
  /** Ob jemand den Link hat. */
  verschickt: boolean;
  /** Eine feste Karte folgt der Person nicht mehr. */
  fest: boolean;
  /** Sie wechselt ihre Sprache mit der Person, hat aber eigene Texte, die das nicht tun. */
  behaeltTexte: boolean;
  /** Offen und ohne Geburtstag nicht zu zeigen. */
  brauchtTag: boolean;
  /** Was ihr fehlt, als Satz. Leer heißt: nichts. */
  hinweis: string;
};

export type Blattdaten = {
  person: Angaben & { id: number };
  namensfelder: Namensfelder;
  /** „27.12.2026“, bei unlesbarem Zeitpunkt nur „ja“. Leer heißt aktiv. */
  archiviert: string;
  karten: Blattkarte[];
  folgen: Loeschfolgen;
};

function alsBlattkarte(person: Person, karte: Versandkarte, { aussendungen }: Bestand, titel: ReadonlyMap<number, string>): Blattkarte {
  const aussendung = aussendungen.find(({ id }) => id === karte.aussendungId) ?? null;
  const e = alsEmpfaenger(person, aussendung, karte);
  const einstellung = leseEinstellung(e.karte);
  // Beim Einfrieren kann etwas schiefgehen. Was die Karte dann noch von der Person nimmt, zählt hier als offen.
  const fest = e.bezug?.fest ?? false;
  const fehlt = fest ? '' : fehltNoch({ geburtstag: e.geburtstag ?? '', einstellung });
  return {
    id: karte.id,
    titel: (aussendung && titel.get(aussendung.id)) ?? 'Ohne Aussendung',
    stand: zustand(e),
    kuerzel: karte.kuerzel,
    name: e.name,
    bild: miniaturbild(e),
    antwort: leseAntwort(karte.antwort).text,
    verschickt: loeschfolgen([karte]).verschickt > 0,
    fest,
    behaeltTexte: !fest && !karte.sprache && (e.bezug?.eigeneTexte ?? 0) > 0,
    brauchtTag: !fest && aussendung !== null && anlassZu(aussendung.anlass).braucht === 'geburtstag',
    hinweis: e.bezug?.hinweis === 'fest-unlesbar' ? 'Ihr fester Stand ist nicht lesbar. Bitte das Feld „Fest“ in Baserow prüfen.'
      : !aussendung ? 'Ihr fehlt die Aussendung. Bitte die Verknüpfung in Baserow prüfen.'
        : fehlt && `Es fehlt noch ${fehlt}.`,
  };
}

/** Nimmt nur, was das Blatt braucht. `null` heißt: Diese Person gibt es nicht. */
export function alsBlatt(nummer: string, bestand: Bestand): Blattdaten | null {
  const person = bestand.personen.find(({ id }) => String(id) === nummer);
  if (!person) return null;
  const { archiviert, ...angaben } = person;
  const [, jahr, monat, tag] = /^(\d{4})-(\d\d)-(\d\d)/.exec(archiviert) ?? [];
  const eigene = bestand.karten.filter(({ personId }) => personId === person.id);
  const jahrVon = new Map(bestand.aussendungen.map((aussendung) => [aussendung.id, aussendung.jahr]));
  const titel = aussendungstitel(bestand.aussendungen);
  const rang = ({ aussendungId }: Versandkarte) => jahrVon.get(aussendungId ?? 0) ?? 0;
  return {
    person: angaben,
    namensfelder: namensfelderVon(bestand),
    archiviert: archiviert && (jahr ? `${tag}.${monat}.${jahr}` : 'ja'),
    // Die neueste Aussendung zuerst.
    karten: eigene.toSorted((a, b) => rang(b) - rang(a) || b.id - a.id).map((karte) => alsBlattkarte(person, karte, bestand, titel)),
    folgen: loeschfolgen(eigene),
  };
}
