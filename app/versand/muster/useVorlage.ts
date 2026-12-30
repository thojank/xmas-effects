import { useEffect, useMemo, useState } from 'react';
import type { Foto } from '@/components/effekte/fenster';
import type { Fremdziffern } from '@/components/effekte/vertrag';
import { holeBild, ladeFensterkern } from '@/components/fensterplatz';
import { ladeErsatzschrift, plakattexte, texteZumLaden, type Fenstervorgabe, type Plakattexte } from '@/components/szenen';
import { ladeUmriss, type Umriss } from '@/components/umriss';
import { ladeZiffern } from '@/components/ziffernplatz';
import type { KartenDaten } from '@/lib/karte';
import type { Musterbild } from './stand';

/**
 * Womit alle Kacheln zeichnen. `umriss: null` ergibt das Ersatzplakat. Texte und Umrisse wechseln gemeinsam, sonst stünden
 * neue Zeichen kurz ohne Form da. Code und Foto des Fensters gehören dazu, denn die Kacheln bauen in einem Zug. Ebenso die
 * Ziffern des Zählwerks, `null` heißt: nicht da oder nicht gebraucht.
 */
export type Vorlage = {
  texte: Plakattexte; schrift: string; umriss: Umriss | null; bild: Musterbild; fenster: Fenstervorgabe; fremdziffern: Fremdziffern | null;
};

/** Gelesene Testbilder je Adresse. */
const FOTOS = new Map<string, Foto | null>();

async function ladeFenster(bild: Musterbild): Promise<Fenstervorgabe> {
  const { adresse } = bild;
  const [kern, blob] = await Promise.all([ladeFensterkern(), FOTOS.has(adresse) ? null : holeBild(adresse)]);
  if (kern && blob) FOTOS.set(adresse, await kern.fotoAus(blob));
  return { kern, wahl: bild, foto: FOTOS.get(adresse) ?? null };
}

/** Bis alles zu neuen Texten da ist, bleibt die bisherige Vorlage stehen. Neue Farben ändern sie nicht. `bild` ist ein fester Eintrag aus `MUSTERBILDER`. */
export function useVorlage(karte: KartenDaten, bild: Musterbild): { vorlage: Vorlage | null; laedt: boolean } {
  const { schrift } = karte.look;
  // Über den Text verglichen: Die Karte entsteht auch bei jeder neuen Farbe neu.
  const schluessel = JSON.stringify(plakattexte(karte));
  const texte = useMemo(() => JSON.parse(schluessel) as Plakattexte, [schluessel]);
  const [vorlage, setVorlage] = useState<Vorlage | null>(null);

  useEffect(() => {
    let gilt = true;
    const lade = async () => {
      // Der Bogen zeigt entweder alle Plakate zum Alter oder keines. Mit dem Alter ist also auch das Zählwerk dabei.
      const [umriss, fenster, fremdziffern] = await Promise.all([
        ladeUmriss(schrift, texteZumLaden(texte)), ladeFenster(bild), texte.alter ? ladeZiffern() : null,
      ]);
      if (!umriss || (texte.alter && !fremdziffern)) await ladeErsatzschrift(texteZumLaden(texte).join(''));
      if (gilt) setVorlage({ texte, schrift, umriss, bild, fenster, fremdziffern });
    };
    void lade();
    return () => {
      gilt = false;
    };
  }, [texte, schrift, bild]);

  return { vorlage, laedt: vorlage?.texte !== texte || vorlage.schrift !== schrift || vorlage.bild !== bild };
}
