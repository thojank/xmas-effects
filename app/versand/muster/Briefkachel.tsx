'use client';

import type { CSSProperties } from 'react';
import Brief from '@/components/Brief';
import type { KartenDaten } from '@/lib/karte';
import { WOERTERBUCH } from '@/lib/woerterbuch';
import { BRIEFTEXTE, type Brieflaenge } from './stand';

type Props = {
  karte: KartenDaten;
  /** Die drei Prüftexte passen zu dieser Karte. Sie sind für Weihnachten geschrieben, in der Wir-Form. */
  mitLaengen: boolean;
  laenge: Brieflaenge;
  waehle: (laenge: Brieflaenge) => void;
  /** Logische Größe der Karte in px. */
  format: { b: number; h: number };
};

/**
 * Die Seite „Anschreiben“ mit den Klassen der echten Karte, verkleinert wie die anderen Kacheln. Kein Knopf und
 * keine Großansicht: Hier steht echter Text, und die Wahl der Textlänge gehört zur Kachel.
 */
export default function Briefkachel({ karte, mitLaengen, laenge, waehle, format }: Props) {
  const { absender, look, szenen } = karte;
  const stationen = ['auftakt', 'anschreiben', ...szenen.map(({ effekt }) => effekt), 'schluss'];
  const werte = {
    '--muster-grund': look.farben.grund, '--muster-schrift': look.farben.schrift,
    '--grund': look.farben.grund, '--text': look.farben.schrift, '--stationen': stationen.length,
    '--kartenhoehe': `${format.h}px`, '--muster-b': format.b, '--muster-h': format.h,
  } as CSSProperties;
  const zeichen = (text: string) => ({ '--zeichen': Math.max(1, text.length) }) as CSSProperties;

  return (
    <li>
      <div className="muster-karte" style={werte}>
        <div className="karte muster-brief">
          <div className="fuss fuss-brief">
            <div className="ansage">
              <div className="ansage-text">
                {/* Keine Absätze: Für sie gelten hier die Abstände und die Farbe der Versandseite. */}
                <Brief als="div" text={mitLaengen ? BRIEFTEXTE[laenge].text : karte.anschreiben} schrift={look.schrift} />
                <div className="absender" style={zeichen(absender.gross)}>{absender.gross}</div>
                {absender.klein && <div className="kleintext"><div className="klein namen" style={zeichen(absender.klein)}>{absender.klein}</div></div>}
              </div>
            </div>
            <div className="leiste" aria-hidden="true">
              <span className="weg">{stationen.map((id) => <i key={id} className={id === 'anschreiben' ? 'an' : undefined} />)}</span>
              <span className="knoepfe"><span className="knopf muster-knopf">{WOERTERBUCH[karte.sprache].knopf.weiter}</span></span>
            </div>
          </div>
        </div>
      </div>
      <span className="muster-name">Anschreiben</span>
      {mitLaengen && (
        <div className="chips muster-laengen" role="group" aria-label="Textlänge des Anschreibens">
          {(Object.keys(BRIEFTEXTE) as Brieflaenge[]).map((id) => (
            <button key={id} type="button" className="chip" aria-pressed={id === laenge} onClick={() => waehle(id)}>{BRIEFTEXTE[id].name}</button>
          ))}
        </div>
      )}
    </li>
  );
}
