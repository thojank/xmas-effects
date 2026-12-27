import Link from 'next/link';
import type { Unterschied } from '@/lib/erbe';
import type { Kartenstand } from '@/lib/karte';
import { ortszahlen } from '@/lib/ort';
import { ANREDEN, anspracheVon } from '@/lib/sprache';
import type { Neubezug } from './erbteil';
import type { Formular } from './formular';
import './bezug.css';

// Im neuen Datenmodell gehören Name, Ansprache, Telefon, Link, Geburtstag und Wohnort der Person. Hier stehen sie nur zum
// Lesen, geändert werden sie auf ihrer Seite.

/** Ohne Vorausladen, die Seite der Person fragt Baserow. */
const ZurPerson = ({ pfad, text }: { pfad: string; text: string }) => <Link href={pfad} prefetch={false}>{text}</Link>;

/** Steht im Reiter „Auftakt“ anstelle der Felder. */
export default function Personenangaben({ form, neu: { bezug, person, personPfad }, telefon, geburtstagNoetig }: {
  form: Pick<Formular, 'name' | 'typ' | 'geburtstag' | 'link'>;
  neu: Neubezug;
  telefon: string;
  /** Eine Geburtstagskarte. Dann zählt der Tag, der auf ihr steht. */
  geburtstagNoetig: boolean;
}) {
  const zeilen = [
    ['Name', form.name],
    ['Ansprache', `„${ANREDEN.de[anspracheVon(form.typ)]}“${form.typ ? '' : ' (nicht gewählt, gilt als Familie)'}`],
    ['Telefon', telefon],
    ['Link', form.link],
    ['Geburtstag', geburtstagNoetig ? form.geburtstag : person.geburtstag],
    ['Wohnort', person.wohnort?.name ?? ''],
  ];
  return (
    <section className="bezug-person" aria-labelledby="bezug-person-titel">
      <h3 id="bezug-person-titel">Zur Person</h3>
      <dl>
        {zeilen.map(([name, wert]) => <div key={name}><dt>{name}</dt><dd className={wert ? undefined : 'leer'}>{wert || 'nicht eingetragen'}</dd></div>)}
      </dl>
      <p className="unter">
        <ZurPerson pfad={personPfad} text="Angaben auf der Seite der Person ändern" />
        {bezug.fest
          ? ` ${geburtstagNoetig ? 'Name, Ansprache und Geburtstag' : 'Name und Ansprache'} stehen hier so, wie sie auf der verschickten Karte sind.`
          : ' Das wirkt auf alle offenen Karten der Person.'}
        {bezug.archiviert && ' Die Person ist archiviert.'}
      </p>
    </section>
  );
}

/** Unter dem Ort: was aus dem Wohnort auf der Karte wird. */
export function Wohnortzeile({ stand, neu: { person, personPfad } }: { stand: Kartenstand; neu: Neubezug }) {
  const weg = stand.einstellung.ort?.zumEmpfaenger ? ortszahlen(stand).find(({ id }) => id === 'entfernung')?.zeile : undefined;
  return (
    <p className="unter bezug-zeile">
      {person.wohnort ? <>Wohnort des Empfängers: <strong>{person.wohnort.name}</strong>. </> : 'Zum Empfänger ist kein Wohnort eingetragen. '}
      {weg && `Entfernung auf der Karte, wenn sie unter „Zahlen“ angehakt ist: „${weg}“. `}
      <ZurPerson pfad={personPfad} text={person.wohnort ? 'Wohnort ändern' : 'Wohnort eintragen'} />
    </p>
  );
}

/** Tag und Jahr einer Geburtstagskarte. Der Tag gehört der Person, das Jahr der Aussendung. */
export function Tageszeile({ geburtstag, jahr, neu: { bezug, personPfad } }: { geburtstag: string; jahr: number | null; neu: Neubezug }) {
  return (
    <p className="unter bezug-zeile">
      {geburtstag ? <>Geburtstag: <strong>{geburtstag}</strong>. </> : <strong>Es fehlt der Geburtstag. </strong>}
      {jahr !== null && <>Karte für das Jahr <strong>{jahr}</strong>, aus der Aussendung „{bezug.aussendung}“. </>}
      <ZurPerson pfad={personPfad} text={geburtstag ? 'Geburtstag ändern' : 'Geburtstag eintragen'} />
    </p>
  );
}

/** Nur bei festen Karten: worin die Person inzwischen abweicht, und der Weg, das auf die Karte zu holen. */
export function Personenabgleich({ unterschiede, uebernommen, wartet, uebernimm }: {
  unterschiede: readonly Unterschied[];
  /** Die Angaben stehen schon im Formular, aber noch nicht auf der Karte. */
  uebernommen: boolean;
  wartet: boolean;
  uebernimm: () => void;
}) {
  return (
    <section className="bezug-abgleich" aria-labelledby="bezug-abgleich-titel">
      <h3 id="bezug-abgleich-titel" tabIndex={-1}>Die Person hat inzwischen andere Angaben</h3>
      <table>
        <thead><tr><th scope="col">Angabe</th><th scope="col">Auf der Karte</th><th scope="col">Bei der Person</th></tr></thead>
        <tbody>
          {unterschiede.map(({ id, name, karte, person }) => (
            <tr key={id}><th scope="row">{name}</th><td>{karte || 'keine'}</td><td>{person || 'keine'}</td></tr>
          ))}
        </tbody>
      </table>
      {uebernommen
        ? <p className="unter offen">Die Angaben der Person stehen im Formular. Auf die verschickte Karte kommen sie erst mit „Speichern“.</p>
        : <button type="button" className="taste" aria-disabled={wartet} onClick={uebernimm}>Angaben der Person übernehmen</button>}
    </section>
  );
}
