'use client';

import { useId, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { LAENGEN, WORTE, type Einstellung } from '@/lib/karte';
import {
  KEINE_VORSCHLAEGE, STOFF_GRENZEN, leseGrusswort, leseSatz, zahltexte, type Vorschlaege, type Vorschlag, type Zahl, type Zahlwahl,
} from '@/lib/stoff';

/** Die vier Arten von Inhalten, wie sie gerade ausgewählt sind. */
export type Stoffstand = Pick<Einstellung, 'grusswort' | 'worte' | 'saetze' | 'zahlen'>;

type Props = {
  stand: Stoffstand;
  /** Der Gruß, der ohne eigene Wahl gilt. */
  ohneWahl: string;
  /** Aus der KI oder einer fremden Quelle. Ohne Vorschläge bleiben die Felder zum Tippen. */
  vorschlaege?: Vorschlaege;
  /** Was der Code gerade rechnen kann. */
  zahlen: readonly Zahl[];
  aendere: (teil: Partial<Stoffstand>) => void;
};

/** Eine Auswahlliste aus Vorschlägen und dem, was schon gewählt ist. Nichts ist vorab angehakt. */
export default function Stoffwahl({ stand, ohneWahl, vorschlaege = KEINE_VORSCHLAEGE, zahlen, aendere }: Props) {
  const { grusswort, worte, saetze } = stand;
  const ohne = (liste: readonly string[], text: string) => liste.filter((x) => x !== text);
  return (
    <div className="stoffwahl">
      <Gruppe
        titel="Gruß"
        stelle="grusswort"
        hinweis={`Ein oder zwei Wörter, je höchstens ${STOFF_GRENZEN.grusswort} Zeichen. Einer gilt${ohneWahl ? `, ohne Wahl „${ohneWahl}“` : ''}.`}
        vorschlaege={vorschlaege.gruss}
        gewaehlt={grusswort ? [grusswort] : []}
        lies={leseGrusswort}
        laenge={STOFF_GRENZEN.grusswort * STOFF_GRENZEN.grusswoerter + 1}
        fehler={`Bitte höchstens zwei Wörter mit je ${STOFF_GRENZEN.grusswort} Zeichen.`}
        schalte={(text, an) => aendere({ grusswort: an ? text : '' })}
      />
      <Gruppe
        titel="Stichworte"
        hinweis={`Höchstens ${WORTE.anzahl}. Sie laufen durch Kreis, Kugel und Textbaum.`}
        vorschlaege={vorschlaege.worte}
        weitere={vorschlaege.jahrgang}
        gewaehlt={worte}
        voll={worte.length >= WORTE.anzahl}
        lies={(text) => leseSatz(text.replace(/,/g, ' '), WORTE.laenge)}
        laenge={WORTE.laenge}
        fehler={`Bitte höchstens ${WORTE.laenge} Zeichen.`}
        schalte={(text, an) => aendere({ worte: an ? [...ohne(worte, text), text] : ohne(worte, text) })}
      />
      <Gruppe
        titel="Sätze"
        stelle="saetze"
        hinweis="Angehakte Sätze stehen bei jeder Szene als Spruch zur Wahl."
        vorschlaege={vorschlaege.saetze}
        gewaehlt={saetze}
        voll={saetze.length >= STOFF_GRENZEN.saetze}
        lies={(text) => leseSatz(text, LAENGEN.spruch)}
        laenge={LAENGEN.spruch}
        fehler={`Bitte höchstens ${LAENGEN.spruch} Zeichen.`}
        schalte={(text, an) => aendere({ saetze: an ? [...ohne(saetze, text), text] : ohne(saetze, text) })}
      />
      <Zahlengruppe wahl={stand.zahlen} zahlen={zahlen} aendere={(neu) => aendere({ zahlen: neu })} />
    </div>
  );
}

const KEINE: readonly Vorschlag[] = [];

function Gruppe({ titel, stelle, hinweis, vorschlaege: erste, weitere = KEINE, gewaehlt, voll = false, lies, laenge, fehler, schalte }: {
  titel: string;
  /** Name des Tippfelds für den Sprung aus dem Hinweis auf offene Texte. */
  stelle?: string;
  hinweis: string;
  vorschlaege: readonly Vorschlag[];
  /** Eigene Gruppe am Ende der Vorschläge: Menschen vom selben Tag im selben Jahr. */
  weitere?: readonly Vorschlag[];
  gewaehlt: readonly string[];
  /** Mehr geht nicht. Abwählen geht immer. */
  voll?: boolean;
  /** Bringt Getipptes in Form. Leer heißt: passt nicht. */
  lies: (text: string) => string;
  laenge: number;
  fehler: string;
  schalte: (text: string, an: boolean) => void;
}) {
  const vorschlaege = [...erste, ...weitere];
  // Erst die Vorschläge, dann Getipptes und Gespeichertes. So springt beim Anhaken nichts.
  const [eigene, merke] = useMerkliste(gewaehlt.filter((text) => !vorschlaege.some((v) => v.text === text)));
  const zeige = ({ text, quelle, dazu }: Vorschlag) => {
    const an = gewaehlt.includes(text);
    return (
      <li key={text}>
        <Haken an={an} gesperrt={voll && !an} schalte={(neu) => { merke(); schalte(text, neu); }}>{text}{dazu && <small>{dazu}</small>}</Haken>
        {quelle && <a href={quelle} target="_blank" rel="noreferrer">Quelle<span className="nur-vorleser"> zu „{text}“</span></a>}
      </li>
    );
  };
  return (
    <fieldset>
      <legend>{titel}</legend>
      <p className="unter">{hinweis}</p>
      {vorschlaege.length > 0 && <p className="ungeprueft">Vorschläge, nicht geprüft.</p>}
      <ul role="list">{[...erste, ...eigene.map((text): Vorschlag => ({ text }))].map(zeige)}</ul>
      {weitere.length > 0 && (
        <>
          <p className="untergruppe">Selber Tag, selbes Jahr</p>
          <ul role="list">{weitere.filter((v) => !erste.some((x) => x.text === v.text)).map(zeige)}</ul>
        </>
      )}
      <Selbst titel={titel} stelle={stelle} laenge={laenge} lies={lies} fehler={fehler} gesperrt={voll} dazu={(text) => { merke(); schalte(text, true); }} />
    </fieldset>
  );
}

function Zahlengruppe({ wahl, zahlen, aendere }: { wahl: readonly Zahlwahl[]; zahlen: readonly Zahl[]; aendere: (neu: Zahlwahl[]) => void }) {
  const schluessel = (w: Zahlwahl) => JSON.stringify(w);
  const [eigene, merke] = useMerkliste(wahl.flatMap((w) => ('text' in w ? [w.text] : [])));
  // Der Reihe nach: Was der Code rechnet, dann Getipptes.
  const alle: { wahl: Zahlwahl; name: string; text: string; taugt: boolean }[] = [
    ...zahlen.map(({ id, name, gross, zeile }) => ({ wahl: { id }, name, text: zeile, taugt: gross !== '' })),
    ...eigene.map((text) => ({ wahl: { text }, name: '', text, taugt: [...text].length <= STOFF_GRENZEN.zahlGross })),
  ];
  const voll = wahl.length >= STOFF_GRENZEN.zahlen;
  const platz = (w: Zahlwahl) => alle.findIndex((a) => schluessel(a.wahl) === schluessel(w)) + (alle.some((a) => schluessel(a.wahl) === schluessel(w)) ? 0 : alle.length + 1);
  const geordnet = (liste: readonly Zahlwahl[]) => [...liste].sort((a, b) => platz(a) - platz(b));
  const stelle = (w: Zahlwahl) => wahl.findIndex((x) => schluessel(x) === schluessel(w));
  // Dieselbe Regel wie auf der Karte: Groß ist die erste Zahl, die dafür kurz genug ist.
  const grosse = wahl.find((w) => alle.some((a) => a.taugt && schluessel(a.wahl) === schluessel(w)));
  const schalte = (w: Zahlwahl, an: boolean) => {
    if (!an) aendere(wahl.filter((x) => schluessel(x) !== schluessel(w)));
    // In der Reihenfolge der Liste, die passendste große Zahl zuerst. Hat jemand eine andere groß gestellt, bleibt es dabei.
    else aendere(JSON.stringify(geordnet(wahl)) === JSON.stringify(wahl) ? geordnet([...wahl, w]) : [...wahl, w]);
  };
  return (
    <fieldset>
      <legend>Zahlen</legend>
      <p className="unter">Höchstens {STOFF_GRENZEN.zahlen}, eine davon steht groß. Mit der ersten Zahl erscheint der Stil „Zahlen“ zur Auswahl.</p>
      <ul role="list">
        {alle.map((a) => {
          const an = stelle(a.wahl) >= 0;
          const istGross = grosse !== undefined && schluessel(grosse) === schluessel(a.wahl);
          return (
            <li key={schluessel(a.wahl)}>
              <Haken an={an} gesperrt={voll && !an} schalte={(neu) => { merke(); schalte(a.wahl, neu); }}>{a.text}{a.name && <small>{a.name}</small>}</Haken>
              {an && a.taugt && (
                <button type="button" className="chip" aria-pressed={istGross} onClick={() => aendere([a.wahl, ...wahl.filter((x) => schluessel(x) !== schluessel(a.wahl))])}>
                  groß<span className="nur-vorleser">: {a.text}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <Selbst
        titel="Zahlen"
        stelle="zahlen"
        laenge={STOFF_GRENZEN.zahlZeile}
        lies={(text) => leseSatz(text, STOFF_GRENZEN.zahlZeile)}
        fehler={`Bitte höchstens ${STOFF_GRENZEN.zahlZeile} Zeichen.`}
        gesperrt={voll}
        dazu={(text) => { merke(); if (stelle({ text }) < 0) aendere([...wahl, { text }]); }}
      />
      {wahl.length > 0 && zahltexte(wahl, zahlen).length === 0 && <p className="unter">Die gewählten Zahlen lassen sich gerade nicht rechnen, es fehlen Angaben.</p>}
    </fieldset>
  );
}

/**
 * Eigene Einträge der Liste. Ein abgewählter bleibt stehen, bis das Blatt wechselt: Ein falscher Tipp soll nichts
 * Getipptes kosten. `merke` hält fest, was gerade zu sehen ist.
 */
function useMerkliste(gewaehlt: readonly string[]): [readonly string[], () => void] {
  const [gemerkt, setGemerkt] = useState<readonly string[]>([]);
  const liste = [...new Set([...gemerkt, ...gewaehlt])];
  return [liste, () => setGemerkt(liste)];
}

function Haken({ an, gesperrt, schalte, children }: { an: boolean; gesperrt: boolean; schalte: (an: boolean) => void; children: ReactNode }) {
  return (
    <label className="wahl">
      <input type="checkbox" checked={an} disabled={gesperrt} onChange={(ev) => schalte(ev.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

/** Feld für Eigenes. Was es ergänzt, steht danach angehakt in der Liste. */
function Selbst({ titel, stelle, laenge, lies, fehler, gesperrt, dazu }: {
  titel: string; stelle?: string; laenge: number; lies: (text: string) => string; fehler: string; gesperrt: boolean; dazu: (text: string) => void;
}) {
  const [text, setText] = useState('');
  const [falsch, setFalsch] = useState(false);
  const id = useId();
  const nimm = () => {
    if (gesperrt || !text.trim()) return;
    const gelesen = lies(text);
    setFalsch(!gelesen);
    if (!gelesen) return;
    dazu(gelesen);
    setText('');
  };
  // Kein eigenes Formular: Die Felder stehen teils schon in einem.
  const taste = (ev: KeyboardEvent) => {
    if (ev.key !== 'Enter') return;
    ev.preventDefault();
    nimm();
  };
  return (
    <div className="selbst">
      <input
        className="feld"
        data-text={stelle}
        aria-label={`${titel}: selbst schreiben`}
        aria-invalid={falsch}
        aria-describedby={falsch ? id : undefined}
        placeholder={gesperrt ? 'Mehr passt nicht' : 'Selbst schreiben'}
        maxLength={laenge}
        autoComplete="off"
        value={text}
        onChange={(ev) => { setText(ev.target.value); setFalsch(false); }}
        onKeyDown={taste}
      />
      <button type="button" className="taste" aria-disabled={gesperrt || !text.trim()} onClick={nimm}>Dazu</button>
      {falsch && <small id={id} role="alert">{fehler}</small>}
    </div>
  );
}
