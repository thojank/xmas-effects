import { useEffect, useMemo, useState } from 'react';
import { ladeErsatzschrift, plakattexte, texteZumLaden, type Plakattexte } from '@/components/szenen';
import { ladeUmriss, type Umriss } from '@/components/umriss';
import type { KartenDaten } from '@/lib/karte';

/** Womit alle Kacheln zeichnen. `umriss: null` ergibt das Ersatzplakat. Texte und Umrisse wechseln gemeinsam, sonst stünden neue Zeichen kurz ohne Form da. */
export type Vorlage = { texte: Plakattexte; schrift: string; umriss: Umriss | null };

/** Bis die Umrisse zu neuen Texten da sind, bleibt die bisherige Vorlage stehen. Neue Farben ändern sie nicht. */
export function useVorlage(karte: KartenDaten): { vorlage: Vorlage | null; laedt: boolean } {
  const { schrift } = karte.look;
  // Über den Text verglichen: Die Karte entsteht auch bei jeder neuen Farbe neu.
  const schluessel = JSON.stringify(plakattexte(karte));
  const texte = useMemo(() => JSON.parse(schluessel) as Plakattexte, [schluessel]);
  const [vorlage, setVorlage] = useState<Vorlage | null>(null);

  useEffect(() => {
    let gilt = true;
    const lade = async () => {
      const umriss = await ladeUmriss(schrift, texteZumLaden(texte));
      if (!umriss) await ladeErsatzschrift(texteZumLaden(texte).join(''));
      if (gilt) setVorlage({ texte, schrift, umriss });
    };
    void lade();
    return () => {
      gilt = false;
    };
  }, [texte, schrift]);

  return { vorlage, laedt: vorlage?.texte !== texte || vorlage.schrift !== schrift };
}
