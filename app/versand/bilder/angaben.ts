import type { Vorratsbild } from '@/lib/bildspeicher';
import { datumForm, zahlForm } from '@/lib/zahlform';

export const bildadresse = (id: string) => `/versand/bilder/${id}`;

const MB = 1_000_000;

/** „312 KB“, ab einer Million Bytes „1,4 MB“. */
export function groesse(bytes: number): string {
  return bytes < MB ? `${Math.ceil(bytes / 1000)} KB` : `${zahlForm(bytes / MB, 'de', 1)} MB`;
}

/** „1600 × 1067 px, 312 KB“. Fehlen die Maße, steht nur die Größe da. */
export function masse({ breite, hoehe, bytes }: Vorratsbild): string {
  return [breite && hoehe ? `${breite} × ${hoehe} px` : '', groesse(bytes)].filter(Boolean).join(', ');
}

export function tagText(tag: string): string {
  const [jahr, monat, tagImMonat] = tag.split('-').map(Number);
  return datumForm({ tag: tagImMonat, monat, jahr }, 'de');
}

export const summe = (bilder: readonly Vorratsbild[]) => bilder.reduce((bytes, bild) => bytes + bild.bytes, 0);

/** Steht im neuen Datenmodell vor jedem Löschen. Gezählt werden dort nur Karten und Aussendungen, nicht die alte Tabelle. */
export const NUR_ALTE_TABELLE = 'Die alte Tabelle ist nicht geprüft. Was nur sie noch nutzt, fehlt dort nach einem Rückweg zum alten Datenmodell.';

export const bilderzahl = (anzahl: number) => `${anzahl} ${anzahl === 1 ? 'Bild' : 'Bilder'}`;
