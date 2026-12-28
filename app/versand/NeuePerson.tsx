'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { FormEvent, RefObject } from 'react';
import Link from 'next/link';
import { anlassZu } from '@/lib/anlass';
import { LAENGEN } from '@/lib/karte';
import type { Aussendung } from '@/lib/modell';
import type { Namensfelder } from '@/lib/personenname';
import { SPRACHEN } from '@/lib/sprache';
import { heuteInBerlin } from '@/lib/text';
import { legeNeuePersonAn, type Anlageergebnis, type Namensvetter } from './anlegen';
import { aussendungstitel } from './aussendungen/angaben';
import Geburtstagsfeld from './Geburtstagsfeld';
import Namenseingabe, { stehtAmNamen, type Namensangaben } from './Namenseingabe';
import Rueckfrage, { Dialograhmen } from './Rueckfrage';
import Rueckmeldung from './Rueckmeldung';

/** Mehr braucht der Browser nicht. Die Grundgestaltungen bleiben auf dem Server. */
export type Aussendungswahl = Pick<Aussendung, 'id' | 'titel' | 'anlass'>;

const SCHLUESSEL = 'versand-aussendung';

/** Die zuletzt gewählte Aussendung als Text für das Auswahlfeld, leer heißt „Noch keine Karte“. */
function letzteAussendung(aussendungen: readonly Aussendungswahl[]): string {
  try {
    const gemerkt = localStorage.getItem(SCHLUESSEL);
    return aussendungen.some(({ id }) => String(id) === gemerkt) ? gemerkt ?? '' : '';
  } catch {
    return '';
  }
}

function merkeAussendung(id: string) {
  try {
    localStorage.setItem(SCHLUESSEL, id);
  } catch {
    // Gesperrter Speicher. Die Wahl gilt dann nur, solange das Formular offen ist.
  }
}

type Fehler = Extract<Anlageergebnis, { art: 'fehler' }>;

const NICHT_ERREICHBAR: Fehler = {
  art: 'fehler', feld: '',
  fehler: 'Der Server ist nicht erreichbar. Vielleicht ist die Person trotzdem angelegt. Beim nächsten Versuch fragt die App dann nach.',
};

type Gleiche = { daten: FormData; name: string; personen: readonly Namensvetter[] };
/** `unklar`: Auch das Nachsehen ist gescheitert, die Karte kann trotzdem da sein. */
type NurPerson = { name: string; aussendung: Pick<Aussendungswahl, 'id' | 'titel'>; grund: string; unklar: boolean };

/**
 * Der Knopf „+ Neue Person/Familie“ mit Formular, Rückfrage bei gleichem Namen und Meldung. Die Angaben dazu prüft der
 * Server, auch die, ob es den Namen schon gibt.
 */
