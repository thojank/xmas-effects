'use client';

import type { ReactNode } from 'react';
import { schreiberVon, type AbsenderId } from '@/lib/absender';
import { anlassZu, texteZu } from '@/lib/anlass';
import { leseGeburtstag, moeglicheSternzeichen, naechsterGeburtstag, tagesadresse } from '@/lib/geburtstag';
import { istFreitext, leseZeilen } from '@/lib/freitext';
import {
  ALTERSPLAKATE, BAUSTEINE, EIGENSCHAFTEN, FAMILIEN, LAENGEN, leseWorte, standardSpruch, szenenMitSpruch, type Einstellung, type Kartenstand,
  type Spruchwahl,
} from '@/lib/karte';
import type { Wohnort } from '@/lib/ort';
import { hatKursive } from '@/lib/schriften';
import { ANREDEN, type Sprache } from '@/lib/sprache';
import { spruecheIn } from '@/lib/sprueche';
import type { Vorschlaege, Zahl } from '@/lib/stoff';
import type { Typ } from '@/lib/typen';
import { datumForm, type Tag } from '@/lib/zahlform';
import Absenderwahl from '../Absenderwahl';
import Farbwahl from '../Farbwahl';
import Freitextfelder from '../Freitextfelder';
import Geburtstagsfeld from '../Geburtstagsfeld';
import Lagesuche from '../Lagesuche';
import Ortsfelder, { type Ortsformular } from '../Ortsfelder';
import Schriftwahl from '../Schriftwahl';
import Stoffwahl from '../Stoffwahl';
import Wohnortfeld from '../Wohnortfeld';
import Zeichenpruefung from '../Zeichenpruefung';
import { ersetzeUmspringer, mitAlter, mitStoff, type Formular } from './formular';

/** Ändert die Einstellung und zeigt sie an der Station `ort`, ohne Angabe an der aktuellen. */
type StelleEin = (teil: Partial<Einstellung>, ort?: string) => void;

/** Neue Grüße sind kurz. Ein längerer gespeicherter bleibt stehen, lässt sich aber nur kürzen. */
const GRUSS_LAENGE = 120;

const schalte = (liste: string[], id: string) => (liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id]);

const ortsgruss = (ort: Ortsformular) => (ort.ebene === 'region' && ort.region.trim() ? ort.region.trim() : ort.name.trim());

