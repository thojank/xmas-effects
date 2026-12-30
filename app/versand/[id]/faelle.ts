import { anlassZu } from '@/lib/anlass';
import { eigeneTexte, merkeHerkunft, texteDerAbweichung, type Altlast, type EigenerText } from '@/lib/eigentexte';
import { geburtstagsfehler } from '@/lib/geburtstag';
import { ALTERSPLAKATE, alsEntwurf, bausteineFuer, fehltNoch, type Kartenstand } from '@/lib/karte';
import type { Ort } from '@/lib/ort';
import type { Sprache } from '@/lib/sprache';
import type { Tag } from '@/lib/zahlform';
import type { Ortsformular } from '../Ortsfelder';
import { speichereGrundgestaltung } from '../aussendungen/[id]/grundgestaltung/aktionen';
import { speichereKarte, type Eingaben } from './aktionen';
import { entwurfMitWeg, formularInSprache, mitAngaben, mitEigenenTexten, mitOrtsteil, teilAus, vorbildFuer, type Neubezug } from './erbteil';
import { alsEingaben, mitAnsprache, selberPunkt, type Formular } from './formular';

// Dieselbe Oberfläche gestaltet dreierlei: eine Karte im alten Datenmodell, eine im neuen und die Grundgestaltung einer
// Aussendung. Was sich dabei unterscheidet, steht hier je Fall beieinander, damit `Gestalten.tsx` nicht überall nachfragt.

/** Das Formular und dazu, welche eigenen Texte noch in einer früheren Sprache stehen. Beides geht zusammen zurück. */
export type Blattstand = {
  form: Formular;
  altlasten: readonly Altlast[];
  /** Die Angaben der Person stehen im Formular einer festen Karte, aber noch nicht auf der Karte. */
  uebernimmt?: boolean;
  /** Der letzte Wechsel der Sprache. Ist seither nichts geändert, stellt der Weg zurück alles wieder her. */
  wechsel?: { davor: Blattstand; danach: Formular };
};

export type Fall = {
  /**
   * Der Stand vom Server als Text. Ändert er sich ohne Speichern hier, etwa wenn „Verschickt“ die Karte festhält, zieht
   * das Formular nach. Leer heißt: Das geschieht nie.
   */
  serverstand: string;
  /** Was gespeichert würde. */
  eingaben: (form: Formular, uebernimmt?: boolean) => Eingaben;
  /** Die Texte, die einem Wechsel der Sprache nicht folgen. */
  texte: (eingaben: Kartenstand) => EigenerText[];
  mitSprache: (blatt: Blattstand, sprache: Sprache) => Blattstand;
  /** Setzt ein, was sich hier nicht ändern lässt und immer vom Server kommt. */
  mitAngaben: (form: Formular, uebernimmt?: boolean) => Formular;
  /** Immer dieselbe Funktion je Fall, denn ein Effekt hängt daran. */
  mitOrtsteil: (ort: Ortsformular, teil: Partial<Ortsformular>, sprache: Sprache) => Ortsformular;
  /** Am Ort steht schon, was als Entfernung nach Hause gilt, auch wenn es keine Angabe ist. */
  entfernungSteht: (ort: Ort | null, sprache: Sprache) => boolean;
  /** Für die Vorschau. */
  entwurf: (stand: Kartenstand) => string;
  /** Die KI: was hinausgeht und wie ein Vorschlag zurückkommt. */
  fuerKi: (eingaben: Eingaben) => Eingaben;
  ausKi: (vorschlag: Kartenstand, gesendet: Kartenstand) => Kartenstand;
  /** Im Formular steht etwas, das in `eingaben` noch fehlt. Ohne diese Angabe hieße es dazu „Gespeichert“. */
  angefangen: (form: Formular) => boolean;
  /** Was dem Speichern im Weg steht, als Satz. Leer heißt: nichts. */
  hindernis: (eingaben: Eingaben, form: Formular) => string;
  /** Leer heißt gespeichert. */
  speichere: (id: number, eingaben: Eingaben, uebernimmt: boolean) => Promise<string>;
  saetze: { ungespeichert: string; gespeichert: string; fotoNeu: string; fotoEntfernt: string };
};

const NICHT_ERREICHBAR = 'Der Server ist nicht erreichbar.';

