import Link from 'next/link';
import { basisAdresse } from '@/lib/adresse';
import { bildspeicher } from '@/lib/bildspeicher';
import { baserowAktiv, datenmodell, feldHinweis, feldTyp, geburtstagsfeldDa, istZeigbar, ladeUebersicht, modellHinweis, sprachfeldDa, umzugGesperrt, vergibCodes, type Uebersicht } from '@/lib/daten';
import { miniaturbild } from '@/lib/miniatur';
import { leseNamensfelder, unterscheide, vollerName } from '@/lib/personenname';
import { heuteInBerlin } from '@/lib/text';
import { istAngemeldet, zugangEingerichtet } from '@/lib/zugang';
import Anmeldung from './Anmeldung';
import Navigation from './Navigation';
import VersandListe from './VersandListe';
import { istGeburtstagskarte, type Zusatz } from './zeilen';
import './versand.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Versand' };

const LISTE = new Intl.ListFormat('de', { type: 'conjunction' });

/** Was in Baserow zu reparieren ist. Genannt werden nur Nummern, danach lässt sich dort suchen. */
function hinweiseZu({ liste, fehlendeFelder, mehrfachVerknuepft }: Uebersicht): string[] {
  const nummern = (ids: readonly number[]) => LISTE.format(ids.map(String));
  // Fehlt die ganze Spalte, ist keine Karte lesbar. Das sagt schon die Meldung über fehlende Felder.
  const unlesbar = fehlendeFelder.includes('Karten: Fest') ? [] : liste.filter(({ bezug }) => bezug?.hinweis === 'fest-unlesbar').map(({ id }) => id);
  return [
    unlesbar.length === 1 && `Der feste Stand der Karte ${unlesbar[0]} ist nicht lesbar. Bitte in der Baserow-Tabelle „Karten“ das Feld „Fest“ dieser Zeile prüfen. Bis dahin zeigt ihr Link einen Fehler.`,
    unlesbar.length > 1 && `Der feste Stand der Karten ${nummern(unlesbar)} ist nicht lesbar. Bitte in der Baserow-Tabelle „Karten“ das Feld „Fest“ dieser Zeilen prüfen. Bis dahin zeigen ihre Links einen Fehler.`,
    mehrfachVerknuepft.length === 1 && `Die Karte ${mehrfachVerknuepft[0]} hängt an mehr als einer Person oder Aussendung. Es gilt die erste. Bitte in der Baserow-Tabelle „Karten“ nur eine stehen lassen.`,
    mehrfachVerknuepft.length > 1 && `Die Karten ${nummern(mehrfachVerknuepft)} hängen an mehr als einer Person oder Aussendung. Es gilt jeweils die erste. Bitte in der Baserow-Tabelle „Karten“ nur eine stehen lassen.`,
  ].filter((text) => text !== false);
}

/**
 * Voller Name und Merkmal je Person mit Karte. Verglichen werden die Namen auf den Karten, denn die stehen untereinander. Eine
 * Karte ohne Namen zeigt ihre Nummer und ist damit nicht zu verwechseln.
 */
function namenZu({ liste, personen }: Uebersicht): Zusatz['personen'] {
  const jeNummer = new Map(personen.map((person) => [person.id, person]));
  const eintraege = liste.flatMap(({ name, bezug }) => {
    const person = jeNummer.get(bezug?.personId ?? 0);
    return person ? [{ name, person }] : [];
  });
  const benannt = eintraege.filter(({ name }) => name);
  const merkmale = new Map(unterscheide(benannt).map((merkmal, i) => [benannt[i].person.id, merkmal]));
  return Object.fromEntries(eintraege
    .map(({ person }) => [person.id, { voll: vollerName(person), merkmal: merkmale.get(person.id) ?? '' }] as const)
    .filter(([, { voll, merkmal }]) => voll || merkmal));
}

/** Der Browser bekommt nur, was die Liste zeigt: keine Grundgestaltung und von Personen nur Namen und Geburtstage zu ihren Karten. */
function zusatzZu(tabelle: Uebersicht): Zusatz {
  const { liste, fehlendeFelder, personen, aussendungen } = tabelle;
  const mitTag = new Set(liste.filter(istGeburtstagskarte).map(({ bezug }) => bezug?.personId));
  return {
    namensfelder: leseNamensfelder(fehlendeFelder),
    aussendungen: aussendungen.filter(({ id, titel }) => titel || liste.some(({ bezug }) => bezug?.aussendungId === id))
      .map(({ id, titel, anlass }) => ({ id, titel: titel || `Aussendung ${id}`, anlass })),
    geburtstage: Object.fromEntries(personen.filter(({ id }) => mitTag.has(id)).map(({ id, geburtstag }) => [id, geburtstag])),
    personen: namenZu(tabelle),
  };
}

