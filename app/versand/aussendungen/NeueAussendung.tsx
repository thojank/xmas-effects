'use client';

import { useState, useTransition } from 'react';
import type { FormEvent } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { KARTENANLAESSE, STANDARD_ANLASS, anlassZu, leseAnlass, type Anlass } from '@/lib/anlass';
import type { Aussendung } from '@/lib/modell';
import type { Tag } from '@/lib/zahlform';
import { Dialograhmen } from '../Rueckfrage';
import { legeNeueAussendungAn } from './aktionen';
import { TITEL_LAENGE, folgetitel, jahrvorschlag, titelvorschlag } from './angaben';

type Vorhandene = Pick<Aussendung, 'anlass' | 'jahr' | 'titel'>;
type Felder = { anlass: Anlass; titel: string; jahr: string };

const NICHT_ERREICHBAR = 'Der Server ist nicht erreichbar. Vielleicht ist die Aussendung trotzdem angelegt. Bitte erst die Liste neu laden und nachsehen.';

function beginne(anlass: Anlass, vorhandene: readonly Vorhandene[], heute: Required<Tag>): Felder {
  const jahr = String(jahrvorschlag(anlass, vorhandene, heute));
  return { anlass, jahr, titel: titelvorschlag(anlass, jahr) };
}

/** Der Knopf „+ Neue Aussendung“ mit seinem Formular. Danach geht es auf der Seite der neuen Aussendung weiter. */
export default function NeueAussendung({ vorhandene, heute }: {
  vorhandene: readonly Vorhandene[];
  /** Der heutige Tag in Berlin. */
  heute: Required<Tag>;
}) {
  const [felder, setFelder] = useState<Felder | null>(null);
  const [fehler, setFehler] = useState('');
  const [laeuft, starte] = useTransition();

  const wechsle = (neu: Partial<Pick<Felder, 'anlass' | 'jahr'>>) => setFelder((bisher) => {
    if (!bisher) return bisher;
    const naechste = { anlass: bisher.anlass, jahr: bisher.jahr, ...neu };
    return { ...naechste, titel: folgetitel(bisher.titel, bisher, naechste) };
  });

  const wechsleAnlass = (anlass: Anlass) => {
    // Ein selbst getipptes Jahr bleibt, ein vorgeschlagenes zieht mit.
    const vorgeschlagen = felder?.jahr === String(jahrvorschlag(felder?.anlass ?? anlass, vorhandene, heute));
    wechsle({ anlass, ...(vorgeschlagen && { jahr: String(jahrvorschlag(anlass, vorhandene, heute)) }) });
  };

  const sende = (ev: FormEvent) => {
    ev.preventDefault();
    if (laeuft || !felder) return;
    setFehler('');
    starte(async () => {
      try {
        // Gelingt es, leitet der Server gleich auf die neue Seite.
        setFehler(await legeNeueAussendungAn(felder));
      } catch (f) {
        unstable_rethrow(f);
        setFehler(NICHT_ERREICHBAR);
      }
    });
  };

  const gleiche = felder ? vorhandene.filter(({ anlass, jahr }) => anlass === felder.anlass && String(jahr) === felder.jahr.trim()) : [];

  return (
    <>
      <button type="button" className="taste haupt" onClick={() => { setFehler(''); setFelder(beginne(STANDARD_ANLASS, vorhandene, heute)); }}>+ Neue Aussendung</button>
      {felder && (
        <Dialograhmen titel="Neue Aussendung" gesperrt={laeuft} onZu={() => setFelder(null)}>
          <form onSubmit={sende}>
            <div className="formular">
              <label>Anlass
                <select className="feld" value={felder.anlass} onChange={(ev) => wechsleAnlass(leseAnlass(ev.target.value))}>
                  {KARTENANLAESSE.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <label>Jahr
                <input className="feld" inputMode="numeric" maxLength={4} autoComplete="off" value={felder.jahr} onChange={(ev) => wechsle({ jahr: ev.target.value })} />
                <small>Es zählt auch auf der Karte.</small>
              </label>
              <label className="breit">Titel, nur für dich
                <input className="feld" maxLength={TITEL_LAENGE} autoComplete="off" value={felder.titel} onChange={(ev) => setFelder({ ...felder, titel: ev.target.value })} />
              </label>
            </div>
            <div className="aus-formhinweise" role="status">
              {gleiche.length > 0 && (
                <p>
                  Für {anlassZu(felder.anlass).name} {felder.jahr} gibt es schon {gleiche.length === 1 ? `„${gleiche[0].titel}“` : `${gleiche.length} Aussendungen`}.
                  Eine weitere ist möglich, am besten mit eigenem Titel.
                </p>
              )}
              {anlassZu(felder.anlass).braucht === 'ort' && <p>Den Ort trägst du danach in der Grundgestaltung ein.</p>}
            </div>
            {fehler && <p className="meldung" role="alert">{fehler}</p>}
            <div className="tasten">
              <button type="button" className="taste" aria-disabled={laeuft} onClick={() => { if (!laeuft) setFelder(null); }}>Abbrechen</button>
              <button type="submit" className="taste haupt" aria-disabled={laeuft}>{laeuft ? 'Wird angelegt …' : 'Anlegen'}</button>
            </div>
          </form>
        </Dialograhmen>
      )}
    </>
  );
}
