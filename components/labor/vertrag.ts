// Vertrag der Experimente im Typo-Labor (`/versand/labor`). Ein Experiment ist ein Effekt nach
// `components/effekte/vertrag.ts`, dazu kommt hier nur, was das Labor zusätzlich braucht: Regler und ein Etikett.
// Kein Experiment ist in einer Karte wählbar. `BAUSTEINE` und `components/szenen.ts` kennen das Labor nicht.
//
// So entsteht ein Experiment
// 1. Eine Datei `components/labor/experimente/<name>.ts`, die ein `Experiment` unter dem Dateinamen ausführt.
//    Sie importiert nur aus `../vertrag`, `../satz`, `../foto`, `../../effekte/vertrag`, `../../umriss` und `@/lib/*`,
//    nie aus `szenen.ts`, aus einem Effekt der Karte oder aus einem anderen Experiment.
// 2. Ein Eintrag in `components/labor/experimente.ts`. Die Reihenfolge dort ist die der Kacheln.
// 3. Ansehen unter `/versand/labor/<id>?t=ruhe`, dann mit `t=0`, `t=<periode>` und zwei Zeiten dazwischen.
//    Die Übersicht `/versand/labor` zeigt jedes Experiment nur als Standbild am Ruhepunkt.
//
// Was `effekt(werte, hilfen)` liefert
// - Einen `Effekt` wie in der Karte: `periode`, `standbild`, `ruhe`, `baue`. Es gilt alles aus dem Kopf von
//   `effekte/vertrag.ts`: `baue` misst und ordnet einmal an, `zeichne` hängt nur von `a.t` ab, der Zustand lebt
//   im Rückgabewert von `baue`, je Bild kein `setzeText`, kein `measureText`, kein `toUpperCase`.
// - `effekt` läuft bei jeder Bewegung eines Reglers neu, `baue` danach auch. Beides darf deshalb nichts laden
//   und nichts im Dokument anlegen. `periode`, `ruhe` und `standbild` dürfen von den Werten abhängen.
// - Was geladen sein muss, holt `lade`. Es läuft vor jedem Bauen, muss also sofort fertig sein, wenn nichts fehlt.
//   Scheitert es, wird trotzdem gebaut: Jedes Experiment hat eine Fassung ohne das Geladene.
// - Werte liest man mit `zahl(werte, 'id')` und `wahl(werte, 'id')`. Sie sind geprüft: Zahlen liegen zwischen
//   `min` und `max` auf dem Raster von `schritt`, eine Wahl ist einer ihrer `werte`.
// - Den Gruß und die Sprache gibt es nur über `hilfen`, die Stichworte über `v.worte`. Kein Experiment schreibt
//   „Frohe Weihnachten“ selbst hin, siehe `texte.ts`.
// - `baue` darf zusätzlich `befund` zurückgeben, eine Zeile über den Bau, etwa „31 Zeilen, 186 Wiederholungen“.
//   Die Kachel zeigt sie an.
//
// Pflicht, wie in der Karte (Briefing Stufe 3, T2)
// - Ruhepunkt: Zwischen `ruhe.von` und `ruhe.bis` steht der Name ganz, aufrecht, scharf und unverdeckt, mindestens
//   2,1 Sekunden je Runde. `standbild` liegt in diesem Fenster. Reduzierte Bewegung zeigt genau dieses Bild.
// - Schleife: Das Bild bei `t` gleicht dem bei `t + periode`, Punkt für Punkt.
// - Fußkante: Unter `feld.y + feld.h` steht nichts. Der Knopf „Fußkante prüfen“ auf der Einzelseite zählt nach.
// - Mindestens eine Bewegung hat einen Anschlag: Schnappen, Überschwingen, Stufen oder Versatz, nicht nur Sinus.
// - Nur die Schriften aus `lib/schriften.ts` (über `v.umriss`), nur `a.farben` und ihre Mischungen (`mischeFarbe`).
//   Keine Symbole, kein Schnee. Ein Foto nur über `foto.ts`, also nie in eigenen Farben, siehe „Fenster“.
//
// Erlaubt, anders als in der Karte
// - Eine eigene `periode`, auch kürzer als neun. Weiche Übergänge zwischen Grund, Schrift und Akzent.
// - Unschärfe und Schmelzen über `hilfen.weich`, siehe den Kopf von `unschaerfe/vertrag.ts`. Wer es benutzt,
//   setzt `weich: true`, dann bietet die Einzelseite die vier Wege an (`<id>.weg=stufen` in der Adresse).
//   Zeilen für eine Fläche setzt `setzeZeilen` aus `satz.ts`.
//
// Regler
// - Drei bis fünf je Experiment. `id` ist kurz und ASCII, sie steht in der Adresse (`feld.dichte=24`) und in der
//   Zeile zum Kopieren (`feld: dichte=24 fleck=0.3`). Eine `Wahl` schaltet zwischen Fassungen auf derselben Kachel.

import type { Effekt, Vorgabe, Zeichner } from '../effekte/vertrag';
import type { Sprache } from './texte';
import type { Weichzeichner } from './unschaerfe/vertrag';

export type Regler = {
  id: string;
  name: string;
  min: number;
  max: number;
  schritt: number;
  standard: number;
  /** Steht hinter dem Wert, etwa „s“ oder „px“. */
  einheit?: string;
};

export type Wahl = {
  id: string;
  name: string;
  werte: readonly { wert: string; name: string }[];
  standard: string;
};

/** Geprüfte Werte aller Regler und Wahlen eines Experiments, nach `id`. */
export type Werte = Readonly<Record<string, number | string>>;

