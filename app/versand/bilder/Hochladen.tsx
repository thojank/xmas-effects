'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { leseBildname } from '@/lib/bild';
import type { Vorratsbild } from '@/lib/bildspeicher';
import { ladeHoch } from '@/lib/hochladen';
import { verkleinere } from '@/lib/verkleinern';

type Stand = 'wartet' | 'verkleinert' | 'laedt' | 'fertig' | 'vorhanden' | 'unlesbar' | 'gescheitert';

type Auftrag = {
  nr: number;
  name: string;
  datei: File;
  /** Bleibt nach einem gescheiterten Hochladen liegen, damit der nächste Versuch nicht neu verkleinert. */
  jpeg: Uint8Array<ArrayBuffer> | null;
  stand: Stand;
  /** Nur bei `vorhanden` und `gescheitert`: was dazu zu sagen ist. */
  text: string;
};

const STANDTEXT: Readonly<Partial<Record<Stand, string>>> = {
  wartet: 'Wartet',
  verkleinert: 'Wird verkleinert …',
  laedt: 'Wird hochgeladen …',
  fertig: 'Im Vorrat',
  unlesbar: 'Der Browser kann diese Datei nicht lesen, HEIC bitte vorher als JPEG sichern.',
};

const istOffen = ({ stand }: Auftrag) => stand === 'wartet' || stand === 'verkleinert' || stand === 'laedt';
const ohneEndung = (dateiname: string) => dateiname.replace(/\.[^.]+$/, '');

/** Ein Satz für alle Dateien zusammen. Vorleseprogramme lesen ihn bei jeder Änderung vor. */
function zusammenfassung(auftraege: readonly Auftrag[]): string {
  if (auftraege.length === 0) return '';
  const zahl = (...staende: Stand[]) => auftraege.filter(({ stand }) => staende.includes(stand)).length;
  const dran = auftraege.findIndex(({ stand }) => stand === 'verkleinert' || stand === 'laedt');
  if (dran >= 0) return `Datei ${dran + 1} von ${auftraege.length}: ${auftraege[dran].name}`;
  if (auftraege.some(istOffen)) return '';
  const teile: [number, string][] = [
    [zahl('fertig'), 'neu im Vorrat'], [zahl('vorhanden'), 'schon da'], [zahl('unlesbar', 'gescheitert'), 'nicht angekommen'],
  ];
  return `${teile.filter(([anzahl]) => anzahl > 0).map(([anzahl, was]) => `${anzahl} ${was}`).join(', ')}.`;
}

/**
 * Verkleinert Fotos im Browser und legt sie in den Vorrat, eines nach dem anderen. Kennt die Seite nicht, auf der es steht.
 *
 * `onBild` bekommt jedes Bild, sobald es im Vorrat liegt, und sagt, ob es dort neu ist.
 */
