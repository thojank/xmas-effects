'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { Kartenstand } from '@/lib/karte';
import { koordinaten, leseTreffer, lesePunkt, ortszahlen, type Ortstreffer, type Wohnort } from '@/lib/ort';

/** Reicht für eine ganze Adresse. Was davon hinausgeht, kürzt der Server. */
const EINGABE_LAENGE = 200;

const GESTOERT = 'Die Ortssuche ist abgeschaltet oder antwortet nicht. Die Karte läuft auch ohne Wohnort.';

type Fund = { gesucht: string; treffer: readonly Ortstreffer[] };

/** Fragt die eigene Route, als POST, damit der Ort in keiner Adresse steht. `null` heißt: abgeschaltet oder gestört. */
async function frageOrte(eingabe: string): Promise<Fund | null> {
  try {
    const antwort = await fetch('/versand/ort/suche', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ eingabe }),
    });
    const d = antwort.ok ? (await antwort.json()) as Record<string, unknown> | null : null;
    return d && typeof d.gesucht === 'string' && Array.isArray(d.treffer)
      ? { gesucht: d.gesucht, treffer: d.treffer.flatMap((roh) => leseTreffer(roh) ?? []) }
      : null;
  } catch {
    return null;
  }
}

function meldungZu(fund: Fund | null): string {
  if (!fund) return GESTOERT;
  const { gesucht, treffer: { length: anzahl } } = fund;
  if (!gesucht) return 'Bitte nur den Ort tippen, ohne Straße und Hausnummer. Es wurde nichts gesucht.';
  if (!anzahl) return `Kein Ort zu „${gesucht}“ gefunden.`;
  return anzahl === 1 ? `Ein Ort zu „${gesucht}“ gefunden. Bitte bestätigen.` : `${anzahl} Orte zu „${gesucht}“ gefunden. Bitte einen wählen.`;
}

/** Was aus dem Wohnort auf der Karte wird, oder warum nichts. */
function entfernungstext(stand: Pick<Kartenstand, 'typ' | 'sprache' | 'einstellung'>): string {
  const { ort, zahlen, szenen } = stand.einstellung;
  if (!ort) return 'Keine Entfernung: Es fehlt noch der Urlaubsort.';
  if (!lesePunkt(ort.breite, ort.laenge)) return 'Keine Entfernung: Dem Urlaubsort fehlen Breite und Länge.';
  const zahl = ortszahlen(stand).find(({ id }) => id === 'entfernung');
  if (!zahl) return 'Keine Entfernung: Bis zum Urlaubsort sind es weniger als zehn Kilometer.';
  // Der Haken allein reicht nicht. Mit der letzten Zahl fällt auch der Stil „Zahlen“ weg, und er kommt nicht von selbst zurück.
  const fehlt = !zahlen.some((wahl) => 'id' in wahl && wahl.id === zahl.id) ? 'unter „Zahlen“ fehlt der Haken'
    : !szenen.includes('zahlen') ? 'der Stil „Zahlen“ ist nicht gewählt'
      : '';
  return `Entfernung: „${zahl.zeile}“.${fehlt && ` Die Zeile steht noch nicht auf der Karte, ${fehlt}.`}`;
}

