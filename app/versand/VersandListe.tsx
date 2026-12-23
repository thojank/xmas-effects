'use client';

import { useActionState, useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { Empfaenger } from '@/lib/typen';
import { VORLAGE, telefonFuerWhatsApp } from '@/lib/text';
import { alsAngeschrieben, neuerEmpfaenger, zuruecksetzen } from './aktionen';
import Anpassen from './Anpassen';

type Filter = 'alle' | 'offen' | 'angeschrieben' | 'geoeffnet';

const zustand = (e: Empfaenger): Exclude<Filter, 'alle'> =>
  e.aufrufe > 0 || e.geoeffnet ? 'geoeffnet' : e.angeschrieben || e.status === 'angeschrieben' ? 'angeschrieben' : 'offen';

const NAMEN: Record<Filter, string> = { alle: 'Alle', offen: 'Offen', angeschrieben: 'Angeschrieben', geoeffnet: 'Geöffnet' };

export default function VersandListe({ empfaenger, basis, kiAktiv }: { empfaenger: Empfaenger[]; basis: string; kiAktiv: boolean }) {
  const [offen, setOffen] = useState<number | null>(null);
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>('alle');
  const [vorlage, setVorlage] = useState(VORLAGE);
  const [kopiert, setKopiert] = useState<number | null>(null);
  const [, starte] = useTransition();
  const [fehler, aktion, speichert] = useActionState(neuerEmpfaenger, '');

  useEffect(() => {
    try {
      const gemerkt = localStorage.getItem('xmas-vorlage');
      if (gemerkt) setVorlage({ ...VORLAGE, ...JSON.parse(gemerkt) });
    } catch {
      /* ohne Speicher gelten die Standardtexte */
    }
  }, []);

  const aendereVorlage = (anrede: 'du' | 'sie', text: string) => {
    const neu = { ...vorlage, [anrede]: text };
    setVorlage(neu);
    try {
      localStorage.setItem('xmas-vorlage', JSON.stringify(neu));
    } catch {
      /* nicht schlimm */
    }
  };

  const zahlen = useMemo(() => {
    const z = { alle: empfaenger.length, offen: 0, angeschrieben: 0, geoeffnet: 0 };
    for (const e of empfaenger) z[zustand(e)] += 1;
    return z;
  }, [empfaenger]);

  const sichtbar = empfaenger.filter((e) => filter === 'alle' || zustand(e) === filter);

  const nachricht = (e: Empfaenger) => {
    const link = `${basis}/fuer/${e.kuerzel}`;
    const vorname = e.anrede === 'du' ? e.name.split(/\s+/)[0] : e.name;
    return vorlage[e.anrede].replaceAll('{name}', vorname).replaceAll('{link}', link);
  };

  const markiere = (id: number) =>
    starte(async () => {
      await alsAngeschrieben(id);
      router.refresh();
    });

  const kopiere = async (e: Empfaenger) => {
    try {
      await navigator.clipboard.writeText(nachricht(e));
      setKopiert(e.id);
      setTimeout(() => setKopiert(null), 1800);
    } catch {
      window.prompt('Text zum Kopieren', nachricht(e));
    }
  };

  return (
    <>
      <div className="zahlen" role="group" aria-label="Filter">
        {(Object.keys(NAMEN) as Filter[]).map((f) => (
          <button key={f} className="filter" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {NAMEN[f]} {zahlen[f]}
          </button>
        ))}
      </div>

      {sichtbar.length === 0 && <p>Keine Einträge in dieser Ansicht.</p>}

      {sichtbar.map((e) => {
        const z = zustand(e);
        const nummer = telefonFuerWhatsApp(e.telefon);
        const link = `${basis}/fuer/${e.kuerzel}`;
        return (
          <div className="zeile" key={e.id}>
            <div className="zeile-kopf">
              <strong>{e.name}</strong>
              <span className={`marke ${z}`}>{NAMEN[z]}</span>
              <small>{e.anrede === 'sie' ? 'Sie' : 'Du'}{e.telefon ? ` · ${e.telefon}` : ' · keine Nummer'}</small>
            </div>
            <small>
              {e.angeschrieben ? `Angeschrieben ${e.angeschrieben}` : 'Noch nicht angeschrieben'}
              {e.geoeffnet ? ` · zuerst geöffnet ${e.geoeffnet} · ${e.aufrufe} Aufrufe` : ''}
              {e.gruss ? ` · eigener Satz: „${e.gruss}“` : ''}
            </small>
            <span className="link">{link}</span>
            <div className="tasten">
              {nummer ? (
                <a
                  className="taste haupt"
                  href={`https://wa.me/${nummer}?text=${encodeURIComponent(nachricht(e))}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => markiere(e.id)}
                >
                  WhatsApp öffnen
                </a>
              ) : null}
              <button className="taste" onClick={() => kopiere(e)}>{kopiert === e.id ? 'Kopiert' : 'Text mit Link kopieren'}</button>
              <button className="taste" aria-expanded={offen === e.id} onClick={() => setOffen(offen === e.id ? null : e.id)}>
                {offen === e.id ? 'Anpassen schließen' : 'Karte anpassen'}
              </button>
              <a className="taste" href={`/fuer/${e.kuerzel}?vorschau=1`} target="_blank" rel="noreferrer">Vorschau</a>
              {z === 'offen' ? (
                <button className="taste" onClick={() => markiere(e.id)}>Als angeschrieben merken</button>
              ) : (
                <button
                  className="taste"
                  onClick={() => starte(async () => { await zuruecksetzen(e.id); router.refresh(); })}
                >
                  Zurücksetzen
                </button>
              )}
            </div>
            {offen === e.id && <Anpassen e={e} kiAktiv={kiAktiv} />}
          </div>
        );
      })}

      <h2>Neuer Empfänger</h2>
      <form action={aktion} className="formular">
        <label>Name auf der Karte<input className="feld" name="name" required autoComplete="off" /></label>
        <label>Telefon<input className="feld" name="telefon" type="tel" autoComplete="off" placeholder="0171 1234567" /></label>
        <label>
          Anrede
          <select className="feld" name="anrede" defaultValue="du">
            <option value="du">Du</option>
            <option value="sie">Sie</option>
          </select>
        </label>
        <label className="breit">Eigener Satz am Ende (leer lassen für den Standardgruß)<textarea className="feld" name="gruss" /></label>
        <button className="taste haupt" disabled={speichert}>Anlegen</button>
        {fehler && <p className="meldung breit" role="alert">{fehler}</p>}
      </form>

      <h2>Nachrichtentext</h2>
      <p>Platzhalter: {'{name}'} und {'{link}'}. Die Texte bleiben in diesem Browser gespeichert.</p>
      <div className="formular">
        <label className="breit">Du<textarea className="feld" value={vorlage.du} onChange={(ev) => aendereVorlage('du', ev.target.value)} /></label>
        <label className="breit">Sie<textarea className="feld" value={vorlage.sie} onChange={(ev) => aendereVorlage('sie', ev.target.value)} /></label>
      </div>
    </>
  );
}
