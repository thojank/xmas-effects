'use client';

import { startTransition, useActionState, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { antwortStand, leseAntwort } from '@/lib/antwort';
import { LAENGEN } from '@/lib/karte';
import { ZUSTAENDE, istVerschickt, zustand, type Empfaenger, type Typ, type Zustand } from '@/lib/typen';
import { neuerEmpfaenger, type AnlegeStand } from './aktionen';
import KurzLink from './KurzLink';

type Filter = 'alle' | Zustand;

const FILTER: Record<Filter, string> = { alle: 'Alle', ...ZUSTAENDE };
const TYPEN: Record<Typ, string> = { person: 'Person', familie: 'Familie', '': 'Person oder Familie: noch nicht gewählt' };
const LEER: AnlegeStand = { fehler: '', angelegt: '' };

export default function VersandListe({ empfaenger, basis }: { empfaenger: Empfaenger[]; basis: string }) {
  const [filter, setFilter] = useState<Filter>('alle');
  const [gehalten, setGehalten] = useState<ReadonlySet<number>>(new Set());
  const [offen, setOffen] = useState(false);

  const zahlen = useMemo(() => {
    const z: Record<Filter, number> = { alle: empfaenger.length, neu: 0, kopiert: 0, verschickt: 0, geoeffnet: 0, geantwortet: 0 };
    for (const e of empfaenger) z[zustand(e)] += 1;
    return z;
  }, [empfaenger]);

  const passt = (e: Empfaenger, f: Filter) => f === 'alle' || zustand(e) === f;

  // Beim Kopieren unter „neu“ wechselt der Status. Die Zeile bleibt trotzdem stehen, bis wieder gefiltert
  // wird, sonst verschwänden Rückmeldung und Tastaturfokus mitten im Klick.
  const filtere = (f: Filter) => {
    setFilter(f);
    setGehalten(new Set(empfaenger.filter((e) => passt(e, f)).map((e) => e.id)));
  };
  // Neue Antworten stehen oben, die jüngste zuerst. Alle anderen behalten die Reihenfolge der Tabelle.
  const geordnet = useMemo(() => {
    const mitAntwort = empfaenger.map((e) => ({ e, antwort: leseAntwort(e.antwort) }));
    return mitAntwort.sort((a, b) => antwortStand(b.antwort) - antwortStand(a.antwort));
  }, [empfaenger]);
  const sichtbar = geordnet.filter(({ e }) => passt(e, filter) || gehalten.has(e.id));

  return (
    <>
      <button type="button" className="taste haupt" aria-expanded={offen} aria-controls="anlegen" onClick={() => setOffen(!offen)}>
        + Neue Person/Familie
      </button>
      <div id="anlegen" hidden={!offen}>{offen && <Anlegen />}</div>

      <div className="zahlen" role="group" aria-label="Nach Status filtern">
        {(Object.keys(FILTER) as Filter[]).map((f) => (
          <button type="button" key={f} className="filter" aria-pressed={filter === f} onClick={() => filtere(f)}>
            {FILTER[f]} {zahlen[f]}
          </button>
        ))}
      </div>

      {sichtbar.length === 0 && <p>Keine Einträge in dieser Ansicht.</p>}

      {sichtbar.map(({ e, antwort }) => {
        const z = zustand(e);
        const zeiten = [
          e.angeschrieben && `verschickt ${e.angeschrieben}`,
          (e.aufrufe > 0 || e.geoeffnet) && `geöffnet ${e.geoeffnet} (${e.aufrufe === 1 ? '1 Aufruf' : `${e.aufrufe} Aufrufe`})`,
          e.danke && `Danke ${e.danke}`,
        ].filter(Boolean);
        return (
          <article className="zeile" key={e.id} aria-labelledby={`person-${e.id}`}>
            <div className="zeile-kopf">
              {/* Ohne Vorabladen, sonst fragt jede sichtbare Zeile den Server nach ihrer Gestaltungsseite. */}
              <h2 id={`person-${e.id}`}><Link href={`/versand/${e.id}`} prefetch={false}>{e.name}</Link></h2>
              <span className={`marke ${z}`}>{ZUSTAENDE[z]}</span>
              <small>{TYPEN[e.typ]}</small>
            </div>
            {zeiten.length > 0 && <small>{zeiten.join(' · ')}</small>}
            {antwort.text && (
              <figure className="antwort">
                {/* Reiner Text von außen. React gibt ihn maskiert aus, Zeilenumbrüche setzt das Stylesheet. */}
                <blockquote>{antwort.text}</blockquote>
                <figcaption>Antwort von der Karte{antwort.zeit && `, ${antwort.zeit}`}</figcaption>
              </figure>
            )}
            {/* Ohne Kürzel zeigte der Link auf die allgemeine Karte. */}
            {e.kuerzel ? (
              <KurzLink id={e.id} link={`${basis}/${e.kuerzel}`} verschickt={istVerschickt(e)} />
            ) : (
              <small>Noch kein Kurzlink. Er entsteht beim nächsten Laden dieser Seite.</small>
            )}
          </article>
        );
      })}
    </>
  );
}

function Anlegen() {
  const [stand, aktion, speichert] = useActionState(neuerEmpfaenger, LEER);
  const formular = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (stand.angelegt) formular.current?.reset();
  }, [stand]);

  // Nicht über `action`: React leert das Formular danach immer, auch nach einem Fehler.
  const sende = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (speichert) return;
    const daten = new FormData(ev.currentTarget);
    startTransition(() => aktion(daten));
  };

  return (
    <form ref={formular} onSubmit={sende} className="formular">
      <label className="breit">Name auf der Karte<input className="feld" name="name" required maxLength={LAENGEN.name} autoComplete="off" autoFocus /></label>
      <fieldset className="breit">
        <legend>Ansprache auf der Karte (ohne Auswahl gilt „euch“)</legend>
        <label><input type="radio" name="typ" value="person" />Person, „dir“</label>
        <label><input type="radio" name="typ" value="familie" />Familie, „euch“</label>
      </fieldset>
      <label>Link zur Person (freiwillig)<input className="feld" name="link" maxLength={LAENGEN.link} autoComplete="off" placeholder="https://www.instagram.com/…" /></label>
      <label>Telefon (freiwillig)<input className="feld" name="telefon" type="tel" maxLength={LAENGEN.telefon} autoComplete="off" /></label>
      <button className="taste haupt" aria-disabled={speichert}>Anlegen</button>
      <span className="rueckmeldung breit" role="status">{speichert ? 'Wird angelegt …' : stand.angelegt && `Angelegt: ${stand.angelegt}`}</span>
      {stand.fehler && <p className="meldung breit" role="alert">{stand.fehler}</p>}
    </form>
  );
}
