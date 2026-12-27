import 'server-only';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { istBildId, leseBildname } from './bild';
import { blobAblage } from './blobablage';
import { pruefeJpeg } from './jpeg';
import { ordnerAblage } from './ordnerablage';
import { jetztInBerlin } from './text';

// Der Vorrat eigener Bilder. Jedes Bild liegt unter `vorrat/<id>.jpg`, die Angaben zu allen stehen zusammen in
// `vorrat/verzeichnis.json`. So kostet ein Blick in den Vorrat ein Lesen, egal wie viele Bilder darin sind.
//
// Bilder ändern sich nie, denn ihr Name ist die Prüfsumme ihres Inhalts. Nur das Verzeichnis wird überschrieben, und
// nur, wenn es seit dem Lesen niemand geändert hat.

export type Bildangaben = {
  name: string;
  /** In px. Beide 0 heißt unbekannt: Das Verzeichnis war verloren und ist aus der Dateiliste neu entstanden. */
  breite: number;
  hoehe: number;
  bytes: number;
  /** Tag des Hochladens als JJJJ-MM-TT. */
  tag: string;
};

export type Vorratsbild = Bildangaben & { id: string };

/** Jede Funktion wirft einen Fehler mit deutschem Text, wenn der Speicher nicht mitspielt. */
export type Bildspeicher = {
  /** Alle Bilder, das neueste zuerst. */
  liste: () => Promise<Vorratsbild[]>;
  /** Legt ein geprüftes JPEG ab. Gibt es dasselbe Bild schon, bleibt alles, wie es ist, und es kommt der alte Eintrag. */
  lege: (jpeg: Uint8Array, angaben: Pick<Bildangaben, 'name' | 'breite' | 'hoehe'>) => Promise<Vorratsbild>;
  /** Die Bytes eines Bilds, `null` für unbekannte und ungültige IDs. */
  hole: (id: string) => Promise<Uint8Array<ArrayBuffer> | null>;
  /** `false` heißt: Das Bild gibt es nicht mehr. */
  benenne: (id: string, name: string) => Promise<boolean>;
  /** Löscht eines oder viele in einem Zug. Unbekannte IDs stören nicht, ein zweiter Versuch mit denselben ist erlaubt. */
  loesche: (ids: readonly string[]) => Promise<void>;
};

/** Der schmale Teil, den Vercel Blob und der Ordner je für sich lösen. Alles andere ist gemeinsam. */
export type Ablage = {
  /** `frisch` umgeht jeden Zwischenspeicher. */
  lies: (pfad: string, frisch: boolean) => Promise<{ bytes: Uint8Array<ArrayBuffer>; etag: string } | null>;
  /** Mit `etag` nur, wenn die Datei noch so ist wie gelesen, mit `neu` nur, wenn es sie nicht gibt. `false` heißt: Konflikt. */
  schreibe: (pfad: string, inhalt: Uint8Array, wenn: 'immer' | 'neu' | { etag: string }) => Promise<boolean>;
  zaehleAuf: (anfang: string) => Promise<{ pfad: string; bytes: number; zeit: Date }[]>;
  loesche: (pfade: readonly string[]) => Promise<void>;
};

const ORDNER = 'vorrat/';
const VERZEICHNIS = `${ORDNER}verzeichnis.json`;
const OHNE_NAMEN = 'Ohne Namen';
/** So oft wird eine Änderung am Verzeichnis versucht, wenn jemand dazwischenkommt. Jeder Versuch kostet ein `put`. */
const VERSUCHE = 5;

const bildpfad = (id: string) => `${ORDNER}${id}.jpg`;

function neuesBild(jpeg: Uint8Array, { name, breite, hoehe }: Pick<Bildangaben, 'name' | 'breite' | 'hoehe'>): Vorratsbild {
  const id = createHash('sha256').update(jpeg).digest('hex').slice(0, 16);
  return { id, name: leseBildname(name) || OHNE_NAMEN, breite, hoehe, bytes: jpeg.length, tag: jetztInBerlin().slice(0, 10) };
}

const alsDatei = (bilder: readonly Vorratsbild[]) => new TextEncoder().encode(JSON.stringify({ bilder }));

const istObjekt = (wert: unknown): wert is Record<string, unknown> => typeof wert === 'object' && wert !== null && !Array.isArray(wert);

