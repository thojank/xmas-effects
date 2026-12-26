'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import Link from 'next/link';
import { plakattexte, texteZumLaden } from '@/components/szenen';
import type { AbsenderId } from '@/lib/absender';
import { anlassZu } from '@/lib/anlass';
import { geburtstagsfehler, gezeigtesAlter, leseGeburtstag, naechsterGeburtstag, selberTag } from '@/lib/geburtstag';
import {
  BAUSTEINE, alsEntwurf, bausteineFuer, fehltNoch, fuerKarte, gerechneteZahlen, ohneBild, zufallsVorschlag, type Einstellung, type Kartenstand,
} from '@/lib/karte';
import type { Sprache } from '@/lib/sprache';
import type { Vorschlaege } from '@/lib/stoff';
import { standardAnschreiben } from '@/lib/text';
import { ZUSTAENDE, type Typ, type Zustand } from '@/lib/typen';
import type { Tag } from '@/lib/zahlform';
import KurzLink from '../KurzLink';
import type { Ortsformular } from '../Ortsfelder';
import { frageKi, rechneEntfernung, schlageOrtVor, schlageTagVor, speichereKarte, verbessereAnschreiben, type Eingaben } from './aktionen';
import Bildabschnitt from './Bildabschnitt';
import { useKartenbild, useVorrat } from './bildabruf';
import { BlattAnschreiben, BlattAuftakt, BlattSchluss, BlattSzenen, Geburtstagsblatt, Ortsblatt } from './Blaetter';
import { ANWEISUNG_LAENGE, alsEingaben, alsFormular, mitAnsprache, mitBild, mitVorschlag, type Formular } from './formular';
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
  /** Die Tabelle hat das Feld `Geburtstag`. */
  geburtstagsfeld: boolean;
  /** Es gibt einen Speicher für Bilder. Ohne ihn fehlen der Abschnitt „Bild“ und die Seite „Fenster“, wie auf der Karte. */
  bilder: boolean;
  /** Der heutige Tag vom Server, damit beide Seiten denselben nächsten Geburtstag rechnen. */
  heute: Required<Tag>;
};

type Station = { id: string; art: string; name: string };

const KI_GRUND = 'ki-grund';

function stationenAus(szenen: string[]): Station[] {
  return [
    { id: 'auftakt', art: 'Beginn', name: 'Auftakt' },
    { id: 'anschreiben', art: 'Text', name: 'Anschreiben' },
    ...szenen.map((id, i) => ({ id, art: `Szene ${i + 1}`, name: BAUSTEINE.find((b) => b.id === id)?.name ?? id })),
    { id: 'schluss', art: 'Ende', name: 'Schluss' },
  ];
}

const nichtErreichbar = 'Der Server ist nicht erreichbar.';