export function BlattAuftakt({ form, kartenname, typOffen, geburtstagsfeld, heute, zahlen, aendere, stelleEin, waehleTyp, waehleAbsender, vorschlaege, pruefe, person, fuerAlle = false, children }: {
  form: Formular;
  /** Der Name, den die Vorschau zeigt. Nie leer, auch wenn das Feld es gerade ist. */
  kartenname: string;
  /** Gespeichert ist noch kein Typ, die Lücke bleibt deshalb wählbar. */
  typOffen: boolean;
  /** Die Tabelle hat das Feld `Geburtstag`. */
  geburtstagsfeld: boolean;
  heute: Required<Tag>;
  /** Was der Code aus den Angaben gerade rechnen kann. */
  zahlen: readonly Zahl[];
  aendere: (teil: Partial<Formular>) => void;
  stelleEin: StelleEin;
  waehleTyp: (typ: Typ) => void;
  waehleAbsender: (absender: AbsenderId) => void;
  /** Ungeprüfte Vorschläge für die Auswahlliste. */
  vorschlaege?: Vorschlaege;
  /** Texte der Plakate, deren Zeichen die Schrift kennen muss. Weihnachten kommt ohne diese Prüfung aus. */
  pruefe?: readonly string[];
  /** Was im neuen Datenmodell der Person gehört, zum Lesen. Es ersetzt die Felder dafür. */
  person?: ReactNode;
  /** Die Grundgestaltung einer Aussendung. Was nur zu einer Person passt, fehlt dann. */
  fuerAlle?: boolean;
  /** Die Angaben, aus denen der Stoff dieses Anlasses entsteht. */
  children?: ReactNode;
}) {
  const { einstellung } = form;
  const anrede = ANREDEN[form.sprache];
  // Der feste Gruß des Anlasses. Ein Urlaub hat keinen, dort steht der Ort.
  const ohneWahl = texteZu(einstellung.anlass, form.sprache).gruss.ganz || ortsgruss(form.ort);
  const aktiv = EIGENSCHAFTEN.filter((x) => einstellung.eigenschaften.includes(x.id));
  return (
    <div className="blatt">
      <h2>{fuerAlle ? 'In welcher Stimmung?' : 'Für wen und in welcher Stimmung?'}</h2>
      {children}
      {pruefe && <Zeichenpruefung schrift={einstellung.schrift} texte={pruefe} />}
      {anlassZu(einstellung.anlass).stoff && (
        <Stoffwahl
          stand={{ ...einstellung, worte: leseWorte(form.worte) }}
          ohneWahl={ohneWahl}
          vorschlaege={vorschlaege}
          zahlen={zahlen}
          aendere={(teil) => aendere(mitStoff(form, teil))}
        />
      )}
      <Farbwahl farben={einstellung.farben} aendere={(farben) => stelleEin({ farben })} />
      <Schriftwahl name={kartenname} schrift={einstellung.schrift} aendere={(schrift) => stelleEin({ schrift })} />
      {hatKursive(einstellung.schrift) && (
        <div>
          <label className="schalter">
            <input
              type="checkbox"
              role="switch"
              checked={einstellung.kursiv}
              aria-describedby="kursiv-hinweis"
              onChange={(ev) => stelleEin({ kursiv: ev.target.checked })}
            />
            Kursive
          </label>
          <p className="unter" id="kursiv-hinweis">Setzt den Spruch jeder Szene und die Grußzeile am Schluss kursiv. Alles andere bleibt aufrecht.</p>
        </div>
      )}
      {anlassZu(einstellung.anlass).schnee && (
        <div>
          <label className="schalter">
            <input
              type="checkbox"
              role="switch"
              checked={einstellung.schnee}
              aria-describedby="schnee-hinweis"
              onChange={(ev) => stelleEin({ schnee: ev.target.checked })}
            />
            Schnee
          </label>
          <p className="unter" id="schnee-hinweis">Fällt über alle Bilder, nur nicht über das Anschreiben.</p>
        </div>
      )}
      <fieldset>
        <legend>Eigenschaften</legend>
        <div className="chips">
          {EIGENSCHAFTEN.map((x) => (
            <button
              type="button"
              key={x.id}
              className="chip"
              aria-pressed={einstellung.eigenschaften.includes(x.id)}
              title={x.text}
              onClick={() => {
                const neu = schalte(einstellung.eigenschaften, x.id);
                // Feste Reihenfolge, damit Aus- und wieder Einschalten nicht als Änderung zählt.
                stelleEin({ eigenschaften: EIGENSCHAFTEN.map((e) => e.id).filter((id) => neu.includes(id)) });
              }}
            >
              {x.name}
            </button>
          ))}
        </div>
        {aktiv.length > 0 && <p className="unter">{aktiv.map((x) => `${x.name}: ${x.text}`).join(' · ')}</p>}
      </fieldset>
      <fieldset>
        <legend>Angaben</legend>
        {person}
        <div className="formular">
          {!person && (
            <>
              <label>Name auf der Karte
                <input className="feld" required aria-invalid={!form.name.trim()} maxLength={LAENGEN.name} autoComplete="off" value={form.name} onChange={(ev) => aendere({ name: ev.target.value })} />
              </label>
              <label>Ansprache
                <select
                  className="feld"
                  value={form.typ}
                  onChange={(ev) => waehleTyp(ev.target.value === 'person' || ev.target.value === 'familie' ? ev.target.value : '')}
                >
                  {(typOffen || form.typ === '') && <option value="">Noch nicht gewählt (gilt als Familie)</option>}
                  <option value="person">Person, also „{anrede.person}“</option>
                  <option value="familie">Familie, also „{anrede.mehrere}“</option>
                </select>
              </label>
            </>
          )}
          <label>Absender
            <Absenderwahl absender={einstellung.absender} aendere={waehleAbsender} hinweis="absender-hinweis" />
            <small id="absender-hinweis">
              {schreiberVon(einstellung.absender) === 'einer'
                ? 'Die festen Texte stehen in der Ich-Form. Was du selbst tippst, bleibt, wie es ist.'
                : 'Steht unter dem Anschreiben, am Schluss und im Link.'}
            </small>
          </label>
          {!person && (
            <>
              <label>Link
                <input className="feld" inputMode="url" maxLength={LAENGEN.link} autoComplete="off" placeholder="freiwillig" value={form.link} onChange={(ev) => aendere({ link: ev.target.value })} />
              </label>
              <label>Telefon
                <input className="feld" type="tel" maxLength={LAENGEN.telefon} autoComplete="off" placeholder="freiwillig" value={form.telefon} onChange={(ev) => aendere({ telefon: ev.target.value })} />
              </label>
            </>
          )}
          {!person && geburtstagsfeld && anlassZu(einstellung.anlass).braucht !== 'geburtstag' && (
            <Geburtstagsfeld wert={form.geburtstag} heute={heute} aendere={(geburtstag) => aendere({ geburtstag })} />
          )}
          <label className="breit">Stichworte, erscheinen auf der Karte
            <input className="feld" data-text="worte" autoComplete="off" placeholder="Mit Komma getrennt, höchstens acht" value={form.worte} onChange={(ev) => aendere({ worte: ev.target.value })} />
          </label>
          {!fuerAlle && (
            <label className="breit">Notizen, nur für die KI
              <textarea className="feld" rows={3} maxLength={LAENGEN.notiz} value={einstellung.notiz} onChange={(ev) => stelleEin({ notiz: ev.target.value })} />
            </label>
          )}
        </div>
      </fieldset>
    </div>
  );
}

