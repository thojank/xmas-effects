// Ablage der Testfotos für Experimente. Geladen wird vor dem Bauen, über `Experiment.lade`. `baue` und `zeichne` fragen
// danach nur noch `fotoZu`. Die Karte kennt diese Ablage nicht, sie bekommt ihr Foto aus `fotoAus`.

import { liesFoto, type Foto } from '../effekte/foto';

export { glaette, mittele, tonBei, type Foto } from '../effekte/foto';

const GELADEN = new Map<string, Foto>();
const UNTERWEGS = new Map<string, Promise<void>>();

async function lies(adresse: string): Promise<void> {
  GELADEN.set(adresse, await liesFoto(adresse));
}

/** Lädt ein Foto einmal je Seite. Nach einem Fehler versucht es der nächste Aufruf neu. */
export function ladeFoto(adresse: string): Promise<void> {
  const laeuft = UNTERWEGS.get(adresse) ?? lies(adresse);
  UNTERWEGS.set(adresse, laeuft);
  return laeuft.catch((fehler: unknown) => {
    UNTERWEGS.delete(adresse);
    throw fehler;
  });
}

/** `null` heißt: nicht geladen. Das Experiment zeigt dann seine Fassung ohne Bild. */
export const fotoZu = (adresse: string): Foto | null => GELADEN.get(adresse) ?? null;