export default function Gestalten({ id, kuerzel, kurzlink, zustand, verschickt, stand, link, telefon, kiAktiv, sprachfeld, geburtstagsfeld, bilder, heute }: Props) {
  const [{ form, vorher }, setBlatt] = useState<{ form: Formular; vorher: Formular | null }>(() => ({
    form: alsFormular(stand, link, telefon),
    vorher: null,
  }));
  const [gespeichert, setGespeichert] = useState<Eingaben>(() => alsEingaben(form));
  const [gewaehlt, setGewaehlt] = useState('auftakt');
  const [anweisung, setAnweisung] = useState('');
  const [arbeitet, setArbeitet] = useState<'' | 'ki' | 'verbessern' | 'vorschlaege' | 'speichern'>('');
  /** Aus der KI, nur für dieses Blatt. Gespeichert wird allein, was angehakt ist. */
  const [vorschlaege, setVorschlaege] = useState<Vorschlaege>();
  /** Zählt weiter, sobald Tag oder Sprache wechseln. Eine Antwort, die noch unterwegs ist, gilt dann nicht mehr. */
  const vorschlagsrunde = useRef(0);
  const [meldung, setMeldung] = useState('');
  const [fehler, setFehler] = useState('');
  const reiter = useRef<HTMLDivElement>(null);
  const fokusFolgt = useRef(false);

  const eingaben = alsEingaben(form);
  // Ohne Namen hätten Karte und Schriftmuster nichts zu zeichnen.
  const kartenname = eingaben.name || gespeichert.name;
  const offen = JSON.stringify(eingaben) !== JSON.stringify(gespeichert);
  const stationen = stationenAus(form.einstellung.szenen);
  // Nach „Rückgängig“ kann die gewählte Szene fehlen.
  const station = stationen.find((s) => s.id === gewaehlt) ?? stationen[2];
  const { bild } = form.einstellung;
  const { vorrat, lade: ladeVorrat, nimmAuf } = useVorrat();
  // Reiter und Vorschau stehen immer an derselben Station: Nur am „Fenster“ ist das Bild zu sehen, erst dort lädt es.
  const kartenbild = useKartenbild(bilder && bild ? bild.id : null, station.id === 'fenster');
  // Ein gelöschtes Bild kann noch im Zwischenspeicher des Browsers liegen. Wer die Karte neu öffnet, sieht es nicht mehr.
  const fehlt = vorrat.stand === 'da' && !vorrat.bilder.some(({ id: vorhanden }) => vorhanden === bild?.id);
  const abruf = fehlt && kartenbild.abruf ? { stand: 'fehlt' as const } : kartenbild.abruf;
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
  const uebernimm = (wie: (f: Formular) => Formular, ort: string, text: string) => {
    setBlatt((b) => ({ form: wie(b.form), vorher: b.form }));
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

  // Bleibt am Auftakt: Dort wechselt die Zeile unter dem Namen sofort, und das Auswahlfeld behält den Fokus.
  const waehleSprache = (sprache: Sprache) => {
    verwirfVorschlaege();
    aendere((f) => mitAnsprache(f, { sprache }));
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

  const entferneBild = () => {
    const { szenen } = mitBild(form, null).einstellung;
    // Verschwindet die gezeigte Seite, rückt die nächste nach, wie beim Abwählen eines Stils.
    const stelle = form.einstellung.szenen.indexOf('fenster');
    aendere((f) => mitBild(f, null), station.id === 'fenster' ? szenen[Math.min(stelle, szenen.length - 1)] : undefined);
  };

  const nimmBildAuf: typeof nimmAuf = (neu) => {
    // Das fehlende Bild ist wieder da.
    if (neu.id === bild?.id && kartenbild.abruf?.stand !== 'da') kartenbild.nochmal();
    return nimmAuf(neu);
  };

  const speichere = async () => {
    if (arbeitet || !offen) return;
    setMeldung('');
    setFehler('');
    if (!eingaben.name) {
      setGewaehlt('auftakt');
      setFehler('Bitte einen Namen eintragen.');
      return;
    }
    const falsch = geburtstagsfehler(eingaben.geburtstag, heute);
    const fehlt = fehltNoch(eingaben);
    if (falsch || fehlt) {
      setGewaehlt('auftakt');
      setFehler(falsch || `Zum Speichern fehlt noch ${fehlt}.`);
      return;
    }
    setArbeitet('speichern');
    setMeldung('Wird gespeichert …');
    const antwort = await speichereKarte(id, eingaben).catch(() => `${nichtErreichbar} Die Karte ist nicht gespeichert.`);
    setArbeitet('');
    setMeldung('');
    setFehler(antwort);
    if (!antwort) setGespeichert(eingaben);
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
    setBlatt({ form: vorher, vorher: null });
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

  return (
    <div className="gestalten">
      <header className="oben">
        <Link href="/versand">← Übersicht</Link>
        <h1>{eingaben.name || 'Ohne Namen'}</h1>
        <span className={`marke ${zustand}`}>{ZUSTAENDE[zustand]}</span>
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
          {station.id === 'auftakt' && (
            <BlattAuftakt
              form={form}
              kartenname={kartenname}
              typOffen={gespeichert.typ === ''}
              zahlen={gerechneteZahlen(eingaben)}
              aendere={(teil) => aendere((f) => ({ ...f, ...teil }))}
              stelleEin={stelleEin}
              waehleTyp={waehleTyp}
              sprachfeld={sprachfeld}
              geburtstagsfeld={geburtstagsfeld}
              heute={heute}
              waehleSprache={waehleSprache}
              waehleAbsender={waehleAbsender}
              // Ohne „Alter zeigen“ gibt es die Gruppe aus demselben Geburtsjahr nicht, auch wenn sie schon geholt war.
              vorschlaege={vorschlaege && gezeigtesAlter(eingaben) === null ? { ...vorschlaege, jahrgang: [] } : vorschlaege}
              pruefe={anlassZu(form.einstellung.anlass).stoff && texteZumLaden(plakattexte(fuerKarte({ ...eingaben, name: kartenname })))}
            >
              {anlassZu(form.einstellung.anlass).braucht === 'ort' && (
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
              {anlassZu(form.einstellung.anlass).braucht === 'geburtstag' && (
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
              {bilder && (
                <Bildabschnitt
                  einstellung={form.einstellung}
                  station={station.id}
                  texte={plakattexte(fuerKarte({ ...eingaben, name: kartenname }))}
                  abruf={abruf}
                  vorrat={vorrat}
                  waehle={(neu) => aendere((f) => mitBild(f, neu), 'fenster')}
                  stelle={stelleBild}
                  entferne={entferneBild}
                  zeigeFenster={() => aendere((f) => mitBild(f, bild?.id ?? null), 'fenster')}
                  nimmAuf={nimmBildAuf}
                  ladeVorrat={() => void ladeVorrat()}
                  ladeBild={kartenbild.nochmal}
                />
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
          {meldung || (offen ? 'Der Link zeigt noch den gespeicherten Stand.' : 'Gespeichert. Der Link zeigt diesen Stand.')}
        </p>
        {fehler && <p className="meldung" role="alert">{fehler}</p>}
      </div>
    </div>
  );
}
