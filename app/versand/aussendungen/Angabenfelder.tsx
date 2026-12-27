'use client';

import { useId, useState, useTransition } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { KARTENANLAESSE, leseAnlass, type Anlass } from '@/lib/anlass';
import type { Aussendung } from '@/lib/modell';
import { SPRACHEN, leseSprache, sprachName, type Sprache } from '@/lib/sprache';
import { speichereAngaben, type Eingaben } from './aktionen';
import { TITEL_LAENGE, folgetitel, ordneTitel, wirkung } from './angaben';

const NICHT_ERREICHBAR = 'Der Server ist nicht erreichbar. Ob gespeichert wurde, ist unbekannt. Bitte die Seite neu laden und nachsehen.';

/** Anlass, Titel, Jahr und Textsprache einer Aussendung. */
export default function Angabenfelder({ aussendung, offene, feste, eigene }: {
  aussendung: Pick<Aussendung, 'id' | 'titel' | 'anlass' | 'jahr' | 'textsprache'>;
  offene: number;
  /** Verschickte und geöffnete Karten. */
  feste: number;
  /** Namen der eigenen Texte in der Grundgestaltung. */
  eigene: readonly string[];
}) {
  const { id } = aussendung;
  const bisher = { anlass: aussendung.anlass, titel: aussendung.titel, jahr: aussendung.jahr ? String(aussendung.jahr) : '' };
  const [gewaehlterAnlass, setAnlass] = useState(aussendung.anlass);
  const [titel, setTitel] = useState(aussendung.titel);
  const [jahr, setJahr] = useState(bisher.jahr);
  const [textsprache, setTextsprache] = useState(aussendung.textsprache);
  /** Eine gewählte Sprache, zu der die eigenen Texte nicht passen. Sie gilt erst, wenn die Grundgestaltung sie speichert. */
  const [wunsch, setWunsch] = useState<Sprache | null>(null);
  const [fehler, setFehler] = useState('');
  const [gespeichert, setGespeichert] = useState(false);
  const [laeuft, starte] = useTransition();
  const hinweise = useId();

  const hatKarten = offene + feste > 0;
  // Kommt die erste Karte dazu, während hier jemand wählt, gilt wieder der feste Anlass.
  const anlass = hatKarten ? bisher.anlass : gewaehlterAnlass;
  const andersJahr = jahr.trim() !== bisher.jahr;
  const aenderung: Eingaben = {
    ...(anlass !== bisher.anlass && { anlass }),
    ...(ordneTitel(titel) !== bisher.titel && { titel }),
    ...(andersJahr && { jahr }),
    ...(textsprache !== aussendung.textsprache && { textsprache }),
  };
  const geaendert = Object.keys(aenderung).length > 0;

  const beruehrt = () => { setFehler(''); setGespeichert(false); };

  const wechsle = (neu: { anlass?: Anlass; jahr?: string }) => {
    beruehrt();
    const naechste = { anlass, jahr, ...neu };
    setTitel(folgetitel(titel, { anlass, jahr }, naechste));
    setAnlass(naechste.anlass);
    setJahr(naechste.jahr);
  };

  const wechsleSprache = (sprache: Sprache) => {
    beruehrt();
    // Mit eigenen Texten bleibt das Feld stehen: Ein Wechsel hier machte aus deutschen Sätzen englische, ohne sie anzufassen.
    const fuehrtWeg = eigene.length > 0 && sprache !== aussendung.textsprache;
    setWunsch(fuehrtWeg ? sprache : null);
    if (!fuehrtWeg) setTextsprache(sprache);
  };

  const speichere = (ev: FormEvent) => {
    ev.preventDefault();
    if (laeuft || !geaendert) return;
    beruehrt();
    starte(async () => {
      const grund = await speichereAngaben(id, aenderung).catch(() => NICHT_ERREICHBAR);
      setFehler(grund);
      setGespeichert(!grund);
      if (!grund) setTitel(ordneTitel(titel));
    });
  };

  return (
    <form className="aus-angaben" onSubmit={speichere} aria-label="Angaben zur Aussendung">
      <div className="aus-felder">
        <label>Anlass
          <select className="feld" value={anlass} disabled={hatKarten} aria-describedby={hatKarten ? `${hinweise}-anlass` : undefined} onChange={(ev) => wechsle({ anlass: leseAnlass(ev.target.value) })}>
            {KARTENANLAESSE.map(({ id: wert, name }) => <option key={wert} value={wert}>{name}</option>)}
          </select>
          {hatKarten && <small id={`${hinweise}-anlass`}>Steht fest, weil es hier schon eine Karte gibt.</small>}
        </label>
        <label>Titel, nur für dich
          <input className="feld" maxLength={TITEL_LAENGE} autoComplete="off" value={titel} onChange={(ev) => { beruehrt(); setTitel(ev.target.value); }} />
        </label>
        <label className="aus-schmal">Jahr
          <input className="feld" inputMode="numeric" maxLength={4} autoComplete="off" value={jahr} aria-describedby={`${hinweise}-jahr`} onChange={(ev) => wechsle({ jahr: ev.target.value })} />
        </label>
        <label>Sprache der eigenen Texte
          <select className="feld" value={textsprache} aria-describedby={`${hinweise}-sprache`} onChange={(ev) => wechsleSprache(leseSprache(ev.target.value))}>
            {SPRACHEN.map(({ id: wert, name }) => <option key={wert} value={wert}>{name}</option>)}
          </select>
        </label>
        <button type="submit" className="taste haupt" aria-disabled={!geaendert || laeuft}>{laeuft ? 'Wird gespeichert …' : 'Speichern'}</button>
      </div>
      <div className="aus-formhinweise" role="status">
        <p id={`${hinweise}-jahr`}>{andersJahr && (hatKarten ? `Neues Jahr: ${wirkung(offene, feste)}` : 'Neues Jahr: Noch gibt es hier keine Karte, die es zeigt.')}</p>
        <p id={`${hinweise}-sprache`}>
          {wunsch && (
            <>
              Die Grundgestaltung hat eigene Texte auf {sprachName(aussendung.textsprache)}: {eigene.join(', ')}. Auf {sprachName(wunsch)} stellst du sie dort um, dann passen
              Sprache und Texte zusammen.{' '}
              <Link href={`/versand/aussendungen/${id}/grundgestaltung?sprache=${wunsch}`} prefetch={false}>Zur Grundgestaltung</Link>
            </>
          )}
        </p>
        <p>{gespeichert && !geaendert && 'Gespeichert.'}</p>
      </div>
      {fehler && <p className="meldung" role="alert">{fehler}</p>}
    </form>
  );
}
