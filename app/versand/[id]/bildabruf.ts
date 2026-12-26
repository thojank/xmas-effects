import { useEffect, useRef, useState } from 'react';
import { fotoAus, type Foto } from '@/components/effekte/fenster';
import type { Vorratsbild } from '@/lib/bildspeicher';
import { bildadresse } from '../bilder/angaben';

// Was die Gestaltung vom Bildspeicher braucht. Jeder Zugriff zählt gegen ein knappes Kontingent: Hier lädt nichts,
// bevor es jemand sehen will, und nichts zweimal.

/** In ms. Ohne Grenze hinge eine tote Verbindung für immer. */
const GEDULD = 30_000;

export type Vorratsstand = {
  stand: 'ruht' | 'laedt' | 'da' | 'fehler';
  /** Vor `da` stehen hier nur Bilder, die in dieser Ansicht hochgeladen wurden. */
  bilder: readonly Vorratsbild[];
  fehler: string;
};

async function holeVorrat(): Promise<readonly Vorratsbild[] | string> {
  try {
    const antwort = await fetch('/versand/bilder/liste', { signal: AbortSignal.timeout(GEDULD) });
    // Die eigene Route antwortet mit 200 nur in dieser Form.
    if (antwort.ok) return (await antwort.json()) as Vorratsbild[];
    return antwort.status === 404 ? 'Du bist nicht mehr angemeldet. Bitte die Seite neu laden.' : 'Der Bildspeicher antwortet gerade nicht.';
  } catch {
    return 'Der Server ist nicht erreichbar.';
  }
}

/** Der Vorrat, einmal je Seitenaufruf gelesen und nur auf `lade` hin. Hochgeladenes kommt dazu, ohne neu zu lesen. */
export function useVorrat() {
  const [vorrat, setVorrat] = useState<Vorratsstand>({ stand: 'ruht', bilder: [], fehler: '' });
  /** Immer der neueste Stand, auch zwischen Ereignis und Rendern. */
  const jetzt = useRef(vorrat);

  const setze = (teil: Partial<Vorratsstand>) => {
    jetzt.current = { ...jetzt.current, ...teil };
    setVorrat(jetzt.current);
  };

  const lade = async () => {
    if (jetzt.current.stand === 'laedt' || jetzt.current.stand === 'da') return;
    setze({ stand: 'laedt', fehler: '' });
    const antwort = await holeVorrat();
    if (typeof antwort === 'string') {
      setze({ stand: 'fehler', fehler: antwort });
      return;
    }
    // Was während des Ladens hochgeladen wurde, kann in der Antwort noch fehlen.
    const bekannt = new Set(antwort.map(({ id }) => id));
    setze({ stand: 'da', bilder: [...jetzt.current.bilder.filter(({ id }) => !bekannt.has(id)), ...antwort] });
  };

  /** Nimmt ein hochgeladenes Bild auf und sagt, ob es neu ist. */
  const nimmAuf = (bild: Vorratsbild): boolean => {
    const { bilder } = jetzt.current;
    const neu = !bilder.some(({ id }) => id === bild.id);
    if (neu) setze({ bilder: [bild, ...bilder] });
    return neu;
  };

  return { vorrat, lade, nimmAuf };
}

export type Kartenbildstand =
  | { stand: 'laedt' }
  | { stand: 'da'; blob: Blob; foto: Foto }
  /** Das Bild ist nicht mehr im Vorrat. */
  | { stand: 'fehlt' }
  | { stand: 'gestoert' };

async function holeBild(id: string): Promise<Kartenbildstand> {
  try {
    const antwort = await fetch(bildadresse(id), { signal: AbortSignal.timeout(GEDULD) });
    if (antwort.status === 404) return { stand: 'fehlt' };
    if (!antwort.ok) return { stand: 'gestoert' };
    const blob = await antwort.blob();
    const foto = await fotoAus(blob);
    return foto ? { stand: 'da', blob, foto } : { stand: 'gestoert' };
  } catch {
    return { stand: 'gestoert' };
  }
}

/**
 * Das gewählte Bild der Karte. Es lädt erst mit `zeigen` und bleibt danach da. Die Antwort zu einem vorher gewählten Bild
 * zählt nicht mehr. `null` heißt: Die Karte hat keines.
 */
export function useKartenbild(id: string | null, zeigen: boolean): { abruf: Kartenbildstand | null; nochmal: () => void } {
  const [ergebnis, setErgebnis] = useState<{ id: string; abruf: Kartenbildstand } | null>(null);
  const abruf = ergebnis && ergebnis.id === id ? ergebnis.abruf : null;
  const fertig = abruf !== null;

  useEffect(() => {
    if (!id || !zeigen || fertig) return;
    let gilt = true;
    void holeBild(id).then((neu) => {
      if (gilt) setErgebnis({ id, abruf: neu });
    });
    return () => {
      gilt = false;
    };
  }, [id, zeigen, fertig]);

  return { abruf: id ? abruf ?? { stand: 'laedt' } : null, nochmal: () => setErgebnis(null) };
}
