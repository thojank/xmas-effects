import type { AbsenderId } from '@/lib/absender';
import { anlassZu } from '@/lib/anlass';
import type { Kartenbild } from '@/lib/bild';
import type { Uebersetzung } from '@/lib/eigentexte';
import { ALTERSZAHLEN, ordneGeburtstag } from '@/lib/geburtstag';
import { leseFreitext, leseZeilen } from '@/lib/freitext';
import { ALTERSPLAKATE, UMSPRINGER, leseWorte, ordneSpruch, ordneTag, type Einstellung, type Kartenstand, type Spruchwahl } from '@/lib/karte';
import { mitWohnort, type Ort, type Wohnort } from '@/lib/ort';
import type { Sprache } from '@/lib/sprache';
import { standardAnschreiben } from '@/lib/text';
import type { Typ } from '@/lib/typen';
import { alsOrtsformular, ortAus, type Ortsformular } from '../Ortsfelder';
import type { Eingaben } from './aktionen';

export const ANWEISUNG_LAENGE = 500;

/** Was in den Feldern steht, so wie es getippt wurde. Geprüft und gekürzt wird erst in `alsEingaben`. */
export type Formular = {
  name: string;
  typ: Typ;
  sprache: Sprache;
  /** Der sichtbare Text. Steht hier der Standardtext, wird ein leeres Feld gespeichert. */
  anschreiben: string;
  gruss: string;
  link: string;
  telefon: string;
  worte: string;
  /** Geburtstag der Person, wie getippt. */
  geburtstag: string;
  /** Nur bei Anlässen mit Ort von Bedeutung. */
  ort: Ortsformular;
  einstellung: Einstellung;
  /** Jahr der Aussendung. Fehlt im alten Datenmodell. Zum Ansehen, ändern lässt es sich hier nicht. */
  jahr?: number;
};

/**
 * Wonach sich eine Karte im neuen Datenmodell richtet: eine offene nach dem, was sie erbt, eine feste nach dem, was sie
 * schon zeigt. Der Server rechnet beim Speichern genauso (`lib/daten.ts`), sonst zeigte die Vorschau etwas anderes.
 */
export type Vorbild = {
  anschreiben: string;
  /** Liegt der Ort noch hier, gilt auch seine Entfernung nach Hause. */
  ort: Ort | null;
  /** Dann gilt dort auch die Entfernung zum Empfänger, selbst wenn die Person umgezogen ist. */
  mitWeg: boolean;
  wohnort: Wohnort | null;
};

export function alsFormular({ name, typ, sprache, anschreiben, gruss, geburtstag, einstellung, jahr }: Kartenstand, link: string, telefon: string): Formular {
  return {
    name, typ, sprache, gruss, geburtstag, telefon, einstellung,
    anschreiben: anschreiben || standardAnschreiben(einstellung, typ, sprache),
    link: link || (einstellung.insta && `https://www.instagram.com/${einstellung.insta}`),
    worte: einstellung.worte.join(', '),
    ort: alsOrtsformular(einstellung.ort),
    ...(jahr !== undefined && { jahr }),
  };
}

/** Die Sprüche in der Form, in der sie gespeichert werden. Ein leerer eigener Text heißt Vorgabe. */
function geordneteSprueche({ anlass, spruch }: Einstellung): Einstellung['spruch'] {
  const geordnet: Record<string, Spruchwahl> = {};
  for (const [effekt, wahl] of Object.entries(spruch)) {
    const fest = ordneSpruch(anlass, effekt, wahl);
    if (fest) geordnet[effekt] = fest;
  }
  return geordnet;
}

/** Zwei Orte auf demselben Punkt, wie ihn `leseOrt` rundet. */
export const selberPunkt = (a: Ort | null | undefined, b: Ort | null | undefined) => a?.breite !== undefined && a.breite === b?.breite && a.laenge === b.laenge;

function mitEntfernungen(ort: Ort, wohnort: Wohnort | null, vorbild: Vorbild | undefined): Ort {
  if (!vorbild) return mitWohnort(ort, wohnort);
  if (!selberPunkt(ort, vorbild.ort)) return mitWohnort(ort, vorbild.wohnort);
  const { entfernung: _alteEntfernung, zumEmpfaenger: _alterWeg, ...rest } = ort;
  const { entfernung, zumEmpfaenger } = vorbild.ort ?? {};
  const mitHeimweg = { ...rest, ...(entfernung !== undefined && { entfernung }) };
  if (!vorbild.mitWeg) return mitWohnort(mitHeimweg, vorbild.wohnort);
  return { ...mitHeimweg, ...(zumEmpfaenger !== undefined && { zumEmpfaenger }) };
}

