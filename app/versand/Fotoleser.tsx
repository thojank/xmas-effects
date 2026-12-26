'use client';

import { useId, useRef, useState } from 'react';
import { leseFotodaten } from '@/lib/fotodaten';
import type { Sprache } from '@/lib/sprache';
import { gradText, type Ortsformular } from './Ortsfelder';

const istText = (wert: unknown): wert is string => typeof wert === 'string';

/** Fragt die eigene Route nach dem Namen. Nur hier verlassen genaue Koordinaten den Browser, das Foto nie. */
async function frageNamen(breite: number, laenge: number, sprache: Sprache): Promise<Pick<Ortsformular, 'name' | 'region' | 'land'> | null> {
  try {
    const antwort = await fetch('/versand/ort', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ breite, laenge, sprache }),
    });
    const d = antwort.ok ? (await antwort.json()) as Record<string, unknown> | null : null;
    return d && istText(d.name) && istText(d.region) && istText(d.land) ? { name: d.name, region: d.region, land: d.land } : null;
  } catch {
    return null;
  }
}

/** Füllt die Felder zum Ort aus einem Foto: Koordinaten, Höhe und Tag aus dem Foto, den Namen von einem Dienst. */
export default function Fotoleser({ sprache, aendere }: { sprache: Sprache; aendere: (teil: Partial<Ortsformular>) => void }) {
  const [meldung, setMeldung] = useState('');
  /** Zählt die Fotos. Die Antwort zu einem früheren kommt sonst über das spätere. */
  const lauf = useRef(0);
  const hinweis = useId();

  const lies = async (foto: File | undefined) => {
    if (!foto) return;
    const dieser = ++lauf.current;
    setMeldung('Das Foto wird gelesen …');
    const daten = await leseFotodaten(foto).catch(() => null);
    if (dieser !== lauf.current) return;
    if (!daten) {
      setMeldung('In diesem Foto stehen keine Ortsdaten, bitte tippe den Ort.');
      return;
    }
    const { breite, laenge, hoehe, datum } = daten;
    aendere({
      breite: gradText(breite), laenge: gradText(laenge), entfernung: undefined,
      hoehe: hoehe === undefined ? '' : String(Math.round(hoehe)), datum: datum ?? '',
    });
    setMeldung('Koordinaten übernommen, der Ortsname wird gesucht …');
    const ort = await frageNamen(breite, laenge, sprache);
    if (dieser !== lauf.current) return;
    if (ort) aendere(ort);
    setMeldung(ort ? 'Vorschlag eingetragen. Bitte prüfen, alles lässt sich ändern.' : 'Zu den Koordinaten kam kein Ortsname, bitte tippe ihn.');
  };

  return (
    <div className="fotoleser">
      <label>Aus einem Foto lesen
        <input className="feld" type="file" accept="image/*" aria-describedby={hinweis} onChange={(ev) => void lies(ev.target.files?.[0])} />
      </label>
      <small id={hinweis}>
        Das Foto bleibt in deinem Browser. Nur seine Koordinaten gehen einmal an den Dienst für den Ortsnamen,{' '}
        <a href="https://photon.komoot.io" target="_blank" rel="noreferrer">Photon von komoot</a>. Daten:{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap-Mitwirkende</a>.
      </small>
      <span role="status">{meldung}</span>
    </div>
  );
}
