// Stand des Labors und seine Adresse. Name, Schrift, Farben, Zeit und Format kommen vom Musterbogen, dazu die
// Reglerwerte je Experiment (`feld.dichte=24`), der Weg der Unschärfe (`walze.weg=webgl`, oder `weg=css` für alle)
// und die Großansicht (`gross=feld`). Läuft auf dem Server und im Browser.

import type { Weg } from '@/components/labor/unschaerfe/vertrag';
import { STANDARD_WEG, leseWeg } from '@/components/labor/unschaerfe/wege';
import { leseWerte, standardwerte, type Experiment, type Werte } from '@/components/labor/vertrag';
import { alsAdresse, leseStand, type Stand } from '../muster/stand';

export type Laborstand = {
  /** Name, Schrift, Farben, Zeit und Format. `gross` und `brief` des Musterbogens bleiben hier ungenutzt. */
  bogen: Stand;
  /** Experiment der Großansicht. */
  gross: string | null;
  /** Geprüfte Werte je Experiment. */
  werte: Readonly<Record<string, Werte>>;
  /** Weg der Unschärfe je Experiment. */
  wege: Readonly<Record<string, Weg>>;
};

type Roh = Record<string, string | string[] | undefined>;
const einzeln = (wert: string | string[] | undefined) => (Array.isArray(wert) ? wert[0] : wert);

/** Ergibt immer einen gültigen Stand. Ungültiges fällt je Angabe auf die Vorgabe zurück. */
export function leseLaborstand(roh: Roh, experimente: readonly Experiment[]): Laborstand {
  const werte: Record<string, Werte> = {};
  const wege: Record<string, Weg> = {};
  const fuerAlle = leseWeg(einzeln(roh.weg)) ?? STANDARD_WEG;
  for (const experiment of experimente) {
    wege[experiment.id] = leseWeg(einzeln(roh[`${experiment.id}.weg`])) ?? fuerAlle;
    const eigene = Object.fromEntries([...experiment.regler, ...(experiment.wahlen ?? [])].map(({ id }) => [id, einzeln(roh[`${experiment.id}.${id}`])]));
    werte[experiment.id] = leseWerte(experiment, eigene);
  }
  const gross = einzeln(roh.gross);
  return {
    bogen: { ...leseStand(roh), gross: null, brief: 'kurz' },
    gross: experimente.find(({ id }) => id === gross)?.id ?? null,
    werte,
    wege,
  };
}

/** Gegenstück zu `leseLaborstand`, mit führendem Fragezeichen. Werte auf Standard stehen nicht in der Adresse. */
export function alsLaboradresse({ bogen, gross, werte, wege }: Laborstand, experimente: readonly Experiment[]): string {
  const angaben = new URLSearchParams(alsAdresse({ ...bogen, gross: null, brief: 'kurz' }));
  if (gross) angaben.set('gross', gross);
  for (const experiment of experimente) {
    const standard = standardwerte(experiment);
    if (experiment.weich && wege[experiment.id] !== STANDARD_WEG) angaben.set(`${experiment.id}.weg`, wege[experiment.id]);
    for (const [id, wert] of Object.entries(werte[experiment.id] ?? {})) {
      if (wert !== standard[id]) angaben.set(`${experiment.id}.${id}`, String(wert));
    }
  }
  return `?${angaben}`;
}
