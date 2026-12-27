'use client';

import { useRef, useState } from 'react';
import type { Vorratsbild } from '@/lib/bildspeicher';
import { zahlForm } from '@/lib/zahlform';
import type { Aufraeumantwort } from './aktionen';
import { bilderzahl, summe } from './angaben';
import Aufraeumen, { frischeText } from './Aufraeumen';
import Bildkachel from './Bildkachel';
import Hochladen from './Hochladen';
import type { Nutzung } from './nutzung';

export type Lieferung = {
  bilder: readonly Vorratsbild[];
  /** `null` heißt: Die Tabelle war nicht zu lesen. */
  nutzung: Nutzung | null;
};

/**
 * Was aus einer Lieferung vom Server hier geworden ist. Jede Änderung kommt aus der Antwort des Servers dazu, statt den
 * Vorrat neu zu lesen. Geht jemand zurück zu dieser Seite, zeigt Next.js dieselbe Lieferung noch einmal. Ohne das
 * Gedächtnis fehlten dann neue Bilder, und gelöschte stünden wieder da.
 */
const gedaechtnis = new WeakMap<Lieferung, Lieferung>();
const standVon = (lieferung: Lieferung) => gedaechtnis.get(lieferung) ?? lieferung;

const titelId = (id: string) => `bild-${id}`;

