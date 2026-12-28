'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { LAENGEN } from '@/lib/karte';
import { SPRACHEN, leseSprache } from '@/lib/sprache';
import type { Typ } from '@/lib/typen';
import type { Tag } from '@/lib/zahlform';
import Geburtstagsfeld from '../Geburtstagsfeld';
import Namenseingabe, { stehtAmNamen } from '../Namenseingabe';
import { Wohnortsuche } from '../Wohnortfeld';
import { speicherePerson } from './aktionen';
import { abweichend, leseAngaben, ohneVerborgene, wirkung, type Angaben, type Angabenfehler } from './angaben';
import { leseEntwurf, setzeEntwurf, useEntwuerfe } from './entwurf';
import Kartenliste from './Kartenliste';
import type { Blattdaten, Blattkarte } from './laden';
import PersonLoeschen from './PersonLoeschen';
import { useKartei } from './zugang';

const ANSPRACHEN: readonly { id: Typ; name: string }[] = [
  { id: '', name: 'Ohne Wahl gilt „euch“' }, { id: 'person', name: 'Person, „dir“' }, { id: 'familie', name: 'Familie, „euch“' },
];

const NICHT_ERREICHBAR: Angabenfehler = { feld: '', fehler: 'Der Server ist nicht erreichbar. Ob etwas gespeichert ist, zeigt ein Neuladen der Seite.' };

/** Das Blatt einer Person: ihre Angaben, ihre Karten und das Ablegen. */
export default function Blatt({ person, namensfelder, archiviert, karten, folgen, heute, zumGeburtstag }: Blattdaten & {
  heute: Required<Tag>;
  /** Jemand kommt von „Geburtstag eintragen“ und soll gleich tippen können. */
  zumGeburtstag: boolean;
}) {
  const { archiviere, archiviertGerade } = useKartei();
  const { id, name } = person;
  return (
    <article className="per-blatt" aria-labelledby="per-name">
      <Link className="taste per-zurueck" href="/versand/personen" prefetch={false}>Alle Personen</Link>
      <header>
        <h2 id="per-name" tabIndex={-1}>{name}</h2>
        {archiviert && <span className="marke">{archiviert === 'ja' ? 'archiviert' : `archiviert am ${archiviert}`}</span>}
      </header>
      <Angabenblatt person={person} namensfelder={namensfelder} karten={karten} heute={heute} zumGeburtstag={zumGeburtstag} />
      <Kartenliste name={name} karten={karten} />
      <div className="per-ende">
        <p>{archiviert ? 'Diese Person steht in keiner Auswahl. Ihre Links gehen weiter.' : `Archivieren nimmt ${name} aus jeder Auswahl. Verschickte Links gehen weiter.`}</p>
        <div className="tasten">
          {/* Ein Knopf für beide Richtungen. Zwei verschiedene nähmen beim Umschalten den Tastaturfokus mit. */}
          <button type="button" className="taste" aria-disabled={archiviertGerade} onClick={() => { if (!archiviertGerade) archiviere({ id, name }, !archiviert); }}>
            {archiviert ? 'Zurückholen' : 'Archivieren'}
          </button>
          {archiviert && <PersonLoeschen id={id} name={name} folgen={folgen} />}
        </div>
      </div>
    </article>
  );
}

