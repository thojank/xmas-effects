'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { leseDatum } from '@/lib/ort';
import { datumForm } from '@/lib/zahlform';
import { Dienstangabe } from '../Trefferliste';
import type { Vorratsstand } from './bildabruf';
import Bildauswahl from './Bildauswahl';
import { Fotofortschritt } from './Fotoleiste';
import type { NeuesFoto } from './neuesfoto';

/** Hierhin springt „Anderes Foto“ von den anderen Stationen. */
export const FOTO_TITEL = 'foto-titel';

function Ortsfrage({ vorschlag, entscheide }: { vorschlag: NonNullable<NeuesFoto['vorschlag']>; entscheide: NeuesFoto['entscheide'] }) {
  const { name, region, land, breite, laenge, hoehe, datum } = vorschlag;
  const tag = leseDatum(datum);
  const angaben = [
    [name, region, land].filter(Boolean).join(', '), `${breite}° / ${laenge}°`, hoehe && `${hoehe} m`, tag && datumForm(tag, 'de'),
  ].filter(Boolean).join(' · ');
  return (
    <div className="bildhinweis" role="alert">
      <p>Im Foto stehen andere Angaben zum Ort als in deinen Feldern: <strong>{angaben}</strong></p>
      <div className="tasten">
        <button type="button" className="taste" onClick={() => entscheide(true)}>Aus dem Foto übernehmen</button>
        <button type="button" className="taste" onClick={() => entscheide(false)}>Meine behalten</button>
      </div>
    </div>
  );
}

/** Der eine Weg für ein Foto auf die Karte: ein neues oder eines aus dem Vorrat. */
export default function Fotoabschnitt({ neues, speicher, mitOrt, gewaehlt, entfernt, wahlOffen, vorrat, ladeVorrat, waehle, children }: {
  neues: NeuesFoto;
  /** Es gibt einen Speicher für Bilder. Ohne ihn lässt sich aus einem Foto nur der Ort lesen. */
  speicher: boolean;
  mitOrt: boolean;
  /** ID des Fotos auf der Karte, leer ohne Foto. */
  gewaehlt: string;
  /** Der Link zeigt noch ein Foto, das hier schon entfernt ist. */
  entfernt: boolean;
  /** Ohne Foto stehen beide Wege immer da, sonst erst nach „Anderes Foto“. */
  wahlOffen: boolean;
  vorrat: Vorratsstand;
  ladeVorrat: () => void;
  waehle: (id: string) => void;
  /** Das gewählte Foto. */
  children?: ReactNode;
}) {
  const [vorratOffen, setVorratOffen] = useState(false);
  const titel = useRef<HTMLHeadingElement>(null);
  const datei = useRef<HTMLInputElement>(null);
  const fokusFolgt = useRef(false);
  const id = useId();

  // Mit dem neuen Foto verschwindet der gedrückte Knopf. Der Fokus geht an die Überschrift, nicht an den Anfang der Seite.
  useEffect(() => {
    if (fokusFolgt.current && document.activeElement === document.body) titel.current?.focus();
    fokusFolgt.current = false;
  }, [gewaehlt]);

  const hinweis = (
    <div id={`${id}-hinweis`} className="unter fotohinweis">
      {speicher && <p>Das Original und seine Fotodaten bleiben in deinem Browser. Gespeichert wird eine verkleinerte Fassung ohne sie. <strong>Wer den Link der Karte hat, kann sie sehen.</strong></p>}
      {!speicher && <p>Das Foto und seine Fotodaten bleiben in deinem Browser.</p>}
      {mitOrt && <p>Ort, Höhe und Tag liest der Browser aus dem Original. Nur für den Ortsnamen gehen die genauen Koordinaten einmal an <Dienstangabe /></p>}
    </div>
  );

  return (
    <section className="fotoabschnitt" aria-labelledby={FOTO_TITEL}>
      <h3 id={FOTO_TITEL} ref={titel} tabIndex={-1}>Foto</h3>
      {!speicher && <p className="bildhinweis">Das Foto selbst kann die Karte hier nicht zeigen, denn es ist kein Speicher für Bilder eingerichtet. Den Ort kannst du trotzdem daraus lesen.</p>}
      {speicher && !gewaehlt && <p className="unter">Es erscheint in den Buchstaben, auf einer eigenen Seite „Fenster“.</p>}
      {entfernt && <p className="unter offen" role="status">Entfernt, aber noch nicht gespeichert. Der Link zeigt das Foto bis „Speichern“.</p>}
      {children}
      {wahlOffen && (
        <>
          <div className="fotowege">
            <button type="button" className="taste" aria-describedby={`${id}-hinweis`} onClick={() => datei.current?.click()}>{speicher ? 'Neues Foto' : 'Ort aus einem Foto lesen'}</button>
            {speicher && (
              <button
                type="button" className="taste" aria-expanded={vorratOffen} aria-controls={`${id}-auswahl`}
                onClick={() => { if (!vorratOffen) ladeVorrat(); setVorratOffen(!vorratOffen); }}
              >
                Aus meinen Bildern
              </button>
            )}
          </div>
          <input
            ref={datei} type="file" accept="image/*" hidden aria-label="Foto auswählen"
            onChange={(ev) => {
              fokusFolgt.current = true;
              setVorratOffen(false);
              neues.nimm(ev.target.files?.[0]);
              // Sonst meldete der Browser dieselbe Datei beim nächsten Mal nicht.
              ev.target.value = '';
            }}
          />
          {vorratOffen && (
            <Bildauswahl
              id={`${id}-auswahl`} vorrat={vorrat} gewaehlt={gewaehlt} mitOrt={mitOrt} lade={ladeVorrat}
              waehle={(neu) => { fokusFolgt.current = true; setVorratOffen(false); waehle(neu); }}
            />
          )}
          {hinweis}
        </>
      )}
      <Fotofortschritt lauf={neues.lauf} versucheErneut={neues.versucheErneut} verwirf={neues.verwirf} />
      {mitOrt && <p className="unter fotolauf" role="status">{neues.ortsmeldung}</p>}
      {neues.vorschlag && <Ortsfrage vorschlag={neues.vorschlag} entscheide={neues.entscheide} />}
    </section>
  );
}
