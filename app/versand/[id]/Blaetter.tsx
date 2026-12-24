'use client';

import { BAUSTEINE, EIGENSCHAFTEN, FAMILIEN, LAENGEN, szenenMitSpruch, type Einstellung, type SzeneMitSpruch } from '@/lib/karte';
import { SPRUECHE } from '@/lib/sprueche';
import type { Typ } from '@/lib/typen';
import Farbwahl from '../Farbwahl';
import Schriftwahl from '../Schriftwahl';
import type { Formular } from './formular';

/** Ändert die Einstellung und zeigt sie an der Station `ort`, ohne Angabe an der aktuellen. */
type StelleEin = (teil: Partial<Einstellung>, ort?: string) => void;

/** Neue Grüße sind kurz. Ein längerer gespeicherter bleibt stehen, lässt sich aber nur kürzen. */
const GRUSS_LAENGE = 120;

const HERKUNFT: Record<SzeneMitSpruch['quelle'], string> = { gewaehlt: '', eigen: ' (eigener Spruch)', ergaenzt: ' (ergänzt)' };

const schalte = (liste: string[], id: string) => (liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id]);

export function BlattAuftakt({ form, kartenname, typOffen, aendere, stelleEin, waehleTyp }: {
  form: Formular;
  /** Der Name, den die Vorschau zeigt. Nie leer, auch wenn das Feld es gerade ist. */
  kartenname: string;
  /** Gespeichert ist noch kein Typ, die Lücke bleibt deshalb wählbar. */
  typOffen: boolean;
  aendere: (teil: Partial<Formular>) => void;
  stelleEin: StelleEin;
  waehleTyp: (typ: Typ) => void;
}) {
  const { einstellung } = form;
  const aktiv = EIGENSCHAFTEN.filter((x) => einstellung.eigenschaften.includes(x.id));
  return (
    <div className="blatt">
      <h2>Für wen und in welcher Stimmung?</h2>
      <Farbwahl farben={einstellung.farben} aendere={(farben) => stelleEin({ farben })} />
      <Schriftwahl name={kartenname} schrift={einstellung.schrift} aendere={(schrift) => stelleEin({ schrift })} />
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
        <div className="formular">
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
              <option value="person">Person, also „dir“</option>
              <option value="familie">Familie, also „euch“</option>
            </select>
          </label>
          <label>Link
            <input className="feld" inputMode="url" maxLength={LAENGEN.link} autoComplete="off" placeholder="freiwillig" value={form.link} onChange={(ev) => aendere({ link: ev.target.value })} />
          </label>
          <label>Telefon
            <input className="feld" type="tel" maxLength={LAENGEN.telefon} autoComplete="off" placeholder="freiwillig" value={form.telefon} onChange={(ev) => aendere({ telefon: ev.target.value })} />
          </label>
          <label className="breit">Stichworte, erscheinen auf der Karte
            <input className="feld" autoComplete="off" placeholder="Mit Komma getrennt, höchstens acht" value={form.worte} onChange={(ev) => aendere({ worte: ev.target.value })} />
          </label>
          <label className="breit">Notizen, nur für die KI
            <textarea className="feld" rows={3} maxLength={LAENGEN.notiz} value={einstellung.notiz} onChange={(ev) => stelleEin({ notiz: ev.target.value })} />
          </label>
        </div>
      </fieldset>
    </div>
  );
}

export function BlattAnschreiben({ text, nurLesen, aendere, verbessere, gesperrt, kiAktiv }: {
  text: string;
  nurLesen: boolean;
  aendere: (text: string) => void;
  verbessere: () => void;
  gesperrt: boolean;
  kiAktiv: boolean;
}) {
  return (
    <div className="blatt">
      <h2>Was schreiben wir?</h2>
      <div>
        <textarea
          className="feld"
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
        </p>
      </div>
    </div>
  );
}

export function BlattSzenen({ einstellung, station, stelleEin, melde }: {
  einstellung: Einstellung;
  station: string;
  stelleEin: StelleEin;
  melde: (text: string) => void;
}) {
  const { szenen, spruchwahl } = einstellung;
  const ablauf = szenenMitSpruch(einstellung);
  const nameVon = (id: string) => BAUSTEINE.find((b) => b.id === id)?.name ?? id;

  const schalteStil = (id: string) => {
    const neu = schalte(szenen, id);
    if (!neu.length) {
      melde('Eine Szene muss bleiben.');
      return;
    }
    if (neu.includes(id)) stelleEin({ szenen: neu }, id);
    // Fällt die gezeigte Szene weg, rückt die nächste nach. So bleibt dieses Blatt stehen.
    else stelleEin({ szenen: neu }, id === station ? neu[Math.min(szenen.indexOf(id), neu.length - 1)] : undefined);
  };

  const schiebe = (i: number, j: number) => {
    if (j < 0 || j >= szenen.length) return;
    const neu = [...szenen];
    [neu[i], neu[j]] = [neu[j], neu[i]];
    stelleEin({ szenen: neu }, szenen[i]);
  };

  const schalteSpruch = (id: string) => {
    const neu = schalte(spruchwahl, id);
    stelleEin({ spruchwahl: neu }, neu.includes(id) ? szenen[Math.min(neu.indexOf(id), szenen.length - 1)] : undefined);
  };

  return (
    <div className="blatt">
      <h2>Welche Szenen, welche Sprüche?</h2>
      <section aria-labelledby="titel-ablauf">
        <h3 id="titel-ablauf">Ablauf</h3>
        <ol className="folge">
          {ablauf.map(({ effekt, spruch, quelle }, i) => (
            <li key={effekt}>
              <span className="nr" aria-hidden="true">{i + 1}</span>
              <span className="szene">{nameVon(effekt)}<small>{spruch}{HERKUNFT[quelle]}</small></span>
              <button type="button" className="taste" aria-label={`${nameVon(effekt)} nach vorn`} aria-disabled={i === 0} onClick={() => schiebe(i, i - 1)}>↑</button>
              <button type="button" className="taste" aria-label={`${nameVon(effekt)} nach hinten`} aria-disabled={i === ablauf.length - 1} onClick={() => schiebe(i, i + 1)}>↓</button>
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
              {BAUSTEINE.filter((b) => b.familie === f.id).map((b) => (
                <label className="wahl" key={b.id}>
                  <input type="checkbox" checked={szenen.includes(b.id)} onChange={() => schalteStil(b.id)} />
                  <span>{b.name}<small>{b.text}</small></span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </fieldset>
      <fieldset>
        <legend>Sprüche</legend>
        <p className="unter">In der Reihenfolge, in der du sie anhakst</p>
        {ablauf.some((s) => s.quelle === 'eigen') && (
          <p className="hinweis-eigen">Diese Karte hat noch eigene Sprüche. Sie stehen oben im Ablauf. Sobald du hier einen Spruch wählst, gilt nur noch die Liste.</p>
        )}
        <div className="raster">
          {SPRUECHE.map((s) => {
            const platz = spruchwahl.indexOf(s.id);
            const drin = platz < szenen.length;
            return (
              <label className="wahl" key={s.id}>
                <input type="checkbox" checked={platz >= 0} onChange={() => schalteSpruch(s.id)} />
                <span>{s.text}</span>
                {platz >= 0 && <b className={drin ? undefined : 'ohne'}>{drin ? `Szene ${platz + 1}` : 'kommt nicht vor'}</b>}
              </label>
            );
          })}
        </div>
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
