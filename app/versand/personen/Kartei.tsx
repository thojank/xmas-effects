'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import type { ReactNode } from 'react';
import Link, { useLinkStatus } from 'next/link';
import { useRouter, useSelectedLayoutSegment } from 'next/navigation';
import { namensform, type Namensfelder } from '@/lib/personenname';
import NeuePerson, { type Aussendungswahl } from '../NeuePerson';
import Rueckmeldung from '../Rueckmeldung';
import { setzeArchiviert } from './aktionen';
import { setzeEntwurf, useEntwuerfe } from './entwurf';
import type { Listeneintrag } from './laden';
import { Karteikontext, type Karteizugang, type Meldung } from './zugang';

const GRUPPEN = [{ id: 'aktiv', name: 'Aktiv' }, { id: 'archiviert', name: 'Archiviert' }] as const;
type Gruppe = (typeof GRUPPEN)[number]['id'];

const gruppeVon = ({ archiviert }: Listeneintrag): Gruppe => (archiviert ? 'archiviert' : 'aktiv');
const pfadZu = (id: number | string) => `/versand/personen/${id}`;

/** Dieselbe Grenze wie in personen.css. Darunter steht entweder die Liste oder das Blatt. */
const istSchmal = () => window.matchMedia('(max-width: 719.98px)').matches;

/** Telefonnummern schreibt jeder anders. Gesucht wird nur in den Ziffern. */
const ziffern = (text: string) => text.replace(/[\s/()-]/g, '');

function passt({ name, voll, telefon, notiz }: Listeneintrag, gesucht: string): boolean {
  if ([name, voll, telefon, notiz].some((text) => namensform(text).includes(gesucht))) return true;
  const nummer = ziffern(gesucht);
  return /^\+?\d+$/.test(nummer) && ziffern(telefon).includes(nummer);
}

