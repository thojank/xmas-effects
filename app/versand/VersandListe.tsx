'use client';

import { startTransition, useActionState, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { FormEvent } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { KARTENANLAESSE, STANDARD_ANLASS, anlassZu, leseAnlass, type Anlass } from '@/lib/anlass';
import { GEBURTSTAG_LAENGE } from '@/lib/geburtstag';
import { LAENGEN } from '@/lib/karte';
import type { Miniaturbild } from '@/lib/miniatur';
import { SPRACHEN } from '@/lib/sprache';
import type { Empfaenger } from '@/lib/typen';
import type { Tag } from '@/lib/zahlform';
import { neuerEmpfaenger, type AnlegeStand } from './aktionen';
import AntwortDialog from './AntwortDialog';
import { aussendungstitel } from './aussendungen/angaben';
import Kompaktliste from './Kompaktliste';
import NeuePerson from './NeuePerson';
import Rueckmeldung from './Rueckmeldung';
import Sprachdialog, { type Sprachfrage } from './Sprachfrage';
import Uebernehmen from './Uebernehmen';
import {
  FILTER, fuehreFort, kartenjahr, liesZeilen, nachGeburtstag, nimmAuf, startordnung, zaehle, zeigtGeburtstage,
  type Auswahl, type Filter, type Grundzeile, type Kartenmelder, type Momentaufnahme, type Zeile, type Zusatz,
} from './zeilen';
import './tabelle.css';

/** Steht da, bis die Breite feststeht und die Tabelle geladen ist. Gleich groß wie sie, damit nichts springt. */
const Platzhalter = () => <div className="rahmen" aria-busy="true" />;

// Nachgeladen statt eingebunden: AG Grid ist groß, und die Liste am Handy braucht es nicht.
const Tabelle = dynamic(() => import('./Tabelle'), { ssr: false, loading: Platzhalter });

/** Ab hier steht die Tabelle, darunter die Liste. Dieselbe Bedingung nutzen versand.css und tabelle.css. */
const AB_TABELLE = '(min-width: 720px)';

const istBreit = () => matchMedia(AB_TABELLE).matches;
function beobachteBreite(melde: () => void) {
  const abfrage = matchMedia(AB_TABELLE);
  abfrage.addEventListener('change', melde);
  return () => abfrage.removeEventListener('change', melde);
}

const LEER: AnlegeStand = { fehler: '', angelegt: '' };
const ALLES: Auswahl = { filter: 'alle', suche: '', anlass: 'alle', aussendung: null };

/** Mit nur einem Anlass gibt es nichts zu wählen. Filter, Spalte und Übernehmen bleiben dann weg. */
const MEHRERE_ANLAESSE = KARTENANLAESSE.length > 1;

/** So lange bleibt eine neue Zeile hervorgehoben, in ms. Etwas länger als die Bewegung `neu-da` im Stylesheet. */
const HERVORGEHOBEN = 3000;
/** So lange nach der Antwort der Aktion darf die neue Zeile noch eintreffen, in ms. Sie kommt meist gleichzeitig. */
const NACHLAUF = 2000;

/** Etwas Angelegtes, dessen Zeile noch nicht in den Daten steht. */
type Erwartet = {
  /** Ob es diese Zeile ist. Treffen mehrere zu, gilt die höchste Nummer. */
  passt: (zeile: Grundzeile) => boolean;
  /** Die Aktion ist zurück. Nach dem Nachlauf wird nicht mehr gewartet, sonst träfe es später eine fremde Zeile. */
  zurueck: boolean;
};

type Ansicht = {
  /** Die zuletzt übernommene Lieferung vom Server und ihre Zeilen. */
  daten: readonly Empfaenger[];
  /** Der heutige Tag vom Server, für den Abstand zum nächsten Geburtstag. */
  heute: Required<Tag>;
  zeilen: readonly Grundzeile[];
  auswahl: Auswahl;
  /** Die Aussendung, die zuletzt in der Adresse stand. Nur wenn sie dort wechselt, folgt die Auswahl. */
  adresse: number | null;
  aufnahme: Momentaufnahme;
  erwartet: Erwartet | null;
  neueId: number | null;
};

function beginne(daten: readonly Empfaenger[], heute: Required<Tag>, zusatz: Zusatz | undefined, adresse: number | null): Ansicht {
  const zeilen = liesZeilen(daten, heute, zusatz);
  const auswahl = { ...ALLES, aussendung: adresse };
  return { daten, heute, zeilen, auswahl, adresse, aufnahme: nimmAuf(zeilen, auswahl), erwartet: null, neueId: null };
}

/**
 * Hebt die gerade angelegte Zeile hervor, sobald sie da ist. Im neuen Modell kommen Daten und Meldung getrennt an, in
 * beliebiger Reihenfolge, deshalb fragt beides hier nach.
 */
function hebeHervor(a: Ansicht): Ansicht {
  const nummern = a.erwartet ? a.zeilen.filter(a.erwartet.passt).map(({ e }) => e.id) : [];
  if (!nummern.length) return a;
  const neueId = Math.max(...nummern);
  const neue = a.zeilen.find(({ e }) => e.id === neueId);
  const gefunden = { ...a, erwartet: null, neueId };
  if (a.aufnahme.gehalten.has(neueId)) return gefunden;
  // Eine neue Zeile soll man immer sehen, auch wenn Filter oder Suche sie verbergen.
  // Im neuen Modell bleibt der Anlass, wenn er passt: Wer Geburtstage durchgeht, soll dort bleiben.
  const auswahl = neue?.angaben && neue.anlass === a.auswahl.anlass ? { ...ALLES, anlass: neue.anlass } : ALLES;
  return { ...gefunden, auswahl, aufnahme: nimmAuf(a.zeilen, auswahl) };
}

function uebernimm(a: Ansicht, daten: readonly Empfaenger[], heute: Required<Tag>, zusatz: Zusatz | undefined): Ansicht {
  const zeilen = liesZeilen(daten, heute, zusatz);
  return hebeHervor({ ...a, daten, heute, zeilen, aufnahme: fuehreFort(a.aufnahme, zeilen, a.auswahl) });
}

function waehle(a: Ansicht, aenderung: Partial<Auswahl>): Ansicht {
  const auswahl = { ...a.auswahl, ...aenderung };
  return { ...a, auswahl, aufnahme: nimmAuf(a.zeilen, auswahl) };
}

/** Ein Link oder „Zurück“ hat die Aussendung in der Adresse gewechselt. Ein Anlass, der nicht dazu passt, fällt weg. */
function folgeAdresse(a: Ansicht, adresse: number | null, zusatz: Zusatz | undefined): Ansicht {
  if (adresse === a.auswahl.aussendung) return { ...a, adresse };
  const anlass = zusatz?.aussendungen.find(({ id }) => id === adresse)?.anlass;
  return { ...waehle(a, { aussendung: adresse, ...(anlass && anlass !== a.auswahl.anlass && { anlass: 'alle' }) }), adresse };
}

/** Die Nummer aus `?aussendung=`. Was es nicht gibt, zählt wie keine Angabe. */
function leseAussendung(roh: string | null, zusatz: Zusatz | undefined): number | null {
  return zusatz?.aussendungen.find(({ id }) => String(id) === roh)?.id ?? null;
}

/** So viele Bilder wartet `bringeFokus` höchstens, das sind etwa zwei Sekunden. */
const FOKUS_VERSUCHE = 120;

/**
 * Setzt den Fokus auf den Namen der Karte `ziel`, sobald die Zeile `weg` verschwunden ist. Mit ihr ginge er sonst verloren,
 * und wer mit der Tastatur arbeitet, begänne wieder oben. Ohne Ziel geht er an den gewählten Filter. Wer inzwischen woanders
 * ist, bleibt dort. Eine ganze Zelle zählt nicht: Dorthin setzt ihn AG Grid selbst, an die Stelle der Zeile, die weg ist. War
 * es die letzte, nimmt es den Spaltenkopf.
 */
function bringeFokus(weg: number | null, ziel: number | null) {
  const name = (id: number) => document.querySelector<HTMLElement>(`.rahmen [row-id="${id}"] .person, .eintrag[data-karte="${id}"] .person`);
  const versuche = (uebrig: number) => {
    const da = document.activeElement;
    const frei = !da || da === document.body || da.role === 'gridcell' || (ziel === null && da.role === 'columnheader');
    const feld = ziel === null ? document.querySelector<HTMLElement>('.filter[aria-pressed="true"]') : name(ziel);
    if (frei && feld && (weg === null || !name(weg))) feld.focus();
    else if (uebrig > 0) requestAnimationFrame(() => versuche(uebrig - 1));
  };
  versuche(FOKUS_VERSUCHE);
}

type Props = {
  empfaenger: Empfaenger[];
  basis: string;
  miniaturen: Readonly<Record<number, Miniaturbild>>;
  /** Die Tabelle hat das Feld `Sprache`. Ohne es bleibt jede Karte deutsch. */
  sprachfeld: boolean;
  /** Die Tabelle hat das Feld `Geburtstag`. Ohne es gibt es keine Geburtstagskarten. */
  geburtstagsfeld: boolean;
  heute: Required<Tag>;
  /** Nur im neuen Datenmodell. Ohne diese Angabe bleibt alles wie im alten. */
  neu?: Zusatz;
};

export default function VersandListe({ empfaenger, basis, miniaturen, sprachfeld, geburtstagsfeld, heute, neu }: Props) {
  const parameter = useSearchParams();
  const adresse = leseAussendung(parameter.get('aussendung'), neu);
  /** Jemand wollte eine Karte öffnen, die es nicht gibt. */
  const unbekannt = neu !== undefined && parameter.has('unbekannt');
  const [ansicht, setAnsicht] = useState(() => beginne(empfaenger, heute, neu, adresse));
  const [offen, setOffen] = useState<'' | 'neu' | 'uebernehmen'>('');
  const [gelesen, setGelesen] = useState<number | null>(null);
  const [sprachfrage, setSprachfrage] = useState<Sprachfrage | null>(null);
  const [sprachfehler, setSprachfehler] = useState('');
  const [meldung, setMeldung] = useState({ nr: 0, text: '', oben: false });
  /** Die nächste neue Zeile bekommt auch den Fokus: Der Knopf, der sie angelegt hat, ist mit seiner Zeile verschwunden. */
  const fokusFolgt = useRef(false);
  const [spaltenplatz, setSpaltenplatz] = useState<HTMLDivElement | null>(null);
  const { zeilen, auswahl, aufnahme, erwartet, neueId } = ansicht;
  // Der Server kennt die Breite nicht. `null` heißt: noch offen, also weder Tabelle noch Liste.
  const breit = useSyncExternalStore<boolean | null>(beobachteBreite, istBreit, () => null);

  // Schon beim Zeichnen statt in einem Effekt, sonst fehlte eine gehaltene Zeile für einen Augenblick.
  if (ansicht.daten !== empfaenger) setAnsicht((a) => uebernimm(a, empfaenger, heute, neu));
  if (ansicht.adresse !== adresse) setAnsicht((a) => folgeAdresse(a, adresse, neu));

  /** Neuer Filter, neue Suche oder neue Sortierung: Losgelassen wird, was nicht mehr passt. */
  const ordneNeu = useCallback((aenderung: Partial<Auswahl> = {}) => {
    setAnsicht((a) => waehle(a, aenderung));
  }, []);

  const mitAdresse = neu !== undefined;
  // Die Adresse folgt der Auswahl. So steht nach „Karte gestalten“ und „Zurück“ dieselbe Aussendung wieder da, und der Link
  // lässt sich merken. Es ist nur die Nummer, nie die Suche: Dort könnte ein Name stehen.
  useEffect(() => {
    if (!mitAdresse || auswahl.aussendung === adresse) return;
    const ziel = new URL(window.location.href);
    if (auswahl.aussendung === null) ziel.searchParams.delete('aussendung');
    else ziel.searchParams.set('aussendung', String(auswahl.aussendung));
    window.history.replaceState(null, '', ziel);
  }, [mitAdresse, auswahl.aussendung, adresse]);

  /** Eine Person oder Karte ist angelegt. Ihre Zeile kann schon da sein oder gleich kommen. */
  const erwarte = useCallback((passt: Erwartet['passt']) => setAnsicht((a) => hebeHervor({ ...a, erwartet: { passt, zurueck: true } })), []);
  /** Sonst käme die Meldung zur unbekannten Karte beim Neuladen oder Zurückgehen noch einmal. */
  const raeumeAdresse = useCallback(() => {
    const ziel = new URL(window.location.href);
    if (!ziel.searchParams.has('unbekannt')) return;
    ziel.searchParams.delete('unbekannt');
    window.history.replaceState(null, '', ziel);
  }, []);
  const melde = useCallback((text: string, oben = false) => {
    raeumeAdresse();
    setMeldung(({ nr }) => ({ nr: nr + 1, text, oben }));
  }, [raeumeAdresse]);

  const onGeloescht = useCallback<Kartenmelder['onGeloescht']>((text, id, nachbar) => {
    melde(text);
    bringeFokus(id, nachbar);
  }, [melde]);

  const onFolgekarte = useCallback<Kartenmelder['onFolgekarte']>((text, { personId, jahr }) => {
    // Oben, denn die neue Zeile steht oft ganz unten, und dort lägen ihre Knöpfe unter der Meldung.
    melde(text, true);
    fokusFolgt.current = true;
    erwarte(({ e }) => e.bezug?.personId === personId && kartenjahr(e) === jahr && !e.bezug.fest);
  }, [melde, erwarte]);

  useEffect(() => {
    if (neueId === null || !fokusFolgt.current) return;
    fokusFolgt.current = false;
    bringeFokus(null, neueId);
  }, [neueId]);

  useEffect(() => {
    if (neueId === null) return;
    const warte = setTimeout(() => setAnsicht((a) => ({ ...a, neueId: null })), HERVORGEHOBEN);
    return () => clearTimeout(warte);
  }, [neueId]);

  useEffect(() => {
    if (!erwartet?.zurueck) return;
    const warte = setTimeout(() => setAnsicht((a) => ({ ...a, erwartet: null })), NACHLAUF);
    return () => clearTimeout(warte);
  }, [erwartet]);

  const { anlass: nurAnlass, aussendung: nurAussendung } = auswahl;
  const zahlen = useMemo(() => zaehle(zeilen, { anlass: nurAnlass, aussendung: nurAussendung }), [zeilen, nurAnlass, nurAussendung]);
  const geburtstage = zeigtGeburtstage(auswahl.anlass);
  const sichtbar = useMemo(
    () => zeilen
      .filter(({ e }) => aufnahme.gehalten.has(e.id))
      .map(({ e, anlass, fehlt, stand, antwort, tag, angaben, werte }): Zeile => ({
        e, anlass, fehlt, stand, antwort, angaben, bild: miniaturen[e.id], link: e.kuerzel && `${basis}/${e.kuerzel}`,
        halt: aufnahme.halt.get(e.id) ?? werte, neu: e.id === neueId, tag: geburtstage ? tag : null,
      }))
      .sort(geburtstage ? nachGeburtstag : startordnung),
    [zeilen, aufnahme, miniaturen, basis, neueId, geburtstage],
  );

  // Nur Aussendungen, die zum gewählten Anlass passen. Alles andere führte in eine leere Liste.
  const titel = useMemo(() => aussendungstitel(neu?.aussendungen ?? []), [neu]);
  const waehlbar = (anlass: Auswahl['anlass']) => (neu?.aussendungen ?? []).filter((a) => anlass === 'alle' || a.anlass === anlass);
  const waehleAnlass = (anlass: Auswahl['anlass']) =>
    ordneNeu({ anlass, aussendung: waehlbar(anlass).some(({ id }) => id === auswahl.aussendung) ? auswahl.aussendung : null });

  return (
    <>
      {neu ? (
        <div className="tasten anfang">
          <Link className="taste" href={`/versand/aussendungen${auswahl.aussendung === null ? '' : `/${auswahl.aussendung}`}`} prefetch={false}>Empfänger auswählen</Link>
          <NeuePerson aussendungen={neu.aussendungen} namensfelder={neu.namensfelder} onAngelegt={(personId) => { raeumeAdresse(); erwarte(({ e }) => e.bezug?.personId === personId); }} />
        </div>
      ) : (
        <div className="tasten anfang">
          {MEHRERE_ANLAESSE && (
            <button type="button" className="taste" aria-expanded={offen === 'uebernehmen'} aria-controls="anlegen" onClick={() => setOffen(offen === 'uebernehmen' ? '' : 'uebernehmen')}>
              Empfänger übernehmen
            </button>
          )}
          <button type="button" className="taste haupt" aria-expanded={offen === 'neu'} aria-controls="anlegen" onClick={() => setOffen(offen === 'neu' ? '' : 'neu')}>
            + Neue Person/Familie
          </button>
        </div>
      )}
      {!neu && (
        <div id="anlegen" hidden={!offen}>
          {offen === 'uebernehmen' && <Uebernehmen zeilen={zeilen} geburtstagsfeld={geburtstagsfeld} />}
          {offen === 'neu' && (
            <Anlegen
              sprachfeld={sprachfeld}
              geburtstagsfeld={geburtstagsfeld}
              onSenden={(name) => setAnsicht((a) => {
                // Die Aktion meldet keine Nummer, deshalb der Vergleich mit den Nummern vom Abschicken. Der Name trennt die Zeile
                // von solchen, die zugleich in Baserow entstanden sind.
                const bekannt = new Set(a.zeilen.map(({ e }) => e.id));
                return { ...a, erwartet: { passt: ({ e }) => !bekannt.has(e.id) && e.name === name, zurueck: false } };
              })}
              onZurueck={() => setAnsicht((a) => ({ ...a, erwartet: a.erwartet && { ...a.erwartet, zurueck: true } }))}
            />
          )}
        </div>
      )}

      <div className="auswahl">
        <div className="zahlen" role="group" aria-label="Nach Status filtern">
          {(Object.keys(FILTER) as Filter[]).map((f) => (
            <button type="button" key={f} className="filter" aria-pressed={auswahl.filter === f} onClick={() => ordneNeu({ filter: f })}>
              {FILTER[f]} <b>{zahlen[f]}</b>
            </button>
          ))}
        </div>
        {MEHRERE_ANLAESSE && (
          <label className="anlassfilter">Anlass
            <select className="feld" value={auswahl.anlass} onChange={(ev) => waehleAnlass(ev.target.value === 'alle' ? 'alle' : leseAnlass(ev.target.value))}>
              <option value="alle">Alle</option>
              {KARTENANLAESSE.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
        )}
        {neu && neu.aussendungen.length > 0 && (
          <label className="anlassfilter">Aussendung
            <select className="feld" value={auswahl.aussendung ?? ''} onChange={(ev) => ordneNeu({ aussendung: leseAussendung(ev.target.value, neu) })}>
              <option value="">Alle</option>
              {waehlbar(auswahl.anlass).map(({ id }) => <option key={id} value={id}>{titel.get(id)}</option>)}
            </select>
          </label>
        )}
        <div className="suchen">
          <input
            className="feld"
            type="search"
            value={auswahl.suche}
            placeholder="Name, Notiz, Antwort, Sprache"
            aria-label="Suchen in Name, Notiz, Antwort und Sprache"
            autoComplete="off"
            onChange={(ev) => ordneNeu({ suche: ev.target.value })}
          />
          {/* Platz für den Knopf „Spalten“, den nur die Tabelle mitbringt. */}
          <div className="spaltenplatz" ref={setSpaltenplatz} />
        </div>
      </div>

      {sprachfehler && <p className="meldung" role="alert">{sprachfehler}</p>}
      {breit === null && <Platzhalter />}
      {breit === true && <Tabelle zeilen={sichtbar} onLies={setGelesen} onNeuOrdnen={ordneNeu} spaltenplatz={spaltenplatz} geburtstage={geburtstage} modell={neu ? 'neu' : 'alt'} onFrage={setSprachfrage} onFehler={setSprachfehler} onGeloescht={onGeloescht} onFolgekarte={onFolgekarte} />}
      {breit === false && <Kompaktliste zeilen={sichtbar} onLies={setGelesen} onFrage={setSprachfrage} onFehler={setSprachfehler} onGeloescht={onGeloescht} onFolgekarte={onFolgekarte} />}
      <AntwortDialog zeile={sichtbar.find(({ e }) => e.id === gelesen) ?? null} onSchliessen={() => setGelesen(null)} />
      {sprachfrage && <Sprachdialog frage={sprachfrage} onSchliessen={() => setSprachfrage(null)} />}
      {meldung.text && <Rueckmeldung key={meldung.nr} text={meldung.text} oben={meldung.oben} onZu={() => setMeldung(({ nr }) => ({ nr, text: '', oben: false }))} />}
      {unbekannt && <Rueckmeldung text="Diese Karte gibt es nicht oder nicht mehr." art="fehler" onZu={raeumeAdresse} />}
    </>
  );
}

const SCHLUESSEL_ANLASS = 'versand-anlass';

/** Der zuletzt beim Anlegen gewählte Anlass. Wer zwanzig Geburtstage anlegt, soll ihn nicht zwanzigmal wählen. */
function letzterAnlass(): Anlass {
  try {
    return leseAnlass(localStorage.getItem(SCHLUESSEL_ANLASS));
  } catch {
    return STANDARD_ANLASS;
  }
}

function merkeAnlass(anlass: Anlass) {
  try {
    localStorage.setItem(SCHLUESSEL_ANLASS, anlass);
  } catch {
    // Gesperrter Speicher. Die Wahl gilt dann nur, solange das Formular offen ist.
  }
}

function Anlegen({ sprachfeld, geburtstagsfeld, onSenden, onZurueck }: { sprachfeld: boolean; geburtstagsfeld: boolean; onSenden: (name: string) => void; onZurueck: () => void }) {
  const [stand, aktion, speichert] = useActionState(neuerEmpfaenger, LEER);
  // Das Formular entsteht erst nach einem Klick, also immer im Browser.
  const [gemerkt, setAnlass] = useState(letzterAnlass);
  const moeglich = (id: Anlass) => geburtstagsfeld || anlassZu(id).braucht !== 'geburtstag';
  const anlass = moeglich(gemerkt) ? gemerkt : STANDARD_ANLASS;
  const formular = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (stand.angelegt) formular.current?.reset();
  }, [stand]);

  const zurueck = useEffectEvent(onZurueck);
  useEffect(() => {
    if (stand !== LEER) zurueck();
  }, [stand]);

  // Nicht über `action`: React leert das Formular danach immer, auch nach einem Fehler.
  const sende = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (speichert) return;
    const daten = new FormData(ev.currentTarget);
    // In derselben Form, in der die Aktion den Namen speichert.
    onSenden(String(daten.get('name') ?? '').trim().replace(/\s+/g, ' ').slice(0, LAENGEN.name).trim());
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
      <label>Sprache der Karte
        <select className="feld" name="sprache" defaultValue={SPRACHEN[0].id} disabled={!sprachfeld} aria-describedby={sprachfeld ? undefined : 'sprache-gesperrt'}>
          {SPRACHEN.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
        {!sprachfeld && <small id="sprache-gesperrt">Gesperrt: In Baserow fehlt das Feld „Sprache“. Bis dahin sind alle Karten deutsch.</small>}
      </label>
      {MEHRERE_ANLAESSE && (
        <label>Anlass
          <select className="feld" name="anlass" value={anlass} onChange={(ev) => { const wahl = leseAnlass(ev.target.value); setAnlass(wahl); merkeAnlass(wahl); }}>
            {KARTENANLAESSE.map(({ id, name }) => <option key={id} value={id} disabled={!moeglich(id)}>{name}</option>)}
          </select>
          {!geburtstagsfeld && <small>Geburtstag ist gesperrt: In Baserow fehlt das Feld „Geburtstag“.</small>}
        </label>
      )}
      {anlassZu(anlass).braucht === 'geburtstag' && (
        <label>Geburtstag, das Jahr ist freiwillig
          <input className="feld" name="geburtstag" maxLength={GEBURTSTAG_LAENGE} autoComplete="off" placeholder="28.12. oder 28.12.1970" />
        </label>
      )}
      <button className="taste haupt" aria-disabled={speichert}>Anlegen</button>
      <span className="rueckmeldung breit" role="status">{speichert ? 'Wird angelegt …' : stand.angelegt && `Angelegt: ${stand.angelegt}`}</span>
      {stand.fehler && <p className="meldung breit" role="alert">{stand.fehler}</p>}
    </form>
  );
}
