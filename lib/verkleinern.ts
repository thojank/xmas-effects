// Macht aus einem Foto ein kleines JPEG ohne Fotodaten. Läuft nur im Browser: Das Original verlässt das Gerät nie.

import { BILDGRENZEN } from './bild';
import { ohneFotodaten, pruefeJpeg } from './jpeg';

/** Darauf zielt das Verkleinern. Der Server nimmt mehr an, damit ein sehr unruhiges Foto nicht an ein paar KB scheitert. */
const ZIEL = 400_000;
/** Die erste Stufe, die unter dem Ziel bleibt, gewinnt. Weiter unten wären die Kästchen auch im Raster zu sehen. */
const QUALITAET = [0.86, 0.78, 0.7, 0.62, 0.54, 0.46, 0.38, 0.3];

/** Safari zeigt auch ein abgebrochenes JPEG, der Rest ist dann eine graue Fläche. Andere Browser lehnen es ab. */
async function istBeschaedigt(datei: Blob): Promise<boolean> {
  const bytes = new Uint8Array(await datei.arrayBuffer());
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return false;
  const befund = pruefeJpeg(bytes);
  return 'fehler' in befund && befund.fehler === 'kein-jpeg';
}

/** Zeichnet das Foto aufrecht und höchstens so groß wie erlaubt. Kleine Fotos bleiben, wie sie sind. */
async function zeichne(datei: Blob): Promise<HTMLCanvasElement> {
  // `from-image` dreht nach der Angabe in der Aufnahme. Danach fällt sie weg.
  const foto = await createImageBitmap(datei, { imageOrientation: 'from-image' });
  try {
    const faktor = Math.min(1, BILDGRENZEN.kante / Math.max(foto.width, foto.height));
    const leinwand = document.createElement('canvas');
    leinwand.width = Math.max(1, Math.round(foto.width * faktor));
    leinwand.height = Math.max(1, Math.round(foto.height * faktor));
    const stift = leinwand.getContext('2d');
    if (!stift) throw new Error('Keine Zeichenfläche');
    // JPEG kennt keine Durchsicht. Ohne Weiß darunter würden durchsichtige Stellen schwarz.
    stift.fillStyle = 'white';
    stift.fillRect(0, 0, leinwand.width, leinwand.height);
    stift.imageSmoothingQuality = 'high';
    stift.drawImage(foto, 0, 0, leinwand.width, leinwand.height);
    return leinwand;
  } finally {
    // Ein Handyfoto belegt dekodiert bis zu 200 MB. Darauf, dass der Browser von selbst aufräumt, ist kein Verlass.
    foto.close();
  }
}

/**
 * Höchstens 1600 px, möglichst höchstens 400 KB, ohne Fotodaten. `null` heißt: Der Browser kann die Datei nicht lesen.
 * Immer nur eine Datei auf einmal, sonst reicht am Handy der Speicher nicht.
 */
export async function verkleinere(datei: Blob): Promise<Uint8Array<ArrayBuffer> | null> {
  let leinwand: HTMLCanvasElement | null = null;
  try {
    if (await istBeschaedigt(datei)) return null;
    leinwand = await zeichne(datei);
    let jpeg: Uint8Array<ArrayBuffer> | null = null;
    for (const qualitaet of QUALITAET) {
      const flaeche = leinwand;
      const blob = await new Promise<Blob | null>((fertig) => { flaeche.toBlob(fertig, 'image/jpeg', qualitaet); });
      // Manche Browser schreiben beim Ausgeben selbst wieder einen Block mit Fotodaten hinein.
      jpeg = blob && ohneFotodaten(new Uint8Array(await blob.arrayBuffer()));
      if (!jpeg || jpeg.length <= ZIEL) break;
    }
    return jpeg && !('fehler' in pruefeJpeg(jpeg)) ? jpeg : null;
  } catch {
    // Kein Bild, ein fremdes Format wie HEIC, oder zu groß für den Speicher. Für den Aufrufer ist das dasselbe.
    return null;
  } finally {
    // Safari gibt den Speicher einer Zeichenfläche erst frei, wenn sie leer ist.
    if (leinwand) leinwand.width = leinwand.height = 0;
  }
}
