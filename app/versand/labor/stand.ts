// Stand des Labors und seine Adresse. Name, Schrift, Farben, Zeit und Format kommen vom Musterbogen, dazu die
// Reglerwerte je Experiment (`feld.dichte=24`) und der Weg der Unschärfe (`walze.weg=webgl`, oder `weg=css` für alle).
// Übersicht (`/versand/labor`) und Einzelseiten (`/versand/labor/walze`) führen denselben Stand in der Adresse,
// damit beim Wechsel nichts verloren geht. Die Prüfseite für Unschärfe zeigt eine Szene auf einem Weg und führt
// dafür `szene=schmelze` (früher `gross=schmelze`, das gilt weiter). Läuft auf dem Server und im Browser.

import type { Weg } from '@/components/labor/unschaerfe/vertrag';
import { STANDARD_WEG, leseWeg } from '@/components/labor/unschaerfe/wege';
import { leseWerte, standardwerte, type Experiment, type Werte } from '@/components/labor/vertrag';
import { alsAdresse, leseStand, type Stand } from '../muster/stand';

export type Laborstand = {
  /** Name, Schrift, Farben, Zeit und Format. `gross` und `brief` des Musterbogens bleiben hier ungenutzt. */
  bogen: Stand;
  /** Gewählte Szene der Prüfseite, `null` für die erste. Übersicht und Einzelseiten kennen keine. */
  szene: string | null;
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
  // Alte Adressen der Prüfseite nannten die Szene ihrer Großansicht `gross`.
  const szene = einzeln(roh.szene) ?? einzeln(roh.gross);
  return {
    bogen: { ...leseStand(roh), gross: null, brief: 'kurz' },
    szene: experimente.find(({ id }) => id === szene)?.id ?? null,
    werte,
    wege,
  };
}

/** Gegenstück zu `leseLaborstand`, mit führendem Fragezeichen. Werte auf Standard stehen nicht in der Adresse. */
export function alsLaboradresse({ bogen, szene, werte, wege }: Laborstand, experimente: readonly Experiment[]): string {
  const angaben = new URLSearchParams(alsAdresse({ ...bogen, gross: null, brief: 'kurz' }));
  if (szene) angaben.set('szene', szene);
  for (const experiment of experimente) {
    const standard = standardwerte(experiment);
    if (experiment.weich && wege[experiment.id] !== STANDARD_WEG) angaben.set(`${experiment.id}.weg`, wege[experiment.id]);
    for (const [id, wert] of Object.entries(werte[experiment.id] ?? {})) {
      if (wert !== standard[id]) angaben.set(`${experiment.id}.${id}`, String(wert));
    }
  }
  return `?${angaben}`;
}

/** Der Stand der Übersicht: Sie zeigt nur Standbilder am Ruhepunkt, eine Zeit hat sie nicht. */
export function leseUebersicht(roh: Roh, experimente: readonly Experiment[]): Laborstand {
  const stand = leseLaborstand(roh, experimente);
  return { ...stand, szene: null, bogen: { ...stand.bogen, t: null } };
}

/** Der Stand einer Einzelseite: Welches Experiment zu sehen ist, steht im Pfad. */
export function leseEinzelstand(roh: Roh, experimente: readonly Experiment[]): Laborstand {
  return { ...leseLaborstand(roh, experimente), szene: null };
}

export const LABORPFAD = '/versand/labor';

/**
 * Adresse der Übersicht (`id` ist `null`) oder einer Einzelseite, mit dem ganzen Stand. Die Zeit bleibt beim
 * Wechsel zurück: Die Übersicht steht immer am Ruhepunkt, eine Einzelseite beginnt mit Bewegung.
 */
export function laborlink(id: string | null, stand: Laborstand, experimente: readonly Experiment[]): string {
  const ohneZeit = { ...stand, szene: null, bogen: { ...stand.bogen, t: null } };
  return `${LABORPFAD}${id ? `/${id}` : ''}${alsLaboradresse(ohneZeit, experimente)}`;
}

/**
 * Adresse zwischen Labor und Prüfseite (`pfad`). Mit wandern nur Name, Schrift, Farben und Format: Regler und Wege
 * gehören den Experimenten der einen oder den Szenen der anderen Seite, und beide benutzen dieselben Namen.
 */
export function bogenlink(pfad: string, bogen: Stand): string {
  return `${pfad}${alsAdresse({ ...bogen, t: null, gross: null, brief: 'kurz' })}`;
}