export default async function Seite() {
  if (!(await istAngemeldet())) {
    return (
      <div className="versand">
        <h1>Versand</h1>
        {zugangEingerichtet ? <Anmeldung /> : <p className="meldung">VERSAND_CODE ist nicht gesetzt. Bitte in den Umgebungsvariablen anlegen.</p>}
      </div>
    );
  }

  let tabelle: Uebersicht = { liste: [], fehlendeFelder: [], vergeben: new Set(), personen: [], aussendungen: [], mehrfachVerknuepft: [] };
  let fehler = '';
  try {
    tabelle = await ladeUebersicht();
    fehler = await vergibCodes(tabelle);
  } catch (f) {
    fehler = f instanceof Error ? f.message : 'Unbekannter Fehler';
  }
  const { liste, fehlendeFelder } = tabelle;
  const gesperrt = umzugGesperrt(tabelle);
  const speicher = Boolean(bildspeicher());
  const istNeu = datenmodell === 'neu';
  const herkunft = istNeu ? (baserowAktiv
    ? 'Personen, Aussendungen und Karten kommen aus Baserow. Was sich dort ändert, erscheint hier nach dem Neuladen.'
    : 'Baserow ist nicht eingerichtet. Du siehst Beispieldaten, Änderungen gelten bis zum Neustart.') : baserowAktiv
    ? 'Empfänger kommen aus Baserow. Neue Zeilen dort erscheinen hier nach dem Neuladen.'
    : 'Baserow ist nicht eingerichtet. Du siehst Beispieldaten, Änderungen werden nicht gespeichert.';

  // Zwei Fassungen als Ganzes statt Schaltern im Kopf: So bleibt die Seite im alten Modell Zeichen für Zeichen, wie sie war.
  const kopf = istNeu ? (
    <>
      <header className="bau-kopf">
        <h1>Versand</h1>
        <Navigation hier="uebersicht" bilder={speicher} />
      </header>
      <div className="kopf">
        <p>{herkunft}</p>
        <p><Link href="/versand/muster">Musterbogen: alle Effekte, Schriften und Farben ansehen</Link></p>
        {/* Ohne Vorausladen, wie unten. */}
        <p><Link href="/versand/labor" prefetch={false}>Typo-Labor: Schriftexperimente mit Reglern</Link></p>
        <p className="bau-modell">Datenmodell: neu, mit Personen, Aussendungen und Karten</p>
      </div>
    </>
  ) : (
    <header className="kopf">
      <h1>Versand</h1>
      <p>{herkunft}</p>
      <p><Link href="/versand/muster">Musterbogen: alle Effekte, Schriften und Farben ansehen</Link></p>
      {/* Ohne Vorausladen: Die Übersicht soll vom Labor nichts mitladen, auch nicht im Hintergrund. */}
      <p><Link href="/versand/labor" prefetch={false}>Typo-Labor: Schriftexperimente mit Reglern</Link></p>
      {/* Ohne Vorausladen: Jeder Blick in den Vorrat kostet einen Zugriff auf den Speicher, und die sind im Monat gezählt. */}
      {speicher && <p><Link href="/versand/bilder" prefetch={false}>Bilder: eigene Fotos hochladen und ordnen</Link></p>}
    </header>
  );

  return (
    <div className="versand uebersicht">
      {modellHinweis ? <>{kopf}<p className="meldung" role="alert">{modellHinweis}</p></> : kopf}
      {fehler && <p className="meldung" role="alert">Baserow antwortet nicht wie erwartet: {fehler}</p>}
      {fehlendeFelder.length > 0 && (
        <div className="meldung">
          {istNeu ? 'In den Baserow-Tabellen fehlen Felder. Vorn steht die Tabelle, dahinter das Feld, das dort anzulegen ist:' : 'In der Baserow-Tabelle fehlen Felder. Bitte genau so anlegen:'}
          <ul>
            {fehlendeFelder.map((feld) => <li key={feld}><strong>{feld}</strong> ({feldTyp(feld)}){feldHinweis(feld) && ` ${feldHinweis(feld)}`}</li>)}
          </ul>
        </div>
      )}
      {gesperrt && (
        <p className="meldung">
          {gesperrt.anzahl === 1 ? 'Ein altes Kürzel bleibt' : `${gesperrt.anzahl} alte Kürzel bleiben`} vorerst bestehen.{' '}
          {gesperrt.grund === 'feld'
            ? 'Grund: Das Feld KuerzelAlt fehlt. Ohne dieses Feld gingen schon verschickte Links verloren.'
            : 'Grund: Das hier ist nicht die veröffentlichte Fassung. Neue Kurzlinks entstehen erst dort. Bitte auch Links nur dort kopieren.'}
        </p>
      )}
      {istNeu && hinweiseZu(tabelle).map((text) => <p key={text} className="meldung">{text}</p>)}
      <VersandListe
        empfaenger={liste}
        basis={await basisAdresse()}
        sprachfeld={sprachfeldDa(tabelle)}
        geburtstagsfeld={geburtstagsfeldDa(tabelle)}
        heute={heuteInBerlin()}
        miniaturen={Object.fromEntries(liste.map((e) => {
          const bild = miniaturbild(e);
          // Zu einer Karte, die sich nicht zeigen lässt, gibt es kein Bild. Die Anfrage danach endete nur mit 404.
          return [e.id, istZeigbar(e) ? bild : { ...bild, adresse: '' }];
        }))}
        neu={istNeu ? zusatzZu(tabelle) : undefined}
      />
    </div>
  );
}