export default function Hochladen({ onBild }: { onBild: (bild: Vorratsbild) => boolean }) {
  const [auftraege, setAuftraege] = useState<readonly Auftrag[]>([]);
  const schlange = useRef<Auftrag[]>([]);
  const arbeitet = useRef(false);
  const naechsteNr = useRef(1);
  const liste = useRef<HTMLUListElement>(null);
  // Die Arbeit läuft über viele Zeichnungen hinweg. Sie soll die Seite von jetzt fragen, nicht die vom Anfang.
  const melde = useRef(onBild);
  useEffect(() => { melde.current = onBild; }, [onBild]);
  const id = useId();

  const laeuft = auftraege.some(istOffen);
  const gescheitert = auftraege.filter(({ stand }) => stand === 'gescheitert');

  // Wer das Fenster schließt, bricht den Rest ab. Der Browser fragt dann nach.
  useEffect(() => {
    if (!laeuft) return;
    const halt = (ev: BeforeUnloadEvent) => ev.preventDefault();
    addEventListener('beforeunload', halt);
    return () => removeEventListener('beforeunload', halt);
  }, [laeuft]);

  const setze = (nr: number, teil: Partial<Auftrag>) => setAuftraege((alle) => alle.map((a) => (a.nr === nr ? { ...a, ...teil } : a)));

  const bearbeite = async ({ nr, name, datei, jpeg: vorhanden }: Auftrag) => {
    if (!vorhanden) setze(nr, { stand: 'verkleinert' });
    const jpeg = vorhanden ?? await verkleinere(datei);
    if (!jpeg) {
      setze(nr, { stand: 'unlesbar' });
      return;
    }
    setze(nr, { stand: 'laedt', jpeg });
    const bild = await ladeHoch(jpeg, name);
    if (typeof bild === 'string') setze(nr, { stand: 'gescheitert', text: bild });
    else if (melde.current(bild)) setze(nr, { stand: 'fertig', jpeg: null });
    else setze(nr, { stand: 'vorhanden', jpeg: null, text: `Schon im Vorrat als „${bild.name}“` });
  };

  const arbeite = async (neue: readonly Auftrag[]) => {
    schlange.current.push(...neue);
    if (arbeitet.current) return;
    arbeitet.current = true;
    for (let auftrag = schlange.current.shift(); auftrag; auftrag = schlange.current.shift()) await bearbeite(auftrag);
    arbeitet.current = false;
  };

  const nimm = (dateien: readonly File[]) => {
    if (dateien.length === 0) return;
    const neue = dateien.map((datei): Auftrag => ({
      nr: naechsteNr.current++, name: leseBildname(ohneEndung(datei.name)) || 'Ohne Namen', datei, jpeg: null, stand: 'wartet', text: '',
    }));
    // Was fertig ist, macht der neuen Auswahl Platz. Gescheitertes bleibt, sonst ginge es unbemerkt verloren.
    setAuftraege((alle) => [...(alle.some(istOffen) ? alle : alle.filter(({ stand }) => stand === 'gescheitert')), ...neue]);
    void arbeite(neue);
  };

  const versucheErneut = (nochmal: readonly Auftrag[]) => {
    // Der gedrückte Knopf verschwindet gleich. Der Fokus geht an die Liste, nicht an den Anfang der Seite.
    liste.current?.focus();
    const nummern = new Set(nochmal.map(({ nr }) => nr));
    setAuftraege((alle) => alle.map((a) => (nummern.has(a.nr) ? { ...a, stand: 'wartet', text: '' } : a)));
    void arbeite(nochmal);
  };

  return (
    <div className="hochladen">
      <label htmlFor={`${id}-feld`}>Fotos auswählen, auch mehrere</label>
      <input
        id={`${id}-feld`} className="feld" type="file" accept="image/*" multiple aria-describedby={`${id}-hinweis`}
        onChange={(ev) => {
          nimm([...ev.target.files ?? []]);
          // Sonst meldete der Browser dieselbe Datei beim nächsten Mal nicht.
          ev.target.value = '';
        }}
      />
      <div id={`${id}-hinweis`} className="hochladen-hinweis">
        <p><strong>Wer den Link einer Karte hat, kann ihr Bild sehen.</strong></p>
        <p>Das Original bleibt auf deinem Gerät. Hochgeladen wird eine kleine Fassung ohne Ort und Kameradaten.</p>
      </div>
      <p className="hochladen-stand" role="status">{zusammenfassung(auftraege)}</p>
      {auftraege.length > 0 && (
        <ul ref={liste} tabIndex={-1} aria-label="Ausgewählte Dateien">
          {auftraege.map((a) => (
            <li key={a.nr}>
              <span className="hochladen-name">{a.name}</span>
              {a.stand === 'unlesbar' || a.stand === 'gescheitert'
                ? <span className="hochladen-text" role="alert">{a.text || STANDTEXT[a.stand]}</span>
                : <span className="hochladen-text">{a.text || STANDTEXT[a.stand]}</span>}
              {a.stand === 'gescheitert' && (
                <button type="button" className="taste" onClick={() => versucheErneut([a])}>Erneut versuchen<span className="nur-vorleser">: {a.name}</span></button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!laeuft && gescheitert.length > 1 && (
        <button type="button" className="taste" onClick={() => versucheErneut(gescheitert)}>Alle {gescheitert.length} erneut versuchen</button>
      )}
    </div>
  );
}
