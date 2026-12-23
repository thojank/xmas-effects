'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  BAUSTEINE, EIGENSCHAFTEN, PALETTEN, instaName, leseEinstellung, leseWorte, spruchFuer, zufallsVorschlag, type Einstellung,
} from '@/lib/karte';
import type { Empfaenger } from '@/lib/typen';
import { holeKiVorschlag, speichereKarte } from './aktionen';

export default function Anpassen({ e, kiAktiv }: { e: Empfaenger; kiAktiv: boolean }) {
  const router = useRouter();
  const [ein, setEin] = useState<Einstellung>(() => leseEinstellung(e.karte));
  const [gruss, setGruss] = useState(e.gruss);
  const [worte, setWorte] = useState(() => leseEinstellung(e.karte).worte.join(', '));
  const [insta, setInsta] = useState(() => leseEinstellung(e.karte).insta);
  const [meldung, setMeldung] = useState('');
  const [arbeitet, starte] = useTransition();
  const [vorschau, setVorschau] = useState('');

  const aktuell: Einstellung = { ...ein, worte: leseWorte(worte), insta: instaName(insta) };
  const entwurf = JSON.stringify({ e: aktuell, gruss });

  // Die Vorschau lädt erst neu, wenn kurz nichts mehr getippt wurde.
  useEffect(() => {
    const warte = setTimeout(() => setVorschau(`/fuer/${e.kuerzel}?vorschau=1&entwurf=${encodeURIComponent(entwurf)}`), 600);
    return () => clearTimeout(warte);
  }, [entwurf, e.kuerzel]);

  const schalte = (id: string) =>
    setEin((v) => ({ ...v, eigenschaften: v.eigenschaften.includes(id) ? v.eigenschaften.filter((x) => x !== id) : [...v.eigenschaften, id] }));

  const schalteSzene = (id: string) =>
    setEin((v) => {
      const drin = v.szenen.includes(id);
      if (drin && v.szenen.length === 1) return v;
      return { ...v, szenen: drin ? v.szenen.filter((x) => x !== id) : [...v.szenen, id] };
    });

  const schiebe = (id: string, richtung: -1 | 1) =>
    setEin((v) => {
      const i = v.szenen.indexOf(id);
      const j = i + richtung;
      if (i < 0 || j < 0 || j >= v.szenen.length) return v;
      const neu = [...v.szenen];
      [neu[i], neu[j]] = [neu[j], neu[i]];
      return { ...v, szenen: neu };
    });

  const uebernimm = (neu: Einstellung, neuerGruss?: string) => {
    setEin(neu);
    setWorte(neu.worte.join(', '));
    if (neuerGruss !== undefined) setGruss(neuerGruss);
  };

  const speichern = () =>
    starte(async () => {
      const fehler = await speichereKarte(e.id, gruss, aktuell);
      setMeldung(fehler || 'Gespeichert.');
      if (!fehler) router.refresh();
    });

  const ki = () =>
    starte(async () => {
      setMeldung('Das Modell denkt nach …');
      const antwort = await holeKiVorschlag(e.name, e.anrede, aktuell);
      if (antwort.fehler || !antwort.einstellung) setMeldung(`KI-Vorschlag fehlgeschlagen: ${antwort.fehler}`);
      else {
        uebernimm(antwort.einstellung, antwort.gruss || gruss);
        setMeldung('Vorschlag übernommen. Erst „Speichern“ macht ihn fest.');
      }
    });

  // Gewählte Bausteine in ihrer Reihenfolge, danach die übrigen.
  const reihenfolge = [...ein.szenen, ...BAUSTEINE.map((b) => b.id).filter((id) => !ein.szenen.includes(id))];

  return (
    <div className="anpassen">
      <div>
        <fieldset>
          <legend>Über die Person</legend>
          <div className="formular">
            <label>Instagram-Link (der Name läuft im Kranz mit)<input className="feld" value={insta} onChange={(ev) => setInsta(ev.target.value)} placeholder="https://www.instagram.com/…" autoComplete="off" /></label>
            <label>Stichworte, mit Komma getrennt (erscheinen auf der Karte)<input className="feld" value={worte} onChange={(ev) => setWorte(ev.target.value)} placeholder="Rennrad, Espresso, Ostsee" autoComplete="off" /></label>
            <label className="breit">Notizen für den KI-Vorschlag: Profiltext, Hobbys, gemeinsame Erlebnisse (erscheinen nicht auf der Karte)
              <textarea className="feld" value={ein.notiz} onChange={(ev) => setEin((v) => ({ ...v, notiz: ev.target.value.slice(0, 800) }))} />
            </label>
          </div>
        </fieldset>

        <div className="tasten" style={{ marginBottom: '1rem' }}>
          <button className="taste haupt" onClick={ki} disabled={arbeitet || !kiAktiv} title={kiAktiv ? '' : 'OPENROUTER_API_KEY fehlt'}>KI-Vorschlag</button>
          <button className="taste" onClick={() => uebernimm(zufallsVorschlag(aktuell))} disabled={arbeitet}>Zufallsvorschlag</button>
        </div>

        <fieldset>
          <legend>Eigenschaften</legend>
          <div className="chips">
            {EIGENSCHAFTEN.map((x) => (
              <button key={x.id} className="chip" aria-pressed={ein.eigenschaften.includes(x.id)} title={x.text} onClick={() => schalte(x.id)}>{x.name}</button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Farbwelt</legend>
          <div className="chips">
            <button className="chip" aria-pressed={ein.palette === 'auto'} onClick={() => setEin((v) => ({ ...v, palette: 'auto' }))}>passend zu den Eigenschaften</button>
            {Object.entries(PALETTEN).map(([id, p]) => (
              <button key={id} className="chip" aria-pressed={ein.palette === id} onClick={() => setEin((v) => ({ ...v, palette: id }))}>{p.name}</button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Bausteine, Reihenfolge und Sprüche</legend>
          <div className="bausteine">
            {reihenfolge.map((id) => {
              const b = BAUSTEINE.find((x) => x.id === id)!;
              const pos = ein.szenen.indexOf(id);
              const drin = pos >= 0;
              return (
                <div key={id}>
                  <div className="baustein">
                    <label>
                      <input type="checkbox" checked={drin} onChange={() => schalteSzene(id)} />
                      <span>{b.name} <small>{b.text}</small></span>
                    </label>
                    {drin && (
                      <>
                        <button className="taste" onClick={() => schiebe(id, -1)} disabled={pos === 0} aria-label={`${b.name} nach vorn`}>↑</button>
                        <button className="taste" onClick={() => schiebe(id, 1)} disabled={pos === ein.szenen.length - 1} aria-label={`${b.name} nach hinten`}>↓</button>
                      </>
                    )}
                  </div>
                  {drin && (
                    <input
                      className="feld"
                      aria-label={`Spruch zu ${b.name}`}
                      value={ein.sprueche[id] ?? ''}
                      placeholder={spruchFuer(id, ein.saat + pos)}
                      maxLength={90}
                      onChange={(ev) => setEin((v) => ({ ...v, sprueche: { ...v.sprueche, [id]: ev.target.value } }))}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend>Eigener Text am Schluss (leer ergibt den Standardgruß)</legend>
          <textarea className="feld" value={gruss} maxLength={400} onChange={(ev) => setGruss(ev.target.value)} />
        </fieldset>

        <div className="tasten">
          <button className="taste haupt" onClick={speichern} disabled={arbeitet}>Speichern</button>
          {meldung && <small role="status" style={{ alignSelf: 'center' }}>{meldung}</small>}
        </div>
      </div>

      <div>
        <span className="titel">Vorschau des Entwurfs</span>
        {vorschau && <iframe className="vorschau" src={vorschau} title={`Vorschau der Karte für ${e.name}`} />}
      </div>
    </div>
  );
}