export default function NeuePerson({ aussendungen, namensfelder, onAngelegt }: {
  /** In der Reihenfolge der Auswahl. */
  aussendungen: readonly Aussendungswahl[];
  namensfelder: Namensfelder;
  /** Die Person ist da, auch wenn ihre Karte scheiterte. `text` ist die Meldung, die hier schon steht. */
  onAngelegt: (personId: number, text: string) => void;
}) {
  const [offen, setOffen] = useState(false);
  const [fehler, setFehler] = useState<Fehler | null>(null);
  const [gleiche, setGleiche] = useState<Gleiche | null>(null);
  const [nurPerson, setNurPerson] = useState<NurPerson | null>(null);
  const [meldung, setMeldung] = useState({ nr: 0, text: '' });
  const [laeuft, starte] = useTransition();
  const ansprache = useRef<HTMLSelectElement>(null);

  const sende = (daten: FormData, genannt: readonly number[]) => {
    if (laeuft) return;
    setFehler(null);
    starte(async () => {
      const ergebnis = await legeNeuePersonAn(daten, genannt).catch(() => NICHT_ERREICHBAR);
      if (ergebnis.art === 'fehler') {
        setFehler(ergebnis);
        return;
      }
      if (ergebnis.art === 'gleich') {
        setGleiche({ daten, name: ergebnis.name, personen: ergebnis.gleiche });
        return;
      }
      const { personId, name, karte, grund } = ergebnis;
      setOffen(false);
      const aussendung = aussendungen.find(({ id }) => String(id) === daten.get('aussendung'));
      const text = karte === 'da' ? `${name} ist angelegt, der Kurzlink ist vergeben.${grund && ` ${grund}`}`
        : karte === 'keine' ? `${name} ist angelegt, noch ohne Karte.`
          : karte === 'unklar' ? `${name} ist angelegt. Ob die Karte da ist, ist unbekannt.`
            : `${name} ist angelegt, die Karte nicht.`;
      if ((karte === 'gescheitert' || karte === 'unklar') && aussendung) setNurPerson({ name, aussendung: { id: aussendung.id, titel: aussendungstitel(aussendungen).get(aussendung.id) ?? aussendung.titel }, grund, unklar: karte === 'unklar' });
      else setMeldung(({ nr }) => ({ nr: nr + 1, text }));
      onAngelegt(personId, text);
    });
  };

  return (
    <>
      <button type="button" className="taste haupt" onClick={() => { setFehler(null); setMeldung(({ nr }) => ({ nr, text: '' })); setOffen(true); }}>+ Neue Person/Familie</button>
      {offen && (
        // Der Fokus steht fest: Ist das Formular höher als der Schirm, wählte Chrome sonst die Fläche, die rollt.
        <Dialograhmen titel="Neue Person/Familie" zuerst={ansprache} gesperrt={laeuft} onZu={() => setOffen(false)}>
          <Formular
            ansprache={ansprache} aussendungen={aussendungen} namensfelder={namensfelder} fehler={fehler} laeuft={laeuft}
            onAendern={() => setFehler(null)} onSenden={(daten) => sende(daten, [])} onZu={() => setOffen(false)}
          />
        </Dialograhmen>
      )}
      {/* Neben dem Formular, nicht darin. Es bleibt offen und behält alles Getippte, falls jemand hier abbricht. */}
      {gleiche && (
        <Rueckfrage
          titel={gleiche.personen.length === 1 ? `„${gleiche.name}“ gibt es schon` : `„${gleiche.name}“ gibt es schon ${gleiche.personen.length} Mal`}
          knoepfe={[{ text: 'Trotzdem anlegen', art: 'haupt', tu: () => sende(gleiche.daten, gleiche.personen.map(({ id }) => id)) }]}
          onZu={() => setGleiche(null)}
        >
          <ul>
            {gleiche.personen.map(({ id, name, voll, angaben }) => <li key={id}><strong>{name}</strong>{voll && ` (${voll})`}, {angaben.join(', ')}</li>)}
          </ul>
          <p>Gleiche Namen sind erlaubt. Soll jemand von oben nur eine weitere Karte bekommen, brich hier ab und wähle die Person unter „Aussendungen“ als Empfänger aus.</p>
        </Rueckfrage>
      )}
      {nurPerson && (
        <Rueckfrage titel={nurPerson.unklar ? `${nurPerson.name} ist angelegt, die Karte vielleicht nicht` : `${nurPerson.name} ist angelegt, die Karte nicht`} knoepfe={[]} abbrechen="Schließen" onZu={() => setNurPerson(null)}>
          <p>{nurPerson.unklar ? `Ob in „${nurPerson.aussendung.titel}“ eine Karte entstanden ist, ist unbekannt.` : `In „${nurPerson.aussendung.titel}“ ist keine Karte entstanden.`} {nurPerson.grund}</p>
          <p>Leg {nurPerson.name} nicht noch einmal an. {nurPerson.unklar ? 'Sieh in der Auswahl der Empfänger nach und hol die Karte dort bei Bedarf nach.' : 'Die Karte lässt sich in der Auswahl der Empfänger nachholen.'}</p>
          <p><Link className="taste" href={`/versand/aussendungen/${nurPerson.aussendung.id}`} prefetch={false} onClick={() => setNurPerson(null)}>Empfänger auswählen</Link></p>
        </Rueckfrage>
      )}
      {/* Oben: Unten steht oft gerade die neue Zeile mit ihren Knöpfen. */}
      {meldung.text && <Rueckmeldung key={meldung.nr} text={meldung.text} oben onZu={() => setMeldung(({ nr }) => ({ nr, text: '' }))} />}
    </>
  );
}

