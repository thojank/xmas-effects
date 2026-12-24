import { leseWorte, type Einstellung, type Kartenstand } from '@/lib/karte';
import { standardAnschreiben } from '@/lib/text';
import type { Typ } from '@/lib/typen';
import type { Eingaben } from './aktionen';

export const ANWEISUNG_LAENGE = 500;

/** Was in den Feldern steht, so wie es getippt wurde. Geprüft und gekürzt wird erst in `alsEingaben`. */
export type Formular = {
  name: string;
  typ: Typ;
  /** Der sichtbare Text. Steht hier der Standardtext, wird ein leeres Feld gespeichert. */
  anschreiben: string;
  gruss: string;
  link: string;
  telefon: string;
  worte: string;
  einstellung: Einstellung;
};

export function alsFormular({ name, typ, anschreiben, gruss, einstellung }: Kartenstand, link: string, telefon: string): Formular {
  return {
    name, typ, gruss, telefon, einstellung,
    anschreiben: anschreiben || standardAnschreiben(typ),
    link: link || (einstellung.insta && `https://www.instagram.com/${einstellung.insta}`),
    worte: einstellung.worte.join(', '),
  };
}

export function alsEingaben(f: Formular): Eingaben {
  const anschreiben = f.anschreiben.trim();
  return {
    name: f.name.trim().replace(/\s+/g, ' '),
    typ: f.typ,
    anschreiben: anschreiben === standardAnschreiben(f.typ) ? '' : anschreiben,
    gruss: f.gruss.trim(),
    einstellung: { ...f.einstellung, worte: leseWorte(f.worte) },
    link: f.link.trim(),
    telefon: f.telefon.trim(),
  };
}

/** Der Standardtext wechselt mit dem Typ, ein eigener Text bleibt. */
export function mitTyp(f: Formular, typ: Typ): Formular {
  const istStandard = f.anschreiben.trim() === standardAnschreiben(f.typ);
  return { ...f, typ, anschreiben: istStandard ? standardAnschreiben(typ) : f.anschreiben };
}

/**
 * Übernimmt aus dem KI-Vorschlag nur, was er gegenüber dem gesendeten Stand ändert. So bleibt erhalten,
 * was während des Wartens getippt wurde.
 */
export function mitVorschlag(f: Formular, gesendet: Kartenstand, vorschlag: Kartenstand): Formular {
  const neu = { ...f, einstellung: { ...f.einstellung } };
  const alt = gesendet.einstellung;
  const { szenen, spruchwahl, farben, schrift, eigenschaften, worte } = vorschlag.einstellung;
  const anders = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);
  if (anders(szenen, alt.szenen)) neu.einstellung.szenen = szenen;
  if (anders(spruchwahl, alt.spruchwahl)) neu.einstellung.spruchwahl = spruchwahl;
  // Je Farbe einzeln, damit eine inzwischen selbst gewählte Farbe neben den Farben der KI stehen bleibt.
  neu.einstellung.farben = {
    grund: farben.grund === alt.farben.grund ? f.einstellung.farben.grund : farben.grund,
    schrift: farben.schrift === alt.farben.schrift ? f.einstellung.farben.schrift : farben.schrift,
    akzent: farben.akzent === alt.farben.akzent ? f.einstellung.farben.akzent : farben.akzent,
  };
  if (schrift !== alt.schrift) neu.einstellung.schrift = schrift;
  if (anders(eigenschaften, alt.eigenschaften)) neu.einstellung.eigenschaften = eigenschaften;
  if (anders(worte, alt.worte)) neu.worte = worte.join(', ');
  if (vorschlag.anschreiben !== gesendet.anschreiben) neu.anschreiben = vorschlag.anschreiben;
  if (vorschlag.gruss !== gesendet.gruss) neu.gruss = vorschlag.gruss;
  return neu;
}