/** Alles zum Ort einer Karte: tippen, die Lage suchen, Vorschläge holen, dazu der Wohnort des Empfängers. */
export function Ortsblatt({ ort, stand, aendere, aendereWohnort, wohnort, hole, gesperrt, kiAktiv, freiwillig }: {
  ort: Ortsformular;
  /** Eine Grundgestaltung darf noch ohne Ort sein. */
  freiwillig: boolean;
  /** Der Stand, wie er gespeichert würde. */
  stand: Kartenstand;
  aendere: (teil: Partial<Ortsformular>) => void;
  aendereWohnort: (wohnort: Wohnort | null) => void;
  /** Der Wohnort zum Lesen. Im neuen Datenmodell gehört er der Person, dann fehlt das Feld. */
  wohnort?: ReactNode;
  /** Fragt die KI nach Vorschlägen zum Ort. */
  hole: () => void;
  gesperrt: boolean;
  kiAktiv: boolean;
}) {
  const suche = [ort.name, ort.region, ort.land].map((teil) => teil.trim()).filter(Boolean).join(' ');
  return (
    <fieldset>
      <legend>Ort</legend>
      <Ortsfelder ort={ort} aendere={aendere} freiwillig={freiwillig} />
      <Lagesuche ort={ort} aendere={aendere} />
      <div className="unter-feld">
        <button type="button" className="taste" aria-disabled={gesperrt} aria-describedby="ort-ki" onClick={hole}>Vorschläge zum Ort holen</button>
        {ort.name.trim() && <a href={`https://duckduckgo.com/?q=${encodeURIComponent(suche)}`} target="_blank" rel="noreferrer">Nach „{ort.name.trim()}“ suchen</a>}
        <small id="ort-ki">
          {kiAktiv ? 'Die KI erfährt nur Ort, Region und Land. Was sie vorschlägt, ist nicht geprüft.' : 'Gesperrt, OPENROUTER_API_KEY fehlt.'}
        </small>
      </div>
      {wohnort ?? <Wohnortfeld stand={stand} aendere={aendereWohnort} />}
    </fieldset>
  );
}