/** Was ein Experiment außer der `Vorgabe` der Karte bekommt. */
export type Hilfen = {
  /** Die Zeilen des Grußes in der Sprache der Kachel, heute „Frohe“ und „Weihnachten“. */
  gruss: readonly string[];
  sprache: Sprache;
  /** Unschärfe auf dem Weg, den die Kachel gewählt hat. Flächen nur in `baue` anlegen. */
  weich: Weichzeichner;
};

/** `befund` ist eine Zeile über den Bau, die die Kachel anzeigt. */
export type Laborzeichner = Zeichner & { befund?: string };

/** Ein Effekt der Karte, dessen `baue` zusätzlich einen Befund melden darf. */
export type Laboreffekt = Omit<Effekt, 'baue'> & { baue: (v: Vorgabe) => Laborzeichner };

export type Experiment = {
  /** Kurz und ASCII, zugleich Dateiname und Vorsilbe in der Adresse. */
  id: string;
  name: string;
  /** Punkt des Briefings, etwa „T4“. */
  punkt: string;
  /** Ein Satz: was das Experiment zeigt. */
  satz: string;
  regler: readonly Regler[];
  wahlen?: readonly Wahl[];
  /** Holt vor dem Bauen, was die Werte verlangen, etwa ein Foto. Siehe „Was `effekt` liefert“. */
  lade?: (werte: Werte) => Promise<void>;
  /** Aus Reglerwerten wird ein Effekt nach dem Vertrag der Karte. */
  effekt: (werte: Werte, hilfen: Hilfen) => Laboreffekt;
  /** Das Experiment benutzt `hilfen.weich`. Die Kachel bietet dann die Wege an. */
  weich?: boolean;
  /** Was das Experiment über den Kern hinaus nachlädt, für den Bericht. Leer heißt: nichts. */
  braucht?: readonly ('webgl' | 'three')[];
};

// ---------------------------------------------------------------- Werte

/** Stellen hinter dem Komma, die ein Regler mit diesem Schritt braucht. */
function stellen(schritt: number): number {
  const [, bruch = ''] = String(schritt).split('.');
  return bruch.length;
}

/** Bringt eine Zahl auf das Raster des Reglers. Unlesbares ergibt den Standard. */
function leseZahl({ min, max, schritt, standard }: Regler, roh: unknown): number {
  const wert = typeof roh === 'number' ? roh : typeof roh === 'string' && roh.trim() !== '' ? Number(roh) : Number.NaN;
  if (!Number.isFinite(wert)) return standard;
  const gerastert = min + Math.round((Math.min(max, Math.max(min, wert)) - min) / schritt) * schritt;
  // Ohne Runden stünde in der Adresse 0.30000000000000004.
  return Number(Math.min(max, gerastert).toFixed(stellen(schritt)));
}

export function standardwerte({ regler, wahlen = [] }: Experiment): Werte {
  return Object.fromEntries([...regler, ...wahlen].map(({ id, standard }) => [id, standard]));
}

/** Der eine Weg für Werte aus fremder Hand (Adresse, Schieber). Ergibt immer gültige Werte für jeden Regler. */
export function leseWerte({ regler, wahlen = [] }: Experiment, roh: Readonly<Record<string, unknown>>): Werte {
  const werte: Record<string, number | string> = {};
  for (const r of regler) werte[r.id] = leseZahl(r, roh[r.id]);
  for (const w of wahlen) werte[w.id] = w.werte.some(({ wert }) => wert === roh[w.id]) ? String(roh[w.id]) : w.standard;
  return werte;
}

/** Wert eines Reglers. Eine unbekannte `id` ist ein Fehler im Experiment und fällt beim ersten Bild auf. */
export function zahl(werte: Werte, id: string): number {
  const wert = werte[id];
  if (typeof wert !== 'number') throw new Error(`Regler „${id}“ fehlt`);
  return wert;
}

export function wahl(werte: Werte, id: string): string {
  const wert = werte[id];
  if (typeof wert !== 'string') throw new Error(`Wahl „${id}“ fehlt`);
  return wert;
}

/** Die Zeile zum Kopieren: „feld: dichte=24 fleck=0.3 tempo=1 kante=0.5“. `zusatz` hängt weitere Angaben an. */
export function alsZeile(experiment: Experiment, werte: Werte, zusatz: Readonly<Record<string, string>> = {}): string {
  const angaben = [...experiment.regler, ...(experiment.wahlen ?? [])].map(({ id }) => `${id}=${werte[id]}`);
  return `${experiment.id}: ${[...angaben, ...Object.entries(zusatz).map(([id, wert]) => `${id}=${wert}`)].join(' ')}`;
}

// ---------------------------------------------------------------- Farben

/**
 * Mischung zweier Kartenfarben, `k = 0` ist `a`, `k = 1` ist `b`. Erwartet `#rrggbb`, wie `a.farben` sie liefert.
 * Für Abstufungen einer einzelnen Farbe bleibt `ctx.globalAlpha` der Weg.
 */
export function mischeFarbe(a: string, b: string, k: number): string {
  const anteil = Math.min(1, Math.max(0, k));
  const kanal = (stelle: number) => {
    const von = Number.parseInt(a.slice(stelle, stelle + 2), 16);
    const bis = Number.parseInt(b.slice(stelle, stelle + 2), 16);
    return Math.round(von + (bis - von) * anteil).toString(16).padStart(2, '0');
  };
  return `#${kanal(1)}${kanal(3)}${kanal(5)}`;
}