export default function Vorrat({ lieferung, neu }: {
  lieferung: Lieferung;
  /**
   * Nur im neuen Datenmodell, sonst `null`. Dort können Bilder auch in der Grundgestaltung einer Aussendung stehen, und
   * „Aufräumen“ lässt aus, was seit dem Tag `frischAb` hochgeladen ist. Darüber entscheidet am Ende der Server.
   */
  neu: { frischAb: string } | null;
}) {
  const [ansicht, setAnsicht] = useState(() => ({ lieferung, stand: standVon(lieferung) }));
  /** Die IDs, die beim Öffnen von „Aufräumen“ zu sehen waren. Was danach dazukommt, wird nicht mitgelöscht. */
  const [gezeigt, setGezeigt] = useState<ReadonlySet<string> | null>(null);
  const [meldung, setMeldung] = useState('');
  const titel = useRef<HTMLHeadingElement>(null);
  const aufraeumen = useRef<HTMLButtonElement>(null);

  // Neu gelesen, etwa nach einem Klick auf den Link zu dieser Seite.
  if (ansicht.lieferung !== lieferung) setAnsicht({ lieferung, stand: standVon(lieferung) });
  const { bilder, nutzung } = ansicht.stand;

  const aendere = (wandle: (stand: Lieferung) => Partial<Lieferung>) => {
    const stand = { ...standVon(lieferung), ...wandle(standVon(lieferung)) };
    gedaechtnis.set(lieferung, stand);
    setAnsicht({ lieferung, stand });
  };

  const nimmAuf = (bild: Vorratsbild): boolean => {
    const neu = !standVon(lieferung).bilder.some(({ id }) => id === bild.id);
    aendere((stand) => ({ bilder: neu ? [bild, ...stand.bilder] : stand.bilder.map((alt) => (alt.id === bild.id ? bild : alt)) }));
    return neu;
  };

  const entferne = (bild: Vorratsbild) => {
    // Mit der Kachel ginge auch der Fokus verloren. Er geht an den Nachbarn, aber nicht auf dessen „Löschen“.
    const { bilder: alle } = standVon(lieferung);
    const stelle = alle.findIndex(({ id }) => id === bild.id);
    const nachbar = alle[stelle + 1] ?? alle[stelle - 1];
    const kachel = document.getElementById(titelId(bild.id))?.closest('li');
    const aktiv = document.activeElement;
    if (!aktiv || aktiv === document.body || kachel?.contains(aktiv)) {
      (nachbar ? document.getElementById(titelId(nachbar.id)) : titel.current)?.focus();
    }
    setMeldung(`„${bild.name}“ ist gelöscht.`);
    aendere((stand) => ({ bilder: stand.bilder.filter(({ id }) => id !== bild.id) }));
  };

  const ohneKarte = nutzung ? bilder.filter(({ id }) => !nutzung[id]) : [];
  const ungenutzt = neu ? ohneKarte.filter(({ tag }) => tag < neu.frischAb) : ohneKarte;
  const frische = ohneKarte.length - ungenutzt.length;
  const zumLoeschen = gezeigt ? ungenutzt.filter(({ id }) => gezeigt.has(id)) : [];

  const oeffne = () => {
    if (!nutzung) return;
    setMeldung(ungenutzt.length ? '' : frische ? `Nichts aufzuräumen. ${frischeText(frische)}` : `Nichts aufzuräumen, jedes Bild steht auf einer Karte${neu ? ' oder in einer Grundgestaltung' : ''}.`);
    setGezeigt(ungenutzt.length ? new Set(ungenutzt.map(({ id }) => id)) : null);
  };

  const schliesse = () => {
    aufraeumen.current?.focus();
    setGezeigt(null);
  };

  const aufgeraeumt = ({ geloescht, frisch, nutzung: jetzt }: Aufraeumantwort) => {
    const geblieben = zumLoeschen.length - geloescht.length - frisch.length;
    titel.current?.focus();
    setGezeigt(null);
    setMeldung([
      `${bilderzahl(geloescht.length)} gelöscht.`,
      geblieben > 0 && `${bilderzahl(geblieben)} ${geblieben === 1 ? 'steht' : 'stehen'} inzwischen auf einer Karte${neu ? ' oder in einer Grundgestaltung' : ''} und ${geblieben === 1 ? 'bleibt' : 'bleiben'}.`,
      frisch.length > 0 && frischeText(frisch.length),
    ].filter(Boolean).join(' '));
    aendere((stand) => ({ bilder: stand.bilder.filter(({ id }) => !geloescht.includes(id)), nutzung: jetzt }));
  };

  return (
    <>
      <Hochladen onBild={nimmAuf} />
      <section aria-labelledby="vorrat">
        <div className="vorratskopf">
          <div>
            <h2 id="vorrat" ref={titel} tabIndex={-1}>Vorrat</h2>
            <p>{bilderzahl(bilder.length)}, {zahlForm(summe(bilder) / 1_000_000, 'de', 1)} MB von 1 GB belegt</p>
          </div>
          {bilder.length > 0 && (
            <button
              ref={aufraeumen} type="button" className="taste" aria-disabled={!nutzung} aria-expanded={zumLoeschen.length > 0} aria-controls="aufraeumen"
              onClick={() => (zumLoeschen.length ? schliesse() : oeffne())}
            >
              Aufräumen
            </button>
          )}
        </div>
        {!nutzung && bilder.length > 0 && (
          <p className="meldung">Welche Karten die Bilder nutzen, ist gerade nicht zu lesen. Aufräumen geht erst wieder nach dem Neuladen.</p>
        )}
        <p className="rueckmeldung" role="status">{meldung}</p>
        {zumLoeschen.length > 0 && <Aufraeumen bilder={zumLoeschen} neuesModell={neu !== null} frische={frische} onFertig={aufgeraeumt} onSchliessen={schliesse} />}
        {bilder.length === 0 ? <p className="nichts">Noch keine Bilder. Oben lassen sich Fotos auswählen.</p> : (
          <ul className="vorrat">
            {bilder.map((bild) => (
              <Bildkachel
                key={bild.id}
                bild={bild}
                stellen={nutzung && (nutzung[bild.id] ?? [])}
                neuesModell={neu !== null}
                titelId={titelId(bild.id)}
                onName={(name) => aendere((stand) => ({ bilder: stand.bilder.map((alt) => (alt.id === bild.id ? { ...alt, name } : alt)) }))}
                onStellen={(stellen) => aendere((stand) => ({ nutzung: stand.nutzung && { ...stand.nutzung, [bild.id]: stellen } }))}
                onWeg={() => entferne(bild)}
              />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