function Formular({ ansprache, aussendungen, namensfelder, fehler, laeuft, onAendern, onSenden, onZu }: {
  ansprache: RefObject<HTMLSelectElement | null>;
  aussendungen: readonly Aussendungswahl[];
  namensfelder: Namensfelder;
  fehler: Fehler | null;
  laeuft: boolean;
  /** Ansprache oder Namen haben sich geändert, ein Fehler dazu gilt nicht mehr. */
  onAendern: () => void;
  onSenden: (daten: FormData) => void;
  onZu: () => void;
}) {
  // Beides kennt nur der Browser. Das Formular entsteht erst nach einem Klick, der Server zeichnet es nie.
  const [aussendung, setAussendung] = useState(() => letzteAussendung(aussendungen));
  const [heute] = useState(heuteInBerlin);
  const [geburtstag, setGeburtstag] = useState('');
  const [namen, setNamen] = useState<Namensangaben>({ typ: 'person', vorname: '', nachname: '', name: '' });
  /** Jemand hat den Namen auf der Karte getippt, geleert oder aus einem Vorschlag genommen. Ab dann füllt er sich nicht mehr. */
  const [eigenerName, setEigenerName] = useState(false);
  const formular = useRef<HTMLFormElement>(null);
  const id = useId();

  const gewaehlt = aussendungen.find((a) => String(a.id) === aussendung);
  const brauchtTag = gewaehlt !== undefined && anlassZu(gewaehlt.anlass).braucht === 'geburtstag';
  const titel = aussendungstitel(aussendungen);

  useEffect(() => {
    const feld = fehler?.feld && formular.current?.elements.namedItem(fehler.feld);
    if (feld instanceof HTMLElement) feld.focus();
  }, [fehler]);

  const aendereNamen = (teil: Partial<Namensangaben>) => {
    onAendern();
    if (teil.name !== undefined) setEigenerName(true);
    setNamen({ ...namen, ...teil, ...(teil.vorname !== undefined && !eigenerName && { name: teil.vorname.trim() }) });
  };

  // Nicht über `action`: React leert das Formular danach immer, auch nach einem Fehler.
  const sende = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (!laeuft) onSenden(new FormData(ev.currentTarget));
  };

  return (
    // Ohne die Prüfung des Browsers: Seine Blase sagt nur „Fülle dieses Feld aus“ und nicht, warum.
    <form ref={formular} onSubmit={sende} noValidate>
      <div className="formular">
        <label className="breit">Ansprache
          <select
            ref={ansprache} className="feld" name="typ" value={namen.typ} aria-invalid={fehler?.feld === 'typ'} aria-describedby={fehler?.feld === 'typ' ? `${id}-fehler` : undefined}
            onChange={(ev) => aendereNamen({ typ: ev.target.value === 'familie' ? 'familie' : 'person' })}
          >
            <option value="person">Person, „dir“</option>
            <option value="familie">Familie, „euch“</option>
          </select>
        </label>
        <Namenseingabe werte={namen} felder={namensfelder} neu fehler={fehler} aendere={aendereNamen} />
        <label>Sprache
          <select className="feld" name="sprache" defaultValue={SPRACHEN[0].id}>
            {SPRACHEN.map((sprache) => <option key={sprache.id} value={sprache.id}>{sprache.name}</option>)}
          </select>
        </label>
        <label>Telefon (freiwillig)<input className="feld" name="telefon" type="tel" maxLength={LAENGEN.telefon} autoComplete="off" /></label>
        <Geburtstagsfeld name="geburtstag" wert={geburtstag} heute={heute} noetig={brauchtTag} hinweis={brauchtTag ? undefined : 'Nur für Geburtstagskarten. Das Jahr darf fehlen.'} aendere={setGeburtstag} />
        <label>Link zur Person (freiwillig)<input className="feld" name="link" maxLength={LAENGEN.link} autoComplete="off" placeholder="https://www.instagram.com/…" /></label>
        <label className="breit">Aussendung
          <select
            className="feld" name="aussendung" value={aussendung} aria-invalid={fehler?.feld === 'aussendung'} aria-describedby={fehler?.feld === 'aussendung' ? `${id}-fehler` : undefined}
            onChange={(ev) => { setAussendung(ev.target.value); merkeAussendung(ev.target.value); }}
          >
            {aussendungen.map((a) => <option key={a.id} value={a.id}>{titel.get(a.id)}</option>)}
            <option value="">Noch keine Karte</option>
          </select>
        </label>
      </div>
      {fehler && !stehtAmNamen(fehler.feld) && <p id={`${id}-fehler`} className="meldung" role="alert">{fehler.fehler}</p>}
      <div className="tasten">
        <button type="button" className="taste" aria-disabled={laeuft} onClick={() => { if (!laeuft) onZu(); }}>Abbrechen</button>
        <button className="taste haupt" aria-disabled={laeuft}>Anlegen</button>
      </div>
      <span className="bau-dialog-stand" role="status">{laeuft ? 'Wird angelegt …' : ''}</span>
    </form>
  );
}
