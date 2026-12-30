// Der Platz für die fremden Ziffern des Zählwerks. Ihre Umrisse laden erst hier: Nur Karten mit diesem Plakat brauchen sie,
// alle anderen laden kein Byte davon. Deshalb importiert sonst niemand `effekte/zaehlwerkziffern`. Vorbild ist `fensterplatz.ts`.

import type { Fremdziffern } from './effekte/vertrag';

let ladung: Promise<Fremdziffern | null> | undefined;

/** Lädt die Ziffern einmal je Besuch. `null` heißt: Sie kommen nicht mehr, auch ein zweiter Aufruf versucht es nicht. */
export function ladeZiffern(): Promise<Fremdziffern | null> {
  // Ohne Netz, oder wenn die Datei nach einer neuen Fassung der App fehlt. Dann steht das Ersatzplakat da, ohne Meldung.
  ladung ??= import('./effekte/zaehlwerkziffern').then(({ ZIFFERN }) => ZIFFERN, () => null);
  return ladung;
}

/** Was eine Karte für ihr Zählwerk geladen hat. Die Zeichenschleife schaut in jedem Bild nach, React erfährt nichts davon. */
export type Ziffernlager = {
  /** `undefined` heißt: noch nicht da, `null`: kommen bei diesem Besuch nicht mehr. */
  ziffern: Fremdziffern | null | undefined;
  brauche: () => void;
  /** Ob sich das Warten noch lohnt. Nach `frist` Millisekunden seit dem Beginn des Ladens gibt das Lager auf. */
  wartet: (frist: number) => boolean;
  /** Die Frist beginnt von vorn, etwa nach einer Pause im Hintergrund. */
  warteNeu: () => void;
  /** Danach zählt keine Frist mehr, außer jemand ruft `brauche` erneut auf, etwa im Strict Mode. */
  schliesse: () => void;
};

export function neuesZiffernlager(): Ziffernlager {
  /** Beginn des Ladens, `null` vor dem ersten `brauche`. */
  let seit: number | null = null;

  const lager: Ziffernlager = {
    ziffern: undefined,
    brauche: () => {
      if (seit !== null) return;
      seit = performance.now();
      void ladeZiffern().then((ziffern) => {
        // Schon aufgegeben: Dann bleibt es dabei, sonst wechselte das Plakat mitten im Ansehen.
        if (lager.ziffern === undefined) lager.ziffern = ziffern;
      });
    },
    wartet: (frist) => {
      if (lager.ziffern === undefined && seit !== null && performance.now() - seit >= frist) lager.ziffern = null;
      return lager.ziffern === undefined;
    },
    warteNeu: () => {
      if (seit !== null) seit = performance.now();
    },
    schliesse: () => {
      seit = null;
    },
  };
  return lager;
}