function leseEintrag(roh: unknown): Vorratsbild | null {
  if (!istObjekt(roh)) return null;
  const { id, name, breite, hoehe, bytes, tag } = roh;
  const istZahl = (wert: unknown): wert is number => typeof wert === 'number' && Number.isInteger(wert) && wert >= 0;
  if (!istBildId(id) || typeof name !== 'string' || !istZahl(breite) || !istZahl(hoehe) || !istZahl(bytes)) return null;
  return typeof tag === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(tag) ? { id, name, breite, hoehe, bytes, tag } : null;
}

/** `null` heißt: nicht lesbar. Schon ein einziger falscher Eintrag zählt, denn beim nächsten Schreiben ginge er verloren. */
function leseVerzeichnis(datei: Uint8Array): Vorratsbild[] | null {
  try {
    const roh: unknown = JSON.parse(new TextDecoder().decode(datei));
    if (!istObjekt(roh) || !Array.isArray(roh.bilder)) return null;
    const bilder = roh.bilder.map(leseEintrag);
    return bilder.every((bild) => bild !== null) ? bilder : null;
  } catch {
    // Kein JSON. Was das bedeutet, entscheidet der Aufrufer.
    return null;
  }
}

/** Ohne `etag` gibt es das Verzeichnis noch nicht oder nicht mehr. */
type Stand = { bilder: Vorratsbild[]; etag: string | null };

function speicherUeber(ablage: Ablage): Bildspeicher {
  async function liesStand(): Promise<Stand> {
    const datei = await ablage.lies(VERZEICHNIS, true);
    if (datei) {
      const bilder = leseVerzeichnis(datei.bytes);
      if (!bilder) throw new Error(`Das Verzeichnis der Bilder (${VERZEICHNIS}) ist nicht lesbar. Es bleibt unverändert, bis es jemand repariert.`);
      return { bilder, etag: datei.etag };
    }
    // Kein Verzeichnis: ein leerer Vorrat, oder jemand hat es im Store gelöscht. Dann geben die Dateien selbst Auskunft.
    // Maße und Namen kennt die Liste nicht. Dafür jedes Bild zu lesen, machte den Preis von der Zahl der Bilder abhängig.
    const dateien = await ablage.zaehleAuf(ORDNER);
    const bilder = dateien.toSorted((a, b) => b.zeit.getTime() - a.zeit.getTime()).flatMap(({ pfad, bytes, zeit }) => {
      const id = pfad.slice(ORDNER.length, -'.jpg'.length);
      return istBildId(id) && pfad === bildpfad(id) ? [{ id, name: OHNE_NAMEN, breite: 0, hoehe: 0, bytes, tag: jetztInBerlin(zeit).slice(0, 10) }] : [];
    });
    return { bilder, etag: null };
  }

  const schreibe = (bilder: readonly Vorratsbild[], { etag }: Stand) => ablage.schreibe(VERZEICHNIS, alsDatei(bilder), etag === null ? 'neu' : { etag });

  /**
   * Ändert das Verzeichnis. Kam jemand dazwischen, wird neu gelesen und `wandle` auf den neuen Stand angewandt.
   * `null` aus `wandle` heißt: nichts zu tun, dann wird auch nichts geschrieben.
   */
  async function aendere(wandle: (bilder: readonly Vorratsbild[]) => Vorratsbild[] | null, gelesen?: Stand): Promise<readonly Vorratsbild[]> {
    let stand = gelesen ?? await liesStand();
    for (let versuch = 1; ; versuch++) {
      const neu = wandle(stand.bilder);
      if (!neu) return stand.bilder;
      if (await schreibe(neu, stand)) return neu;
      if (versuch === VERSUCHE) throw new Error('Der Vorrat wird gerade an anderer Stelle geändert. Bitte gleich noch einmal versuchen.');
      // Verschieden lange warten, sonst stoßen dieselben Anfragen gleich wieder zusammen.
      await new Promise((weiter) => { setTimeout(weiter, Math.random() * 100 * versuch); });
      stand = await liesStand();
    }
  }

  return {
    async liste() {
      const stand = await liesStand();
      if (stand.etag === null && stand.bilder.length > 0) {
        // Einmal aufschreiben, sonst kostete jeder weitere Blick wieder eine Liste. Kommt jemand zuvor, ist es schon da.
        await schreibe(stand.bilder, stand).catch((fehler: unknown) => console.error('Verzeichnis der Bilder nicht erneuert', fehler));
      }
      return stand.bilder;
    },
    async lege(jpeg, angaben) {
      const bild = neuesBild(jpeg, angaben);
      const finde = (bilder: readonly Vorratsbild[]) => bilder.find(({ id }) => id === bild.id);
      const stand = await liesStand();
      const vorhanden = finde(stand.bilder);
      if (vorhanden) return vorhanden;
      // Erst das Bild. Bricht es danach ab, liegt eine Datei zu viel da, aber nie ein Eintrag ohne Bild.
      await ablage.schreibe(bildpfad(bild.id), jpeg, 'immer');
      return finde(await aendere((bilder) => (finde(bilder) ? null : [bild, ...bilder]), stand)) ?? bild;
    },
    async hole(id) {
      return istBildId(id) ? (await ablage.lies(bildpfad(id), false))?.bytes ?? null : null;
    },
    async benenne(id, name) {
      const neu = leseBildname(name);
      if (!neu) throw new Error('Bitte einen Namen eintragen.');
      if (!istBildId(id)) return false;
      const bilder = await aendere((alt) => (
        alt.some((bild) => bild.id === id && bild.name !== neu) ? alt.map((bild) => (bild.id === id ? { ...bild, name: neu } : bild)) : null
      ));
      return bilder.some((bild) => bild.id === id);
    },
    async loesche(ids) {
      const weg = new Set(ids.filter(istBildId));
      if (weg.size === 0) return;
      // Erst das Verzeichnis, aus demselben Grund wie beim Ablegen.
      await aendere((bilder) => (bilder.some(({ id }) => weg.has(id)) ? bilder.filter(({ id }) => !weg.has(id)) : null));
      // Auch was nicht im Verzeichnis stand: Scheitert das Löschen, räumt ein zweiter Versuch die Datei noch weg.
      await ablage.loesche([...weg].map(bildpfad));
    },
  };
}

