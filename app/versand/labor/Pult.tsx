'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { FARBVORLAGEN } from '@/lib/farben';
import { LAENGEN } from '@/lib/karte';
import { schriftZu } from '@/lib/schriften';
import Farbwahl from '../Farbwahl';
import Schriftwahl from '../Schriftwahl';
import { SCHNELLWAHL, gezeigterName, type Stand } from '../muster/stand';

/** Namen der Abnahme für Stufe 3: sehr kurz, üblich, sehr lang, dazu Umlaut und ß. */
const LABORNAMEN = [SCHNELLWAHL[0], 'Ida', SCHNELLWAHL[1], 'Jörg Weiß', 'Anna-Lena Müller-Lüdenscheidt'] as const;

/** Name, Farben und Schrift wie im Musterbogen, mit dessen Bausteinen und Klassen. */
export default function Pult({ bogen, aendere }: { bogen: Stand; aendere: (teil: Partial<Stand>) => void }) {
  /** Aufgeklappte Auswahl auf schmalen Geräten. Am Rechner stehen beide immer offen. */
  const [offen, setOffen] = useState<'farben' | 'schrift' | null>(null);
  const { farben, schrift } = bogen;
  const name = gezeigterName(bogen.name);
  const farbname = FARBVORLAGEN.find((v) => v.grund === farben.grund && v.schrift === farben.schrift)?.name ?? 'eigene';

  return (
    <div className="muster-pult">
      <div className="muster-namen">
        <label htmlFor="labor-name">Testname</label>
        <input
          id="labor-name"
          className="feld"
          autoComplete="off"
          maxLength={LAENGEN.name}
          placeholder={gezeigterName('')}
          value={bogen.name}
          onChange={(ev) => aendere({ name: ev.target.value })}
        />
        <div className="chips" role="group" aria-label="Schnellwahl für den Testnamen">
          {LABORNAMEN.map((wahl) => (
            <button key={wahl} type="button" className="chip" aria-pressed={wahl === name} onClick={() => aendere({ name: wahl })}>{wahl}</button>
          ))}
        </div>
      </div>
      <Klappe titel="Farben" wert={farbname} offen={offen === 'farben'} schalte={() => setOffen(offen === 'farben' ? null : 'farben')}>
        <Farbwahl farben={farben} aendere={(neu) => aendere({ farben: neu })} />
      </Klappe>
      <Klappe titel="Schrift" wert={schriftZu(schrift).name} offen={offen === 'schrift'} schalte={() => setOffen(offen === 'schrift' ? null : 'schrift')}>
        <Schriftwahl name={name} schrift={schrift} aendere={(id) => aendere({ schrift: id })} />
      </Klappe>
    </div>
  );
}

function Klappe({ titel, wert, offen, schalte, children }: { titel: string; wert: string; offen: boolean; schalte: () => void; children: ReactNode }) {
  return (
    <div className="muster-klappe">
      <button type="button" className="muster-griff" aria-expanded={offen} onClick={schalte}>
        <strong>{titel}</strong>
        <span>{wert}</span>
      </button>
      <div className={offen ? undefined : 'zu'}>{children}</div>
    </div>
  );
}
