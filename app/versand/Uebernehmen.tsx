'use client';

import { useMemo, useState, useTransition } from 'react';
import { KARTENANLAESSE, anlassZu, leseAnlass, type Anlass, type AnlassEintrag } from '@/lib/anlass';
import { uebernimmEmpfaenger, type UebernahmeStand } from './aktionen';
import type { Grundzeile } from './zeilen';

/** Der erste Anlass, für den noch niemand übernommen wurde. Das ist fast immer der gesuchte. */
function vorschlag(zeilen: readonly Grundzeile[], anlaesse: readonly AnlassEintrag[]): Anlass {
  return (anlaesse.find(({ id }) => !zeilen.some((z) => z.anlass === id)) ?? anlaesse[anlaesse.length - 1]).id;
}

const suchform = (text: string) => text.toLocaleLowerCase('de').trim();

/** Wählt aus vorhandenen Zeilen aus, wer zu einem anderen Anlass eine neue Zeile bekommt. */
export default function Uebernehmen({ zeilen, geburtstagsfeld }: { zeilen: readonly Grundzeile[]; geburtstagsfeld: boolean }) {
  /** Ohne das Feld `Geburtstag` gibt es keine Geburtstagskarten. */
  const moeglich = KARTENANLAESSE.filter(({ braucht }) => geburtstagsfeld || braucht !== 'geburtstag');
  const [anlass, setAnlass] = useState(() => vorschlag(zeilen, moeglich));
  const [gewaehlt, setGewaehlt] = useState<ReadonlySet<number>>(new Set());
  const [suche, setSuche] = useState('');
  const [fragt, setFragt] = useState(false);
  const [stand, setStand] = useState<UebernahmeStand | null>(null);
  const [laeuft, starte] = useTransition();

  // Zeilen des Zielanlasses stehen nicht zur Wahl: Aus ihnen entstünde nur ein Doppel.
  const quellen = useMemo(() => zeilen.filter((z) => z.anlass !== anlass), [zeilen, anlass]);
  const schonDa = useMemo(() => new Set(zeilen.filter((z) => z.anlass === anlass).map(({ e }) => e.name)), [zeilen, anlass]);
  const gezeigt = quellen.filter(({ e }) => suchform(e.name).includes(suchform(suche)));
  const wahl = quellen.filter(({ e }) => gewaehlt.has(e.id)).map(({ e }) => e.id);
  const { name } = anlassZu(anlass);

  const waehle = (ids: readonly number[], an: boolean) => {
    setFragt(false);
    setGewaehlt((bisher) => new Set(an ? [...bisher, ...ids] : [...bisher].filter((id) => !ids.includes(id))));
  };

  const lege = () => {
    if (laeuft) return;
    starte(async () => {
      const ergebnis = await uebernimmEmpfaenger(wahl, anlass);
      setStand(ergebnis);
      setFragt(false);
      if (!ergebnis.fehler) setGewaehlt(new Set());
    });
  };

  const zeilenwort = (anzahl: number) => (anzahl === 1 ? '1 neue Zeile' : `${anzahl} neue Zeilen`);

  return (
    <div className="uebernehmen">
      <p>
        Legt für die Ausgewählten neue Zeilen an, mit Name, Ansprache, Sprache, Geburtstag, Telefon, Link und Notiz. Kurzlink, Status und
        Gestaltung beginnen leer.
        {anlassZu(anlass).braucht === 'ort' && ' Der Wohnort kommt mit, wenn alle Urlaubskarten mit genau diesem Namen denselben nennen.'} Die vorhandenen Zeilen bleiben, wie sie sind.
      </p>
      <div className="werkzeile">
        <label>Neuer Anlass
          <select className="feld" value={anlass} disabled={laeuft} onChange={(ev) => { setAnlass(leseAnlass(ev.target.value)); setFragt(false); setStand(null); }}>
            {moeglich.map(({ id, name: titel }) => <option key={id} value={id}>{titel}</option>)}
          </select>
        </label>
        <label>Namen suchen<input className="feld" type="search" value={suche} autoComplete="off" onChange={(ev) => setSuche(ev.target.value)} /></label>
        <button type="button" className="taste" onClick={() => waehle(gezeigt.filter(({ e }) => !schonDa.has(e.name)).map(({ e }) => e.id), true)}>Alle ohne Karte wählen</button>
        <button type="button" className="taste" onClick={() => waehle(quellen.map(({ e }) => e.id), false)}>Keine</button>
      </div>
      <ul role="list" aria-label="Vorhandene Empfänger">
        {gezeigt.map(({ e, anlass: bisher }) => (
          <li key={e.id}>
            <label>
              <input type="checkbox" checked={gewaehlt.has(e.id)} disabled={laeuft} onChange={(ev) => waehle([e.id], ev.target.checked)} />
              <span>
                {e.name}
                <small>{anlassZu(bisher).name}{schonDa.has(e.name) && `, hat schon eine Karte „${name}“`}</small>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {gezeigt.length === 0 && <p>Niemand passt zu dieser Suche.</p>}
      {fragt ? (
        <>
          <p role="alert"><strong>{zeilenwort(wahl.length)} für „{name}“ anlegen?</strong></p>
          <div className="tasten">
            <button type="button" className="taste haupt" aria-disabled={laeuft} onClick={lege}>Ja, anlegen</button>
            <button type="button" className="taste" aria-disabled={laeuft} onClick={() => { if (!laeuft) setFragt(false); }}>Abbrechen</button>
          </div>
        </>
      ) : (
        <div className="tasten">
          <button type="button" className="taste haupt" aria-disabled={wahl.length === 0} onClick={() => { if (wahl.length) { setStand(null); setFragt(true); } }}>
            {wahl.length ? `${wahl.length} übernehmen …` : 'Übernehmen …'}
          </button>
        </div>
      )}
      <span className="rueckmeldung" role="status">{laeuft ? 'Wird angelegt …' : stand && stand.angelegt > 0 && `Angelegt: ${zeilenwort(stand.angelegt)}`}</span>
      {stand?.fehler && <p className="meldung" role="alert">{stand.fehler}</p>}
    </div>
  );
}