/** `vorbild` gibt es nur im neuen Datenmodell. */
export function alsEingaben(f: Formular, vorbild?: Vorbild): Eingaben {
  const anschreiben = f.anschreiben.trim();
  const ort = anlassZu(f.einstellung.anlass).braucht === 'ort' ? ortAus(f.ort) : null;
  // Steht in der Grundgestaltung wörtlich ein Standardtext, ist er trotzdem geerbt und nicht bewusst leer gelassen.
  const istStandard = anschreiben === standardAnschreiben(f.einstellung, f.typ, f.sprache) && anschreiben !== vorbild?.anschreiben.trim();
  return ordneTag({
    name: f.name.trim().replace(/\s+/g, ' '),
    typ: f.typ,
    sprache: f.sprache,
    anschreiben: istStandard ? '' : anschreiben,
    gruss: f.gruss.trim(),
    geburtstag: ordneGeburtstag(f.geburtstag),
    einstellung: {
      ...f.einstellung, worte: leseWorte(f.worte), ort: ort && mitEntfernungen(ort, f.einstellung.wohnort, vorbild), freitext: leseFreitext(f.einstellung.freitext), spruch: geordneteSprueche(f.einstellung),
    },
    link: f.link.trim(),
    telefon: f.telefon.trim(),
    ...(f.jahr !== undefined && { jahr: f.jahr }),
  });
}

/** Der Standardtext wechselt mit Typ, Sprache und Absender, ein eigener Text bleibt, wie er getippt ist. */
export function mitAnsprache(f: Formular, neu: { typ?: Typ; sprache?: Sprache; absender?: AbsenderId }): Formular {
  const { typ, sprache, absender } = { typ: f.typ, sprache: f.sprache, absender: f.einstellung.absender, ...neu };
  const einstellung = { ...f.einstellung, absender };
  const istStandard = f.anschreiben.trim() === standardAnschreiben(f.einstellung, f.typ, f.sprache);
  return { ...f, typ, sprache, einstellung, anschreiben: istStandard ? standardAnschreiben(einstellung, typ, sprache) : f.anschreiben };
}

/**
 * Neue Auswahl aus der Vorschlagsliste. Ein Satz, der abgewählt wird, verschwindet auch als Spruch: Auf der Karte steht
 * nur, was angehakt ist. Ebenso fällt der Stil „Zahlen“ mit der letzten Zahl weg, solange eine andere Szene bleibt.
 */
export function mitStoff(f: Formular, { worte, ...teil }: Partial<Pick<Einstellung, 'grusswort' | 'worte' | 'saetze' | 'zahlen'>>): Formular {
  const einstellung = { ...f.einstellung, ...teil };
  const weg = f.einstellung.saetze.filter((satz) => !einstellung.saetze.includes(satz));
  einstellung.spruch = Object.fromEntries(Object.entries(einstellung.spruch).filter(([, wahl]) => !('text' in wahl && weg.includes(wahl.text))));
  const ohneZahlen = einstellung.szenen.filter((id) => id !== 'zahlen');
  if (!einstellung.zahlen.length && ohneZahlen.length) einstellung.szenen = ohneZahlen;
  return { ...f, einstellung, ...(worte && { worte: worte.join(', ') }) };
}

/** Schaltet das Alter ein oder aus. Mit dem Ausschalten sind auch die Zahlen, Namen und Plakate abgewählt, die es verraten. */
export function mitAlter(f: Formular, alterZeigen: boolean, jahrgang: readonly string[]): Formular {
  const neu = { ...f, einstellung: { ...f.einstellung, alterZeigen } };
  if (alterZeigen) return neu;
  const ohne = mitStoff(neu, { zahlen: f.einstellung.zahlen.filter((wahl) => !('id' in wahl && ALTERSZAHLEN.includes(wahl.id))), worte: leseWorte(f.worte).filter((wort) => !jahrgang.includes(wort)) });
  // Erst danach, denn mit der letzten Zahl kann auch die Seite „Zahlen“ schon weg sein.
  const szenen = ohne.einstellung.szenen.filter((id) => !ALTERSPLAKATE.includes(id));
  return { ...ohne, einstellung: { ...ohne.einstellung, szenen: szenen.length ? szenen : [...anlassZu(f.einstellung.anlass).szenen] } };
}

/**
 * Setzt oder entfernt die Seite „Fenster“, ohne die anderen umzustellen. Neu kommt sie dorthin, wo der Anlass sie haben
 * will: im Urlaub an den Anfang, sonst ans Ende, also vor den Schluss.
 */
function mitFenster({ anlass, szenen }: Pick<Einstellung, 'anlass' | 'szenen'>, soll: boolean): string[] {
  if (soll && szenen.includes('fenster')) return szenen;
  if (soll) return anlassZu(anlass).fotoZuerst ? ['fenster', ...szenen] : [...szenen, 'fenster'];
  const ohne = szenen.filter((id) => id !== 'fenster');
  // War es die einzige Szene, gelten die Vorgaben des Anlasses. Ohne Szene gibt es keine Karte.
  return ohne.length ? ohne : [...anlassZu(anlass).szenen];
}

/**
 * Eine Karte zeigt höchstens einen Umspringer. Ein zweiter tritt im Ablauf an die Stelle des ersten. `null` heißt: Hier
 * gibt es nichts zu ersetzen.
 */
