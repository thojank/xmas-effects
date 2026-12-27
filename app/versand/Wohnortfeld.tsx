'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { Kartenstand } from '@/lib/karte';
import { koordinaten, lesePunkt, ortszahlen, type Ortstreffer, type Wohnort } from '@/lib/ort';
import { useOrtssuche, type Suchhinweise } from './ortssuche';
import Trefferliste, { Dienstangabe } from './Trefferliste';

/** Reicht für eine ganze Adresse. Was davon hinausgeht, kürzt der Server. */
const EINGABE_LAENGE = 200;

const HINWEISE: Suchhinweise = {
  ohneOrt: 'Bitte nur den Ort tippen, ohne Straße und Hausnummer.',
  gestoert: 'Die Karte läuft auch ohne Wohnort.',
};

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

/** Der Wohnort in „Karte gestalten“. Dort sagt er dazu, was aus ihm auf dieser Karte wird. */
export default function Wohnortfeld({ stand, aendere }: {
  /** Der Stand, wie er gespeichert würde. */
  stand: Pick<Kartenstand, 'typ' | 'sprache' | 'einstellung'>;
  aendere: (wohnort: Wohnort | null) => void;
}) {
  const { wohnort } = stand.einstellung;
  return (
    <Wohnortsuche
      wohnort={wohnort}
      titel="Wohnort des Empfängers"
      zusatz={wohnort ? entfernungstext(stand) : ''}
      uebernommen="Wohnort übernommen. Erst „Speichern“ macht ihn fest."
      entfernt="Wohnort entfernt. Erst „Speichern“ macht es fest."
      aendere={aendere}
    />
  );
}

/** Sucht einen Wohnort und hält den gewählten fest. Gespeichert werden nur Name und gerundete Lage. */
export function Wohnortsuche({ wohnort, titel, zusatz = '', uebernommen, entfernt, aendere }: {
  wohnort: Wohnort | null;
  titel: string;
  /** Steht unter dem gewählten Wohnort. */
  zusatz?: string;
  /** Meldung nach der Wahl und nach dem Entfernen. */
  uebernommen: string;
  entfernt: string;
  aendere: (wohnort: Wohnort | null) => void;
}) {
  const [eingabe, setEingabe] = useState('');
  const { treffer, meldung, melde, sucht, suche, verwirf } = useOrtssuche(HINWEISE);
  const feld = useRef<HTMLInputElement>(null);
  const gewaehlt = useRef<HTMLParagraphElement>(null);
  /** Wohin der Fokus geht, wenn der gedrückte Knopf verschwindet. */
  const fokus = useRef<'' | 'feld' | 'gewaehlt'>('');
  const id = useId();

  const text = eingabe.trim();

  useEffect(() => {
    if (fokus.current) (fokus.current === 'feld' ? feld : gewaehlt).current?.focus();
    fokus.current = '';
  }, [wohnort]);

  // Kein eigenes Formular, wie bei „Selbst schreiben“. Die Eingabetaste sucht und speichert nicht.
  const taste = (ev: KeyboardEvent) => {
    if (ev.key !== 'Enter' || ev.nativeEvent.isComposing) return;
    ev.preventDefault();
    void suche(text);
  };

  const waehle = ({ name, breite, laenge }: Ortstreffer) => {
    verwirf();
    fokus.current = 'gewaehlt';
    setEingabe('');
    melde(uebernommen);
    aendere({ name, breite, laenge });
  };

  const entferne = () => {
    fokus.current = 'feld';
    melde(entfernt);
    aendere(null);
  };

  return (
    <div className="ortssuche wohnort" role="group" aria-labelledby={`${id}-titel`}>
      <label id={`${id}-titel`} htmlFor={`${id}-feld`}>{titel}</label>
      {wohnort && (
        <div className="gewaehlt">
          <p ref={gewaehlt} tabIndex={-1}>
            <strong>{wohnort.name}</strong> <span>{koordinaten(wohnort, 'de')}</span>
            {zusatz && <small>{zusatz}</small>}
          </p>
          <button type="button" className="taste" onClick={entferne}>Entfernen<span className="nur-vorleser">: {wohnort.name}</span></button>
        </div>
      )}
      <div className="suchzeile">
        <input
          ref={feld} id={`${id}-feld`} className="feld" maxLength={EINGABE_LAENGE} autoComplete="off" enterKeyHint="search" aria-describedby={`${id}-hinweis`}
          placeholder={wohnort ? 'Anderen Ort suchen' : 'freiwillig, nur der Ort'} value={eingabe} onChange={(ev) => setEingabe(ev.target.value)} onKeyDown={taste}
        />
        <button type="button" className="taste" aria-disabled={!text || text === sucht} onClick={() => void suche(text)}>Suchen</button>
      </div>
      <span role="status">{meldung}</span>
      <Trefferliste treffer={treffer} waehle={waehle} />
      <small id={`${id}-hinweis`}>
        {text && !sucht && <b>„{text}“ ist getippt, aber nicht gewählt, und wird nicht gespeichert. </b>}
        Auf der Karte steht nur die Entfernung, nie der Wohnort. Beim Suchen fallen Postleitzahl und Teile mit Hausnummer weg, der Rest
        geht einmal an <Dienstangabe />
      </small>
    </div>
  );
}
