// Einstellungen einer Karte: was pro Empfänger wählbar ist und was daraus für die Darstellung folgt.
// Läuft im Browser und auf dem Server, deshalb ohne Pakete und ohne Serverzugriff.

import { SPRUECHE } from './sprueche';
import { ABSENDER, standardAnschreiben } from './text';
import type { Empfaenger, Typ } from './typen';

/** Höchstlängen der freien Texte. Formulare und Prüfung nutzen dieselben Werte. */
export const LAENGEN = { name: 80, anschreiben: 400, gruss: 400, notiz: 800, link: 300, telefon: 40 } as const;

export type Einstellung = {
  eigenschaften: string[];
  /** Immer eine ID aus PALETTEN. */
  palette: string;
  szenen: string[];
  /** IDs aus SPRUECHE in der Reihenfolge des Anhakens. Ist etwas gewählt, gelten eigene Sprüche nicht mehr. */
  spruchwahl: string[];
  worte: string[];
  /** Instagram-Name alter Karten, dient nur noch als Vorgabe für den Link. */
  insta: string;
  saat: number;
  /** Eigene Sprüche alter Karten je Baustein. */
  sprueche: Record<string, string>;
  /** Notizen zur Person, als Futter für den KI-Vorschlag. Erscheint nicht auf der Karte. */
  notiz: string;
};

/** Der ganze Stand einer Karte, wie ihn die Versandseite bearbeitet. Enthält Privates. */
export type Kartenstand = {
  name: string;
  typ: Typ;
  /** Leer bedeutet Standardtext. */
  anschreiben: string;
  /** Leer bedeutet keine Zeile am Schluss. */
  gruss: string;
  einstellung: Einstellung;
};

export type KartenSzene = { effekt: string; spruch: string; hinweis: string };

/**
 * Das Einzige, was die öffentliche Karte bekommt. Alles hier steht im Quelltext der Seite,
 * deshalb gehören Notizen, Link, Telefon und Instagram-Name nie hinein.
 */
export type KartenDaten = {
  name: string;
  anschreiben: string;
  absender: string;
  gruss: string;
  szenen: KartenSzene[];
  worte: string[];
  look: Look;
};

export const FAMILIEN = [
  { id: 'bahnen', name: 'Bahnen' },
  { id: 'verzerrung', name: 'Verzerrung' },
  { id: 'physik', name: 'Physik' },
  { id: 'layout', name: 'Layout' },
] as const;

// Gespeicherte Karten verweisen auf die IDs, deshalb ändern sich nur die Anzeigenamen.
// `spruch` ist die ID des Spruchs, der am besten zum Effekt passt.
export const BAUSTEINE = [
  { id: 'kranz', name: 'Kreis', familie: 'bahnen', spruch: 'alle-jahre', text: 'gegenläufige Kreisbahnen' },
  { id: 'worte', name: 'Kugel', familie: 'bahnen', spruch: 'zaehlt', text: 'Wörter auf einer Kugel' },
  { id: 'echo', name: 'Echo', familie: 'verzerrung', spruch: 'nachhall', text: 'gestaffelte Umrisse' },
  { id: 'kugel', name: 'Schwerkraft', familie: 'physik', spruch: 'schuetteln', text: 'purzeln, Schütteln wirbelt' },
  { id: 'baum', name: 'Textbaum', familie: 'layout', spruch: 'lametta', text: 'Laufschrift in Baumform' },
] as const;

export const EIGENSCHAFTEN = [
  { id: 'ruhig', name: 'ruhig', text: 'langsamer, weniger Bewegung' },
  { id: 'gediegen', name: 'gediegen', text: 'Serifenschrift, etwas langsamer' },
  { id: 'festlich', name: 'festlich', text: 'Serifenschrift' },
  { id: 'verspielt', name: 'verspielt', text: 'schneller, mehr Trubel' },
  { id: 'progressiv', name: 'progressiv', text: 'zügig, nie mit Serifen' },
  { id: 'minimalistisch', name: 'minimalistisch', text: 'ändert die Bewegung nicht, Hinweis für die KI' },
  { id: 'reizarm', name: 'reizarm', text: 'kein Blinken, keine Windstöße, sehr langsam' },
] as const;