function Angabenblatt({ person, namensfelder, karten, heute, zumGeburtstag }: {
  person: Blattdaten['person'];
  namensfelder: Blattdaten['namensfelder'];
  karten: readonly Blattkarte[];
  heute: Required<Tag>;
  zumGeburtstag: boolean;
}) {
  const { melde } = useKartei();
  const { id } = person;
  const entwurf = useEntwuerfe().get(id) ?? {};
  const [fehler, setFehler] = useState<Angabenfehler | null>(null);
  const [laeuft, starte] = useTransition();
  const formular = useRef<HTMLFormElement>(null);
  const sichern = useRef<HTMLButtonElement>(null);
  const kennung = useId();

  const stand: Angaben = { ...person, ...entwurf };
  const geaendert = Object.keys(entwurf).length > 0;
  const nichtsZuTun = laeuft || !geaendert;

  const aendere = (teil: Partial<Angaben>) => {
    setFehler(null);
    setzeEntwurf(id, abweichend(person, { ...leseEntwurf(id), ...teil }));
  };

  // Mit jedem frischen Stand fällt aus dem Entwurf, was inzwischen gespeichert ist. Erst hier und nicht gleich nach dem
  // Speichern, sonst stünde für einen Augenblick wieder das Alte in den Feldern.
  // Fehlt in Baserow ein Namensfeld, ist seine Eingabe gesperrt. Was ein älterer Entwurf dazu enthält, sähe niemand mehr.
  useEffect(() => {
    const { vorname, nachname, ...rest } = leseEntwurf(person.id);
    setzeEntwurf(person.id, abweichend(person, {
      ...rest,
      ...(namensfelder.vorname && vorname !== undefined && { vorname }),
      ...(namensfelder.nachname && nachname !== undefined && { nachname }),
    }));
  }, [person, namensfelder]);

  useEffect(() => {
    const feld = zumGeburtstag && formular.current?.elements.namedItem('geburtstag');
    if (feld instanceof HTMLElement) feld.focus();
  }, [zumGeburtstag]);

  useEffect(() => {
    const feld = fehler?.feld && formular.current?.elements.namedItem(fehler.feld);
    if (feld instanceof HTMLElement) feld.focus();
  }, [fehler]);

  // Nicht über `action`: React leert das Formular danach immer, auch nach einem Fehler.
  const speichere = (ev: FormEvent) => {
    ev.preventDefault();
    if (nichtsZuTun) return;
    setFehler(null);
    const teil = ohneVerborgene(leseAngaben(entwurf), stand.typ);
    // Ab jetzt steht in den Feldern, was gespeichert wird, etwa ohne Leerzeichen am Ende. Verborgene Namen verfallen ganz,
    // deshalb nicht über `aendere`: Das nimmt nichts aus dem Entwurf.
    setzeEntwurf(id, abweichend(person, ohneVerborgene({ ...entwurf, ...teil }, stand.typ)));
    const neu = abweichend(person, teil);
    if (!Object.keys(neu).length) return;
    starte(async () => {
      const ergebnis = await speicherePerson(id, neu).catch(() => NICHT_ERREICHBAR);
      if (ergebnis.fehler) setFehler(ergebnis);
      else melde({ text: 'Gespeichert.' });
    });
  };

  const verwirf = () => {
    setFehler(null);
    setzeEntwurf(id, {});
    // Dieser Knopf verschwindet mit dem Entwurf.
    sichern.current?.focus();
  };

  const feste = karten.filter(({ fest }) => fest).length;
  const mitTexten = stand.sprache === person.sprache ? [] : karten.filter(({ behaeltTexte }) => behaeltTexte);
  const tagFehlt = !stand.geburtstag.trim() && karten.some(({ brauchtTag }) => brauchtTag);
  const zuFeld = (feld: keyof Angaben) => (fehler?.feld === feld ? { 'aria-invalid': true, 'aria-describedby': `${kennung}-fehler` } : {});

  return (
    // Ohne die Prüfung des Browsers: Seine Blase sagt nur „Fülle dieses Feld aus“ und nicht, warum.
    <form ref={formular} onSubmit={speichere} noValidate>
      <div className="per-angaben formular">
        <label>Ansprache
          <select className="feld" name="typ" value={stand.typ} onChange={(ev) => aendere({ typ: ANSPRACHEN.find((wahl) => wahl.id === ev.target.value)?.id ?? '' })}>
            {ANSPRACHEN.map((wahl) => <option key={wahl.id} value={wahl.id}>{wahl.name}</option>)}
          </select>
        </label>
        <Namenseingabe werte={stand} felder={namensfelder} fehler={fehler} aendere={aendere} />
        <label>Standardsprache
          <select className="feld" name="sprache" value={stand.sprache} onChange={(ev) => aendere({ sprache: leseSprache(ev.target.value) })}>
            {SPRACHEN.map((sprache) => <option key={sprache.id} value={sprache.id}>{sprache.name}</option>)}
          </select>
        </label>
        <label>Telefon
          <input className="feld" name="telefon" type="tel" maxLength={LAENGEN.telefon} autoComplete="off" value={stand.telefon} onChange={(ev) => aendere({ telefon: ev.target.value })} {...zuFeld('telefon')} />
        </label>
        <Geburtstagsfeld
          name="geburtstag" wert={stand.geburtstag} heute={heute} aendere={(geburtstag) => aendere({ geburtstag })}
          hinweis={tagFehlt ? 'Ohne ihn lässt sich eine offene Geburtstagskarte nicht zeigen.' : 'Das Jahr ist freiwillig.'}
        />
        <div className="per-halb">
          <Wohnortsuche
            wohnort={stand.wohnort} titel="Wohnort" uebernommen="Wohnort übernommen." entfernt="Wohnort entfernt."
            aendere={(wohnort) => aendere({ wohnort })}
          />
        </div>
        <label className="per-halb">Link zur Person
          <input className="feld" name="link" maxLength={LAENGEN.link} autoComplete="off" placeholder="https://www.instagram.com/…" value={stand.link} onChange={(ev) => aendere({ link: ev.target.value })} {...zuFeld('link')} />
        </label>
        <label className="per-ganz">Notiz, nur für dich
          <textarea className="feld" name="notiz" maxLength={LAENGEN.notiz} value={stand.notiz} onChange={(ev) => aendere({ notiz: ev.target.value })} {...zuFeld('notiz')} />
        </label>
      </div>
      {fehler && !stehtAmNamen(fehler.feld) && <p id={`${kennung}-fehler`} className="meldung" role="alert">{fehler.fehler}</p>}
      <div className="per-texte" role="status">
        {mitTexten.length > 0 && (
          <>
            {mitTexten.length === 1
              ? '1 offene Karte hat eigene Texte. Sie folgt der neuen Sprache, ihre Texte bleiben, wie sie sind: '
              : `${mitTexten.length} offene Karten haben eigene Texte. Sie folgen der neuen Sprache, ihre Texte bleiben, wie sie sind: `}
            {mitTexten.map((karte, i) => (
              <span key={karte.id}>{i > 0 && ', '}<Link href={`/versand/${karte.id}`} prefetch={false}>{karte.titel}{karte.kuerzel && ` (/${karte.kuerzel})`}</Link></span>
            ))}
          </>
        )}
      </div>
      <div className="per-sichern">
        <button ref={sichern} className="taste haupt" aria-disabled={nichtsZuTun} aria-describedby={`${kennung}-wirkung`}>Speichern</button>
        {geaendert && !laeuft && <button type="button" className="taste" onClick={verwirf}>Verwerfen</button>}
        <p id={`${kennung}-wirkung`}>{wirkung(karten.length - feste, feste)}</p>
        <span className="nur-vorleser" role="status">{laeuft ? 'Wird gespeichert …' : ''}</span>
      </div>
    </form>
  );
}
