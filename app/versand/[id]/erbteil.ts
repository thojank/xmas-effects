import { abweichendeTeile, abweichungAus, setzeZurueck, standAus, type Kartenteil, type Unterschied } from '@/lib/erbe';
import { alsEntwurf, type Kartenstand } from '@/lib/karte';
import type { Aussendung, Person, Versandkarte } from '@/lib/modell';
import { landkennungZu, ortInSprache } from '@/lib/ort';
import type { Sprache } from '@/lib/sprache';
import type { Kartenbezug } from '@/lib/typen';
import type { Ortsformular } from '../Ortsfelder';
import { alsFormular, mitAnsprache, type Formular, type Vorbild } from './formular';

// Was die Gestaltung einer Karte im neuen Datenmodell zusätzlich braucht. Die Regeln zu Vererbung und Abweichung stehen
// in `lib/erbe.ts` und gelten hier wie beim Speichern. Dieses Modul wendet sie auf das Formular an, bevor gespeichert ist.

export type Neubezug = {
  bezug: Kartenbezug;
  /** Seite, auf der sich die Angaben der Person ändern lassen. */
  personPfad: string;
  /** Die Person, wie sie heute in der Tabelle steht. Eine feste Karte zeigt womöglich noch andere Angaben. */
  person: Pick<Person, 'name' | 'typ' | 'sprache' | 'geburtstag' | 'wohnort'>;
  /** Die Karte hat eine eigene Sprache. Sonst gilt die der Person. */
  eigeneSprache: boolean;
  /** Was die Karte zeigt, solange nichts an ihr abweicht, je Sprache. In jeder sind es andere Texte. */
  geerbt: Readonly<Record<Sprache, Kartenstand>>;
  /** Worin die Person inzwischen von einer festen Karte abweicht. Bei offenen leer. */
  unterschiede: readonly Unterschied[];
};

const LEERE_KARTE: Versandkarte = {
  id: 0, personId: null, aussendungId: null, kuerzel: '', kuerzelAlt: '', sprache: '', anschreiben: '', gruss: '', abweichung: {}, fest: null, festUnlesbar: false,
  status: '', angeschrieben: '', geoeffnet: '', aufrufe: 0, danke: '', antwort: '',
};

/**
 * Eine Person und eine Aussendung, aus denen genau `geerbt` entsteht. Damit rechnet `lib/erbe.ts` im Browser, ohne dass
 * Notiz, Telefon, Vor- und Nachname der Person dorthin müssen. Name, Ansprache und Geburtstag sind die der Karte, auch
 * einer festen.
 */
function zeilenZu(geerbt: Kartenstand, { name, typ, geburtstag }: Pick<Kartenstand, 'name' | 'typ' | 'geburtstag'>): [Person, Aussendung] {
  const { sprache, anschreiben, gruss, einstellung, jahr = 0 } = geerbt;
  return [
    { id: 0, name, vorname: '', nachname: '', typ, sprache, geburtstag, wohnort: einstellung.wohnort, telefon: '', link: '', notiz: '', archiviert: '' },
    { id: 0, titel: '', anlass: einstellung.anlass, jahr, textsprache: sprache, anschreiben, gruss, gestaltung: einstellung },
  ];
}

/** Was an einem Stand anders ist als geerbt, so wie es gespeichert würde. */
export function teilAus(stand: Kartenstand, geerbt: Kartenstand): Kartenteil {
  return abweichungAus(...zeilenZu(geerbt, stand), stand.sprache, stand);
}

export const teileMitNamen = (teil: Kartenteil) => abweichendeTeile({ ...LEERE_KARTE, ...teil });

/** Der Rückweg zu `teilAus`: was geerbt ist, und darüber, was abweicht. */
function standMit(teil: Kartenteil, geerbt: Kartenstand, stand: Kartenstand): Kartenstand {
  // `null` gibt es nur ohne Person oder Aussendung, und beide sind da.
  return standAus(...zeilenZu(geerbt, stand), { ...LEERE_KARTE, ...teil, sprache: geerbt.sprache }) ?? geerbt;
}

/** Ein neues Land bringt seine Kennung mit. Die alte bliebe sonst stehen und nennte später ein falsches. */
export function mitOrtsteil(ort: Ortsformular, teil: Partial<Ortsformular>, sprache: Sprache): Ortsformular {
  if (teil.land === undefined || teil.land === ort.land) return { ...ort, ...teil };
  // `alsOrtsformular` reicht die Kennung mit, im Formular selbst ist sie nicht zu sehen.
  const { landkennung: _alte, ...rest }: Ortsformular & { landkennung?: string } = ort;
  const landkennung = landkennungZu(teil.land, sprache);
  return { ...rest, ...teil, ...(landkennung && { landkennung }) };
}

