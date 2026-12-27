'use client';

import { useEffect, useOptimistic, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { eigeneTexte } from '@/lib/eigentexte';
import { standVon } from '@/lib/karte';
import { STANDARD_SPRACHE, sprachName, type Sprache } from '@/lib/sprache';
import type { Empfaenger, Zustand } from '@/lib/typen';
import { setzeSprache } from './aktionen';
import { istDraussen, type Sprachfrage } from './Sprachfrage';
import Sprachwahl from './Sprachwahl';
import { laesstSichZeigen } from './zeilen';

/** Was die Übersicht beisteuert. Dialog und Fehler stehen dort, in einer Zelle der Tabelle wäre kein Platz. */
export type Sprachmelder = {
  onFrage: (frage: Sprachfrage) => void;
  /** Leer nimmt die Meldung zurück. */
  onFehler: (text: string) => void;
};

/**
 * Ob die Wahl gleich gelten darf. Im neuen Modell zählen nur Texte, die an dieser Karte hängen, geerbte rechnet der Server neu.
 * Was schon beim Empfänger ist, ändert sich dort nur bewusst, also in der Gestaltung.
 */
const giltSofort = (e: Empfaenger, zustand: Zustand) =>
  (e.bezug ? e.bezug.eigeneTexte === 0 && !e.bezug.fest && !istDraussen(zustand) : eigeneTexte(standVon(e)).length === 0);

/**
 * Sprache einer Karte in der Übersicht. Ohne eigene Texte speichert die Wahl sofort. Mit eigenen Texten führt sie in die
 * Gestaltung, denn erst dort ist zu sehen, was in der alten Sprache stehen bliebe.
 */
export default function Sprachwechsel({ e, zustand, onFrage, onFehler }: { e: Empfaenger; zustand: Zustand } & Sprachmelder) {
  const router = useRouter();
  const [laeuft, starte] = useTransition();
  const [meldung, setMeldung] = useState('');
  // Das Feld springt sofort um und fällt zurück, wenn das Speichern scheitert.
  const [sprache, setSprache] = useOptimistic(e.sprache ?? STANDARD_SPRACHE);

  useEffect(() => {
    if (!meldung) return;
    const warte = setTimeout(() => setMeldung(''), 5000);
    return () => clearTimeout(warte);
  }, [meldung]);

  const waehle = (neu: Sprache) => {
    setMeldung('');
    onFehler('');
    const sofort = giltSofort(e, zustand);
    const ja = () => starte(async () => {
      setSprache(neu);
      if (!sofort) {
        router.push(`/versand/${e.id}?sprache=${neu}`);
        return;
      }
      const fehler = await setzeSprache(e.id, neu).catch(() => 'Der Server ist nicht erreichbar.');
      setMeldung(fehler ? 'Nicht gespeichert' : `Gespeichert: ${sprachName(neu)}`);
      if (fehler) onFehler(`Die Sprache von „${e.name}“ ist nicht geändert. ${fehler}`);
    });
    if (istDraussen(zustand)) onFrage({ name: e.name, zustand, sprache: neu, sofort, ja });
    else ja();
  };

  // Eine Karte, die sich nicht zeigen lässt, lässt sich auch nicht gestalten.
  if (!laesstSichZeigen(e)) return <span className="sprachwechsel">{sprachName(e.sprache ?? STANDARD_SPRACHE)}</span>;

  return (
    <span className="sprachwechsel">
      <Sprachwahl sprache={sprache} feldDa={e.sprache !== null} wartet={laeuft} waehle={waehle} name={`Sprache der Karte für ${e.name}`} />
      <small role="status">{e.sprache === null ? 'gesperrt, das Feld fehlt' : laeuft ? 'Einen Moment …' : meldung}</small>
    </span>
  );
}