const KARTENSAETZE: Fall['saetze'] = {
  ungespeichert: 'Der Link zeigt noch den gespeicherten Stand.',
  gespeichert: 'Gespeichert. Der Link zeigt diesen Stand.',
  fotoNeu: 'Noch nicht gespeichert. Der Link zeigt es erst nach „Speichern“.',
  fotoEntfernt: 'Entfernt, aber noch nicht gespeichert. Der Link zeigt das Foto bis „Speichern“.',
};

/* ---------- Karte im alten Datenmodell ---------- */

const ersetzeOrtsteil: Fall['mitOrtsteil'] = (ort, teil) => ({ ...ort, ...teil });

/** Hier gehört alles zur einen Zeile der Tabelle, auch die Angaben der Person. */
export const alteKarte = (heute: Required<Tag>): Fall => ({
  serverstand: '',
  eingaben: (form) => alsEingaben(form),
  texte: eigeneTexte,
  // Die festen Texte folgen der Sprache. Bei den eigenen hält der Wechsel fest, woher sie kommen.
  mitSprache: ({ form, altlasten }, sprache) => ({ form: mitAnsprache(form, { sprache }), altlasten: merkeHerkunft(altlasten, eigeneTexte(alsEingaben(form)), form.sprache) }),
  mitAngaben: (form) => form,
  mitOrtsteil: ersetzeOrtsteil,
  entfernungSteht: () => false,
  entwurf: alsEntwurf,
  fuerKi: (eingaben) => eingaben,
  ausKi: (vorschlag) => vorschlag,
  angefangen: () => false,
  hindernis: (eingaben) => {
    const fehlt = fehltNoch(eingaben);
    return geburtstagsfehler(eingaben.geburtstag, heute) || (fehlt && `Zum Speichern fehlt noch ${fehlt}.`);
  },
  speichere: (id, eingaben) => speichereKarte(id, eingaben).catch(() => `${NICHT_ERREICHBAR} Die Karte ist nicht gespeichert.`),
  saetze: KARTENSAETZE,
});

/* ---------- Karte im neuen Datenmodell ---------- */

/** Der Wechsel im neuen Datenmodell. `uebertrage` sagt, was dabei aus dem Formular wird. */
function wechsle(blatt: Blattstand, sprache: Sprache, { eingaben, texte }: Pick<Fall, 'eingaben' | 'texte'>, uebertrage: (form: Formular, stand: Kartenstand) => Formular): Blattstand {
  const { form, altlasten, uebernimmt, wechsel } = blatt;
  // Was bewusst leer ist, unterscheidet sich in der anderen Sprache nicht vom Geerbten und wäre auf dem Rückweg verloren.
  if (wechsel?.danach === form && wechsel.davor.form.sprache === sprache) return wechsel.davor;
  const stand = eingaben(form, uebernimmt);
  const danach = uebertrage(form, stand);
  return { form: danach, altlasten: merkeHerkunft(altlasten, texte(stand), form.sprache), uebernimmt, wechsel: { davor: blatt, danach } };
}

/** `stand` und `link` kommen vom Server. */
export function neueKarte(neu: Neubezug, stand: Kartenstand, link: string): Fall {
  const { bezug, person, geerbt } = neu;
  const eingaben: Fall['eingaben'] = (form, uebernimmt = false) => alsEingaben(form, vorbildFuer(neu, stand, form.sprache, uebernimmt));
  // Bei einer offenen Karte zählen nur ihre eigenen Texte, geerbte wechseln mit der Sprache.
  const texte: Fall['texte'] = (e) => (bezug.fest ? eigeneTexte(e) : texteDerAbweichung(e, teilAus(e, geerbt[e.sprache])));
  return {
    serverstand: JSON.stringify([stand, link, person, bezug.fest]),
    eingaben,
    texte,
    mitSprache: (blatt, sprache) => wechsle(blatt, sprache, { eingaben, texte }, (form, vorher) => formularInSprache(form, vorher, sprache, neu)),
    // Name, Ansprache, Geburtstag, Wohnort und Jahr, wie sie auf die Karte gehören.
    mitAngaben: (form, uebernimmt = false) => mitAngaben(form, uebernimmt
      ? { ...stand, name: person.name, typ: person.typ, geburtstag: anlassZu(stand.einstellung.anlass).braucht === 'geburtstag' ? person.geburtstag : stand.geburtstag }
      : stand),
    mitOrtsteil,
    // Am geerbten oder schon verschickten Ort gilt, was dort steht.
    entfernungSteht: (ort, sprache) => selberPunkt(ort, vorbildFuer(neu, stand, sprache, false).ort),
    entwurf: entwurfMitWeg,
    fuerKi: (e) => e,
    ausKi: (vorschlag) => vorschlag,
    angefangen: () => false,
    // Den Geburtstag pflegt die Seite der Person. Hier zählt er nur, wenn die Karte ihn braucht.
    hindernis: (e) => {
      const fehlt = fehltNoch(e);
      return fehlt && `Zum Speichern fehlt noch ${fehlt}.${fehlt === 'der Geburtstag' ? ' Er lässt sich auf der Seite der Person eintragen.' : ''}`;
    },
    // `warFest` ist, was hier gerade steht. Wird die Karte erst jetzt fest, lehnt der Server ab, und der Hinweis erscheint.
    speichere: (id, e, uebernimmt) => speichereKarte(id, e, { warFest: bezug.fest, uebernimmPerson: uebernimmt }).catch(() => `${NICHT_ERREICHBAR} Die Karte ist nicht gespeichert.`),
    saetze: KARTENSAETZE,
  };
}