export function ersetzeUmspringer(szenen: readonly string[], neu: string): { szenen: string[]; ersetzt: string } | null {
  if (!UMSPRINGER.includes(neu) || szenen.includes(neu)) return null;
  const ersetzt = szenen.find((id) => UMSPRINGER.includes(id));
  return ersetzt === undefined ? null : { szenen: szenen.map((id) => (id === ersetzt ? neu : id)), ersetzt };
}

/**
 * Wählt ein Bild aus dem Vorrat, `null` entfernt es. Mit dem Bild kommt und geht die Seite „Fenster“. Ein anderes Bild
 * beginnt in der Mitte, denn der alte Ausschnitt galt dem alten Motiv. Die Behandlung bleibt.
 */
export function mitBild(f: Formular, neu: Pick<Kartenbild, 'id' | 'name'> | null): Formular {
  const { bild: alt } = f.einstellung;
  const bild: Kartenbild | null = neu && {
    id: neu.id, ...(neu.name && { name: neu.name }),
    ...(alt?.id === neu.id ? { punkt: alt.punkt, art: alt.art } : { punkt: { x: 0.5, y: 0.5 }, art: alt?.art ?? 'raster' }),
  };
  return { ...f, einstellung: { ...f.einstellung, bild, szenen: mitFenster(f.einstellung, bild !== null) } };
}

/** Das Foto und seine Seite, wie sie in `von` sind. KI und Zufall ändern beides nie, also nimmt „Rückgängig“ es auch nicht weg. */
export function mitFotoAus(f: Formular, { einstellung: { bild, szenen } }: Formular): Formular {
  return { ...f, einstellung: { ...f.einstellung, bild, szenen: mitFenster(f.einstellung, szenen.includes('fenster')) } };
}

/**
 * Übernimmt aus dem KI-Vorschlag nur, was er gegenüber dem gesendeten Stand ändert. So bleibt erhalten,
 * was während des Wartens getippt wurde.
 */
export function mitVorschlag(f: Formular, gesendet: Kartenstand, vorschlag: Kartenstand): Formular {
  const neu = { ...f, einstellung: { ...f.einstellung } };
  const alt = gesendet.einstellung;
  const { szenen, spruch, farben, schrift, eigenschaften, worte } = vorschlag.einstellung;
  const anders = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);
  // Vom Fenster weiß die KI nichts. Ob es dabei ist, entscheidet der Stand von jetzt, nicht der gesendete.
  if (anders(szenen, alt.szenen)) neu.einstellung.szenen = mitFenster({ anlass: alt.anlass, szenen }, f.einstellung.szenen.includes('fenster'));
  // Je Szene einzeln: Ein Spruch, der inzwischen von Hand gewählt wurde, bleibt neben denen der KI stehen.
  neu.einstellung.spruch = { ...f.einstellung.spruch };
  for (const effekt of new Set([...Object.keys(spruch), ...Object.keys(alt.spruch)])) {
    if (!anders(spruch[effekt], alt.spruch[effekt])) continue;
    if (spruch[effekt]) neu.einstellung.spruch[effekt] = spruch[effekt];
    else delete neu.einstellung.spruch[effekt];
  }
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

/**
 * Setzt Übersetzungen ein. Jede ersetzt nur genau den Text, der hinausging. Was während des Wartens geändert wurde, bleibt
 * so stehen. Ein angehakter Satz wechselt auch dort, wo er als Spruch gewählt ist.
 */
export function mitUebersetzung(f: Formular, uebersetzung: Uebersetzung): Formular {
  const neu = (stelle: string, text: string) => uebersetzung[stelle]?.find(({ alt }) => alt === text)?.neu ?? text;
  const worte = leseWorte(f.worte);
  const { einstellung: e } = f;
  const einzeilig = (text: string) => text.trim().replace(/\s+/g, ' ');
  return {
    ...f,
    anschreiben: neu('anschreiben', f.anschreiben.trim()),
    gruss: neu('gruss', f.gruss.trim()),
    worte: worte.some((wort) => neu('worte', wort) !== wort) ? worte.map((wort) => neu('worte', wort)).join(', ') : f.worte,
    einstellung: {
      ...e,
      grusswort: neu('grusswort', e.grusswort),
      saetze: [...new Set(e.saetze.map((satz) => neu('saetze', satz)))],
      zahlen: e.zahlen.map((wahl) => ('text' in wahl ? { text: neu('zahlen', wahl.text) } : wahl)),
      spruch: Object.fromEntries(Object.entries(e.spruch).map(([effekt, wahl]) => {
        if (!('text' in wahl)) return [effekt, wahl];
        const text = einzeilig(wahl.text);
        return [effekt, { text: neu(`spruch:${effekt}`, neu('saetze', text)) }];
      })),
      freitext: Object.fromEntries(Object.entries(e.freitext).map(([id, zeilen]) => [id, zeilen.map((zeile) => neu(id, leseZeilen([zeile])[0] ?? zeile))])),
    },
  };
}
