// Fotos für Experimente. Ein Foto ist hier nur Helligkeit: Die Farben kommen immer von der Karte, nie aus dem Bild.
// Geladen wird vor dem Bauen, über `Experiment.lade`. `baue` und `zeichne` fragen danach nur noch `fotoZu`.

export type Foto = {
  breite: number;
  hoehe: number;
  /** Helligkeit je Bildpunkt, 0 ist die dunkelste Stelle, 255 die hellste. Die Hälfte des Bilds liegt unter 128. */
  ton: Uint8Array;
};

/** Mehr zeigt auch ein Handy mit dreifacher Dichte nicht, dahinter wächst nur der Speicher. */
const LAENGSTE = 1400;
/** So viel Anteil an beiden Enden gilt als Ausreißer: Staub, Kratzer, ein einzelner Lichtpunkt. */
const RAND = 0.01;

const GELADEN = new Map<string, Foto>();
const UNTERWEGS = new Map<string, Promise<void>>();

/**
 * Spreizt die Helligkeit auf den ganzen Umfang und legt ihre Mitte auf 128. So tragen auch flaue und sehr dunkle
 * Fotos, und eine Schwelle bei 128 teilt jedes Bild in zwei etwa gleich große Flächen.
 */
function gleicheAus(roh: Uint8Array): Uint8Array {
  const haeufig = new Uint32Array(256);
  for (const wert of roh) haeufig[wert]++;
  const stelle = (anteil: number) => {
    let summe = 0;
    for (let wert = 0; wert < 256; wert++) {
      summe += haeufig[wert];
      if (summe >= anteil * roh.length) return wert;
    }
    return 255;
  };
  const [dunkel, mitte, hell] = [stelle(RAND), stelle(0.5), stelle(1 - RAND)];
  const umfang = Math.max(1, hell - dunkel);
  const lage = Math.min(0.9, Math.max(0.1, (mitte - dunkel) / umfang));
  const gamma = Math.log(0.5) / Math.log(lage);
  const tabelle = Uint8Array.from({ length: 256 }, (_, wert) => Math.round(255 * Math.min(1, Math.max(0, (wert - dunkel) / umfang)) ** gamma));
  return roh.map((wert) => tabelle[wert]);
}

async function lies(adresse: string): Promise<void> {
  const bild = new Image();
  bild.src = adresse;
  await bild.decode();
  const massstab = Math.min(1, LAENGSTE / Math.max(bild.naturalWidth, bild.naturalHeight));
  const breite = Math.round(bild.naturalWidth * massstab);
  const hoehe = Math.round(bild.naturalHeight * massstab);
  const ctx = Object.assign(document.createElement('canvas'), { width: breite, height: hoehe }).getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Keine Zeichenfläche für das Foto');
  ctx.drawImage(bild, 0, 0, breite, hoehe);
  const { data } = ctx.getImageData(0, 0, breite, hoehe);
  const ton = new Uint8Array(breite * hoehe);
  for (let i = 0; i < ton.length; i++) ton[i] = 0.299 * data[4 * i] + 0.587 * data[4 * i + 1] + 0.114 * data[4 * i + 2];
  GELADEN.set(adresse, { breite, hoehe, ton: gleicheAus(ton) });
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

/** Verkleinert auf ein Bild, in dem ein Punkt `kante` Punkte des Fotos zusammenfasst. Sonst flimmerte ein grobes Raster. */
export function mittele({ breite, hoehe, ton }: Foto, kante: number): Foto {
  const schritt = Math.max(1, Math.round(kante));
  if (schritt === 1) return { breite, hoehe, ton };
  const b = Math.ceil(breite / schritt);
  const h = Math.ceil(hoehe / schritt);
  const klein = new Uint8Array(b * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < b; x++) {
      let summe = 0;
      let anzahl = 0;
      for (let v = y * schritt; v < Math.min(hoehe, (y + 1) * schritt); v++) {
        for (let u = x * schritt; u < Math.min(breite, (x + 1) * schritt); u++) {
          summe += ton[v * breite + u];
          anzahl++;
        }
      }
      klein[y * b + x] = summe / anzahl;
    }
  }
  return { breite: b, hoehe: h, ton: klein };
}

const GEGLAETTET = new WeakMap<Foto, Map<number, Foto>>();

/** Dasselbe Foto in voller Größe, aber ohne alles, was feiner ist als `kante` Punkte. Je Foto einmal gerechnet. */
export function glaette(foto: Foto, kante: number): Foto {
  const fertige = GEGLAETTET.get(foto) ?? new Map<number, Foto>();
  GEGLAETTET.set(foto, fertige);
  const fertig = fertige.get(kante);
  if (fertig) return fertig;
  const { breite, hoehe } = foto;
  const klein = mittele(foto, kante);
  const ton = new Uint8Array(breite * hoehe);
  for (let y = 0; y < hoehe; y++) {
    for (let x = 0; x < breite; x++) ton[y * breite + x] = 255 * tonBei(klein, (x + 0.5) / breite, (y + 0.5) / hoehe);
  }
  const glatt = { breite, hoehe, ton };
  fertige.set(kante, glatt);
  return glatt;
}

/** Helligkeit von 0 bis 1 an einer Stelle, beide Angaben als Anteil des Bilds. Zwischen Punkten wird gemischt. */
export function tonBei({ breite, hoehe, ton }: Foto, u: number, v: number): number {
  const x = Math.min(breite - 1.001, Math.max(0, u * breite - 0.5));
  const y = Math.min(hoehe - 1.001, Math.max(0, v * hoehe - 0.5));
  const [x0, y0] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - x0, y - y0];
  const i = y0 * breite + x0;
  return ((ton[i] * (1 - a) + ton[i + 1] * a) * (1 - b) + (ton[i + breite] * (1 - a) + ton[i + breite + 1] * a) * b) / 255;
}
