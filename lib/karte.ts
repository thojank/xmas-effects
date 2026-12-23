// Einstellungen einer Karte: was pro Empfänger wählbar ist und was daraus für die Darstellung folgt.
// Läuft im Browser und auf dem Server, deshalb ohne Abhängigkeiten.

export type Einstellung = {
  eigenschaften: string[];
  palette: string;
  szenen: string[];
  worte: string[];
  insta: string;
  saat: number;
  /** Eigene Sprüche je Baustein; leer bedeutet Standardspruch. */
  sprueche: Record<string, string>;
  /** Notizen zur Person, als Futter für den KI-Vorschlag. Erscheint nicht auf der Karte. */
  notiz: string;
};

export const BAUSTEINE = [
  { id: 'kugel', name: 'Schneekugel', text: 'Buchstaben des Namens purzeln in einer Kugel' },
  { id: 'baum', name: 'Textbaum', text: 'Laufschrift in Baumform mit Lichterkette' },
  { id: 'kranz', name: 'Kranz', text: 'Drei gegenläufige Textringe' },
  { id: 'echo', name: 'Echo', text: 'Der Name als gestaffelte Welle' },
  { id: 'worte', name: 'Wortkugel', text: 'Stichworte kreisen als Kugel' },
] as const;

export const EIGENSCHAFTEN = [
  { id: 'ruhig', name: 'ruhig', text: 'langsamer, weniger Bewegung' },
  { id: 'gediegen', name: 'gediegen', text: 'Serifenschrift, Tannengrün' },
  { id: 'festlich', name: 'festlich', text: 'Serifenschrift, Weihnachtsrot' },
  { id: 'verspielt', name: 'verspielt', text: 'schneller, bunter, mehr Trubel' },
  { id: 'progressiv', name: 'progressiv', text: 'Neonfarben, zügig' },
  { id: 'minimalistisch', name: 'minimalistisch', text: 'hell, schwarz auf weiß, ein Akzent' },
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
  palette: 'auto',
  szenen: ['kugel', 'baum', 'kranz'],
  worte: [],
  insta: '',
  saat: 1,
  sprueche: {},
  notiz: '',
};

const SPRUECHE: Record<string, string[]> = {
  kugel: ['Bitte nicht schütteln. Doch, schütteln.', 'Kurz durchschütteln, dann wird es ruhig.', 'Ein bisschen Chaos gehört dazu.'],
  baum: ['Mehr Lametta. Weniger Termine.', 'O Tannenbaum, o Feierabend.', 'Schön, wenn mal alles stillsteht.'],
  kranz: ['Alle Jahre wieder. Dieses Jahr besonders.', 'Rundum gute Wünsche.', 'Einmal im Kreis und wieder von vorn.'],
  echo: ['Ein Gruß mit Nachhall.', 'Laut gedacht, leise gewünscht.', 'Frohes Fest. Frohes Fest. Frohes Fest.'],
  worte: ['Alles, was jetzt zählt.', 'Die schönen Dinge kreisen lassen.', 'Worum es sich gerade dreht.'],
};

export const HINWEISE: Record<string, string> = {
  kugel: 'Schütteln oder mit dem Finger rühren',
};

export const STANDARD_WORTE = ['Ruhe', 'Plätzchen', 'Lametta', 'Kerzen', 'Zeit', 'Schnee', 'Punsch', 'Freunde', 'Lichter', 'Pause'];

export function spruchFuer(szene: string, saat: number): string {
  const liste = SPRUECHE[szene] ?? [''];
  return liste[Math.abs(Math.floor(saat)) % liste.length];
}

/** Aus „https://www.instagram.com/name/“, „@name“ oder „name“ wird „name“. */
export function instaName(eingabe: string): string {
  const roh = String(eingabe ?? '').trim();
  const ausLink = roh.match(/instagram\.com\/([A-Za-z0-9._]+)/i)?.[1];
  const name = (ausLink ?? roh.replace(/^@/, '')).toLowerCase();
  return /^[a-z0-9._]{1,30}$/.test(name) && !['p', 'reel', 'reels', 'explore', 'stories'].includes(name) ? name : '';
}