/** Alles zum Tag einer Geburtstagskarte: Datum, Jahr der Karte, Sternzeichen an der Grenze und das Alter. */
export function Geburtstagsblatt({ form, heute, aendereTag, aendere, tagUndJahr, jahrgang, hole, gesperrt, kiAktiv }: {
  form: Formular;
  heute: Required<Tag>;
  aendereTag: (geburtstag: string) => void;
  aendere: (wie: (f: Formular) => Formular) => void;
  /** Tag und Jahr zum Lesen. Im neuen Datenmodell gehören sie der Person und der Aussendung, dann fehlen die Felder. */
  tagUndJahr?: ReactNode;
  /** Vorgeschlagene Namen aus demselben Geburtsjahr. */
  jahrgang: readonly string[];
  /** Fragt die KI nach Vorschlägen aus der Tagesseite. Fehlt die Angabe, gibt es hier keine. */
  hole?: () => void;
  gesperrt: boolean;
  kiAktiv: boolean;
}) {
  const { einstellung: { fuerJahr, alterZeigen, sternzeichen } } = form;
  const tag = leseGeburtstag(form.geburtstag);
  const stelle = (teil: Partial<Einstellung>) => aendere((f) => ({ ...f, einstellung: { ...f.einstellung, ...teil } }));
  const naechstes = tag && naechsterGeburtstag(tag, heute).jahr;
  const jahre = naechstes === null ? [] : [...new Set([fuerJahr ?? naechstes, naechstes, naechstes + 1])].sort();
  const zeichen = tag ? moeglicheSternzeichen(tag) : [];
  return (
    <fieldset className="tag">
      <legend>Geburtstag</legend>
      {tagUndJahr ?? (
        <div className="formular">
          <Geburtstagsfeld wert={form.geburtstag} heute={heute} noetig aendere={aendereTag} />
          <label>Karte für das Jahr
            <select className="feld" value={fuerJahr ?? ''} disabled={!jahre.length} aria-describedby="jahr-hinweis" onChange={(ev) => stelle({ fuerJahr: Number(ev.target.value) })}>
              {!jahre.length && <option value="">erst den Geburtstag eintragen</option>}
              {jahre.map((jahr) => <option key={jahr} value={jahr}>{jahr}</option>)}
            </select>
            <small id="jahr-hinweis">Vorgabe ist der nächste Geburtstag.</small>
          </label>
        </div>
      )}
      {tag && zeichen.length > 1 && (
        <div role="group" aria-labelledby="zeichen-hinweis">
          <p className="unter" id="zeichen-hinweis">
            Der {datumForm({ tag: tag.tag, monat: tag.monat }, 'de')} liegt an der Grenze zweier Sternzeichen, sie verschiebt sich je nach Jahr um einen Tag.
            {sternzeichen ? '' : ' Bitte wählen, sonst steht das Sternzeichen nicht zur Auswahl.'}
          </p>
          <div className="chips">
            {zeichen.map(({ id, de }) => (
              <button type="button" className="chip" key={id} aria-pressed={sternzeichen === id} onClick={() => stelle({ sternzeichen: sternzeichen === id ? '' : id })}>{de}</button>
            ))}
          </div>
        </div>
      )}
      <div>
        <label className="schalter">
          <input
            type="checkbox"
            role="switch"
            checked={alterZeigen && tag?.jahr !== undefined}
            disabled={tag?.jahr === undefined}
            aria-describedby="alter-hinweis"
            onChange={(ev) => { const an = ev.target.checked; aendere((f) => mitAlter(f, an, jahrgang)); }}
          />
          Alter zeigen
        </label>
        <p className="unter" id="alter-hinweis">
          {tag?.jahr === undefined
            ? 'Gesperrt: Dafür fehlt das Geburtsjahr.'
            : 'Aus: Alter, Wochentag der Geburt und gelebte Tage stehen nirgends, auch nicht im Quelltext der Karte. An: Sie stehen unter „Zahlen“ zur Auswahl, dazu bei jeder Szene unter „Stile“ die Plakate Jahresringe, Lebensspirale, Linienstich und Zählwerk. Beim Ausschalten fallen sie von der Karte.'}
        </p>
      </div>
      {hole && (
        <div className="unter-feld">
          <button type="button" className="taste" aria-disabled={gesperrt} aria-describedby="tag-ki" onClick={hole}>Vorschläge zum Tag holen</button>
          {tag && <a href={tagesadresse(tag, form.sprache)} target="_blank" rel="noreferrer">Tagesseite ansehen</a>}
          <small id="tag-ki">
            {kiAktiv ? 'Die KI wählt nur aus der Tagesseite der Wikipedia (CC BY-SA 4.0). Was sie vorschlägt, ist nicht geprüft.' : 'Gesperrt, OPENROUTER_API_KEY fehlt.'}
          </small>
        </div>
      )}
    </fieldset>
  );
}

