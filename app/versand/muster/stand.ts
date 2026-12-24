// Stand des Musterbogens und seine Adresse. Läuft auf dem Server (erstes Bild) und im Browser (Nachführen).

import { FARBVORLAGEN, leseHex, type Farben } from '@/lib/farben';
import { BAUSTEINE, LAENGEN } from '@/lib/karte';
import { schriftZu } from '@/lib/schriften';

/** Fester Zeitpunkt für alle Kacheln, `ruhe` für das Standbild je Effekt, `null` für die laufende Schleife. */
export type Zeitwahl = number | 'ruhe' | null;

export type Stand = {
  /** Wie getippt. Leer ist erlaubt, siehe `gezeigterName`. */
  name: string;
  schrift: string;
  /** `akzent` darf leer sein. */
  farben: Farben;
  t: Zeitwahl;
  /** Station der Großansicht. */
  gross: string | null;
};

/** Alle Kacheln in der Reihenfolge des Bogens. */
export const STATIONEN: readonly { id: string; name: string }[] = [
  { id: 'auftakt', name: 'Auftakt' },
  ...BAUSTEINE.map(({ id, name }) => ({ id, name })),
  { id: 'schluss', name: 'Schluss' },
];

export const SCHNELLWAHL = ['Mara', 'Familie Müller', 'Annemarie Schönefeld'] as const;
const ANFANGSNAME = 'Familie Müller';
const LEERNAME = 'Mara';
const [NACHT] = FARBVORLAGEN;
/** Spätester Zeitpunkt. Schwerkraft rechnet von 0 an vor, ein beliebig großer Wert hielte den Browser an. */
const T_HOECHSTENS = 90;

export function gezeigterName(name: string): string {
  return name.normalize('NFC').trim() || LEERNAME;
}

/** In der Adresse stehen Farben ohne Raute, weil sie dort sonst `%23` hieße. Mit Raute gilt auch. */
function leseFarbe(wert: string | undefined): string | null {
  return wert === undefined ? null : leseHex(wert.startsWith('#') ? wert : `#${wert}`);
}

function leseZeit(wert: string | undefined): Zeitwahl {
  if (wert === 'ruhe') return wert;
  if (!wert || !/^\d+(\.\d+)?$/.test(wert)) return null;
  const t = Number(wert);
  return t <= T_HOECHSTENS ? t : null;
}

/** Ergibt immer einen gültigen Stand. Ungültiges fällt je Angabe auf die Vorgabe zurück. */
export function leseStand(roh: Record<string, string | string[] | undefined>): Stand {
  const wert = (schluessel: string) => {
    const w = roh[schluessel];
    return Array.isArray(w) ? w[0] : w;
  };
  return {
    name: (wert('name') ?? ANFANGSNAME).replace(/\s+/g, ' ').slice(0, LAENGEN.name),
    schrift: schriftZu(wert('schrift')).id,
    farben: {
      grund: leseFarbe(wert('grund')) ?? NACHT.grund,
      schrift: leseFarbe(wert('farbe')) ?? NACHT.schrift,
      akzent: leseFarbe(wert('akzent')) ?? '',
    },
    t: leseZeit(wert('t')),
    gross: STATIONEN.find(({ id }) => id === wert('gross'))?.id ?? null,
  };
}

/** Gegenstück zu `leseStand`, mit führendem Fragezeichen. */
export function alsAdresse({ name, schrift, farben, t, gross }: Stand): string {
  const angaben = new URLSearchParams({ name, schrift, grund: farben.grund.slice(1), farbe: farben.schrift.slice(1) });
  if (farben.akzent) angaben.set('akzent', farben.akzent.slice(1));
  if (t !== null) angaben.set('t', String(t));
  if (gross) angaben.set('gross', gross);
  return `?${angaben}`;
}
