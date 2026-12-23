export type Anrede = 'du' | 'sie';

export type Empfaenger = {
  id: number;
  name: string;
  anrede: Anrede;
  telefon: string;
  kuerzel: string;
  gruss: string;
  status: string;
  angeschrieben: string;
  geoeffnet: string;
  aufrufe: number;
  notiz: string;
  /** Einstellungen der Karte als JSON, siehe lib/karte.ts */
  karte: string;
};

export const KUERZEL_MUSTER = /^[a-z0-9-]{3,60}$/;
