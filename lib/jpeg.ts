// Liest die Blöcke einer JPEG-Datei, ohne das Bild zu dekodieren. Läuft im Browser und auf dem Server, deshalb ohne Pakete.
//
// Aufgezählt ist, was in der Datei stehen darf, nicht was verboten ist: So fällt auch ein Block auf, den hier niemand
// kennt. Fotodaten stehen in vielen Blöcken, nicht nur in EXIF: Ort, Gerät, Bildunterschrift, eine Miniatur des
// ganzen Fotos oder ein zweites Bild am Ende.

import { BILDGRENZEN } from './bild';

const SOI = 0xd8;
const EOI = 0xd9;
const SOS = 0xda;
const APP0 = 0xe0;
const APP14 = 0xee;
/** Nur, was jeder Browser zeigt: Baseline, erweitert und progressiv, alle mit Huffman. */
const RAHMEN = [0xc0, 0xc1, 0xc2];
/** Tabellen, ohne die sich das Bild nicht dekodieren lässt: Huffman, Quantisierung, Abstand der Neustarts. */
const TABELLEN = [0xc4, 0xdb, 0xdd];

const istNeustart = (marke: number) => marke >= 0xd0 && marke <= 0xd7;
/** APP0 bis APP15 und Kommentar. */
const istBeiwerk = (marke: number) => (marke >= 0xe0 && marke <= 0xef) || marke === 0xfe;

type Block = { von: number; bis: number; erlaubt: boolean };
type Zerlegt = { bloecke: Block[]; breite: number; hoehe: number; /** Stelle nach EOI. */ ende: number };

/**
 * Welches Beiwerk bleiben darf. `daten` beginnt nach der Länge.
 *
 * - APP0 „JFIF“ ohne Miniatur: nur Fassung und Auflösung. Browser schreiben es selbst.
 * - APP14 „Adobe“: sagt dem Browser, wie die Farben gespeichert sind. Ohne den Block wären manche Bilder verfärbt.
 *
 * Das Farbprofil (APP2) gehört nicht dazu: Es ist ein Behälter für beliebige Daten und kann Gerät und Monitor nennen.
 * Verloren geht nichts, denn die Zeichenfläche im Browser schreibt sRGB, und die Karte zeigt nur Helligkeit.
 */
function darfBleiben(marke: number, daten: Uint8Array): boolean {
  const beginnt = (text: string) => [...text].every((zeichen, i) => daten[i] === zeichen.charCodeAt(0));
  if (marke === APP0) return daten.length === 14 && beginnt('JFIF\0') && daten[12] === 0 && daten[13] === 0;
  return marke === APP14 && daten.length === 12 && beginnt('Adobe');
}

/** Ende der Bilddaten ab `stelle`: die nächste Marke, die weder ein gestopftes `FF 00` noch ein Neustart ist. */
function endeDerBilddaten(b: Uint8Array, stelle: number): number {
  let i = b.indexOf(0xff, stelle);
  while (i >= 0 && i + 1 < b.length) {
    const marke = b[i + 1];
    if (marke !== 0 && marke !== 0xff && !istNeustart(marke)) return i;
    // Bei `FF FF` ist das erste nur Füllung, das zweite kann schon die Marke einleiten.
    i = b.indexOf(0xff, marke === 0xff ? i + 1 : i + 2);
  }
  return -1;
}

/** `null` heißt: kein vollständiges JPEG, das ein Browser zeigt. Jeder Durchlauf rückt vor, auch bei erfundenen Längen. */
function zerlege(b: Uint8Array): Zerlegt | null {
  if (b[0] !== 0xff || b[1] !== SOI) return null;
  const bloecke: Block[] = [{ von: 0, bis: 2, erlaubt: true }];
  let masse: { breite: number; hoehe: number } | null = null;
  let hatBilddaten = false;
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) return null;
    // Vor einer Marke darf beliebig oft `FF` stehen.
    while (b[i] === 0xff) i += 1;
    if (i >= b.length) return null;
    const marke = b[i];
    const von = i - 1;
    i += 1;
    if (marke === EOI) {
      if (!masse || !hatBilddaten) return null;
      bloecke.push({ von, bis: i, erlaubt: true });
      return { bloecke, ...masse, ende: i };
    }
    if (i + 2 > b.length) return null;
    // Die Länge zählt sich selbst mit, kleiner als 2 gibt es also nicht.
    const laenge = b[i] * 256 + b[i + 1];
    let bis = i + laenge;
    if (laenge < 2 || bis > b.length) return null;
    const daten = b.subarray(i + 2, bis);
    if (RAHMEN.includes(marke)) {
      // Zwei Rahmen wären zwei Bilder, und welche Maße gelten, entschiede jeder Browser anders.
      if (masse || daten.length < 6 || daten[0] !== 8 || daten.length !== 6 + 3 * daten[5] || ![1, 3, 4].includes(daten[5])) return null;
      masse = { hoehe: daten[1] * 256 + daten[2], breite: daten[3] * 256 + daten[4] };
      if (!masse.breite || !masse.hoehe) return null;
    } else if (marke === SOS) {
      if (!masse) return null;
      bis = endeDerBilddaten(b, bis);
      if (bis < 0) return null;
      hatBilddaten = true;
    } else if (!TABELLEN.includes(marke) && !istBeiwerk(marke)) {
      return null;
    }
    bloecke.push({ von, bis, erlaubt: !istBeiwerk(marke) || darfBleiben(marke, daten) });
    i = bis;
  }
  // Kein EOI: Die Datei bricht mitten im Bild ab.
  return null;
}

export type JpegFehler = 'kein-jpeg' | 'masse' | 'fotodaten';

/** Prüft, ob ein JPEG in den Vorrat darf, und nennt seine Maße. Die Größe in Bytes prüft, wer die Bytes annimmt. */
export function pruefeJpeg(bytes: Uint8Array): { breite: number; hoehe: number } | { fehler: JpegFehler } {
  const jpeg = zerlege(bytes);
  if (!jpeg) return { fehler: 'kein-jpeg' };
  const { bloecke, breite, hoehe, ende } = jpeg;
  // Hinter dem Bild hängen Handys gern ein zweites, ein Video oder ihre eigenen Angaben an.
  if (ende !== bytes.length || bloecke.some(({ erlaubt }) => !erlaubt)) return { fehler: 'fotodaten' };
  return Math.max(breite, hoehe) > BILDGRENZEN.kante ? { fehler: 'masse' } : { breite, hoehe };
}

/** Dieselben Bilddaten ohne alles, was `pruefeJpeg` als Fotodaten ablehnt. `null` heißt: kein lesbares JPEG. */
export function ohneFotodaten(bytes: Uint8Array): Uint8Array<ArrayBuffer> | null {
  const jpeg = zerlege(bytes);
  if (!jpeg) return null;
  const teile = jpeg.bloecke.filter(({ erlaubt }) => erlaubt).map(({ von, bis }) => bytes.subarray(von, bis));
  const sauber = new Uint8Array(teile.reduce((summe, teil) => summe + teil.length, 0));
  let stelle = 0;
  for (const teil of teile) {
    sauber.set(teil, stelle);
    stelle += teil.length;
  }
  return sauber;
}
