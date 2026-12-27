import { createContext, useContext } from 'react';

export type Meldung = { text: string; art?: 'fehler'; rueckgaengig?: () => void };

/** Was die Kartei für das offene Blatt tut. Es kann verschwinden, bevor die Meldung dazu weg ist. */
export type Karteizugang = {
  melde: (meldung: Meldung) => void;
  archiviere: (person: { id: number; name: string }, an: boolean) => void;
  /** Das Archivieren oder Zurückholen läuft gerade. */
  archiviertGerade: boolean;
  /** Die Person ist weg: zurück zur Liste, mit diesem Satz. */
  nachLoeschen: (id: number, text: string) => void;
};

export const Karteikontext = createContext<Karteizugang | null>(null);

export function useKartei(): Karteizugang {
  const kartei = useContext(Karteikontext);
  if (!kartei) throw new Error('Das gibt es nur in der Kartei.');
  return kartei;
}
