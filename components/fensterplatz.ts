// Der Platz für „Fenster“. Sein Zeichenkern steht nicht im Register von `szenen.ts`, sondern lädt erst hier: Nur Karten
// mit Bild brauchen ihn, alle anderen laden kein Byte davon. Deshalb importiert außer dem Labor und der Versandseite
// niemand `effekte/fenster` direkt, höchstens seine Typen.

import type { Foto } from './effekte/fenster';

export type Fensterkern = Pick<typeof import('./effekte/fenster'), 'FENSTER' | 'baueFenster' | 'fotoAus'>;

let ladung: Promise<Fensterkern | null> | undefined;

/** Lädt den Zeichenkern einmal je Besuch. `null` heißt: Er kommt nicht mehr, auch ein zweiter Aufruf versucht es nicht. */
export function ladeFensterkern(): Promise<Fensterkern | null> {
  // Ohne Netz, oder wenn die Datei nach einer neuen Fassung der App fehlt. Dann stehen volle Buchstaben da, ohne Meldung.
  ladung ??= import('./effekte/fenster').catch(() => null);
  return ladung;
}

/** Die Bytes eines Bilds. `null` heißt: gelöscht, gestört, ohne Netz oder abgebrochen. Für die Karte ist das dasselbe. */
export async function holeBild(adresse: string, signal?: AbortSignal): Promise<Blob | null> {
  try {
    const antwort = await fetch(adresse, { signal });
    return antwort.ok ? await antwort.blob() : null;
  } catch {
    // Die Karte sagt dazu nichts, sie zeigt volle Buchstaben.
    return null;
  }
}

/**
 * Was eine Karte für ihr Fenster geladen hat. Die Zeichenschleife schaut in jedem Bild nach, React erfährt nichts davon.
 * Code und Bild lädt die Karte je einmal, egal wie oft jemand vor und zurück blättert.
 */
export type Fensterlager = {
  /** `undefined` heißt: noch nicht da, `null`: kommt bei diesem Besuch nicht mehr. */
  kern: Fensterkern | null | undefined;
  foto: Foto | null;
  /** Lädt Code und Bild. Ohne `adresse` nur den Code, das Bild kommt dann über `nimm`. */
  brauche: (adresse: string | undefined) => void;
  /** Das Bild aus der Gestaltung, `null` nimmt es weg. Es geht jedem Bild von einer Adresse vor. */
  nimm: (blob: Blob | null) => void;
  /** Ob sich das Warten auf den Code noch lohnt. Nach `frist` Millisekunden seit dem Beginn des Ladens gibt das Lager ihn auf. */
  wartet: (frist: number) => boolean;
  /** Die Frist beginnt von vorn, etwa nach einer Pause im Hintergrund. */
  warteNeu: () => void;
  /** Bricht ab, was noch lädt. Danach ändert sich nichts mehr, außer jemand ruft `brauche` erneut auf. */
  schliesse: () => void;
};

export function neuesFensterlager(): Fensterlager {
  /** Beginn des Ladens, `null` vor dem ersten `brauche`. */
  let seit: number | null = null;
  let geholt = false;
  let abbruch: AbortController | null = null;
  /** Bild aus der Gestaltung. Es kann vor dem Code da sein, der es lesen kann. */
  let vorgelegt: Blob | null = null;
  /** Zählt die Bilder. Ein spätes Ergebnis zu einem älteren gilt nicht mehr. */
  let nr = 0;

  const lies = async (bytes: Blob | null | Promise<Blob | null>) => {
    const meine = ++nr;
    const [kern, blob] = await Promise.all([ladeFensterkern(), bytes]);
    if (meine !== nr) return;
    const foto = kern && blob ? await kern.fotoAus(blob) : null;
    if (meine === nr) lager.foto = foto;
  };

  const lager: Fensterlager = {
    kern: undefined,
    foto: null,
    brauche: (adresse) => {
      if (seit === null) {
        seit = performance.now();
        void ladeFensterkern().then((kern) => {
          // Schon aufgegeben: Dann bleibt es dabei, sonst wechselte das Plakat mitten im Ansehen.
          if (lager.kern === undefined) lager.kern = kern;
        });
        if (vorgelegt) void lies(vorgelegt);
      }
      if (geholt || adresse === undefined) return;
      geholt = true;
      abbruch = new AbortController();
      void lies(holeBild(adresse, abbruch.signal));
    },
    nimm: (blob) => {
      abbruch?.abort();
      geholt = true;
      vorgelegt = blob;
      if (!blob) {
        nr++;
        lager.foto = null;
      } else if (seit !== null) void lies(blob);
    },
    wartet: (frist) => {
      if (lager.kern === undefined && seit !== null && performance.now() - seit >= frist) lager.kern = null;
      return lager.kern === undefined;
    },
    warteNeu: () => {
      if (seit !== null) seit = performance.now();
    },
    schliesse: () => {
      abbruch?.abort();
      nr++;
      seit = null;
      // Im Strict Mode kommt dieselbe Karte gleich zurück und lädt noch einmal. Ein Bild aus der Gestaltung liegt dann noch da.
      geholt = vorgelegt !== null;
    },
  };
  return lager;
}