export function leseWorte(eingabe: string | string[]): string[] {
  const teile = Array.isArray(eingabe) ? eingabe : String(eingabe ?? '').split(/[,;\n]/);
  return teile.map((w) => String(w).trim().replace(/\s+/g, ' ').slice(0, 24)).filter(Boolean).slice(0, 8);
}

/** Macht aus gespeichertem JSON oder einem Entwurf immer eine gültige Einstellung. */
export function leseEinstellung(roh: unknown): Einstellung {
  let d: Record<string, unknown> = {};
  try {
    const wert = typeof roh === 'string' ? (roh.trim() ? JSON.parse(roh) : {}) : roh;
    if (wert && typeof wert === 'object') d = wert as Record<string, unknown>;
  } catch {
    d = {};
  }
  const kennt = <T extends { id: string }>(liste: readonly T[], werte: unknown) =>
    Array.isArray(werte) ? [...new Set(werte.map(String))].filter((w) => liste.some((l) => l.id === w)) : [];
  const szenen = kennt(BAUSTEINE, d.szenen);
  const palette = typeof d.palette === 'string' && (d.palette === 'auto' || d.palette in PALETTEN) ? d.palette : 'auto';
  const sprueche: Record<string, string> = {};
  if (d.sprueche && typeof d.sprueche === 'object') {
    for (const b of BAUSTEINE) {
      const wert = (d.sprueche as Record<string, unknown>)[b.id];
      if (typeof wert === 'string' && wert.trim()) sprueche[b.id] = wert.trim().replace(/\s+/g, ' ').slice(0, 90);
    }
  }
  return {
    sprueche,
    notiz: typeof d.notiz === 'string' ? d.notiz.slice(0, 800) : '',
    eigenschaften: kennt(EIGENSCHAFTEN, d.eigenschaften),
    palette,
    szenen: szenen.length ? szenen : STANDARD.szenen,
    worte: leseWorte(Array.isArray(d.worte) ? (d.worte as string[]) : []),
    insta: instaName(typeof d.insta === 'string' ? d.insta : ''),
    saat: Number.isFinite(Number(d.saat)) ? Math.abs(Math.floor(Number(d.saat))) % 100000 : 1,
  };
}

export type Look = { farben: Farben; paletteId: string; tempo: number; unruhe: number; blinken: boolean; serif: boolean };

export function ableiten(e: Einstellung): Look {
  const hat = (id: string) => e.eigenschaften.includes(id);
  let paletteId = e.palette;
  if (paletteId === 'auto') {
    paletteId = hat('minimalistisch') ? 'schnee' : hat('progressiv') ? 'neon' : hat('verspielt') ? 'bonbon' : hat('festlich') ? 'rot' : hat('gediegen') ? 'tanne' : 'nacht';
  }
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
  const { grund, text, akzent, gold } = PALETTEN[paletteId] ?? PALETTEN.nacht;
  return {
    farben: { grund, text, akzent, gold },
    paletteId,
    tempo: Math.max(0.35, Math.min(1.4, tempo)),
    unruhe,
    blinken: !hat('reizarm'),
    serif: (hat('gediegen') || hat('festlich')) && !hat('progressiv'),
  };
}

/** Zufallsvorschlag: Stichworte und Instagram-Name bleiben, alles andere wird neu gewürfelt. */
export function zufallsVorschlag(bisher: Einstellung): Einstellung {
  const w = () => Math.random();
  const mische = <T,>(liste: readonly T[]) => [...liste].sort(() => w() - 0.5);
  // Paare, die sich widersprechen, kommen nicht zusammen vor.
  const stimmungen = [['ruhig'], ['gediegen'], ['festlich'], ['verspielt'], ['progressiv'], ['minimalistisch'], ['ruhig', 'gediegen'], ['verspielt', 'festlich'], ['ruhig', 'minimalistisch'], []];
  const anzahl = 3 + (w() < 0.35 ? 1 : 0);
  return {
    ...bisher,
    eigenschaften: [...stimmungen[Math.floor(w() * stimmungen.length)], ...(bisher.eigenschaften.includes('reizarm') ? ['reizarm'] : [])],
    palette: w() < 0.6 ? 'auto' : mische(Object.keys(PALETTEN))[0],
    szenen: mische(BAUSTEINE.map((b) => b.id)).slice(0, anzahl),
    saat: Math.floor(w() * 99999),
  };
}
