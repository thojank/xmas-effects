import Link from 'next/link';
import { redirect } from 'next/navigation';
import { basisAdresse } from '@/lib/adresse';
import { bildspeicher } from '@/lib/bildspeicher';
import { datenmodell, karteZuId, teileVon } from '@/lib/daten';
import { setzeZurueck, standAus, unterschiede } from '@/lib/erbe';
import { jahrDerKarte, standVon } from '@/lib/karte';
import { kiAktiv } from '@/lib/ki';
import { SPRACHEN, type Sprache } from '@/lib/sprache';
import { heuteInBerlin } from '@/lib/text';
import { istVerschickt, zustand, type Empfaenger } from '@/lib/typen';
import { istAngemeldet } from '@/lib/zugang';
import type { Neubezug } from './erbteil';
import Gestalten from './Gestalten';
import '../versand.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Karte gestalten' };

const FEHLT = { 'ohne-person': 'Person', 'ohne-aussendung': 'Aussendung' } as const;

/** Warum sich eine Karte des neuen Datenmodells nicht gestalten lässt. Leer heißt: Sie lässt sich gestalten. */
function hindernis({ id, bezug }: Empfaenger): string {
  if (!bezug?.hinweis) return '';
  if (bezug.hinweis === 'fest-unlesbar') return `Der feste Stand der Karte ${id} ist nicht lesbar. Bitte das Feld „Fest“ in Baserow prüfen.`;
  const text = `Der Karte ${id} fehlt die ${FEHLT[bezug.hinweis]}. So lässt sie sich nicht gestalten. Bitte die Verknüpfung in Baserow prüfen.`;
  return bezug.fest ? `${text} Ihr Link geht weiter.` : text;
}

/** Was die Gestaltung im neuen Datenmodell zusätzlich braucht. Von der Person ohne Notiz, die geht niemanden im Browser etwas an. */
async function neubezugZu(e: Empfaenger): Promise<Neubezug | undefined> {
  if (!e.bezug) return undefined;
  const { person, aussendung, karte } = await teileVon(e);
  // Beides hat `hindernis` schon ausgeschlossen, der Typ weiß es nicht.
  if (!person || !aussendung) return undefined;
  const ohneAbweichung = { ...karte, ...setzeZurueck(karte, 'alle'), fest: null };
  const geerbtIn = (sprache: Sprache) => {
    const stand = standAus(person, aussendung, { ...ohneAbweichung, sprache });
    if (!stand) throw new Error(`Die Karte ${karte.id} lässt sich nicht lesen.`);
    return stand;
  };
  const { name, typ, sprache, geburtstag, wohnort } = person;
  return {
    bezug: e.bezug,
    personPfad: `/versand/personen/${person.id}`,
    person: { name, typ, sprache, geburtstag, wohnort },
    eigeneSprache: karte.sprache !== '',
    geerbt: { de: geerbtIn('de'), en: geerbtIn('en'), es: geerbtIn('es') },
    // Eine eigene Sprache hat jemand für diese Karte gewählt, das ist kein Unterschied zum Übernehmen.
    unterschiede: karte.fest ? unterschiede(person, karte.fest).filter(({ id }) => id !== 'sprache' || !karte.sprache) : [],
  };
}

export default async function Seite({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!(await istAngemeldet())) redirect('/versand');
  const [{ id }, { sprache }] = await Promise.all([params, searchParams]);

  let e: Empfaenger | null;
  let neu: Neubezug | undefined;
  try {
    e = await karteZuId(Number(id));
    if (e && !hindernis(e)) neu = await neubezugZu(e);
  } catch (fehler) {
    return (
      <div className="versand">
        <h1>Karte gestalten</h1>
        <p className="meldung" role="alert">Baserow antwortet nicht wie erwartet: {fehler instanceof Error ? fehler.message : 'Unbekannter Fehler'}</p>
        <Link href="/versand">← Übersicht</Link>
      </div>
    );
  }
  if (e && hindernis(e)) {
    return (
      <div className="versand">
        <h1>Karte gestalten</h1>
        <p className="meldung" role="alert">{hindernis(e)}</p>
        <Link href="/versand">← Übersicht</Link>
      </div>
    );
  }
  // Karten lassen sich nur im neuen Datenmodell löschen. Dort sagt die Übersicht, warum man bei ihr gelandet ist.
  if (!e && datenmodell === 'neu') redirect('/versand?unbekannt');
  // Ohne Kürzel gäbe es weder Vorschau noch Link. Die Übersicht vergibt beim Laden eines.
  if (!e?.kuerzel) redirect('/versand');

  const heute = heuteInBerlin();
  const stand = standVon(e);
  // Eine in Baserow angelegte Karte weiß noch nicht, für welches Jahr sie gilt. Fest wird es mit dem Speichern. Im neuen
  // Datenmodell zählt das Jahr der Aussendung, nicht der nächste Geburtstag.
  const jahr = jahrDerKarte(stand, heute);
  stand.einstellung.fuerJahr = jahr && (stand.einstellung.fuerJahr ?? stand.jahr ?? jahr);

  // Aus der Übersicht, wenn die Karte eigene Texte hat. Gespeichert ist damit noch nichts.
  const wunsch = e.sprache === null ? undefined : SPRACHEN.find((s) => s.id === sprache)?.id;

  // Feld für Feld, damit die Notiz aus Baserow nicht im Browser landet.
  return (
    <Gestalten
      key={e.id}
      id={e.id}
      stand={stand}
      heute={heute}
      kiAktiv={kiAktiv}
      wunschsprache={wunsch && wunsch !== stand.sprache ? wunsch : null}
      // Nur ob es einen Vorrat gibt. Gelesen wird er erst, wenn jemand „Aus meinen Bildern“ aufklappt.
      bilder={bildspeicher() !== null}
      fuer={{
        art: 'karte', kuerzel: e.kuerzel, kurzlink: `${await basisAdresse()}/${e.kuerzel}`, zustand: zustand(e), verschickt: istVerschickt(e),
        link: e.link, telefon: e.telefon, sprachfeld: e.sprache !== null, geburtstagsfeld: e.geburtstag !== null, ...(neu && { neu }),
      }}
    />
  );
}