/* ---------- Grundgestaltung ---------- */

const ORTSANGABEN = ['region', 'land', 'breite', 'laenge', 'hoehe', 'datum'] as const satisfies readonly (keyof Ortsformular)[];

const ortOhneNamen = ({ ort, einstellung: { anlass } }: Formular): boolean =>
  anlassZu(anlass).braucht === 'ort' && !ort.name.trim() && ORTSANGABEN.some((feld) => ort[feld].trim());

/** `stand` ist die Grundgestaltung als Karte an eine erfundene Person, siehe `beispiel.ts` neben der Seite. */
export function grundgestaltung(stand: Kartenstand): Fall {
  const eingaben: Fall['eingaben'] = (form) => alsEingaben(form);
  return {
    serverstand: JSON.stringify(stand),
    eingaben,
    // Alle Texte hier sind eigene. Wer die Sprache wechselt, muss jeden davon ansehen.
    texte: eigeneTexte,
    mitSprache: (blatt, sprache) => wechsle(blatt, sprache, { eingaben, texte: eigeneTexte }, (form) => mitEigenenTexten(form, sprache)),
    mitAngaben: (form) => mitAngaben(form, stand),
    mitOrtsteil,
    entfernungSteht: () => false,
    entwurf: alsEntwurf,
    // Das Modell hielte die erfundene Person für eine echte und schriebe über sie.
    fuerKi: (e) => ({ ...e, name: '', geburtstag: '', link: '', telefon: '' }),
    ausKi: (vorschlag, gesendet) => {
      // Ohne Geburtstag lässt sich nichts rechnen. Dann kennt das Modell weder die Seite „Zahlen“ noch die Plakate zum Alter
      // und ließe sie weg. Von vorn eingesetzt steht jede wieder an ihrer alten Stelle.
      const { szenen: bisher } = gesendet.einstellung;
      const { szenen } = vorschlag.einstellung;
      const bekannt = new Set<string>(bausteineFuer(gesendet).map(({ id }) => id));
      const verschwiegen = bisher.filter((id) => (id === 'zahlen' || ALTERSPLAKATE.includes(id)) && !bekannt.has(id) && !szenen.includes(id));
      if (!verschwiegen.length) return vorschlag;
      const ergaenzt = verschwiegen.reduce((liste, id) => liste.toSpliced(bisher.indexOf(id), 0, id), szenen);
      return { ...vorschlag, einstellung: { ...vorschlag.einstellung, szenen: ergaenzt } };
    },
    // Ein Ort darf fehlen. Nur halb eingetragen verschwände er beim Speichern wortlos.
    angefangen: ortOhneNamen,
    hindernis: (_eingaben, form) => (ortOhneNamen(form)
      ? 'Zu den Angaben fehlt noch der Name des Orts. Trag ihn ein, oder leere die übrigen Felder zum Ort.'
      : ''),
    speichere: (id, e) => speichereGrundgestaltung(id, e).catch(() => `${NICHT_ERREICHBAR} Ob gespeichert wurde, ist unbekannt. Du kannst gefahrlos noch einmal speichern.`),
    saetze: {
      ungespeichert: 'Offene Karten zeigen noch den gespeicherten Stand.',
      gespeichert: 'Gespeichert. Offene Karten folgen diesem Stand.',
      fotoNeu: 'Noch nicht gespeichert. Auf die Karten kommt es erst mit „Speichern“.',
      fotoEntfernt: 'Entfernt, aber noch nicht gespeichert. Auf den Karten bleibt das Foto bis „Speichern“.',
    },
  };
}
