'use client';

import { useId } from 'react';
import type { ChangeEvent } from 'react';
import { ORT_LAENGE, leseDatum, leseOrt, lesePunkt, rundeGrad, type Ort } from '@/lib/ort';

/** Die Angaben zum Ort, wie getippt. Zahlen sind Text, sonst ließe sich „36,“ auf dem Weg zu „36,75“ nicht schreiben. */
export type Ortsformular = Record<'name' | 'region' | 'land' | 'breite' | 'laenge' | 'hoehe' | 'datum', string> & {
  ebene: Ort['ebene'];
  /** Rechnet der Server. Mit neuen Koordinaten gilt sie nicht mehr. */
  entfernung?: number;
};

const LEER: Ortsformular = { name: '', region: '', land: '', ebene: 'ort', breite: '', laenge: '', hoehe: '', datum: '' };

const alsText = (zahl: number | undefined, stellen = 0) => (zahl === undefined ? '' : zahl.toFixed(stellen).replace('.', ','));
const alsZahl = (text: string) => (/^\s*[-−]?\d+([.,]\d+)?\s*$/.test(text) ? Number(text.trim().replace('−', '-').replace(',', '.')) : undefined);

export function alsOrtsformular(ort: Ort | null): Ortsformular {
  if (!ort) return LEER;
  // Die Entfernung zum Empfänger ist keine Angabe zum Tippen. `alsEingaben` rechnet sie aus Ort und Wohnort.
  const { zumEmpfaenger: _gerechnet, ...angaben } = ort;
  return {
    ...LEER, ...angaben,
    breite: alsText(ort.breite, 2), laenge: alsText(ort.laenge, 2), hoehe: alsText(ort.hoehe), datum: ort.datum ?? '', entfernung: ort.entfernung,
  };
}

/** Der Ort in der Form, in der er gespeichert wird. `null` ohne Namen. */
export function ortAus(f: Ortsformular): Ort | null {
  return leseOrt({ ...f, breite: alsZahl(f.breite), laenge: alsZahl(f.laenge), hoehe: alsZahl(f.hoehe) });
}

/** Koordinaten aus einem Foto oder der Ortssuche, gerundet, wie sie im Feld stehen. */
export const gradText = (grad: number) => alsText(rundeGrad(grad), 2);

/** Breite und Länge sind da und stimmen. */
export const hatLage = (f: Ortsformular) => lesePunkt(alsZahl(f.breite), alsZahl(f.laenge)) !== null;

/** Alle Angaben zum Ort zum Tippen. Nur der Name muss sein, in einer Grundgestaltung nicht einmal der. */
export default function Ortsfelder({ ort, aendere, freiwillig = false }: { ort: Ortsformular; aendere: (teil: Partial<Ortsformular>) => void; freiwillig?: boolean }) {
  const id = useId();
  const [breite, laenge, hoehe] = [alsZahl(ort.breite), alsZahl(ort.laenge), alsZahl(ort.hoehe)];
  const eineHalbe = Boolean(ort.breite.trim()) !== Boolean(ort.laenge.trim());
  const falsch = {
    breite: ort.breite.trim() !== '' && !lesePunkt(breite, 0),
    laenge: ort.laenge.trim() !== '' && !lesePunkt(0, laenge),
    hoehe: ort.hoehe.trim() !== '' && leseOrt({ name: 'x', hoehe })?.hoehe === undefined,
    datum: ort.datum !== '' && !leseDatum(ort.datum),
  };
  const text = (feld: 'name' | 'region' | 'land') => ({
    className: 'feld', maxLength: ORT_LAENGE, autoComplete: 'off', value: ort[feld],
    onChange: (ev: ChangeEvent<HTMLInputElement>) => aendere({ [feld]: ev.target.value }),
  });
  /** Beim Verlassen steht da, was gespeichert wird. */
  const runde = (feld: 'breite' | 'laenge', grad: number | undefined) => {
    if (grad !== undefined && !falsch[feld] && gradText(grad) !== ort[feld]) aendere({ [feld]: gradText(grad) });
  };
  return (
    <div className="formular ortsfelder">
      <label>Ort
        <input {...text('name')} required={!freiwillig} aria-invalid={!freiwillig && !ort.name.trim()} placeholder="Zum Beispiel: Nerja" />
      </label>
      <label>Region oder Landschaft
        <input {...text('region')} placeholder="freiwillig" />
      </label>
      <label>Land
        <input {...text('land')} placeholder="freiwillig" />
      </label>
      <label>Groß im Auftakt
        <select className="feld" value={ort.region.trim() ? ort.ebene : 'ort'} disabled={!ort.region.trim()} onChange={(ev) => aendere({ ebene: ev.target.value === 'region' ? 'region' : 'ort' })}>
          <option value="ort">Der Ort{ort.name.trim() && `, „${ort.name.trim()}“`}</option>
          <option value="region">Die Region{ort.region.trim() && `, „${ort.region.trim()}“`}</option>
        </select>
      </label>
      <label>Breite in Grad
        <input
          className="feld" inputMode="text" autoComplete="off" placeholder="51,80, im Süden mit Minus" value={ort.breite} aria-invalid={falsch.breite} aria-describedby={`${id}-lage`}
          onChange={(ev) => aendere({ breite: ev.target.value, entfernung: undefined })} onBlur={() => runde('breite', breite)}
        />
      </label>
      <label>Länge in Grad
        <input
          className="feld" inputMode="text" autoComplete="off" placeholder="10,33, im Westen mit Minus" value={ort.laenge} aria-invalid={falsch.laenge} aria-describedby={`${id}-lage`}
          onChange={(ev) => aendere({ laenge: ev.target.value, entfernung: undefined })} onBlur={() => runde('laenge', laenge)}
        />
      </label>
      <label>Höhe in Metern
        <input className="feld" inputMode="text" autoComplete="off" placeholder="freiwillig" value={ort.hoehe} aria-invalid={falsch.hoehe} onChange={(ev) => aendere({ hoehe: ev.target.value })} />
      </label>
      <label>Datum
        <input className="feld" type="date" value={ort.datum} aria-invalid={falsch.datum} onChange={(ev) => aendere({ datum: ev.target.value })} />
      </label>
      <small id={`${id}-lage`} className="breit">
        {Object.values(falsch).some(Boolean)
          ? 'Eine Angabe passt nicht. Sie fehlt auf der Karte, bis sie stimmt.'
          : eineHalbe
            ? 'Breite und Länge zählen nur zusammen.'
            : 'Koordinaten haben zwei Nachkommastellen, das ist etwa ein Kilometer. Genauer wird nichts gespeichert.'}
      </small>
    </div>
  );
}
