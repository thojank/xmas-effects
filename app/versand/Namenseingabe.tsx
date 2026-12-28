'use client';

import { useId, useState } from 'react';
import { LAENGEN } from '@/lib/karte';
import { NAMENSLAENGEN, namensvorschlaege, vornameFehlt, type Namensfelder, type Namensvorschlag } from '@/lib/personenname';
import type { Angaben } from './personen/angaben';
import './bausteine.css';

export type Namensangaben = Pick<Angaben, 'typ' | 'vorname' | 'nachname' | 'name'>;

const VORSCHLAEGE: Readonly<Record<Namensvorschlag['id'], string>> = { vorname: 'Vorname', beide: 'Vor- und Nachname' };

const gesperrt = (feld: string) => `Gesperrt: In Baserow fehlt das Feld „${feld}“.`;

/** Diese Fehler stehen hier am Feld. Alle anderen zeigt das Formular selbst. */
export const stehtAmNamen = (feld: string): boolean => feld === 'vorname' || feld === 'nachname' || feld === 'name';

/**
 * Vorname, Nachname und Name auf der Karte mit Vorschlägen, für das Anlegen und die Seite der Person. Steht direkt in einem
 * `.formular`, hinter der Ansprache: Nur bei „Person“ gibt es mehr als den Namen auf der Karte.
 */
export default function Namenseingabe({ werte, felder, neu = false, fehler, aendere }: {
  werte: Namensangaben;
  felder: Namensfelder;
  /** Beim Anlegen ist der Vorname Pflicht. Sonst steht nur ein Hinweis da, wenn er fehlt. */
  neu?: boolean;
  fehler: { feld: string; fehler: string } | null;
  /** `name` steht nur darin, wenn jemand ihn getippt oder einen Vorschlag gewählt hat. */
  aendere: (teil: Partial<Namensangaben>) => void;
}) {
  const [gewaehlt, setGewaehlt] = useState('');
  const id = useId();
  const mitTeilen = werte.typ === 'person';
  const vorschlaege = mitTeilen ? namensvorschlaege(werte, felder) : [];
  const pflicht = neu && felder.vorname;
  const vornamenshinweis = !felder.vorname ? gesperrt('Vorname') : vornameFehlt(werte, felder) ? 'Der Vorname fehlt noch.' : '';

  const amFeld = (feld: 'vorname' | 'nachname' | 'name', hinweis = false) => ({
    'aria-invalid': fehler?.feld === feld,
    'aria-describedby': [hinweis && `${id}-${feld}-hinweis`, fehler?.feld === feld && `${id}-fehler`].filter(Boolean).join(' ') || undefined,
  });
  const fehlertext = (feld: 'vorname' | 'nachname' | 'name') =>
    fehler?.feld === feld && <small id={`${id}-fehler`} className="bau-feldfehler" role="alert">{fehler.fehler}</small>;

  return (
    <>
      {mitTeilen && (
        <>
          <div className="bau-namensteil">
            <label>Vorname
              <input
                className="feld" name="vorname" required={pflicht} disabled={!felder.vorname} maxLength={NAMENSLAENGEN.vorname} autoComplete="off"
                value={felder.vorname ? werte.vorname : ''} onChange={(ev) => aendere({ vorname: ev.target.value })} {...amFeld('vorname', !pflicht)}
              />
            </label>
            {/* Auch leer: Der Platz bleibt stehen, sonst spränge beim ersten Buchstaben alles darunter. */}
            {!pflicht && <small id={`${id}-vorname-hinweis`}>{vornamenshinweis}</small>}
            {fehlertext('vorname')}
          </div>
          <div className="bau-namensteil">
            <label>{neu ? 'Nachname (freiwillig)' : 'Nachname'}
              <input
                className="feld" name="nachname" disabled={!felder.nachname} maxLength={NAMENSLAENGEN.nachname} autoComplete="off"
                value={felder.nachname ? werte.nachname : ''} onChange={(ev) => aendere({ nachname: ev.target.value })} {...amFeld('nachname', !felder.nachname)}
              />
            </label>
            {!felder.nachname && <small id={`${id}-nachname-hinweis`}>{gesperrt('Nachname')}</small>}
            {fehlertext('nachname')}
          </div>
        </>
      )}
      <div className="bau-namensteil bau-kartenname">
        <label>Name auf der Karte
          <input
            className="feld" name="name" required maxLength={LAENGEN.name} autoComplete="off"
            value={werte.name} onChange={(ev) => { setGewaehlt(''); aendere({ name: ev.target.value }); }} {...amFeld('name')}
          />
        </label>
        {fehlertext('name')}
        {vorschlaege.length > 0 && (
          <div className="bau-vorschlaege" role="group" aria-labelledby={`${id}-vorschlaege`}>
            <small id={`${id}-vorschlaege`}>Vorschläge</small>
            {vorschlaege.map((vorschlag) => (
              <div key={vorschlag.id}>
                <button
                  type="button" className="taste" aria-disabled={vorschlag.grund !== ''} aria-describedby={`${id}-${vorschlag.id}-grund`}
                  onClick={() => {
                    if (vorschlag.grund) return;
                    setGewaehlt(`„${VORSCHLAEGE[vorschlag.id]}“ ist als Name auf der Karte übernommen.`);
                    aendere({ name: vorschlag.text });
                  }}
                >
                  {VORSCHLAEGE[vorschlag.id]}
                </button>
                <small id={`${id}-${vorschlag.id}-grund`}>{vorschlag.grund}</small>
              </div>
            ))}
          </div>
        )}
        {/* Der Fokus bleibt auf dem Knopf. Ohne diesen Satz hörte niemand, dass sich das Feld darüber geändert hat. */}
        <span className="nur-vorleser" role="status">{gewaehlt}</span>
      </div>
    </>
  );
}
