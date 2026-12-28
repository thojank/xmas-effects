'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type FocusEvent } from 'react';
import Link from 'next/link';
import { namensform } from '@/lib/personenname';
import Rueckfrage, { type Antwortknopf } from '../Rueckfrage';
import { legeAuswahlAn, type Anlegestand } from './aktionen';
import { kartenwort } from './angaben';
import type { Raster, Rasterperson, Rasterspalte } from './raster';
import Rasterzeile from './Rasterzeile';

/**
 * Je gewählter Person die Zahl ihrer Karten hier, als das Häkchen gesetzt wurde. Kommt eine dazu, ist das Häkchen
 * erfüllt und zählt nicht mehr. So wählt niemand nach einem halben Erfolg dieselben noch einmal.
 */
type Wahl = ReadonlyMap<number, number>;

type Frage =
  | { art: 'zuviel'; ids: readonly number[] }
  | {
    art: 'anlegen';
    ids: readonly number[];
    /** Wer davon hier schon eine Karte hat. Nur sie dürfen eine zweite bekommen. */
    doppelt: readonly number[];
    /** So viele kamen erst seit der letzten Frage dazu. */
    dazugekommen: number;
    /** Zählt mit, damit jede neue Frage als neuer Dialog aufgeht. */
    runde: number;
  };

type Ergebnis = { art: 'gut' | 'fehler'; text: string };

const UNTERBROCHEN: Anlegestand = { angelegt: 0, unbekannt: true, schon: [], gesperrt: [], fehler: 'Der Server ist nicht erreichbar.', frisch: false };

/** So viele Namen nennt ein Text, der Rest steht als Zahl dahinter. */
const HOECHSTENS_NAMEN = 8;

function nenne(namen: readonly string[]): string {
  if (namen.length > HOECHSTENS_NAMEN) return `${namen.slice(0, HOECHSTENS_NAMEN).join(', ')} und ${namen.length - HOECHSTENS_NAMEN} weitere`;
  return namen.length < 2 ? namen.join('') : `${namen.slice(0, -1).join(', ')} und ${namen[namen.length - 1]}`;
}

const zweiteKarten = (anzahl: number) => (anzahl === 1
  ? '1 Person hat hier schon eine Karte und bekommt eine zweite.'
  : `${anzahl} Personen haben hier schon eine Karte und bekommen eine zweite.`);

const NEU_LADEN = 'Lade die Seite neu und sieh nach, wer schon eine Karte hat, bevor du es noch einmal versuchst.';

/** Was von einem Versuch zu berichten ist, bei dem etwas schiefging. */
function berichte({ angelegt, unbekannt, gesperrt, fehler, frisch }: Anlegestand, gewollt: number, nameZu: (id: number) => string): string {
  if (gesperrt.length) {
    const gruende = gesperrt.slice(0, HOECHSTENS_NAMEN).map(({ id, grund }) => `${nameZu(id)} ${grund}.`).join(' ');
    const rest = gesperrt.length - HOECHSTENS_NAMEN;
    return `Es ist nichts angelegt. ${gruende}${rest > 0 ? ` Dazu ${rest === 1 ? 'kommt 1 weitere Person' : `kommen ${rest} weitere Personen`}.` : ''}`;
  }
  if (unbekannt) return `Wie viele Karten angelegt sind, ist unbekannt. ${fehler} ${NEU_LADEN}`;
  if (!angelegt) return `Es ist keine Karte angelegt. ${fehler}`;
  if (angelegt >= gewollt) return `${angelegt === 1 ? '1 Karte ist angelegt' : `${angelegt} Karten sind angelegt`}, aber nicht alles ist gespeichert. ${fehler}`;
  return `${angelegt} von ${gewollt} Karten ${angelegt === 1 ? 'ist' : 'sind'} angelegt. ${fehler} ${frisch ? 'Wer noch keine hat, bleibt gewählt.' : NEU_LADEN}`;
}

/**
 * Holt eine Kopfspalte ganz unter den stehenden Spalten hervor. Der Browser rollt nicht, wenn ein Knopf nur zum Teil verdeckt ist.
 * Nur für die Tastatur, denn beim Klicken würde der Knopf unter dem Zeiger wegrutschen.
 */