export function BlattAnschreiben({ text, nurLesen, aendere, verbessere, gesperrt, kiAktiv, zusatz = '' }: {
  text: string;
  nurLesen: boolean;
  aendere: (text: string) => void;
  verbessere: () => void;
  gesperrt: boolean;
  kiAktiv: boolean;
  /** Was zum Text sonst noch zu sagen ist. */
  zusatz?: string;
}) {
  return (
    <div className="blatt">
      <h2>Was schreiben wir?</h2>
      <div>
        <textarea
          className="feld"
          data-text="anschreiben"
          rows={5}
          maxLength={LAENGEN.anschreiben}
          aria-label="Anschreiben"
          aria-describedby="anschreiben-hinweis"
          readOnly={nurLesen}
          value={text}
          onChange={(ev) => aendere(ev.target.value)}
        />
        <div className="unter-feld">
          <button type="button" className="taste" aria-disabled={gesperrt} aria-describedby={kiAktiv ? undefined : 'ki-grund-text'} onClick={verbessere}>
            Mit KI verbessern
          </button>
          {!kiAktiv && <small id="ki-grund-text">Gesperrt, OPENROUTER_API_KEY fehlt.</small>}
          <small className="zahl">{text.length} von {LAENGEN.anschreiben} Zeichen</small>
        </div>
        <p className="unter" id="anschreiben-hinweis">
          Die Zeile mit unseren Namen steht immer darunter.{!text.trim() && ' Leer zeigt die Karte den Standardtext.'}
          {zusatz && ` ${zusatz}`}
        </p>
      </div>
    </div>
  );
}

/** Warum ein gewählter Stil auf der Karte fehlt. */
function fehltWeil(id: string, bilder: boolean): string {
  if (ALTERSPLAKATE.includes(id)) return 'fehlt auf der Karte, geht mit „Alter zeigen“';
  if (id !== 'fenster') return 'fehlt auf der Karte, bis Zahlen gewählt sind';
  return bilder ? 'fehlt auf der Karte, bis ein Foto gewählt ist' : 'fehlt auf der Karte, hier gibt es keinen Speicher für Bilder';
}

