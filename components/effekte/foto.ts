// Fotos für das Fenster. Ein Foto ist hier nur Helligkeit: Die Farben kommen immer von der Karte, nie aus dem Bild.
// Kein Effekt, sondern gemeinsamer Bestand von Karte und Labor.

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
/** Schmaler als so viele Punkte ist kein Foto. Zum Mischen braucht `tonBei` in jeder Fassung mindestens zwei. */
const SCHMALSTES = 16;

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

/** Lädt ein Foto von einer Adresse und rechnet es in Helligkeit um. Scheitert, wenn der Browser es nicht lesen kann. */
export async function liesFoto(adresse: string): Promise<Foto> {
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
  return { breite, hoehe, ton: gleicheAus(ton) };
}

/**
 * Aus den Bytes eines Bilds wird ein Foto, `null` heißt: nicht lesbar. Nichts wird abgelegt, das Foto behält der
 * Aufrufer und reicht es an jedes neu gebaute Plakat weiter.
 */
export async function fotoAus(blob: Blob): Promise<Foto | null> {
  const adresse = URL.createObjectURL(blob);
  try {
    const foto = await liesFoto(adresse);
    return Math.min(foto.breite, foto.hoehe) < SCHMALSTES ? null : foto;
  } catch {
    // Kein Bild, eine kaputte Datei oder keine Zeichenfläche: Die Karte zeigt dann volle Buchstaben, ohne Meldung.
    return null;
  } finally {
    URL.revokeObjectURL(adresse);
  }
}

/**
 * Rechnet eine Fassung je Foto und Kante nur einmal. Sie hängt allein am Foto und verschwindet mit ihm. Beim Ziehen des
 * Ausschnitts entsteht das Plakat für jedes Bild neu, dann darf das Foto nicht jedes Mal durchgerechnet werden.
 */
function jeFoto(rechne: (foto: Foto, kante: number) => Foto): (foto: Foto, kante: number) => Foto {
  const fertige = new WeakMap<Foto, Map<number, Foto>>();
  return (foto, kante) => {
    const bekannt = fertige.get(foto) ?? new Map<number, Foto>();
    fertige.set(foto, bekannt);
    const fassung = bekannt.get(kante) ?? rechne(foto, kante);
    bekannt.set(kante, fassung);
    return fassung;
  };
}

const verkleinere = jeFoto(({ breite, hoehe, ton }, schritt) => {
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
});

/** Verkleinert auf ein Bild, in dem ein Punkt `kante` Punkte des Fotos zusammenfasst. Sonst flimmerte ein grobes Raster. */
export function mittele(foto: Foto, kante: number): Foto {
  const schritt = Math.max(1, Math.round(kante));
  return schritt === 1 ? foto : verkleinere(foto, schritt);
}

/** Dasselbe Foto in voller Größe, aber ohne alles, was feiner ist als `kante` Punkte. */
export const glaette = jeFoto((foto, kante) => {
  const { breite, hoehe } = foto;
  const klein = mittele(foto, kante);
  const ton = new Uint8Array(breite * hoehe);
  // Dieselbe Rechnung wie `tonBei`, aber jede Spalte nur einmal: Über alle Punkte des Fotos ist das ein Mehrfaches schneller.
  const [spalte, rechts] = [new Uint32Array(breite), new Float64Array(breite)];
  for (let x = 0; x < breite; x++) {
    const stelle = Math.min(klein.breite - 1.001, Math.max(0, ((x + 0.5) / breite) * klein.breite - 0.5));
    spalte[x] = Math.floor(stelle);
    rechts[x] = stelle - spalte[x];
  }
  for (let y = 0; y < hoehe; y++) {
    const stelle = Math.min(klein.hoehe - 1.001, Math.max(0, ((y + 0.5) / hoehe) * klein.hoehe - 0.5));
    const zeile = Math.floor(stelle);
    const b = stelle - zeile;
    for (let x = 0; x < breite; x++) {
      const i = zeile * klein.breite + spalte[x];
      const a = rechts[x];
      const oben = klein.ton[i] * (1 - a) + klein.ton[i + 1] * a;
      const unten = klein.ton[i + klein.breite] * (1 - a) + klein.ton[i + klein.breite + 1] * a;
      ton[y * breite + x] = 255 * ((oben * (1 - b) + unten * b) / 255);
    }
  }
  return { breite, hoehe, ton };
});

/** Helligkeit von 0 bis 1 an einer Stelle, beide Angaben als Anteil des Bilds. Zwischen Punkten wird gemischt. */
export function tonBei({ breite, hoehe, ton }: Foto, u: number, v: number): number {
  const x = Math.min(breite - 1.001, Math.max(0, u * breite - 0.5));
  const y = Math.min(hoehe - 1.001, Math.max(0, v * hoehe - 0.5));
  const [x0, y0] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - x0, y - y0];
  const i = y0 * breite + x0;
  return ((ton[i] * (1 - a) + ton[i + 1] * a) * (1 - b) + (ton[i + breite] * (1 - a) + ton[i + breite + 1] * a) * b) / 255;
}