const rolleFrei = ({ currentTarget: knopf }: FocusEvent<HTMLButtonElement>) => {
  const zeile = knopf.closest('tr');
  const rahmen = knopf.closest('.aus-rollen');
  if (!zeile?.firstElementChild || !zeile.lastElementChild || !rahmen || !knopf.matches(':focus-visible')) return;
  const { left, right } = knopf.getBoundingClientRect();
  const zuWeitRechts = right + 16 - zeile.lastElementChild.getBoundingClientRect().left;
  const zuWeitLinks = zeile.firstElementChild.getBoundingClientRect().right + 16 - left;
  if (zuWeitRechts > 0) rahmen.scrollLeft += zuWeitRechts;
  else if (zuWeitLinks > 0) rahmen.scrollLeft -= zuWeitLinks;
};

/** Das Raster „Empfänger auswählen“: Personen als Zeilen, frühere Aussendungen als Spalten, rechts die Häkchen. */
export default function Auswahl({ id, titel, raster: { spalten, personen }, hoechstens, uebersicht }: {
  id: number;
  titel: string;
  raster: Raster;
  /** So viele Karten entstehen höchstens auf einmal. */
  hoechstens: number;
  /** Adresse der Übersicht mit den Karten dieser Aussendung. */
  uebersicht: string;
}) {
  const [wahl, setWahl] = useState<Wahl>(new Map());
  const [suche, setSuche] = useState('');
  const [spalte, setSpalte] = useState(spalten[0]?.id ?? 0);
  const [hinweis, setHinweis] = useState('');
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const [frage, setFrage] = useState<Frage | null>(null);
  const [laeuft, starte] = useTransition();
  const rollrahmen = useRef<HTMLDivElement>(null);
  /** Nicht alle Spalten passen nebeneinander. */
  const [zuBreit, setZuBreit] = useState(false);
  const ohnePersonen = personen.length === 0;

  useEffect(() => {
    const rahmen = rollrahmen.current;
    if (!rahmen) return;
    const miss = () => {
      const rest = rahmen.scrollWidth - rahmen.clientWidth;
      setZuBreit(rest > 1);
      // Am Baum vorbei: Beim Rollen soll nicht das ganze Raster neu rechnen.
      rahmen.toggleAttribute('data-mehr', rest - rahmen.scrollLeft > 1);
    };
    // Meldet sich auch gleich zu Beginn. Die Tabelle zählt mit, denn sie wächst mit Schriften und Spalten.
    const waechter = new ResizeObserver(miss);
    waechter.observe(rahmen);
    if (rahmen.firstElementChild) waechter.observe(rahmen.firstElementChild);
    rahmen.addEventListener('scroll', miss, { passive: true });
    return () => {
      waechter.disconnect();
      rahmen.removeEventListener('scroll', miss);
    };
  }, [ohnePersonen]);

  // Nach dem Neuladen kann die gemerkte Spalte fehlen.
  const gezeigt = spalten.some((s) => s.id === spalte) ? spalte : spalten[0]?.id ?? 0;
  const sichtbar = useMemo(() => {
    const gesucht = namensform(suche);
    return personen.filter(({ name, voll }) => [name, voll].some((text) => namensform(text).includes(gesucht)));
  }, [personen, suche]);
  const istGewaehlt = (person: Rasterperson) => !person.gesperrt && wahl.get(person.id) === person.hier;
  const gewaehlte = personen.filter(istGewaehlt);
  const mitKarte = gewaehlte.filter(({ hier }) => hier > 0).length;
  const verdeckt = gewaehlte.length - sichtbar.filter(istGewaehlt).length;

  const waehle = useCallback((person: Rasterperson, an: boolean) => {
    setHinweis('');
    setErgebnis(null);
    setWahl((bisher) => {
      const neu = new Map(bisher);
      if (an) neu.set(person.id, person.hier);
      else neu.delete(person.id);
      return neu;
    });
  }, []);

  /** Wählt dazu, wer hier noch keine Karte hat. Mit Spalte nur, wer dort eine hatte. Eine Suche grenzt beides ein. */
  const waehleAlle = (aus: Rasterspalte | null) => {
    const passende = sichtbar.filter((person) => !person.hier && (!aus || person.frueher[aus.id]));
    const neue = passende.filter((person) => !person.gesperrt && !istGewaehlt(person));
    const ohneTag = passende.filter(({ gesperrt }) => gesperrt).length;
    setErgebnis(null);
    setWahl((bisher) => new Map([...bisher, ...neue.map((person) => [person.id, person.hier] as const)]));
    setHinweis([
      neue.length ? `${neue.length} dazu gewählt${aus ? ` aus „${aus.titel}“` : ''}.` : `${aus ? `Aus „${aus.titel}“ kam` : 'Es kam'} niemand dazu.`,
      ohneTag > 0 && `Ohne Geburtstag ${ohneTag === 1 ? 'fehlt 1 Person' : `fehlen ${ohneTag} Personen`}.`,
    ].filter(Boolean).join(' '));
  };

  const frageNach = (ids: readonly number[]) => {
    const doppelt = personen.filter((person) => person.hier > 0 && ids.includes(person.id)).map((person) => person.id);
    setFrage({ art: 'anlegen', ids, doppelt, dazugekommen: 0, runde: 0 });
  };

  const beginne = () => {
    if (!gewaehlte.length) return;
    setErgebnis(null);
    setHinweis('');
    const ids = gewaehlte.map((person) => person.id);
    if (ids.length > hoechstens) setFrage({ art: 'zuviel', ids });
    else frageNach(ids);
  };

  const nameZu = (personId: number) => personen.find((person) => person.id === personId)?.genannt ?? `Person ${personId}`;

  const lege = (ids: readonly number[], zweite: readonly number[], runde: number) => starte(async () => {
    const stand = await legeAuswahlAn(id, ids, zweite).catch(() => UNTERBROCHEN);
    if (!stand.fehler && stand.schon.length) {
      setFrage({ art: 'anlegen', ids, doppelt: [...new Set([...zweite, ...stand.schon])], dazugekommen: stand.schon.length, runde: runde + 1 });
      return;
    }
    setFrage(null);
    if (stand.fehler) {
      setErgebnis({ art: 'fehler', text: berichte(stand, ids.length, nameZu) });
      // Vielleicht ist die zweite Karte schon da. Eine dritte soll nur bekommen, wen jemand noch einmal anhakt.
      if (stand.unbekannt) setWahl((bisher) => new Map([...bisher].filter(([personId]) => !zweite.includes(personId))));
      return;
    }
    setErgebnis({ art: 'gut', text: stand.angelegt === 1 ? '1 Karte angelegt, der Kurzlink ist vergeben.' : `${stand.angelegt} Karten angelegt, die Kurzlinks sind vergeben.` });
  });

  const dialog = () => {
    if (!frage) return null;
    if (frage.art === 'zuviel') {
      const rest = frage.ids.length - hoechstens;
      return (
        <Rueckfrage
          key="zuviel"
          titel={`Höchstens ${hoechstens} Karten auf einmal`}
          knoepfe={[{ text: `Mit den ersten ${hoechstens} beginnen`, art: 'haupt', tu: () => frageNach(frage.ids.slice(0, hoechstens)) }]}
          onZu={() => setFrage(null)}
        >
          <p>
            Du hast {frage.ids.length} Personen gewählt. Es ist noch nichts angelegt. Beginne mit den ersten {hoechstens},{' '}
            {rest === 1 ? 'die übrige bleibt' : `die übrigen ${rest} bleiben`} danach gewählt.
          </p>
        </Rueckfrage>
      );
    }
    const { ids, doppelt, dazugekommen, runde } = frage;
    const andere = ids.filter((personId) => !doppelt.includes(personId));
    const knoepfe: Antwortknopf[] = doppelt.length && ids.length > 1 ? [
      ...(andere.length ? [{ text: `Nur die anderen anlegen (${andere.length})`, bleibt: true, tu: () => lege(andere, [], runde) }] : []),
      { text: `Alle anlegen (${ids.length})`, art: 'haupt', bleibt: true, tu: () => lege(ids, doppelt, runde) },
    ] : [{ text: `${kartenwort(ids.length)} anlegen`, art: 'haupt', bleibt: true, tu: () => lege(ids, doppelt, runde) }];
    return (
      <Rueckfrage key={runde} titel={`${kartenwort(ids.length)} für „${titel}“ anlegen?`} knoepfe={knoepfe} laeuft={laeuft ? 'Wird angelegt …' : ''} onZu={() => setFrage(null)}>
        {dazugekommen > 0 && (
          <p className="bau-wichtig">
            Inzwischen {dazugekommen === 1 ? 'hat 1 Person' : `haben ${dazugekommen} Personen`} hier schon eine Karte bekommen. Es ist noch nichts angelegt.
          </p>
        )}
        {doppelt.length > 0 && <p><strong>{zweiteKarten(doppelt.length)}</strong></p>}
        {doppelt.length > 0 && <p>{nenne(doppelt.map(nameZu))}</p>}
        <p>{ids.length === 1 ? 'Die Karte beginnt mit der Grundgestaltung und bekommt ihren eigenen Kurzlink.' : 'Jede Karte beginnt mit der Grundgestaltung und bekommt ihren eigenen Kurzlink.'}</p>
      </Rueckfrage>
    );
  };

  if (ohnePersonen) {
    return (
      <section className="aus-auswahl" aria-labelledby="aus-empfaenger">
        <h3 id="aus-empfaenger">Empfänger auswählen</h3>
        <p>Es gibt niemanden zur Auswahl. Archivierte stehen hier nicht. <Link href="/versand/personen" prefetch={false}>Zu den Personen</Link></p>
      </section>
    );
  }

  return (
    <section className="aus-auswahl" aria-labelledby="aus-empfaenger">
      <h3 id="aus-empfaenger">Empfänger auswählen</h3>
      <div className="aus-suche">
        <input className="feld" type="search" value={suche} placeholder="Namen suchen" aria-label="Namen suchen" autoComplete="off" onChange={(ev) => setSuche(ev.target.value)} />
        <button type="button" className="taste" aria-disabled={!gewaehlte.length} onClick={() => { setWahl(new Map()); setHinweis(''); setErgebnis(null); }}>Auswahl leeren</button>
        {/* Nur schmal zu sehen. Dort hat neben Namen und Häkchen eine einzige frühere Aussendung Platz. */}
        {spalten.length > 0 && (
          <label className="aus-spaltenwahl">Hatte eine Karte in
            <select className="feld" value={gezeigt} onChange={(ev) => setSpalte(Number(ev.target.value))}>
              {spalten.map((s) => <option key={s.id} value={s.id}>{s.titel}</option>)}
            </select>
          </label>
        )}
        {zuBreit && <p className="aus-weitere">Weitere Aussendungen: Tabelle seitlich rollen</p>}
      </div>
      {/* Der Rahmen rollt in beide Richtungen, damit Namen und Titel stehen bleiben. Mit Fokus gehen dafür die Pfeiltasten. */}
      <div ref={rollrahmen} className="aus-rollen" role="region" tabIndex={0} aria-label="Wer hatte wann eine Karte">
        <table className="aus-raster">
          <thead>
            <tr>
              <th className="aus-wer" scope="col"><b>Person</b></th>
              {spalten.map((s) => (
                <th key={s.id} className={s.id === gezeigt ? 'aus-spalte aus-gezeigt' : 'aus-spalte'} scope="col">
                  <b>{s.titel}</b>
                  <button type="button" aria-label={`Alle übernehmen, die in „${s.titel}“ eine Karte hatten und hier noch keine haben`} onFocus={rolleFrei} onClick={() => waehleAlle(s)}>Alle übernehmen</button>
                </th>
              ))}
              <th className="aus-ziel" scope="col">
                <b>{titel}</b>
                <button type="button" aria-label="Alle wählen, die hier noch keine Karte haben" onClick={() => waehleAlle(null)}>Alle wählen</button>
              </th>
            </tr>
          </thead>
          <tbody>
            {sichtbar.map((person) => (
              <Rasterzeile key={person.id} person={person} spalten={spalten} gezeigt={gezeigt} gewaehlt={istGewaehlt(person)} onWahl={waehle} />
            ))}
            {sichtbar.length === 0 && <tr><td className="aus-niemand" colSpan={spalten.length + 2}>Niemand passt zu dieser Suche.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="aus-schluss">
        {ergebnis?.art === 'fehler' && <p className="meldung" role="alert">{ergebnis.text}</p>}
        <div className="aus-stand" role="status">
          {ergebnis?.art === 'gut' && <p className="aus-gut">{ergebnis.text} <Link href={uebersicht} prefetch={false}>In der Übersicht zeigen</Link></p>}
          {hinweis && <p>{hinweis}</p>}
          {(gewaehlte.length > 0 || !ergebnis) && (
            <p>
              {gewaehlte.length === 1 ? (
                <><b>1</b> Person gewählt{mitKarte > 0 && ', sie hat schon eine Karte'}{verdeckt > 0 && ', die Suche zeigt sie gerade nicht'}</>
              ) : (
                <>
                  {gewaehlte.length ? <><b>{gewaehlte.length}</b> gewählt</> : 'Noch niemand gewählt'}
                  {mitKarte > 0 && `, davon ${mitKarte === 1 ? 'hat 1' : `haben ${mitKarte}`} schon eine Karte`}
                  {verdeckt > 0 && `, ${verdeckt} davon zeigt die Suche gerade nicht`}
                </>
              )}
            </p>
          )}
        </div>
        <button type="button" className="taste haupt" aria-disabled={!gewaehlte.length || laeuft} onClick={() => { if (!laeuft) beginne(); }}>Karten anlegen …</button>
      </div>
      {dialog()}
    </section>
  );
}
