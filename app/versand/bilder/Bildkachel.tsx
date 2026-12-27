'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { BILDGRENZEN, leseBildname } from '@/lib/bild';
import type { Vorratsbild } from '@/lib/bildspeicher';
import { benenneBild, loescheBild } from './aktionen';
import { bildadresse, masse, tagText } from './angaben';
import Loeschfrage from './Loeschfrage';
import { nurKarten, type Bildstelle } from './nutzung';

const NICHT_ERREICHBAR = 'Der Server ist nicht erreichbar. Bitte noch einmal versuchen.';

/** Steht vor den Namen der Stellen. */
function woText(stellen: readonly Bildstelle[]): string {
  if (stellen.length === 0) return 'Auf keiner Karte';
  if (nurKarten(stellen)) return stellen.length === 1 ? 'Auf der Karte von ' : `Auf ${stellen.length} Karten: `;
  return stellen.length === 1 ? 'In der Grundgestaltung von ' : `An ${stellen.length} Stellen: `;
}

/** Ein Bild im Vorrat. Umbenennen und Löschen laufen hier, die Liste erfährt nur das Ergebnis. */
export default function Bildkachel({ bild, stellen, neuesModell, titelId, onName, onStellen, onWeg }: {
  bild: Vorratsbild;
  /** `null` heißt: Die Tabelle war nicht zu lesen. */
  stellen: readonly Bildstelle[] | null;
  /** Fragt vor jedem Löschen nach, auch bei ungenutzten Bildern: Die alte Tabelle prüft niemand. */
  neuesModell: boolean;
  /** Trägt der Name, damit die Liste den Fokus dorthin setzen kann. */
  titelId: string;
  onName: (name: string) => void;
  onStellen: (stellen: readonly Bildstelle[]) => void;
  onWeg: () => void;
}) {
  const [benennt, setBenennt] = useState(false);
  const [frage, setFrage] = useState<{ stellen: readonly Bildstelle[] | null } | null>(null);
  const [fehler, setFehler] = useState('');
  const [arbeit, setArbeit] = useState('');
  const [laeuft, starte] = useTransition();
  const feld = useRef<HTMLInputElement>(null);
  const umbenennen = useRef<HTMLButtonElement>(null);
  const warBenennen = useRef(false);
  const feldId = useId();

  // Der gedrückte Knopf verschwindet jedes Mal: Der Fokus geht ins Feld und danach zurück.
  useEffect(() => {
    if (benennt) feld.current?.select();
    else if (warBenennen.current) umbenennen.current?.focus();
    warBenennen.current = benennt;
  }, [benennt]);

  const schliesse = () => {
    if (laeuft) return;
    setFehler('');
    setBenennt(false);
  };

  const speichere = (ev: FormEvent) => {
    ev.preventDefault();
    if (laeuft) return;
    const neu = leseBildname(feld.current?.value);
    if (neu === bild.name) {
      schliesse();
      return;
    }
    if (!neu) {
      setFehler('Bitte einen Namen eintragen.');
      return;
    }
    setFehler('');
    setArbeit('Wird gespeichert …');
    starte(async () => {
      const antwort = await benenneBild(bild.id, neu).catch(() => NICHT_ERREICHBAR);
      setFehler(antwort);
      if (antwort) return;
      onName(neu);
      setBenennt(false);
    });
  };

  const loesche = (genannt: readonly Bildstelle[]) => {
    if (laeuft) return;
    setFehler('');
    setArbeit('Wird gelöscht …');
    starte(async () => {
      const antwort = await loescheBild(bild.id, genannt.map(({ schluessel }) => schluessel)).catch(() => ({ fehler: NICHT_ERREICHBAR, stellen: [] }));
      setFehler(antwort.fehler);
      if (antwort.fehler) return;
      if (antwort.stellen.length === 0) {
        onWeg();
        return;
      }
      // Inzwischen steht es an Stellen, die hier noch niemand genannt hat.
      onStellen(antwort.stellen);
      setFrage({ stellen: antwort.stellen });
    });
  };

  const frageOderLoesche = () => {
    if (laeuft) return;
    if (neuesModell || stellen?.length) setFrage({ stellen });
    else loesche([]);
  };

  return (
    <li className="bild" aria-busy={laeuft}>
      {/* Der Name steht als Überschrift daneben, deshalb kein eigener Alternativtext. */}
      <img src={bildadresse(bild.id)} alt="" loading="lazy" decoding="async" />
      {benennt ? (
        <form onSubmit={speichere}>
          <label className="nur-vorleser" htmlFor={feldId}>Neuer Name für {bild.name}</label>
          <input
            ref={feld} id={feldId} className="feld" defaultValue={bild.name} maxLength={BILDGRENZEN.name} autoComplete="off"
            aria-invalid={Boolean(fehler)} aria-describedby={fehler ? `${feldId}-fehler` : undefined}
            onKeyDown={(ev) => { if (ev.key === 'Escape') schliesse(); }}
          />
          <div className="tasten">
            <button className="taste haupt" aria-disabled={laeuft}>Speichern</button>
            <button type="button" className="taste" aria-disabled={laeuft} onClick={schliesse}>Abbrechen</button>
          </div>
        </form>
      ) : (
        <>
          <h3 id={titelId} tabIndex={-1}>{bild.name}</h3>
          <p className="bild-angaben">{masse(bild)}<br />{tagText(bild.tag)}</p>
          {stellen && (
            <p className="bild-karten">
              {woText(stellen)}
              {stellen.map(({ schluessel, name, pfad }, i) => (
                <span key={schluessel}>{i > 0 && ', '}<Link href={pfad} prefetch={false}>{name}</Link></span>
              ))}
            </p>
          )}
          <div className="tasten">
            <button ref={umbenennen} type="button" className="taste" aria-disabled={laeuft} onClick={() => { if (!laeuft) { setFehler(''); setBenennt(true); } }}>
              Umbenennen<span className="nur-vorleser">: {bild.name}</span>
            </button>
            <button type="button" className="taste" aria-disabled={laeuft} onClick={frageOderLoesche}>
              Löschen<span className="nur-vorleser">: {bild.name}</span>
            </button>
          </div>
        </>
      )}
      <span className="rueckmeldung" role="status">{laeuft ? arbeit : ''}</span>
      {fehler && <p id={`${feldId}-fehler`} className="meldung" role="alert">{fehler}</p>}
      {frage && <Loeschfrage name={bild.name} stellen={frage.stellen} neuesModell={neuesModell} onLoeschen={() => loesche(frage.stellen ?? [])} onSchliessen={() => setFrage(null)} />}
    </li>
  );
}