export function BlattSzenen({ einstellung, sprache, zeigbar, bilder, station, stelleEin, melde, children }: {
  einstellung: Einstellung;
  /** Sprache der Karte. Zur Wahl stehen nur Sprüche, die es in ihr gibt. */
  sprache: Sprache;
  /** IDs der Stile, die diese Karte zeigen kann. „Zahlen“ gibt es nur mit Zahlen, „Fenster“ nur mit Bild, die Plakate zum Alter nur mit „Alter zeigen“. */
  zeigbar: ReadonlySet<string>;
  /** Es gibt einen Speicher für Bilder. */
  bilder: boolean;
  station: string;
  stelleEin: StelleEin;
  melde: (text: string) => void;
  /** Was es an dieser Szene zum Foto zu sagen gibt. */
  children?: ReactNode;
}) {
  const { szenen } = einstellung;
  const ablauf = szenenMitSpruch(einstellung, sprache);
  const sprueche = spruecheIn(einstellung.anlass, sprache, schreiberVon(einstellung.absender));
  const nameVon = (id: string) => BAUSTEINE.find((b) => b.id === id)?.name ?? id;
  /** Freie Seiten heißen alle gleich, ihre erste Zeile unterscheidet sie. */
  const anfangVon = (id: string) => (istFreitext(id) ? leseZeilen(einstellung.freitext[id])[0] ?? 'noch leer' : '');

  const { saetze } = einstellung;
  // Hier steht die Wahl, wie sie getippt wurde. Gekürzt und geordnet wird erst in `alsEingaben`.
  const wahl = einstellung.spruch[station];
  const vorgabe = standardSpruch(einstellung.anlass, station);
  // Eine Szene ohne Vorgabe steht ohne Spruch da, bis einer gewählt ist.
  const art = !wahl ? (vorgabe ? 'liste' : 'kein') : 'id' in wahl ? 'liste' : 'text' in wahl ? 'eigen' : 'kein';
  // Gibt es den gewählten Spruch in dieser Sprache nicht, zeigt die Karte die Vorgabe. Dann ist auch sie markiert.
  const gewaehlt = wahl && 'id' in wahl && sprueche.some((s) => s.id === wahl.id) ? wahl.id : vorgabe;
  const eigenerText = wahl && 'text' in wahl ? wahl.text : '';
  const istSatz = art === 'eigen' && saetze.includes(eigenerText);
  const waehleSpruch = (neu: Spruchwahl) => stelleEin({ spruch: { ...einstellung.spruch, [station]: neu } });
  /** Wo ein Spruch der Liste sonst noch steht. Eigene Texte zählen nicht, auch wenn sie gleich lauten. */
  const andereSzene = (text: string) => ablauf.findIndex((s) => s.effekt !== station && s.spruch === text && s.art !== 'eigen');

  const schalteStil = (id: string) => {
    const tausch = ersetzeUmspringer(szenen, id);
    if (tausch) {
      stelleEin({ szenen: tausch.szenen }, id);
      melde(`„${nameVon(id)}“ steht jetzt an der Stelle von „${nameVon(tausch.ersetzt)}“. Eine Karte zeigt nur einen Umspringer.`);
      return;
    }
    const neu = schalte(szenen, id);
    if (!neu.length) {
      melde('Eine Szene muss bleiben.');
      return;
    }
    if (neu.includes(id)) stelleEin({ szenen: neu }, id);
    // Fällt die gezeigte Szene weg, rückt die nächste nach. So bleibt dieses Blatt stehen.
    else stelleEin({ szenen: neu }, id === station ? neu[Math.min(szenen.indexOf(id), neu.length - 1)] : undefined);
    if (id === 'fenster' && bilder && einstellung.bild && !neu.includes(id)) melde('Ohne den Stil „Fenster“ erscheint das Foto nicht auf der Karte.');
  };

  const schiebe = (i: number, j: number) => {
    if (j < 0 || j >= szenen.length) return;
    const neu = [...szenen];
    [neu[i], neu[j]] = [neu[j], neu[i]];
    stelleEin({ szenen: neu }, szenen[i]);
  };

  return (
    <div className="blatt">
      <h2>Welcher Spruch, welche Szenen?</h2>
      {children}
      <fieldset>
        <legend>Spruch für diese Szene</legend>
        <p className="unter">Szene {szenen.indexOf(station) + 1}, {nameVon(station)}. Die Vorschau folgt sofort.</p>
        <div className="raster">
          {sprueche.map((s) => {
            const woanders = andereSzene(s.text);
            return (
              <label className="wahl" key={s.id}>
                <input type="radio" name={`spruch-${station}`} checked={art === 'liste' && gewaehlt === s.id} onChange={() => waehleSpruch({ id: s.id })} />
                <span>{s.text}</span>
                {s.id === vorgabe && <b>Vorgabe</b>}
                {woanders >= 0 && <b className="ohne">auch Szene {woanders + 1}</b>}
              </label>
            );
          })}
          {saetze.map((satz) => (
            <label className="wahl" key={satz}>
              <input type="radio" name={`spruch-${station}`} checked={istSatz && eigenerText === satz} onChange={() => waehleSpruch({ text: satz })} />
              <span>{satz}</span>
              <b>eigener Satz</b>
            </label>
          ))}
          <label className="wahl">
            {/* Ein angehakter Satz ist auch ein eigener Text. Wer von ihm hierher wechselt, beginnt leer. */}
            <input type="radio" name={`spruch-${station}`} checked={art === 'eigen' && !istSatz} onChange={() => waehleSpruch({ text: istSatz ? '' : eigenerText })} />
            <span>Eigener Spruch</span>
          </label>
          <label className="wahl">
            <input type="radio" name={`spruch-${station}`} checked={art === 'kein'} onChange={() => waehleSpruch({ kein: true })} />
            <span>Kein Spruch</span>
          </label>
        </div>
        {art === 'eigen' && !istSatz && (
          <div className="eigener-spruch">
            <input
              className="feld"
              data-text={`spruch:${station}`}
              maxLength={LAENGEN.spruch}
              autoComplete="off"
              aria-label="Eigener Spruch für diese Szene"
              aria-describedby="eigener-spruch-hinweis"
              placeholder="Zum Beispiel: Noch eine Runde, dann Kekse."
              value={eigenerText}
              onChange={(ev) => waehleSpruch({ text: ev.target.value })}
            />
            <div className="unter-feld">
              <small id="eigener-spruch-hinweis">{eigenerText.trim() ? 'Ein Punkt beginnt eine neue Zeile.' : 'Solange das Feld leer ist, gilt die Vorgabe.'}</small>
              <small className="zahl">{eigenerText.length} von {LAENGEN.spruch} Zeichen</small>
            </div>
          </div>
        )}
      </fieldset>
      <section aria-labelledby="titel-ablauf">
        <h3 id="titel-ablauf">Ablauf</h3>
        <ol className="folge">
          {ablauf.map(({ effekt, spruch, art: herkunft }, i) => (
            <li key={effekt} aria-current={effekt === station ? 'step' : undefined}>
              <span className="nr" aria-hidden="true">{i + 1}</span>
              <span className="szene">{nameVon(effekt)}{anfangVon(effekt) && `: ${anfangVon(effekt)}`}<small>{spruch || 'Kein Spruch'}{herkunft === 'eigen' && spruch && ' (eigener Spruch)'}</small></span>
              <button type="button" className="taste" aria-label={`${nameVon(effekt)} ${anfangVon(effekt)} nach vorn`} aria-disabled={i === 0} onClick={() => schiebe(i, i - 1)}>↑</button>
              <button type="button" className="taste" aria-label={`${nameVon(effekt)} ${anfangVon(effekt)} nach hinten`} aria-disabled={i === ablauf.length - 1} onClick={() => schiebe(i, i + 1)}>↓</button>
            </li>
          ))}
        </ol>
      </section>
      <fieldset>
        <legend>Stile</legend>
        <p className="unter">Jeder gewählte Stil wird eine Szene.</p>
        {FAMILIEN.map((f) => (
          <div className="familie" key={f.id} role="group" aria-labelledby={`familie-${f.id}`}>
            <h4 id={`familie-${f.id}`}>{f.name}</h4>
            <div className="raster">
              {BAUSTEINE.filter((b) => b.familie === f.id && !istFreitext(b.id) && (zeigbar.has(b.id) || szenen.includes(b.id))).map((b) => (
                <label className="wahl" key={b.id}>
                  <input type="checkbox" checked={szenen.includes(b.id)} onChange={() => schalteStil(b.id)} />
                  <span>{b.name}<small>{zeigbar.has(b.id) ? b.text : fehltWeil(b.id, bilder)}</small></span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </fieldset>
      <fieldset>
        <legend>Freie Seiten</legend>
        <p className="unter">Bis zu vier Zeilen mit je 18 Zeichen. Jede Zeile füllt die Breite, kurze werden groß. Die Reihenfolge änderst du unter „Ablauf“.</p>
        <Freitextfelder
          freitext={einstellung.freitext}
          aendere={(freitext) => stelleEin({ freitext })}
          dazu={(id, leer) => {
            const an = szenen.includes(id);
            return (
              <label className="wahl">
                <input type="checkbox" checked={an} disabled={leer && !an} onChange={() => schalteStil(id)} />
                <span>Auf der Karte zeigen{leer && <small>{an ? 'fehlt auf der Karte, bis etwas darin steht' : 'geht, sobald etwas darin steht'}</small>}</span>
              </label>
            );
          }}
        />
      </fieldset>
    </div>
  );
}

export function BlattSchluss({ gruss, aendere }: { gruss: string; aendere: (gruss: string) => void }) {
  return (
    <div className="blatt">
      <h2>Womit hören wir auf?</h2>
      <section>
        <h3><label htmlFor="gruss">Gruß am Schluss</label></h3>
        <input
          id="gruss"
          className="feld"
          data-text="gruss"
          maxLength={GRUSS_LAENGE}
          autoComplete="off"
          placeholder="Zum Beispiel: Bis bald an der Ostsee."
          aria-describedby="gruss-hinweis"
          // Alte Grüße können Zeilenumbrüche haben, die ein einzeiliges Feld sonst ohne Leerzeichen verschluckt.
          value={gruss.replace(/\s*\n\s*/g, ' ')}
          onChange={(ev) => aendere(ev.target.value)}
        />
        <p className="unter" id="gruss-hinweis">Freiwillig. Leer zeigt der Schluss nur Absender und Knöpfe.</p>
      </section>
    </div>
  );
}
