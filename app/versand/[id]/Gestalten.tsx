'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { plakattexte, texteZumLaden } from '@/components/szenen';
import type { AbsenderId } from '@/lib/absender';
import { anlassZu } from '@/lib/anlass';
import type { Vorratsbild } from '@/lib/bildspeicher';
import { altlastenIn, eigeneTexte, hakeAb, istOffen, merkeHerkunft, type Altlast, type EigenerText } from '@/lib/eigentexte';
import { geburtstagsfehler, gezeigtesAlter, leseGeburtstag, naechsterGeburtstag, selberTag } from '@/lib/geburtstag';
import {
  BAUSTEINE, alsEntwurf, bausteineFuer, fehltNoch, fuerKarte, gerechneteZahlen, gezeigtesBild, ohneBild, zufallsVorschlag, type Einstellung, type Kartenstand,
} from '@/lib/karte';
import { sprachName, type Sprache } from '@/lib/sprache';
import type { Vorschlaege } from '@/lib/stoff';
import { standardAnschreiben } from '@/lib/text';
import { ZUSTAENDE, type Typ, type Zustand } from '@/lib/typen';
import type { Tag } from '@/lib/zahlform';
import KurzLink from '../KurzLink';
import type { Ortsformular } from '../Ortsfelder';
import Sprachdialog, { istDraussen, type Sprachfrage } from '../Sprachfrage';
import Sprachwahl from '../Sprachwahl';
import { frageKi, rechneEntfernung, schlageOrtVor, schlageTagVor, speichereKarte, uebersetzeTexte, verbessereAnschreiben, type Eingaben } from './aktionen';
import Bildabschnitt from './Bildabschnitt';
import { leseBlob, useKartenbild, useVorrat } from './bildabruf';
import { BlattAnschreiben, BlattAuftakt, BlattSchluss, BlattSzenen, Geburtstagsblatt, Ortsblatt } from './Blaetter';
import Fotoabschnitt, { FOTO_TITEL } from './Fotoabschnitt';
import Fotoleiste, { Fotofortschritt, type Fotostand } from './Fotoleiste';
import { ANWEISUNG_LAENGE, alsEingaben, alsFormular, mitAnsprache, mitBild, mitFotoAus, mitUebersetzung, mitVorschlag, type Formular } from './formular';
import { useNeuesFoto } from './neuesfoto';
import Sprachhinweis from './Sprachhinweis';
import Vorschau from './Vorschau';

type Props = {
  id: number;
  kuerzel: string;
  kurzlink: string;
  zustand: Zustand;
  verschickt: boolean;
  stand: Kartenstand;
  link: string;
  telefon: string;
  kiAktiv: boolean;
  /** Die Tabelle hat das Feld `Sprache`. Ohne es ist die Wahl gesperrt. */
  sprachfeld: boolean;
  /** Aus der Übersicht: Mit dieser Sprache beginnt die Gestaltung, noch ungespeichert. */
  wunschsprache: Sprache | null;
  /** Die Tabelle hat das Feld `Geburtstag`. */
  geburtstagsfeld: boolean;
  /** Es gibt einen Speicher für Bilder. Ohne ihn fehlt die Seite „Fenster“, wie auf der Karte, und ein Foto dient nur zum Lesen des Orts. */
  bilder: boolean;
  /** Der heutige Tag vom Server, damit beide Seiten denselben nächsten Geburtstag rechnen. */
  heute: Required<Tag>;
};

type Station = { id: string; art: string; name: string };

const KI_GRUND = 'ki-grund';
const SPRACHE_GRUND = 'sprache-grund';

/** Das Formular und dazu, welche eigenen Texte noch in einer früheren Sprache stehen. Beides geht zusammen zurück. */
type Blattstand = { form: Formular; altlasten: readonly Altlast[] };

/** Die festen Texte folgen der Sprache. Bei den eigenen hält der Wechsel fest, woher sie kommen. */
function mitSprache({ form, altlasten }: Blattstand, sprache: Sprache): Blattstand {
  return { form: mitAnsprache(form, { sprache }), altlasten: merkeHerkunft(altlasten, eigeneTexte(alsEingaben(form)), form.sprache) };
}

function stationenAus(szenen: string[]): Station[] {
  return [
    { id: 'auftakt', art: 'Beginn', name: 'Auftakt' },
    { id: 'anschreiben', art: 'Text', name: 'Anschreiben' },
    ...szenen.map((id, i) => ({ id, art: `Szene ${i + 1}`, name: BAUSTEINE.find((b) => b.id === id)?.name ?? id })),
    { id: 'schluss', art: 'Ende', name: 'Schluss' },
  ];
}

