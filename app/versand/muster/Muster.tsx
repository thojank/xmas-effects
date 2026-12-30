'use client';

import Link from 'next/link';
import { Fragment, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { FARBVORLAGEN } from '@/lib/farben';
import { schreiberVon } from '@/lib/absender';
import { ANLAESSE, STANDARD_ANLASS, anlassZu } from '@/lib/anlass';
import { LAENGEN, fuerKarte, gerechneteZahlen, linktexte } from '@/lib/karte';
import { schriftZu } from '@/lib/schriften';
import { SPRACHEN } from '@/lib/sprache';
import Absenderwahl from '../Absenderwahl';
import Farbwahl from '../Farbwahl';
import Freitextfelder from '../Freitextfelder';
import Schriftwahl from '../Schriftwahl';
import Stoffwahl from '../Stoffwahl';
import Briefkachel from './Briefkachel';
import Grossansicht from './Grossansicht';
import Kachel, { kachelId } from './Kachel';
import { FORMATE, MUSTERBILDER, SCHNELLWAHL, alsAdresse, formatName, gezeigterName, jahrFuer, leseStand, musterkarte, ortFuer, stationenFuer, tagFuer, type Stand } from './stand';
import { PROBEVORSCHLAEGE } from './probestoff';
import { useVorlage } from './useVorlage';

/** Safari erlaubt nur rund 100 neue Adressen in 30 Sekunden, der Farbwähler liefert beim Ziehen weit mehr. */
const WARTE_ADRESSE = 400;

const WENIGER_BEWEGUNG = '(prefers-reduced-motion: reduce)';
const hoereBewegung = (melde: () => void) => {
  const wunsch = window.matchMedia(WENIGER_BEWEGUNG);
  wunsch.addEventListener('change', melde);
  return () => wunsch.removeEventListener('change', melde);
};

export default function Muster({ anfang }: { anfang: Stand }) {
  const [stand, setStand] = useState(anfang);
  /** Stand für das Vorschaubild. Folgt mit Abstand, damit der Farbwähler beim Ziehen nicht je Schritt ein Bild abruft. */
  const [gebremst, setGebremst] = useState(anfang);
  /** Aufgeklappte Auswahl auf schmalen Geräten. Am Rechner stehen beide immer offen. */
  const [offen, setOffen] = useState<'farben' | 'schrift' | 'stoff' | 'freitext' | null>(null);
  const ruhig = useSyncExternalStore(hoereBewegung, () => window.matchMedia(WENIGER_BEWEGUNG).matches, () => false);
  const { schrift, anlass, sprache, absender, freitext, stoff, ort, tag, jahr, farben, t, gross, format } = stand;
  const name = gezeigterName(stand.name);
  const aendere = (teil: Partial<Stand>) => setStand((bisher) => ({ ...bisher, ...teil }));

  // Derselbe Weg wie bei einer echten Karte, damit Sprüche, Hinweise und Absender übereinstimmen.
  const muster = useMemo(() => musterkarte({ name, anlass, sprache, absender, freitext, stoff, ort, tag, jahr, farben, schrift }), [name, anlass, sprache, absender, freitext, stoff, ort, tag, jahr, farben, schrift]);
  const karte = useMemo(() => fuerKarte(muster), [muster]);
  const { titel, beschreibung } = linktexte(muster);
  const { vorlage, laedt } = useVorlage(karte, MUSTERBILDER[anlass]);
  const stationen = stationenFuer(muster);

  // Nach „Zurück“ im Browser kommt der Stand der ersten Adresse, gültig ist aber die nachgeführte.
  useEffect(() => {
    setStand(leseStand(Object.fromEntries(new URLSearchParams(window.location.search))));
  }, []);

  useEffect(() => {
    const warte = setTimeout(() => {
      const adresse = alsAdresse(stand);
      if (adresse !== window.location.search) window.history.replaceState(null, '', adresse);
      setGebremst(stand);
    }, WARTE_ADRESSE);
    return () => clearTimeout(warte);
  }, [stand]);

  const offeneStation = stationen.find(({ id }) => id === gross);
  const farbname = FARBVORLAGEN.find((v) => v.grund === farben.grund && v.schrift === farben.schrift)?.name ?? 'eigene';
  const bild = { karte, vorlage, t, ruhig, format };

  return (
    <div className="versand muster">
      <header>
        {/* Vorausladen fragte schon beim Öffnen des Bogens die Seite mit den Empfängern ab. */}
        <Link href="/versand" prefetch={false}>← Übersicht</Link>
        <h1>Musterbogen</h1>
        <p>Alle Bilder der Karte nebeneinander. Ein Tipp zeigt eines groß. Hier wird nichts gespeichert, die Auswahl steht in der Adresse.</p>
      </header>

      <div className="muster-pult">
        <div className="muster-namen">
          <label htmlFor="muster-name">Testname</label>
          <input
            id="muster-name"
            className="feld"
            autoComplete="off"
            maxLength={LAENGEN.name}
            placeholder={gezeigterName('')}
            value={stand.name}
            onChange={(ev) => aendere({ name: ev.target.value })}
          />
          <div className="chips" role="group" aria-label="Schnellwahl für den Testnamen">
            {SCHNELLWAHL.map((wahl) => (
              <button key={wahl} type="button" className="chip" aria-pressed={wahl === name} onClick={() => aendere({ name: wahl })}>{wahl}</button>
            ))}
          </div>
          <label>Absender
            <Absenderwahl absender={absender} aendere={(neu) => aendere({ absender: neu })} />
          </label>
        </div>
        <Klappe titel="Farben" wert={farbname} offen={offen === 'farben'} schalte={() => setOffen(offen === 'farben' ? null : 'farben')}>
          <Farbwahl farben={farben} aendere={(neu) => aendere({ farben: neu })} />
        </Klappe>
        <Klappe titel="Schrift" wert={schriftZu(schrift).name} offen={offen === 'schrift'} schalte={() => setOffen(offen === 'schrift' ? null : 'schrift')}>
          <Schriftwahl name={name} schrift={schrift} aendere={(id) => aendere({ schrift: id })} />
        </Klappe>
        {anlassZu(anlass).stoff && (
          <Klappe titel="Inhalte" wert="Vorschläge und Auswahl" offen={offen === 'stoff'} schalte={() => setOffen(offen === 'stoff' ? null : 'stoff')}>
            <Stoffwahl
              stand={stoff}
              ohneWahl=""
              vorschlaege={anlass === 'probe' ? PROBEVORSCHLAEGE : undefined}
              zahlen={gerechneteZahlen(muster)}
              aendere={(teil) => setStand((bisher) => ({ ...bisher, stoff: { ...bisher.stoff, ...teil } }))}
            />
          </Klappe>
        )}
        <Klappe titel="Freie Seiten" wert="Eigene Zeilen als Plakat" offen={offen === 'freitext'} schalte={() => setOffen(offen === 'freitext' ? null : 'freitext')}>
          <Freitextfelder freitext={freitext} aendere={(neu) => aendere({ freitext: neu })} />
        </Klappe>
      </div>

      <main>
        <div className="muster-zeit">
          {ruhig && t === null
            ? <p>Dein Gerät wünscht weniger Bewegung. Alle Kacheln zeigen ihr Standbild.</p>
            : (
              <button type="button" className="taste" onClick={() => aendere({ t: t === null ? 'ruhe' : null })}>
                {t === null ? 'Standbilder zeigen' : 'Bewegung starten'}
              </button>
            )}
          {typeof t === 'number' && <p>Festes Bild bei t = {String(t).replace('.', ',')}</p>}
          <div className="chips" role="group" aria-label="Größe der Karte in Pixeln">
            {FORMATE.map((wahl) => (
              <button key={wahl.name} type="button" className="chip" aria-pressed={formatName(wahl) === formatName(format)} onClick={() => aendere({ format: { b: wahl.b, h: wahl.h } })}>{wahl.name}</button>
            ))}
          </div>
          <div className="chips" role="group" aria-label="Anlass der Karte">
            {ANLAESSE.map((wahl) => (
              <button key={wahl.id} type="button" className="chip" aria-pressed={wahl.id === anlass} onClick={() => aendere({ anlass: wahl.id, ort: ortFuer(wahl.id, ort), tag: tagFuer(wahl.id, tag), jahr: jahrFuer(wahl.id, jahr) })}>{wahl.name}</button>
            ))}
          </div>
          <div className="chips" role="group" aria-label="Sprache der Karte">
            {SPRACHEN.map((wahl) => (
              <button key={wahl.id} type="button" className="chip" aria-pressed={wahl.id === sprache} onClick={() => aendere({ sprache: wahl.id })}>{wahl.name}</button>
            ))}
          </div>
          <Link href={`/versand/muster/fusskante${alsAdresse({ ...gebremst, gross: null })}`} prefetch={false}>Fußkante prüfen</Link>
        </div>
        <div role="status">
          {vorlage && !vorlage.umriss && (
            <p className="meldung">Die Umrisse für {schriftZu(vorlage.schrift).name} ließen sich nicht laden. Zu sehen ist das Ersatzplakat.</p>
          )}
        </div>
        <figure className="muster-vorschau">
          {/* Kein next/image: Das Bild entsteht je Anfrage auf dem Server und soll unverändert ankommen. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/versand/muster/vorschaubild${alsAdresse({ ...gebremst, t: null, gross: null, brief: 'kurz' })}`} width={1200} height={630} alt={`Vorschaubild für ${gezeigterName(gebremst.name)}`} />
          <figcaption>{titel}<small>{beschreibung}</small></figcaption>
        </figure>
        <ul className="muster-bogen" aria-busy={laedt}>
          {stationen.map((station) => (
            <Fragment key={station.id}>
              <Kachel {...station} {...bild} verdeckt={gross !== null} oeffne={() => aendere({ gross: station.id })} />
              {station.id === 'auftakt' && <Briefkachel karte={karte} mitLaengen={anlass === STANDARD_ANLASS && schreiberVon(absender) === 'mehrere'} laenge={stand.brief} waehle={(brief) => aendere({ brief })} format={format} />}
            </Fragment>
          ))}
        </ul>
      </main>

      {offeneStation && (
        <Grossansicht
          key={offeneStation.id}
          {...offeneStation}
          {...bild}
          geschlossen={() => {
            aendere({ gross: null });
            document.getElementById(kachelId(offeneStation.id))?.focus();
          }}
        />
      )}
    </div>
  );
}

function Klappe({ titel, wert, offen, schalte, children }: {
  titel: string;
  wert: string;
  offen: boolean;
  schalte: () => void;
  children: ReactNode;
}) {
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
