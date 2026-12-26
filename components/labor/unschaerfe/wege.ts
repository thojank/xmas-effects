// Die vier Wege zur Auswahl. `webgl` wird erst geladen, wenn eine Kachel ihn wählt: Nur dann kommt three.js
// zum Browser. Diese Datei selbst bindet three.js nicht ein.

import { css } from './css';
import { filter } from './filter';
import { stufen } from './stufen';
import { STANDARD_WEG, type Weg, type Wegbau } from './vertrag';

export const WEGE: readonly { weg: Weg; name: string; text: string }[] = [
  { weg: 'stufen', name: 'Stufen', text: 'Vorgerechnete Stufen, je Bild kopiert und überblendet. Läuft überall, lädt nichts nach.' },
  { weg: 'filter', name: 'ctx.filter', text: 'Filter der Zeichenfläche. In Safari auf dem iPhone abgeschaltet, nur zum Vergleich.' },
  { weg: 'css', name: 'CSS', text: 'filter: blur() auf Ebenen über der Kachel, gerechnet vom Browser.' },
  { weg: 'webgl', name: 'WebGL', text: 'Shader mit three.js, wird erst bei Bedarf geladen. Grundlage für spätere Fotos.' },
];

export function leseWeg(wert: unknown): Weg | null {
  return WEGE.find(({ weg }) => weg === wert)?.weg ?? null;
}

export const wegName = (weg: Weg) => WEGE.find((eintrag) => eintrag.weg === weg)?.name ?? weg;

const FEST: Readonly<Record<Exclude<Weg, 'webgl'>, Wegbau>> = { stufen, filter, css };

/** Liefert den Bau eines Wegs. Schlägt das Nachladen fehl, lehnt das Versprechen ab. */
export async function ladeWeg(weg: Weg): Promise<Wegbau> {
  if (weg === 'webgl') return (await import('./webgl')).webgl;
  return FEST[weg];
}

export { STANDARD_WEG };
