// Liest Ort, Höhe und Tag aus einem Foto. Läuft nur im Browser: Das Foto wird dort geöffnet und nirgends hingeschickt.
//
// Diese Angaben stehen als Exif im Foto, in einem kleinen TIFF. Bei JPEG, HEIC, WebP und PNG liegt es an verschiedenen
// Stellen, beginnt aber bei allen gleich. Deshalb sucht `findeTiff` diesen Anfang, statt jedes Format zu zerlegen.
// Aus dem TIFF braucht die Karte sieben Werte, dafür lohnt keine Bibliothek.

import { lesePunkt, type Punkt } from './ort';

export type Fotodaten = Punkt & {
  /** In Metern über dem Meer. */
  hoehe?: number;
  /** JJJJ-MM-TT, die Uhrzeit bleibt im Foto. */
  datum?: string;
};

/** Nummern der Felder, wie Exif sie festlegt. */
const FELD = { exif: 0x8769, gps: 0x8825, aufgenommen: 0x9003, breiteRichtung: 1, breite: 2, laengeRichtung: 3, laenge: 4, hoeheRichtung: 5, hoehe: 6 } as const;
/** Bytes je Wert nach der Nummer des Typs: BYTE, ASCII, SHORT, LONG, RATIONAL. Andere Typen kommen in diesen Feldern nicht vor. */
const TYPLAENGE: Readonly<Record<number, number>> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8 };

/** „II*“ oder „MM*“: Reihenfolge der Bytes und die feste Zahl 42. */
function istTiff(bytes: Uint8Array, ab: number): boolean {
  const [a, b, c, d] = bytes.subarray(ab, ab + 4);
  return (a === 0x49 && b === 0x49 && c === 42 && d === 0) || (a === 0x4d && b === 0x4d && c === 0 && d === 42);
}

/** Alle Stellen, an denen ein TIFF beginnen kann: hinter „Exif\0\0“ oder hinter dem Kürzel der Abschnitte in WebP und PNG. */
function* findeTiff(bytes: Uint8Array): Generator<number> {
  for (let i = bytes.indexOf(0x78); i >= 0; i = bytes.indexOf(0x78, i + 1)) {
    // Das „x“ von „Exif“, „EXIF“ schreibt WebP groß, „eXIf“ PNG.
    const kuerzel = String.fromCharCode(...bytes.subarray(i - 1, i + 3));
    if (kuerzel !== 'Exif') continue;
    for (const ab of [i + 3, i + 5]) if (istTiff(bytes, ab)) yield ab;
  }
  for (let i = bytes.indexOf(0x58); i >= 0; i = bytes.indexOf(0x58, i + 1)) {
    const kuerzel = String.fromCharCode(...bytes.subarray(i - 1, i + 3));
    if (kuerzel === 'EXIF' || kuerzel === 'eXIf') for (const ab of [i + 3, i + 7, i + 13]) if (istTiff(bytes, ab)) yield ab;
  }
}

type Eintrag = { typ: number; anzahl: number; ab: number };

function leseTiff(bytes: Uint8Array, anfang: number): Fotodaten | null {
  const sicht = new DataView(bytes.buffer, bytes.byteOffset + anfang, bytes.byteLength - anfang);
  const klein = sicht.getUint8(0) === 0x49;
  const verzeichnis = (ab: number): Map<number, Eintrag> => {
    const felder = new Map<number, Eintrag>();
    const anzahl = sicht.getUint16(ab, klein);
    for (let i = 0; i < anzahl; i++) {
      const e = ab + 2 + 12 * i;
      const [typ, menge] = [sicht.getUint16(e + 2, klein), sicht.getUint32(e + 4, klein)];
      const laenge = (TYPLAENGE[typ] ?? 0) * menge;
      // Bis vier Bytes steht der Wert selbst da, sonst seine Adresse.
      if (laenge) felder.set(sicht.getUint16(e, klein), { typ, anzahl: menge, ab: laenge > 4 ? sicht.getUint32(e + 8, klein) : e + 8 });
    }
    return felder;
  };
  const unter = (e: Eintrag | undefined) => (e?.typ === 4 ? verzeichnis(sicht.getUint32(e.ab, klein)) : new Map<number, Eintrag>());
  const text = (e: Eintrag | undefined) => (e?.typ === 2 ? Array.from({ length: Math.min(e.anzahl, 32) }, (_, i) => String.fromCharCode(sicht.getUint8(e.ab + i))).join('').replace(/\0.*$/s, '') : '');
  const bruch = (e: Eintrag | undefined, i: number) => (e?.typ === 5 && i < e.anzahl ? sicht.getUint32(e.ab + 8 * i, klein) / sicht.getUint32(e.ab + 8 * i + 4, klein) : NaN);
  /** Grad, Minuten, Sekunden. Manche Kameras schreiben nur Grad und Minuten, dann fehlen die Sekunden. */
  const grad = (e: Eintrag | undefined, minus: boolean) => {
    const sekunden = bruch(e, 2);
    return (bruch(e, 0) + bruch(e, 1) / 60 + (Number.isFinite(sekunden) ? sekunden : 0) / 3600) * (minus ? -1 : 1);
  };

  const wurzel = verzeichnis(sicht.getUint32(4, klein));
  const gps = unter(wurzel.get(FELD.gps));
  const punkt = lesePunkt(
    grad(gps.get(FELD.breite), text(gps.get(FELD.breiteRichtung)) === 'S'),
    grad(gps.get(FELD.laenge), text(gps.get(FELD.laengeRichtung)) === 'W'),
  );
  // Null Grad, null Grad liegt im Golf von Guinea und heißt in Fotos: Es gab keinen Empfang.
  if (!punkt || (punkt.breite === 0 && punkt.laenge === 0)) return null;
  const richtung = gps.get(FELD.hoeheRichtung);
  const hoehe = bruch(gps.get(FELD.hoehe), 0) * (richtung && sicht.getUint8(richtung.ab) === 1 ? -1 : 1);
  const tag = text(unter(wurzel.get(FELD.exif)).get(FELD.aufgenommen)).match(/^(\d{4}):(\d{2}):(\d{2})/);
  return { ...punkt, ...(Number.isFinite(hoehe) && { hoehe }), ...(tag && { datum: tag.slice(1).join('-') }) };
}

/** `null` heißt: Im Foto stehen keine Koordinaten, oder die Datei ist kein Foto. */
export async function leseFotodaten(foto: Blob): Promise<Fotodaten | null> {
  const bytes = new Uint8Array(await foto.arrayBuffer());
  for (const ab of findeTiff(bytes)) {
    try {
      const daten = leseTiff(bytes, ab);
      if (daten) return daten;
    } catch {
      // Eine Adresse zeigt hinter das Ende der Datei. Vielleicht folgt noch ein heiles Exif.
    }
  }
  return null;
}