export type Farben = { grund: string; text: string; akzent: string; gold: string };

export const PALETTEN: Record<string, Farben & { name: string }> = {
  nacht: { name: 'Nacht', grund: '#0b0f0d', text: '#f3efe6', akzent: '#e4572e', gold: '#d9b45a' },
  tanne: { name: 'Tanne', grund: '#0f2a1f', text: '#f1ead9', akzent: '#d4503c', gold: '#d6b25e' },
  rot: { name: 'Weihnachtsrot', grund: '#5a0f15', text: '#f7ecdc', akzent: '#ff9d6c', gold: '#f2c14e' },
  schnee: { name: 'Schnee', grund: '#f4f1ea', text: '#15171a', akzent: '#d1341f', gold: '#8a6d1f' },
  neon: { name: 'Neon', grund: '#0a0a12', text: '#f4f4ff', akzent: '#c6ff3d', gold: '#9b7bff' },
  bonbon: { name: 'Bonbon', grund: '#1b1035', text: '#fff4e6', akzent: '#ff5d8f', gold: '#ffd166' },
};

export const STANDARD: Einstellung = {
  eigenschaften: [],
  palette: 'nacht',
  szenen: ['kugel', 'baum', 'kranz'],
  spruchwahl: [],
  worte: [],
  insta: '',
  saat: 1,
  sprueche: {},
  notiz: '',
};

const HINWEISE: Record<string, string> = {
  kugel: 'Schütteln oder mit dem Finger rühren',
};

export const STANDARD_WORTE = ['Ruhe', 'Plätzchen', 'Lametta', 'Kerzen', 'Zeit', 'Schnee', 'Punsch', 'Freunde', 'Lichter', 'Pause'];

/** Aus „https://www.instagram.com/name/“, „@name“ oder „name“ wird „name“. */
function instaName(eingabe: string): string {
  const roh = eingabe.trim();
  const ausLink = roh.match(/instagram\.com\/([A-Za-z0-9._]+)/i)?.[1];
  const name = (ausLink ?? roh.replace(/^@/, '')).toLowerCase();
  return /^[a-z0-9._]{1,30}$/.test(name) && !['p', 'reel', 'reels', 'explore', 'stories'].includes(name) ? name : '';
}

export function leseWorte(eingabe: string | string[]): string[] {
  const teile = Array.isArray(eingabe) ? eingabe : String(eingabe ?? '').split(/[,;\n]/);
  return teile.map((w) => String(w).trim().replace(/\s+/g, ' ').slice(0, 24)).filter(Boolean).slice(0, 8);
}

/** Alte Karten haben oft keine feste Farbe. Diese Ableitung galt bei ihrer Entstehung und erhält ihr Aussehen. */
function paletteAusEigenschaften(eigenschaften: string[]): string {
  const hat = (id: string) => eigenschaften.includes(id);
  return hat('minimalistisch') ? 'schnee' : hat('progressiv') ? 'neon' : hat('verspielt') ? 'bonbon' : hat('festlich') ? 'rot' : hat('gediegen') ? 'tanne' : 'nacht';
}