const EIN_TAG = 24 * 60 * 60 * 1000;

/**
 * Ab diesem Tag, JJJJ-MM-TT, gilt ein Bild als frisch hochgeladen: gestern und heute. „Aufräumen“ lässt solche Bilder aus,
 * denn ein neues Foto steht erst nach „Speichern“ auf einer Karte und kann in einem anderen Fenster noch darauf warten.
 *
 * Das Verzeichnis kennt nur den Tag. „Nur heute“ schützte ein Foto von 23:59 Uhr eine Minute lang. So sind es immer
 * mindestens 24 Stunden, auch über Nacht. Dafür bleibt ein ungenutztes Bild bis zu zwei Tage länger liegen.
 */
export const frischAb = (): string => jetztInBerlin(new Date(Date.now() - EIN_TAG)).slice(0, 10);

/** Womit ein neuer Ordner beginnt: die drei gemeinfreien Testbilder aus dem Labor. Beispielkarten verweisen auf sie. */
function testbilder(): [pfad: string, inhalt: Uint8Array][] {
  const quelle = join(/* turbopackIgnore: true */ process.cwd(), 'public', 'labor', 'fenster');
  const bilder = [['landschaft.jpg', 'Landschaft'], ['bauwerk.jpg', 'Bauwerk'], ['stillleben.jpg', 'Stillleben']].map(([datei, name]) => {
    const jpeg = readFileSync(join(/* turbopackIgnore: true */ quelle, datei));
    const masse = pruefeJpeg(jpeg);
    if ('fehler' in masse) throw new Error(`Das Testbild ${datei} besteht die eigene Prüfung nicht: ${masse.fehler}`);
    return { jpeg, eintrag: neuesBild(jpeg, { name, ...masse }) };
  });
  return [
    ...bilder.map(({ jpeg, eintrag }): [string, Uint8Array] => [bildpfad(eintrag.id), jpeg]),
    [VERZEICHNIS, alsDatei(bilder.map(({ eintrag }) => eintrag))],
  ];
}

/**
 * Der Speicher dieser Umgebung. `null` heißt: keiner eingerichtet, dann gibt es keine Bildfunktionen.
 *
 * In der Entwicklung immer der Ordner, auch wenn `BLOB_STORE_ID` gesetzt ist: Vom eigenen Rechner aus soll niemand den
 * echten Vorrat ändern. `BILDER_ORDNER` im gebauten Stand ist nur zum Prüfen da und gehört nie zu Vercel.
 */
export function bildspeicher(): Bildspeicher | null {
  const ordner = process.env.BILDER_ORDNER?.trim();
  if (process.env.NODE_ENV !== 'production') return speicherUeber(ordnerAblage(ordner || '.bilder', testbilder));
  const store = process.env.BLOB_STORE_ID?.trim();
  if (store) return speicherUeber(blobAblage(store));
  return ordner ? speicherUeber(ordnerAblage(ordner, testbilder)) : null;
}