/** Sucht den Wohnort des Empfängers und hält den gewählten fest. Gespeichert werden nur Name und gerundete Lage. */
export default function Wohnortfeld({ stand, aendere }: {
  /** Der Stand, wie er gespeichert würde. */
  stand: Pick<Kartenstand, 'typ' | 'sprache' | 'einstellung'>;
  aendere: (wohnort: Wohnort | null) => void;
}) {
  const { wohnort } = stand.einstellung;
  const [eingabe, setEingabe] = useState('');
  const [treffer, setTreffer] = useState<readonly Ortstreffer[]>([]);
  const [meldung, setMeldung] = useState('');
  /** Der Text, dessen Antwort noch aussteht, sonst leer. */
  const [sucht, setSucht] = useState('');
  /** Zählt die Suchen. Die Antwort zu einer früheren kommt sonst über die spätere. */
  const lauf = useRef(0);
  const unterwegs = useRef('');
  const feld = useRef<HTMLInputElement>(null);
  const gewaehlt = useRef<HTMLParagraphElement>(null);
  /** Wohin der Fokus geht, wenn der gedrückte Knopf verschwindet. */
  const fokus = useRef<'' | 'feld' | 'gewaehlt'>('');
  const id = useId();

  const text = eingabe.trim();
  // Eine andere Suche darf eine laufende ablösen, dieselbe noch einmal nicht.
  const gesperrt = !text || text === sucht;

  useEffect(() => {
    if (fokus.current) (fokus.current === 'feld' ? feld : gewaehlt).current?.focus();
    fokus.current = '';
  }, [wohnort]);

  const beende = () => {
    unterwegs.current = '';
    setSucht('');
  };

  const suche = async () => {
    if (!text || text === unterwegs.current) return;
    const dieser = ++lauf.current;
    unterwegs.current = text;
    setSucht(text);
    setTreffer([]);
    setMeldung('Der Ort wird gesucht …');
    const fund = await frageOrte(text);
    if (dieser !== lauf.current) return;
    beende();
    setTreffer(fund?.treffer ?? []);
    setMeldung(meldungZu(fund));
  };

  // Kein eigenes Formular, wie bei „Selbst schreiben“. Die Eingabetaste sucht und speichert nicht.
  const taste = (ev: KeyboardEvent) => {
    if (ev.key !== 'Enter' || ev.nativeEvent.isComposing) return;
    ev.preventDefault();
    void suche();
  };

  const waehle = ({ name, breite, laenge }: Ortstreffer) => {
    lauf.current += 1;
    beende();
    fokus.current = 'gewaehlt';
    setEingabe('');
    setTreffer([]);
    setMeldung('Wohnort übernommen. Erst „Speichern“ macht ihn fest.');
    aendere({ name, breite, laenge });
  };

  const entferne = () => {
    fokus.current = 'feld';
    setMeldung('Wohnort entfernt. Erst „Speichern“ macht es fest.');
    aendere(null);
  };

  return (
    <div className="wohnort" role="group" aria-labelledby={`${id}-titel`}>
      <label id={`${id}-titel`} htmlFor={`${id}-feld`}>Wohnort des Empfängers</label>
      {wohnort && (
        <div className="gewaehlt">
          <p ref={gewaehlt} tabIndex={-1}>
            <strong>{wohnort.name}</strong> <span>{koordinaten(wohnort, 'de')}</span>
            <small>{entfernungstext(stand)}</small>
          </p>
          <button type="button" className="taste" onClick={entferne}>Entfernen<span className="nur-vorleser">: {wohnort.name}</span></button>
        </div>
      )}
      <div className="suchzeile">
        <input
          ref={feld} id={`${id}-feld`} className="feld" maxLength={EINGABE_LAENGE} autoComplete="off" enterKeyHint="search" aria-describedby={`${id}-hinweis`}
          placeholder={wohnort ? 'Anderen Ort suchen' : 'freiwillig, nur der Ort'} value={eingabe} onChange={(ev) => setEingabe(ev.target.value)} onKeyDown={taste}
        />
        <button type="button" className="taste" aria-disabled={gesperrt} onClick={() => void suche()}>Suchen</button>
      </div>
      <span role="status">{meldung}</span>
      {treffer.length > 0 && (
        <ul role="list" aria-label="Gefundene Orte">
          {treffer.map((ort) => (
            <li key={JSON.stringify(ort)}>
              <button type="button" className="taste" onClick={() => waehle(ort)}>
                <strong>{ort.name}</strong> <small>{[ort.region, ort.land].filter(Boolean).join(', ')}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      <small id={`${id}-hinweis`}>
        {text && !sucht && <b>„{text}“ ist getippt, aber nicht gewählt, und wird nicht gespeichert. </b>}
        Auf der Karte steht nur die Entfernung, nie der Wohnort. Beim Suchen fallen Postleitzahl und Teile mit Hausnummer weg, der Rest
        geht einmal an{' '}
        <a href="https://photon.komoot.io" target="_blank" rel="noreferrer">Photon von komoot</a>. Daten:{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap-Mitwirkende</a>.
      </small>
    </div>
  );
}