/** Macht aus gespeichertem JSON oder einem Entwurf immer eine gültige Einstellung. */
export function leseEinstellung(roh: unknown): Einstellung {
  let d: Record<string, unknown> = {};
  try {
    const wert: unknown = typeof roh === 'string' ? (roh.trim() ? JSON.parse(roh) : {}) : roh;
    if (istObjekt(wert)) d = wert;
  } catch {
    // Kaputtes JSON gilt als leere Karte, damit der Link trotzdem etwas zeigt.
    d = {};
  }
  const kennt = <T extends { id: string }>(liste: readonly T[], werte: unknown) =>
    Array.isArray(werte) ? [...new Set(werte.map(String))].filter((w) => liste.some((l) => l.id === w)) : [];
  const szenen = kennt(BAUSTEINE, d.szenen);
  const eigenschaften = kennt(EIGENSCHAFTEN, d.eigenschaften);
  const palette = typeof d.palette === 'string' && Object.hasOwn(PALETTEN, d.palette) ? d.palette : paletteAusEigenschaften(eigenschaften);
  const sprueche: Record<string, string> = {};
  if (istObjekt(d.sprueche)) {
    for (const b of BAUSTEINE) {
      const wert = d.sprueche[b.id];
      if (typeof wert === 'string' && wert.trim()) sprueche[b.id] = wert.trim().replace(/\s+/g, ' ').slice(0, 90);
    }
  }
  return {
    sprueche,
    notiz: typeof d.notiz === 'string' ? d.notiz.slice(0, LAENGEN.notiz) : '',
    eigenschaften,
    palette,
    szenen: szenen.length ? szenen : [...STANDARD.szenen],
    spruchwahl: kennt(SPRUECHE, d.spruchwahl),
    worte: leseWorte(Array.isArray(d.worte) ? d.worte.map(String) : []),
    insta: instaName(typeof d.insta === 'string' ? d.insta : ''),
    saat: Number.isFinite(Number(d.saat)) ? Math.abs(Math.floor(Number(d.saat))) % 100000 : 1,
  };
}

function istObjekt(wert: unknown): wert is Record<string, unknown> {
  return typeof wert === 'object' && wert !== null && !Array.isArray(wert);
}

export type Look = { farben: Farben; paletteId: string; tempo: number; unruhe: number; blinken: boolean; serif: boolean };

function ableiten(e: Einstellung): Look {
  const hat = (id: string) => e.eigenschaften.includes(id);
  let tempo = 1;
  if (hat('ruhig')) tempo *= 0.6;
  if (hat('gediegen')) tempo *= 0.85;
  if (hat('verspielt')) tempo *= 1.2;
  if (hat('progressiv')) tempo *= 1.15;
  if (hat('reizarm')) tempo *= 0.5;
  let unruhe = 1;
  if (hat('ruhig')) unruhe = 0.4;
  if (hat('verspielt')) unruhe = 1.4;
  if (hat('reizarm')) unruhe = 0;
  const { grund, text, akzent, gold } = PALETTEN[e.palette] ?? PALETTEN.nacht;
  return {
    farben: { grund, text, akzent, gold },
    paletteId: e.palette,
    tempo: Math.max(0.35, Math.min(1.4, tempo)),
    unruhe,
    blinken: !hat('reizarm'),
    serif: (hat('gediegen') || hat('festlich')) && !hat('progressiv'),
  };
}

export type SzeneMitSpruch = { effekt: string; spruch: string; quelle: 'gewaehlt' | 'eigen' | 'ergaenzt' };

/**
 * Verteilt Sprüche auf die Szenen. Gewählte Sprüche gehen der Reihe nach, sonst gelten eigene Sprüche
 * alter Karten. Lücken füllt die freigegebene Liste ohne Wiederholung und immer gleich, damit Vorschau
 * und verschickte Karte übereinstimmen.
 */
export function szenenMitSpruch(e: Einstellung): SzeneMitSpruch[] {
  const textZu = (id: string | undefined) => SPRUECHE.find((s) => s.id === id)?.text;
  const fest = e.szenen.map((effekt, i) => (e.spruchwahl.length ? textZu(e.spruchwahl[i]) : e.sprueche[effekt]));
  // Feste Sprüche späterer Szenen gelten von Anfang an als vergeben, sonst nähme eine Lücke davor sie weg.
  const vergeben = new Set(fest.filter(Boolean));
  const naechsterFreier = () => {
    for (let i = 0; i < SPRUECHE.length; i++) {
      const { text } = SPRUECHE[(e.saat + i) % SPRUECHE.length];
      if (!vergeben.has(text)) return text;
    }
    return '';
  };
  return e.szenen.map((effekt, i) => {
    const eigener = fest[i];
    if (eigener) return { effekt, spruch: eigener, quelle: e.spruchwahl.length ? 'gewaehlt' : 'eigen' };
    const wunsch = textZu(BAUSTEINE.find((b) => b.id === effekt)?.spruch);
    const spruch = wunsch && !vergeben.has(wunsch) ? wunsch : naechsterFreier();
    vergeben.add(spruch);
    return { effekt, spruch, quelle: 'ergaenzt' };
  });
}

