import { useSyncExternalStore } from 'react';
import type { Angaben } from './angaben';

// Was an Personen geändert, aber noch nicht gespeichert ist. Es liegt außerhalb der Seite: So geht nichts verloren, wenn
// jemand zu einer anderen Person wechselt, eine Karte öffnet oder im Browser zurückgeht. Vor dem Neuladen warnt der
// Browser. Nur im Arbeitsspeicher, denn Namen und Nummern gehören nicht in `localStorage`.

type Entwuerfe = ReadonlyMap<number, Partial<Angaben>>;

const LEER: Entwuerfe = new Map();
const KEINER: Partial<Angaben> = {};
let entwuerfe = LEER;
const hoerer = new Set<() => void>();

const warne = (ev: BeforeUnloadEvent) => ev.preventDefault();

function melde(neu: Entwuerfe) {
  entwuerfe = neu;
  // Nur solange es etwas zu verlieren gibt: Der Zuhörer allein hält manche Browser davon ab, die Seite zu behalten.
  if (neu.size) window.addEventListener('beforeunload', warne);
  else window.removeEventListener('beforeunload', warne);
  hoerer.forEach((hoere) => hoere());
}

/** Ersetzt den Entwurf einer Person. Ohne Angaben ist er weg. */
export function setzeEntwurf(id: number, teil: Partial<Angaben>): void {
  const neu = new Map(entwuerfe);
  if (Object.keys(teil).length) neu.set(id, teil);
  else if (!neu.delete(id)) return;
  melde(neu);
}

export const leseEntwurf = (id: number): Partial<Angaben> => entwuerfe.get(id) ?? KEINER;

const hoereZu = (hoere: () => void) => {
  hoerer.add(hoere);
  return () => { hoerer.delete(hoere); };
};

/** Alle Entwürfe, nach der Nummer der Person. */
export const useEntwuerfe = (): Entwuerfe => useSyncExternalStore(hoereZu, () => entwuerfe, () => LEER);