const nichtErreichbar = 'Der Server ist nicht erreichbar.';

export default function Gestalten({ id, kuerzel, kurzlink, zustand, verschickt, stand, link, telefon, kiAktiv, sprachfeld, wunschsprache, geburtstagsfeld, bilder, heute }: Props) {
  const [{ form, altlasten, vorher }, setBlatt] = useState<Blattstand & { vorher: Blattstand | null }>(() => {
    const anfang: Blattstand = { form: alsFormular(stand, link, telefon), altlasten: [] };
    return { ...(wunschsprache ? mitSprache(anfang, wunschsprache) : anfang), vorher: null };
  });
  const [gespeichert, setGespeichert] = useState<Eingaben>(() => alsEingaben(alsFormular(stand, link, telefon)));
  /** Der Hinweis auf eigene Texte. Er bleibt auch erledigt stehen, bis gespeichert ist, damit beim Tippen nichts springt. */
  const [hinweisAn, setHinweisAn] = useState(wunschsprache !== null);
  const [sprachfrage, setSprachfrage] = useState<Sprachfrage | null>(null);
  const [gewaehlt, setGewaehlt] = useState('auftakt');
  const [anweisung, setAnweisung] = useState('');
  const [arbeitet, setArbeitet] = useState<'' | 'ki' | 'verbessern' | 'uebersetzen' | 'vorschlaege' | 'speichern'>('');
  /** Aus der KI, nur für dieses Blatt. Gespeichert wird allein, was angehakt ist. */
  const [vorschlaege, setVorschlaege] = useState<Vorschlaege>();
  /** Zählt weiter, sobald Tag oder Sprache wechseln. Eine Antwort, die noch unterwegs ist, gilt dann nicht mehr. */
  const vorschlagsrunde = useRef(0);
  const [meldung, setMeldung] = useState('');
  const [fehler, setFehler] = useState('');
  const reiter = useRef<HTMLDivElement>(null);
  const fokusFolgt = useRef(false);

  const eingaben = alsEingaben(form);
  const eigene = eigeneTexte(eingaben);
  const gezeigteAltlasten = altlastenIn(altlasten, form.sprache);
  const offeneTexte = gezeigteAltlasten.filter((alt) => istOffen(alt, eigene));
  const texteAuf = (anzahl: number) => `${anzahl === 1 ? 'Ein eigener Text ist' : `${anzahl} eigene Texte sind`} noch nicht auf ${sprachName(form.sprache)}`;
  // Ohne Namen hätten Karte und Schriftmuster nichts zu zeichnen.
  const kartenname = eingaben.name || gespeichert.name;
  const offen = JSON.stringify(eingaben) !== JSON.stringify(gespeichert);
  const stationen = stationenAus(form.einstellung.szenen);
  // Nach „Rückgängig“ kann die gewählte Szene fehlen.
  const station = stationen.find((s) => s.id === gewaehlt) ?? stationen[2];
  const { bild } = form.einstellung;
  const { vorrat, lade: ladeVorrat, nimmAuf } = useVorrat();
  const kartenbild = useKartenbild(bilder && bild ? bild.id : null);
  // Ein gelöschtes Bild kann noch im Zwischenspeicher des Browsers liegen. Wer die Karte neu öffnet, sieht es nicht mehr.
  const fehlt = vorrat.stand === 'da' && !vorrat.bilder.some(({ id: vorhanden }) => vorhanden === bild?.id);
  const abruf = fehlt && kartenbild.abruf ? { stand: 'fehlt' as const } : kartenbild.abruf;
  const { fotoZuerst, braucht } = anlassZu(form.einstellung.anlass);
  /** Unter „Anderes Foto“ stehen beide Wege offen. */
  const [fotowahl, setFotowahl] = useState(false);
  const altesBild = gezeigtesBild(gespeichert.einstellung);
  const dabei = form.einstellung.szenen.includes('fenster');
  const foto: Fotostand | null = bild && abruf && {
    // Der Vorrat weiß es besser: Dort kann das Bild inzwischen anders heißen.
    name: vorrat.bilder.find(({ id: vorhanden }) => vorhanden === bild.id)?.name ?? bild.name ?? '',
    abruf,
    dabei,
    gespeichert: bild.id === gespeichert.einstellung.bild?.id && dabei === gespeichert.einstellung.szenen.includes('fenster'),
  };
  /** Der Stand, wie ihn die Karte zeigt. Gespeichert wird `eingaben`, ein gewähltes Bild geht also auch ohne Speicher nicht verloren. */
  const sichtbar = bilder ? eingaben : ohneBild(eingaben);
  const kiGesperrt = !kiAktiv || arbeitet !== '';

  useEffect(() => {
    const leiste = reiter.current;
    const knopf = leiste?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!leiste || !knopf) return;
    // Nur waagerecht. `scrollIntoView` risse auf dem Handy die ganze Seite nach oben.
    const links = knopf.offsetLeft - leiste.offsetLeft;
    if (links < leiste.scrollLeft) leiste.scrollLeft = links;
    else if (links + knopf.offsetWidth > leiste.scrollLeft + leiste.clientWidth) leiste.scrollLeft = links + knopf.offsetWidth - leiste.clientWidth;
    if (fokusFolgt.current) knopf.focus({ preventScroll: true });
    fokusFolgt.current = false;
  }, [station.id]);

  // Die Sprache aus der Übersicht gilt einmal. Neu geladen beginnt die Seite wieder mit dem gespeicherten Stand.
  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
  }, []);

  /** Der Stand von jetzt, für Antworten, die erst nach einer Weile kommen. */
  const formJetzt = useRef(form);
  useEffect(() => {
    formJetzt.current = form;
  }, [form]);

  const aendereOrt = useCallback((teil: Partial<Ortsformular>) => {
    setBlatt((b) => ({ ...b, form: { ...b.form, ort: { ...b.form.ort, ...teil } } }));
    setMeldung('');
    setFehler('');
  }, []);

  // Die Entfernung nach Hause rechnet der Server, nur er kennt den Heimatort. Gefragt wird je Koordinaten einmal.
  const { breite, laenge, entfernung } = eingaben.einstellung.ort ?? {};
  useEffect(() => {
    if (breite === undefined || laenge === undefined || entfernung !== undefined) return;
    let gilt = true;
    const warte = setTimeout(async () => {
      const km = await rechneEntfernung(breite, laenge).catch(() => null);
      if (gilt && km !== null) setBlatt((b) => ({ ...b, form: { ...b.form, ort: { ...b.form.ort, entfernung: km } } }));
    }, 400);
    return () => {
      gilt = false;
      clearTimeout(warte);
    };
  }, [breite, laenge, entfernung]);

  /** Jede Änderung von Hand. `ort` ist die Station, an der sie zu sehen ist, ohne Angabe bleibt die aktuelle. */
  const aendere = (wie: (f: Formular) => Formular, ort?: string) => {
    setBlatt((b) => ({ ...b, form: wie(b.form) }));
    if (ort) setGewaehlt(ort);
    setMeldung('');
    setFehler('');
  };

  /** Änderung durch KI oder Zufall, lässt sich einmal zurücknehmen. */
  const uebernimm = (wie: (f: Formular) => Formular, ort: string, text: string, wieAltlasten: (a: readonly Altlast[]) => readonly Altlast[] = (a) => a) => {
    setBlatt((b) => ({ form: wie(b.form), altlasten: wieAltlasten(b.altlasten), vorher: { form: b.form, altlasten: b.altlasten } }));
    setGewaehlt(ort);
    setMeldung(text);
    setFehler('');
  };

  const stelleEin = (teil: Partial<Einstellung>, ort?: string) =>
    aendere((f) => ({ ...f, einstellung: { ...f.einstellung, ...teil } }), ort);

  const waehleTyp = (typ: Typ) => {
    // Das Auswahlfeld verschwindet mit dem Wechsel zum Anschreiben. Der Fokus geht mit auf dessen Reiter.
    fokusFolgt.current = true;
    aendere((f) => mitAnsprache(f, { typ }), 'anschreiben');
  };

  /** Vorschläge gehören zu einem Tag und zu einer Sprache. Nach einem Wechsel wären sie falsch. */
  const verwirfVorschlaege = () => {
    vorschlagsrunde.current += 1;
    setVorschlaege(undefined);
  };

  /** Die Station bleibt, das Auswahlfeld steht im Kopf und behält den Fokus. */
  const wechsleSprache = (sprache: Sprache) => {
    verwirfVorschlaege();
    setBlatt((b) => ({ ...b, ...mitSprache(b, sprache) }));
    setHinweisAn(true);
    setMeldung('');
    setFehler('');
  };

  const waehleSprache = (sprache: Sprache) => {
    if (arbeitet) return;
    // Zurück zur gespeicherten Sprache ändert am Link nichts.
    if (istDraussen(zustand) && sprache !== gespeichert.sprache) {
      setSprachfrage({ name: kartenname, zustand, sprache, sofort: false, ja: () => wechsleSprache(sprache) });
    } else wechsleSprache(sprache);
  };

  /** Führt zum Feld eines eigenen Texts. Hat er gerade keines, etwa der Spruch einer abgewählten Szene, zu seinem Reiter. */
  const zeigeText = ({ stelle, station: ziel }: EigenerText) => {
    flushSync(() => setGewaehlt(ziel));
    const feld = document.querySelector<HTMLElement>(`#blatt [data-text="${stelle}"]`) ?? document.getElementById(`reiter-${ziel}`);
    feld?.focus();
  };

  const lasseText = (stelle: string) => {
    setBlatt((b) => ({ ...b, altlasten: b.altlasten.map((alt) => (alt.stelle === stelle ? { ...alt, erledigt: 'gelassen' } : alt)) }));
    setFehler('');
  };

  const nimmStandardtext = () => {
    if (arbeitet) return;
    uebernimm(
      (f) => ({ ...f, anschreiben: standardAnschreiben(f.einstellung, f.typ, f.sprache) }),
      'anschreiben', 'Standardtext eingesetzt. „Rückgängig“ holt deinen Text zurück.',
    );
  };

  const uebersetze = async () => {
    if (kiGesperrt || !offeneTexte.length) return;
    setArbeitet('uebersetzen');
    setFehler('');
    setMeldung('Das Modell übersetzt …');
    const antwort: Awaited<ReturnType<typeof uebersetzeTexte>> =
      await uebersetzeTexte(eingaben, offeneTexte.map(({ stelle }) => stelle)).catch(() => ({ fehler: nichtErreichbar }));
    setArbeitet('');
    setMeldung('');
    const { uebersetzung } = antwort;
    if (!uebersetzung) {
      setFehler(antwort.fehler);
      return;
    }
    // Die Sprache ist solange gesperrt, Ansprache und Absender nicht.
    const jetzt = formJetzt.current;
    if (jetzt.typ !== form.typ || jetzt.einstellung.absender !== form.einstellung.absender) {
      setFehler('Ansprache oder Absender sind inzwischen anders. Bitte noch einmal übersetzen.');
      return;
    }
    const rest = hakeAb(offeneTexte, uebersetzung).filter(({ erledigt }) => !erledigt).length;
    const erster = offeneTexte.find(({ stelle }) => uebersetzung[stelle]?.length);
    uebernimm(
      (f) => mitUebersetzung(f, uebersetzung), erster?.station ?? station.id,
      `${rest ? `Zum Teil übersetzt, ${rest === 1 ? 'ein Text blieb' : `${rest} Texte blieben`} ganz oder teilweise stehen.` : 'Übersetzt.'} Erst „Speichern“ macht es fest, „Rückgängig“ holt die alten Texte zurück.`,
      (alte) => hakeAb(alte, uebersetzung),
    );
  };

  const waehleAbsender = (absender: AbsenderId) => aendere((f) => mitAnsprache(f, { absender }));

  /** Ein neuer Tag bringt sein nächstes Jahr mit. Kommt nur das Geburtsjahr dazu, bleibt das Jahr der Karte. */
  const aendereTag = (geburtstag: string) => {
    if (!selberTag(leseGeburtstag(geburtstag), leseGeburtstag(form.geburtstag))) verwirfVorschlaege();
    aendere((f) => mitTag(f, geburtstag));
  };
  const mitTag = (f: Formular, geburtstag: string): Formular => {
    const tag = leseGeburtstag(geburtstag);
    if (!tag || anlassZu(f.einstellung.anlass).braucht !== 'geburtstag') return { ...f, geburtstag };
    const bisher = selberTag(tag, leseGeburtstag(gespeichert.geburtstag)) ? gespeichert.einstellung.fuerJahr : null;
    return { ...f, geburtstag, einstellung: { ...f.einstellung, fuerJahr: bisher ?? naechsterGeburtstag(tag, heute).jahr } };
  };

  const stelleBild = (teil: Partial<NonNullable<Einstellung['bild']>>) =>
    aendere((f) => ({ ...f, einstellung: { ...f.einstellung, bild: f.einstellung.bild && { ...f.einstellung.bild, ...teil } } }), 'fenster');

  /** Danach fehlt der gedrückte Knopf. Der Fokus geht an den Abschnitt „Foto“, sonst an den Reiter der Station. */
  const mitFotofokus = (tu: () => void) => {
    flushSync(tu);
    const titel = document.getElementById(FOTO_TITEL);
    if (titel) titel.focus();
    else reiter.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
  };

  /** Im Auftakt klappt der Knopf die beiden Wege auf und zu, von anderen Stationen führt er dorthin. */
  const waehleAnderes = () => {
    if (station.id === 'auftakt') setFotowahl(!fotowahl);
    else {
      mitFotofokus(() => {
        setFotowahl(true);
        setGewaehlt('auftakt');
      });
    }
  };

  /** Zeigt die Seite „Fenster“ und nimmt sie wieder auf, wenn sie abgewählt ist. */
  const zeigeFoto = () => {
    mitFotofokus(() => aendere((f) => mitBild(f, f.einstellung.bild), 'fenster'));
    // Auf dem Handy steht die Vorschau über dem Blatt und ist beim Abschnitt „Foto“ schon hinausgerollt.
    const schau = document.querySelector('.schau');
    if (schau && schau.getBoundingClientRect().top < 0) schau.scrollIntoView();
  };

  const entferneBild = () => {
    const { szenen } = mitBild(form, null).einstellung;
    // Verschwindet die gezeigte Seite, rückt die nächste nach, wie beim Abwählen eines Stils.
    const stelle = form.einstellung.szenen.indexOf('fenster');
    neuesFoto.verwirf();
    setFotowahl(false);
    mitFotofokus(() => aendere((f) => mitBild(f, null), station.id === 'fenster' ? szenen[Math.min(stelle, szenen.length - 1)] : undefined));
  };

  const nimmBildAuf = (neu: Vorratsbild) => {
    // Das fehlende Bild ist wieder da.
    if (neu.id === bild?.id && kartenbild.abruf?.stand !== 'da') kartenbild.nochmal();
    nimmAuf(neu);
  };

  /** Setzt ein Foto auf die Karte. Die Station bleibt, daneben wartet vielleicht noch der Ort. */
  const setzeFoto = (id: string, name: string | undefined) => {
    setBlatt((b) => ({ ...b, form: mitBild(b.form, { id, name }) }));
    setFotowahl(false);
  };

  const neuesFoto = useNeuesFoto({
    mitOrt: braucht === 'ort', speicher: bilder, sprache: form.sprache, ort: form.ort, aendereOrt,
    nimmAuf: nimmBildAuf,
    aufDieKarte: async (neu, jpeg, gilt) => {
      const gelesen = await leseBlob(jpeg);
      if (!gilt()) return;
      if (gelesen.stand === 'da') kartenbild.setze(neu.id, gelesen);
      setzeFoto(neu.id, neu.name);
    },
  });

  const speichere = async () => {
    if (arbeitet || !offen) return;
    setMeldung('');
    setFehler('');
    if (!eingaben.name) {
      setGewaehlt('auftakt');
      setFehler('Bitte einen Namen eintragen.');
      return;
    }
    if (neuesFoto.lauf.stand === 'laeuft') {
      setFehler('Nicht gespeichert: Das neue Foto ist noch unterwegs. Speichere, sobald es da ist, oder brich das Hochladen ab.');
      return;
    }
    const falsch = geburtstagsfehler(eingaben.geburtstag, heute);
    const fehlt = fehltNoch(eingaben);
    if (falsch || fehlt) {
      setGewaehlt('auftakt');
      setFehler(falsch || `Zum Speichern fehlt noch ${fehlt}.`);
      return;
    }
    if (offeneTexte.length) {
      setHinweisAn(true);
      setFehler(`Nicht gespeichert: ${texteAuf(offeneTexte.length)}. Der Hinweis über dem Blatt nennt jeden und was du tun kannst.`);
      return;
    }
    setArbeitet('speichern');
    setMeldung('Wird gespeichert …');
    const antwort = await speichereKarte(id, eingaben).catch(() => `${nichtErreichbar} Die Karte ist nicht gespeichert.`);
    setArbeitet('');
    setMeldung('');
    setFehler(antwort);
    if (!antwort) {
      setGespeichert(eingaben);
      setHinweisAn(false);
    }
  };

  const frage = async () => {
    if (kiGesperrt) return;
    setArbeitet('ki');
    setFehler('');
    setMeldung('Das Modell denkt nach …');
    const antwort: Awaited<ReturnType<typeof frageKi>> = await frageKi(eingaben, anweisung).catch(() => ({ fehler: nichtErreichbar }));
    setArbeitet('');
    setMeldung('');
    const { stand: vorschlag } = antwort;
    if (!vorschlag) {
      setFehler(antwort.fehler);
      return;
    }
    uebernimm((f) => mitVorschlag(f, eingaben, vorschlag), vorschlag.einstellung.szenen[0], 'Vorschlag übernommen. Erst „Speichern“ macht ihn fest.');
  };

  /** Vorschläge zum Stoff dieses Anlasses, aus dem Ort oder aus dem Tag. */
  const holeVorschlaege = async (schlageVor: typeof schlageOrtVor) => {
    if (kiGesperrt || fehltNoch(eingaben)) return;
    const runde = vorschlagsrunde.current;
    setArbeitet('vorschlaege');
    setFehler('');
    setMeldung('Das Modell denkt nach …');
    const antwort: Awaited<ReturnType<typeof schlageOrtVor>> = await schlageVor(eingaben).catch(() => ({ fehler: nichtErreichbar }));
    setArbeitet('');
    if (runde !== vorschlagsrunde.current) {
      setMeldung('Tag oder Sprache sind inzwischen anders. Bitte die Vorschläge noch einmal holen.');
      return;
    }
    setMeldung(antwort.vorschlaege ? 'Vorschläge stehen unter „Inhalte“. Auf die Karte kommt nur, was du anhakst.' : '');
    setFehler(antwort.fehler);
    if (antwort.vorschlaege) setVorschlaege(antwort.vorschlaege);
  };

  const verbessere = async () => {
    if (kiGesperrt) return;
    setArbeitet('verbessern');
    setFehler('');
    setMeldung('Das Modell denkt nach …');
    const text = form.anschreiben.trim() || standardAnschreiben(form.einstellung, form.typ, form.sprache);
    const antwort: Awaited<ReturnType<typeof verbessereAnschreiben>> =
      await verbessereAnschreiben({ ...eingaben, anschreiben: text }).catch(() => ({ fehler: nichtErreichbar }));
    setArbeitet('');
    setMeldung('');
    const { anschreiben } = antwort;
    if (!anschreiben) {
      setFehler(antwort.fehler);
      return;
    }
    uebernimm((f) => ({ ...f, anschreiben }), 'anschreiben', 'Anschreiben überarbeitet. Erst „Speichern“ macht es fest.');
  };

  const wuerfle = () => {
    if (arbeitet) return;
    const einstellung = zufallsVorschlag(form.einstellung, form.sprache);
    uebernimm((f) => ({ ...f, einstellung }), einstellung.szenen[0], '');
  };

  const nimmZurueck = () => {
    if (arbeitet || !vorher) return;
    if (vorher.form.sprache !== form.sprache) verwirfVorschlaege();
    setBlatt({ ...vorher, form: mitFotoAus(vorher.form, form), vorher: null });
    setHinweisAn(true);
    setMeldung('');
    setFehler('');
  };

  const blaettere = (ev: KeyboardEvent) => {
    const i = stationen.indexOf(station);
    const ziele: Record<string, number> = {
      ArrowRight: (i + 1) % stationen.length,
      ArrowLeft: (i - 1 + stationen.length) % stationen.length,
      Home: 0,
      End: stationen.length - 1,
    };
    const ziel = stationen[ziele[ev.key]];
    if (!ziel) return;
    ev.preventDefault();
    fokusFolgt.current = ziel.id !== station.id;
    setGewaehlt(ziel.id);
  };

  // Die Karte in der Vorschau kann noch einen älteren Stand mit anderen Szenen zeigen.
  const folgeKarte = (ab: string) => {
    if (stationen.some((s) => s.id === ab)) setGewaehlt(ab);
  };

  const fotoleiste = foto && (
    <Fotoleiste
      foto={foto} amFenster={station.id === 'fenster'} wahlOffen={station.id === 'auftakt' ? fotowahl : undefined}
      sieh={zeigeFoto} anderes={waehleAnderes} entferne={entferneBild} ladeBild={kartenbild.nochmal}
    />
  );
  const fotoabschnitt = (bilder || braucht === 'ort') && (
    <Fotoabschnitt
      neues={neuesFoto} speicher={bilder} mitOrt={braucht === 'ort'} gewaehlt={foto ? bild?.id ?? '' : ''} entfernt={bilder && !bild && altesBild !== null}
      wahlOffen={!foto || fotowahl} vorrat={vorrat} ladeVorrat={() => void ladeVorrat()}
      waehle={(id) => { neuesFoto.ausVorrat(); setzeFoto(id, vorrat.bilder.find((b) => b.id === id)?.name); }}
    >
      {fotoleiste}
    </Fotoabschnitt>
  );

  return (
    <div className="gestalten">
      <header className="oben">
        <Link href="/versand">← Übersicht</Link>
        <h1>{eingaben.name || 'Ohne Namen'}</h1>
        <span className={`marke ${zustand}`}>{ZUSTAENDE[zustand]}</span>
        <span className="kopfsprache">
          <Sprachwahl sprache={form.sprache} feldDa={sprachfeld} wartet={arbeitet !== ''} waehle={waehleSprache} name="Sprache der Karte" hinweis={sprachfeld ? undefined : SPRACHE_GRUND} />
          {!sprachfeld && <small id={SPRACHE_GRUND}>Gesperrt: In Baserow fehlt das Feld „Sprache“. Bis dahin sind alle Karten deutsch.</small>}
        </span>
        {fehltNoch(gespeichert)
          ? <small>Zum Verschicken fehlt noch {fehltNoch(gespeichert)}. Er steht im Reiter „Auftakt“.</small>
          : <KurzLink id={id} link={kurzlink} verschickt={verschickt} />}
        <button type="button" className="taste haupt" aria-disabled={!offen || arbeitet !== ''} onClick={speichere}>Speichern</button>
      </header>

      <div className="stationen" role="tablist" aria-label="Stationen der Karte" ref={reiter} onKeyDown={blaettere}>
        {stationen.map((s) => (
          <button
            type="button"
            key={s.id}
            id={`reiter-${s.id}`}
            className="station"
            role="tab"
            aria-selected={s === station}
            aria-controls="blatt"
            tabIndex={s === station ? 0 : -1}
            onClick={() => setGewaehlt(s.id)}
          >
            <small>{s.art}</small>
            <strong>{s.name}</strong>
          </button>
        ))}
      </div>

      <div className="buehne">
        {hinweisAn && gezeigteAltlasten.length > 0 && (
          <Sprachhinweis
            altlasten={gezeigteAltlasten}
            jetzt={eigene}
            sprache={form.sprache}
            mitOrt={Boolean(eingaben.einstellung.ort?.region || eingaben.einstellung.ort?.land)}
            wartet={arbeitet !== ''}
            kiAktiv={kiAktiv}
            uebersetze={uebersetze}
            aendere={zeigeText}
            nimmStandard={nimmStandardtext}
            lasse={lasseText}
            schliesse={() => setHinweisAn(false)}
          />
        )}
        <div className="schau">
          <Vorschau
            kuerzel={kuerzel}
            entwurf={alsEntwurf({ ...sichtbar, name: kartenname })}
            bild={abruf?.stand === 'da' ? abruf.blob : null}
            station={station.id}
            name={gespeichert.name}
            beiStation={folgeKarte}
          />
        </div>
        <div className="pult" id="blatt" role="tabpanel" aria-labelledby={`reiter-${station.id}`}>
          {station.id !== 'auftakt' && (fotoleiste || neuesFoto.lauf.stand !== 'ruht') && (
            <section className="fotoplatz" aria-label="Foto der Karte">
              {fotoleiste}
              <Fotofortschritt lauf={neuesFoto.lauf} versucheErneut={neuesFoto.versucheErneut} verwirf={neuesFoto.verwirf} />
            </section>
          )}
          {station.id === 'auftakt' && (
            <BlattAuftakt
              form={form}
              kartenname={kartenname}
              typOffen={gespeichert.typ === ''}
              zahlen={gerechneteZahlen(eingaben)}
              aendere={(teil) => aendere((f) => ({ ...f, ...teil }))}
              stelleEin={stelleEin}
              waehleTyp={waehleTyp}
              geburtstagsfeld={geburtstagsfeld}
              heute={heute}
              waehleAbsender={waehleAbsender}
              // Ohne „Alter zeigen“ gibt es die Gruppe aus demselben Geburtsjahr nicht, auch wenn sie schon geholt war.
              vorschlaege={vorschlaege && gezeigtesAlter(eingaben) === null ? { ...vorschlaege, jahrgang: [] } : vorschlaege}
              pruefe={anlassZu(form.einstellung.anlass).stoff && texteZumLaden(plakattexte(fuerKarte({ ...eingaben, name: kartenname })))}
            >
              {fotoZuerst && fotoabschnitt}
              {braucht === 'ort' && (
                <Ortsblatt
                  ort={form.ort}
                  stand={eingaben}
                  aendere={aendereOrt}
                  aendereWohnort={(wohnort) => stelleEin({ wohnort })}
                  hole={() => holeVorschlaege(schlageOrtVor)}
                  gesperrt={kiGesperrt || !eingaben.einstellung.ort}
                  kiAktiv={kiAktiv}
                />
              )}
              {braucht === 'geburtstag' && (
                <Geburtstagsblatt
                  form={form}
                  heute={heute}
                  aendereTag={aendereTag}
                  aendere={aendere}
                  jahrgang={vorschlaege?.jahrgang?.map(({ text }) => text) ?? []}
                  hole={() => holeVorschlaege(schlageTagVor)}
                  gesperrt={kiGesperrt || fehltNoch(eingaben) !== ''}
                  kiAktiv={kiAktiv}
                />
              )}
              {!fotoZuerst && fotoabschnitt}
            </BlattAuftakt>
          )}
          {station.id === 'anschreiben' && (
            <BlattAnschreiben
              text={form.anschreiben}
              nurLesen={arbeitet === 'verbessern'}
              aendere={(anschreiben) => aendere((f) => ({ ...f, anschreiben }))}
              verbessere={verbessere}
              gesperrt={kiGesperrt}
              kiAktiv={kiAktiv}
            />
          )}
          {station.id === 'schluss' && <BlattSchluss gruss={form.gruss} aendere={(gruss) => aendere((f) => ({ ...f, gruss }))} />}
          {!['auftakt', 'anschreiben', 'schluss'].includes(station.id) && (
            <BlattSzenen
              einstellung={form.einstellung}
              sprache={form.sprache}
              zeigbar={new Set(bausteineFuer(sichtbar).map((b) => b.id))}
              bilder={bilder}
              station={station.id}
              stelleEin={stelleEin}
              melde={setMeldung}
            >
              {bild && station.id === 'fenster' && (
                <Bildabschnitt
                  einstellung={form.einstellung}
                  bild={bild}
                  texte={plakattexte(fuerKarte({ ...eingaben, name: kartenname }))}
                  abruf={abruf}
                  stelle={stelleBild}
                />
              )}
              {bilder && !bild && neuesFoto.lauf.stand === 'ruht' && (
                <p className="unter">Ein Foto in den Buchstaben? <button type="button" className="textknopf" onClick={waehleAnderes}>Im Reiter „Auftakt“ wählen</button></p>
              )}
            </BlattSzenen>
          )}
        </div>
      </div>

      <div className="dock">
        <div className="promptreihe">
          <textarea
            className="feld"
            rows={1}
            maxLength={ANWEISUNG_LAENGE}
            aria-label="Anweisung an die KI, leer für einen freien Vorschlag"
            placeholder="Zum Beispiel: wärmer, andere Schrift, weniger Text"
            value={anweisung}
            onChange={(ev) => setAnweisung(ev.target.value)}
          />
          <button type="button" className="taste haupt" aria-disabled={kiGesperrt} aria-describedby={kiAktiv ? undefined : KI_GRUND} onClick={frage}>
            KI ändern lassen
          </button>
        </div>
        <div className="tasten">
          <button type="button" className="taste" aria-disabled={arbeitet !== ''} onClick={wuerfle}>Zufallsvorschlag</button>
          <button type="button" className="taste" aria-disabled={arbeitet !== '' || !vorher} onClick={nimmZurueck}>Rückgängig</button>
        </div>
        {!kiAktiv && <p className="stand" id={KI_GRUND}>Die KI ist gesperrt, OPENROUTER_API_KEY fehlt.</p>}
        <p className={offen ? 'stand offen' : 'stand'} role="status">
          {meldung || (offeneTexte.length ? `${texteAuf(offeneTexte.length)}. Der Link zeigt noch den gespeicherten Stand.` : offen ? 'Der Link zeigt noch den gespeicherten Stand.' : 'Gespeichert. Der Link zeigt diesen Stand.')}
        </p>
        {fehler && <p className="meldung" role="alert">{fehler}</p>}
      </div>
      {sprachfrage && <Sprachdialog frage={sprachfrage} onSchliessen={() => setSprachfrage(null)} />}
    </div>
  );
}