/** Die Personen links, das Blatt rechts. Lebt im Rahmen und bleibt deshalb beim Wechsel der Person, wie sie ist. */
export default function Kartei({ personen, namensfelder, aussendungen, children }: {
  personen: readonly Listeneintrag[];
  namensfelder: Namensfelder;
  aussendungen: readonly Aussendungswahl[];
  children: ReactNode;
}) {
  const router = useRouter();
  /** Nummer der offenen Person, `null` auf der Liste. */
  const offen = useSelectedLayoutSegment();
  const entwuerfe = useEntwuerfe();
  const [gruppe, setGruppe] = useState<Gruppe>(() => (personen.some(({ id, archiviert }) => archiviert && String(id) === offen) ? 'archiviert' : 'aktiv'));
  /** Zeigt innerhalb der Gruppe nur, bei wem der Vorname fehlt. */
  const [nurOhneVornamen, setNurOhneVornamen] = useState(false);
  const [suche, setSuche] = useState('');
  const [meldung, setMeldung] = useState<Meldung & { nr: number }>({ nr: 0, text: '' });
  const [archiviertGerade, starte] = useTransition();
  const rahmen = useRef<HTMLDivElement>(null);
  const liste = useRef<HTMLUListElement>(null);
  const vorher = useRef(offen);
  const geradeGeloescht = useRef(false);

  const zugang = useMemo((): Karteizugang => {
    const melde = (neu: Meldung) => setMeldung(({ nr }) => ({ ...neu, nr: nr + 1 }));
    const archiviere: Karteizugang['archiviere'] = ({ id, name }, an) => starte(async () => {
      const fehler = await setzeArchiviert(id, an).catch(() => 'Der Server ist nicht erreichbar.');
      if (fehler) melde({ text: fehler, art: 'fehler' });
      else if (an) melde({ text: `${name} ist archiviert.`, rueckgaengig: () => archiviere({ id, name }, false) });
      else {
        setGruppe('aktiv');
        melde({ text: `${name} steht wieder in der Auswahl.` });
      }
    });
    return {
      melde, archiviere, archiviertGerade,
      nachLoeschen: (id, text) => {
        setzeEntwurf(id, {});
        geradeGeloescht.current = true;
        melde({ text });
        router.replace('/versand/personen');
        router.refresh();
      },
    };
  }, [router, archiviertGerade]);

  // Wohin der Fokus geht, wenn das, was ihn hatte, nicht mehr zu sehen ist.
  useEffect(() => {
    const davor = vorher.current;
    vorher.current = offen;
    if (davor === offen) return;
    const finde = (auswahl: string) => rahmen.current?.querySelector<HTMLElement>(auswahl);
    if (geradeGeloescht.current) {
      geradeGeloescht.current = false;
      finde('.per-gruppen [aria-pressed="true"]')?.focus();
    } else if (istSchmal()) {
      // Suche oder Filter können die Person inzwischen verbergen, etwa weil sie jetzt einen Vornamen hat.
      (finde(offen ? '.per-blatt h2' : `.per-namen a[href="${pfadZu(davor ?? '')}"]`)
        ?? finde('.per-ohne-vornamen[aria-pressed="true"]') ?? finde('.per-gruppen [aria-pressed="true"]'))?.focus();
    }
  }, [offen]);

  // Holt die offene Person in Sicht, ohne dabei die ganze Seite zu rollen.
  useEffect(() => {
    // Die Zeile und nicht der Link darin: Ihre Einblendung macht sie zum Bezugspunkt für alles in ihr, und der Link stünde
    // dann immer bei 0. Ihr eigener Platz zählt ab der Liste.
    const [kasten, eintrag] = [liste.current, liste.current?.querySelector('[aria-current]')?.closest('li')];
    if (!kasten || !eintrag) return;
    const oben = eintrag.offsetTop;
    if (oben < kasten.scrollTop) kasten.scrollTop = oben;
    else if (oben + eintrag.offsetHeight > kasten.scrollTop + kasten.clientHeight) kasten.scrollTop = oben + eintrag.offsetHeight - kasten.clientHeight;
  }, [offen]);

  const gesucht = namensform(suche);
  // Ohne das Feld in Baserow hieße es bei allen, der Vorname fehle.
  const ohneVornamen = namensfelder.vorname && nurOhneVornamen;
  const treffer = personen.filter((person) => (!ohneVornamen || person.ohneVornamen) && (!gesucht || passt(person, gesucht)));
  const gezeigt = treffer.filter((person) => gruppeVon(person) === gruppe);
  const woanders = treffer.length - gezeigt.length;
  const andere = GRUPPEN.find(({ id }) => id !== gruppe)?.name;

  return (
    <Karteikontext value={zugang}>
      <div ref={rahmen} className={offen ? 'per-kartei per-offen' : 'per-kartei'}>
        <div className="per-reiter">
          <input
            className="feld" type="search" placeholder="Name, Telefon, Notiz" aria-label="Personen suchen" autoComplete="off" enterKeyHint="search"
            value={suche} onChange={(ev) => setSuche(ev.target.value)}
          />
          <div className="per-gruppen" role="group" aria-label="Personen filtern">
            {GRUPPEN.map(({ id, name }) => (
              <button key={id} type="button" className="filter" aria-pressed={id === gruppe} onClick={() => setGruppe(id)}>
                {name} <b>{personen.filter((person) => gruppeVon(person) === id).length}</b>
              </button>
            ))}
            {namensfelder.vorname && (
              // Steht auch mit 0 da, sonst verschwände der Knopf unter dem Finger. Die Suche ändert die Zahl nicht, wie bei den Gruppen.
              <button type="button" className="filter per-ohne-vornamen" aria-pressed={nurOhneVornamen} onClick={() => setNurOhneVornamen(!nurOhneVornamen)}>
                Vorname fehlt <b>{personen.filter((person) => gruppeVon(person) === gruppe && person.ohneVornamen).length}</b>
              </button>
            )}
          </div>
          <NeuePerson
            aussendungen={aussendungen}
            namensfelder={namensfelder}
            onAngelegt={(id) => {
              // Die neue Meldung stünde sonst unter dieser.
              setMeldung(({ nr }) => ({ nr, text: '' }));
              setGruppe('aktiv');
              setNurOhneVornamen(false);
              setSuche('');
              router.push(pfadZu(id));
            }}
          />
          <p className="nur-vorleser" role="status">
            {(gesucht || ohneVornamen) && `${gezeigt.length} ${gezeigt.length === 1 ? 'Person' : 'Personen'}${ohneVornamen ? ' ohne Vornamen' : ''} gefunden`}
          </p>
          {gezeigt.length > 0 ? (
            // Safari liest eine Liste ohne Punkte sonst nicht als Liste vor.
            <ul ref={liste} className="per-namen" role="list" aria-label="Personen">
              {gezeigt.map(({ id, name, voll, zeile }) => (
                <li key={id}>
                  {/* Ohne Vorausladen: Jede Person hieße drei Anfragen an Baserow. */}
                  <Link href={pfadZu(id)} prefetch={false} aria-current={String(id) === offen ? 'page' : undefined}>
                    <strong>{name}</strong>
                    {voll && <small className="per-voll">{voll}</small>}
                    <small>{zeile}</small>
                    {entwuerfe.has(id) && <small className="per-entwurf">nicht gespeichert</small>}
                    <Wartet />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="per-niemand">
              {gesucht ? 'Niemand passt zu dieser Auswahl.' : ohneVornamen ? 'Hier fehlt bei niemandem der Vorname.' : gruppe === 'aktiv' ? 'Hier ist noch niemand.' : 'Niemand ist archiviert.'}
              {(gesucht || ohneVornamen) && woanders > 0 && ` Unter „${andere}“ ${woanders === 1 ? 'gibt es 1 Treffer' : `gibt es ${woanders} Treffer`}.`}
            </p>
          )}
        </div>
        <div className="per-platz">{children}</div>
      </div>
      {meldung.text && (
        <Rueckmeldung key={meldung.nr} text={meldung.text} art={meldung.art} rueckgaengig={meldung.rueckgaengig} onZu={() => setMeldung(({ nr }) => ({ nr, text: '' }))} />
      )}
    </Karteikontext>
  );
}

/** Zeigt, dass der Klick ankam. Die Seite einer Person wartet auf Baserow. */
function Wartet() {
  const { pending } = useLinkStatus();
  return <span className={pending ? 'per-wartet per-laeuft' : 'per-wartet'} aria-hidden="true" />;
}