/** Das Land in der neuen Sprache, wenn es in der alten eines ist. Name und Region bleiben, wie sie getippt sind. */
function mitLandIn(ort: Ortsformular, sprache: Sprache, vorher: Sprache): Ortsformular {
  if (!ort.land.trim() || landkennungZu(ort.land, sprache)) return ort;
  const landkennung = landkennungZu(ort.land, vorher);
  if (!landkennung) return ort;
  const { land } = ortInSprache({ name: ort.name, region: '', land: '', ebene: 'ort', landkennung }, sprache);
  return mitOrtsteil(ort, { land }, sprache);
}

/** Wechselt die Sprache, wo alle Texte eigene sind: Nur Standardtext und Land wechseln mit. */
export const mitEigenenTexten = (f: Formular, sprache: Sprache): Formular => ({ ...mitAnsprache(f, { sprache }), ort: mitLandIn(f.ort, sprache, f.sprache) });

/**
 * Wechselt die Sprache. Eine offene Karte erbt in der neuen andere Texte, was an ihr abweicht, bleibt. Eine feste trägt
 * alle Texte selbst, dort wechseln wie im alten Datenmodell nur die Standardtexte.
 */
export function formularInSprache(f: Formular, stand: Kartenstand, sprache: Sprache, { bezug, geerbt }: Pick<Neubezug, 'bezug' | 'geerbt'>): Formular {
  if (bezug.fest) return mitEigenenTexten(f, sprache);
  const teil = teilAus(stand, geerbt[f.sprache]);
  const neu = alsFormular(standMit(teil, geerbt[sprache], stand), f.link, f.telefon);
  return teil.abweichung.ort === undefined ? neu : { ...neu, ort: mitLandIn(f.ort, sprache, f.sprache) };
}

/** Setzt Teile auf das Geerbte zurück. `namen` nennt alle, die es getroffen hat, denn Foto und Szenen gehen oft zusammen. */
export function formularZurueckgesetzt(f: Formular, stand: Kartenstand, teile: readonly string[] | 'alle', geerbt: Kartenstand): { form: Formular; namen: string[] } {
  const teil = teilAus(stand, geerbt);
  const rest = setzeZurueck({ ...LEERE_KARTE, ...teil }, teile, geerbt);
  const bleibt = new Set(teileMitNamen(rest).map(({ id }) => id));
  const neu = alsFormular(standMit(rest, geerbt, stand), f.link, f.telefon);
  const { fuerJahr, wohnort } = f.einstellung;
  return {
    // Jahr und Wohnort gehören nicht zur Gestaltung. Auf einer festen Karte stehen dort womöglich andere als heute.
    form: {
      ...neu, jahr: f.jahr, einstellung: { ...neu.einstellung, fuerJahr, wohnort },
      ort: teil.abweichung.ort !== undefined && !bleibt.has('ort') ? neu.ort : f.ort,
    },
    namen: teileMitNamen(teil).filter(({ id }) => !bleibt.has(id)).map(({ name }) => name),
  };
}

/** Setzt ein, was der Person gehört. Ein Standardtext folgt der neuen Ansprache. */
export function mitAngaben(f: Formular, { name, typ, geburtstag, jahr, einstellung: { wohnort, fuerJahr } }: Kartenstand): Formular {
  const neu = mitAnsprache(f, { typ });
  return { ...neu, name, geburtstag, jahr, einstellung: { ...neu.einstellung, wohnort, fuerJahr } };
}

/** `gespeichert` ist der Stand vom Server. `uebernimmt` heißt: Auf eine feste Karte kommen die Angaben der Person von heute. */
export function vorbildFuer({ bezug, geerbt, person }: Neubezug, gespeichert: Kartenstand, sprache: Sprache, uebernimmt: boolean): Vorbild {
  const { anschreiben, einstellung: { ort } } = bezug.fest ? gespeichert : geerbt[sprache];
  return { anschreiben, ort, mitWeg: bezug.fest && !uebernimmt, wohnort: person.wohnort };
}

/**
 * Der Entwurf für die Vorschau. `alsEntwurf` rechnet die Entfernung zum Empfänger aus dem Wohnort in der Einstellung. Eine
 * feste Karte trägt keinen, ihre Entfernung steht fertig am Ort und fiele dabei weg.
 */
export function entwurfMitWeg(stand: Kartenstand): string {
  const entwurf = JSON.parse(alsEntwurf(stand)) as { e: Record<string, unknown> };
  return JSON.stringify({ ...entwurf, e: { ...entwurf.e, ort: stand.einstellung.ort } });
}