export function standVon(e: Empfaenger): Kartenstand {
  return { name: e.name, typ: e.typ, anschreiben: e.anschreiben, gruss: e.gruss, einstellung: leseEinstellung(e.karte) };
}

/** Baut auf dem Server das Objekt für die öffentliche Karte, Feld für Feld, damit nichts Privates mitrutscht. */
export function fuerKarte(stand: Kartenstand): KartenDaten {
  return {
    name: stand.name,
    anschreiben: stand.anschreiben.trim() || standardAnschreiben(stand.typ),
    absender: ABSENDER,
    gruss: stand.gruss.trim(),
    szenen: szenenMitSpruch(stand.einstellung).map(({ effekt, spruch }) => ({ effekt, spruch, hinweis: HINWEISE[effekt] ?? '' })),
    worte: stand.einstellung.worte,
    look: ableiten(stand.einstellung),
  };
}

/** Prüft einen Stand aus dem Browser oder von der KI. Fehlendes und Ungültiges kommt aus `bisher`. */
export function pruefeStand(roh: unknown, bisher: Kartenstand): Kartenstand {
  if (!istObjekt(roh)) return bisher;
  const text = (wert: unknown, sonst: string, laenge: number) =>
    typeof wert === 'string' ? wert.replace(/\r\n?/g, '\n').trim().slice(0, laenge) : sonst;
  return {
    name: text(roh.name, bisher.name, LAENGEN.name).replace(/\s+/g, ' '),
    typ: roh.typ === 'person' || roh.typ === 'familie' || roh.typ === '' ? roh.typ : bisher.typ,
    anschreiben: text(roh.anschreiben, bisher.anschreiben, LAENGEN.anschreiben),
    gruss: text(roh.gruss, bisher.gruss, LAENGEN.gruss),
    einstellung: istObjekt(roh.einstellung) ? leseEinstellung(roh.einstellung) : bisher.einstellung,
  };
}

/** JSON für `?entwurf=`. Adressen landen in Serverprotokollen, deshalb ohne Notizen und Instagram-Namen. */
export function alsEntwurf(stand: Kartenstand): string {
  const { name, typ, anschreiben, gruss, einstellung } = stand;
  return JSON.stringify({ e: { ...einstellung, notiz: '', insta: '' }, gruss, anschreiben, name, typ });
}

export function leseEntwurf(roh: unknown, gespeichert: Kartenstand): Kartenstand {
  if (typeof roh !== 'string') return gespeichert;
  try {
    const d: unknown = JSON.parse(roh);
    return istObjekt(d) ? pruefeStand({ ...d, einstellung: d.e }, gespeichert) : gespeichert;
  } catch {
    // Kaputter Entwurf: Die gespeicherte Karte ist besser als eine Fehlerseite.
    return gespeichert;
  }
}

/** Zufallsvorschlag: Stichworte, Notizen und Instagram-Name bleiben, alles andere wird neu gewürfelt. */
export function zufallsVorschlag(bisher: Einstellung): Einstellung {
  const w = () => Math.random();
  const mische = <T,>(liste: readonly T[]) => [...liste].sort(() => w() - 0.5);
  // Paare, die sich widersprechen, kommen nicht zusammen vor.
  const stimmungen = [['ruhig'], ['gediegen'], ['festlich'], ['verspielt'], ['progressiv'], ['minimalistisch'], ['ruhig', 'gediegen'], ['verspielt', 'festlich'], ['ruhig', 'minimalistisch'], []];
  const anzahl = 3 + (w() < 0.35 ? 1 : 0);
  return {
    ...bisher,
    eigenschaften: [...stimmungen[Math.floor(w() * stimmungen.length)], ...(bisher.eigenschaften.includes('reizarm') ? ['reizarm'] : [])],
    palette: mische(Object.keys(PALETTEN))[0],
    szenen: mische(BAUSTEINE.map((b) => b.id)).slice(0, anzahl),
    spruchwahl: mische(SPRUECHE.map((s) => s.id)).slice(0, anzahl),
  };
}
