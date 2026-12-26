'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { laborTexte, type Sprache } from '@/components/labor/texte';
import type { Weg } from '@/components/labor/unschaerfe/vertrag';
import { leseWerte, type Experiment } from '@/components/labor/vertrag';
import { ladeErsatzschrift } from '@/components/szenen';
import { ladeUmriss, type Umriss } from '@/components/umriss';
import { gezeigterName, type Stand } from '../muster/stand';
import { alsLaboradresse, leseLaborstand, type Laborstand } from './stand';

/** Safari erlaubt nur rund 100 neue Adressen in 30 Sekunden, Regler und Farbwähler liefern beim Ziehen weit mehr. */
const WARTE_ADRESSE = 400;

const WENIGER_BEWEGUNG = '(prefers-reduced-motion: reduce)';
const hoereBewegung = (melde: () => void) => {
  const wunsch = window.matchMedia(WENIGER_BEWEGUNG);
  wunsch.addEventListener('change', melde);
  return () => wunsch.removeEventListener('change', melde);
};

type Leser = (roh: Record<string, string | string[] | undefined>, experimente: readonly Experiment[]) => Laborstand;

/** Name und Umrisse, die zusammengehören. `umriss` ist `null`, wenn sich die Schrift nicht laden ließ. */
export type Vorlage = { name: string; schrift: string; umriss: Umriss | null };

/**
 * Stand einer Laborseite: hält ihn, führt die Adresse nach und lädt die Umrisse zu Name und Schrift.
 * `experimente` und `lies` müssen über die Lebenszeit der Seite dieselben sein. `lies` ist der Leser der Seite,
 * derselbe, mit dem der Server `anfang` gelesen hat.
 */
export function useLaborstand(anfang: Laborstand, experimente: readonly Experiment[], sprache: Sprache, lies: Leser = leseLaborstand) {
  const [stand, setStand] = useState(anfang);
  const [vorlage, setVorlage] = useState<Vorlage | null>(null);
  const ruhig = useSyncExternalStore(hoereBewegung, () => window.matchMedia(WENIGER_BEWEGUNG).matches, () => false);
  const { schrift } = stand.bogen;
  const name = gezeigterName(stand.bogen.name);

  // Nach „Zurück“ im Browser kommt der Stand der ersten Adresse, gültig ist aber die nachgeführte.
  useEffect(() => {
    setStand(lies(Object.fromEntries(new URLSearchParams(window.location.search)), experimente));
  }, [experimente, lies]);

  useEffect(() => {
    const warte = setTimeout(() => {
      const adresse = alsLaboradresse(stand, experimente);
      if (adresse !== window.location.search) window.history.replaceState(null, '', adresse);
    }, WARTE_ADRESSE);
    return () => clearTimeout(warte);
  }, [stand, experimente]);

  // Bis die neuen Umrisse da sind, bleibt das bisherige Bild stehen. Gruß und Stichworte zählen mit, damit ihre
  // Zeichen geladen sind, bevor ein Experiment sie setzt.
  useEffect(() => {
    let gilt = true;
    const lade = async () => {
      const { gruss, worte } = laborTexte(sprache);
      const umriss = await ladeUmriss(schrift, [name, ...gruss, ...worte]);
      if (!umriss) await ladeErsatzschrift(name);
      if (gilt) setVorlage({ name, schrift, umriss });
    };
    void lade();
    return () => {
      gilt = false;
    };
  }, [name, schrift, sprache]);

  const aendereBogen = useCallback((teil: Partial<Stand>) => setStand((bisher) => ({ ...bisher, bogen: { ...bisher.bogen, ...teil } })), []);
  const aendereWerte = useCallback((experiment: Experiment, roh: Readonly<Record<string, number | string>>) => {
    setStand((bisher) => ({ ...bisher, werte: { ...bisher.werte, [experiment.id]: leseWerte(experiment, roh) } }));
  }, []);
  const waehleWeg = useCallback((experiment: Experiment, weg: Weg) => {
    setStand((bisher) => ({ ...bisher, wege: { ...bisher.wege, [experiment.id]: weg } }));
  }, []);
  const waehleSzene = useCallback((szene: string | null) => setStand((bisher) => ({ ...bisher, szene })), []);

  return { stand, name, vorlage, ruhig, laedt: vorlage?.name !== name || vorlage.schrift !== schrift, aendereBogen, aendereWerte, waehleWeg, waehleSzene };
}
