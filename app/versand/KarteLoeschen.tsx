'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { entferneKarte, type Kartenergebnis } from './loeschen';
import Rueckfrage from './Rueckfrage';

/** Was jeder Löschdialog sagt, wortgleich aus der Produktspec. */
export const LOESCHFOLGEN: readonly string[] = [
  'Verschickte Links zeigen danach „Nicht gefunden“.',
  'Die App holt nichts zurück. In Baserow liegt Gelöschtes noch drei Tage im Papierkorb.',
  'Solange die alte Tabelle besteht, stehen die Angaben dort weiter.',
];

export type Loeschkarte = {
  id: number;
  /** Leer heißt: ohne Namen, etwa bei einer offenen Karte ohne Person. */
  name: string;
  /** Leer heißt: noch keiner vergeben. */
  kuerzel: string;
  /** Ob jemand den Link hat, also verschickt oder geöffnet. */
  verschickt: boolean;
  /** Ob eine Antwort da ist. */
  antwort: boolean;
  /** Titel der Aussendung. Hilft, wenn eine Person mehrere Karten hat. */
  aussendung?: string;
  /** Die Person gibt es nicht mehr. Dann verspricht der Dialog nicht, dass sie bleibt. */
  ohnePerson?: boolean;
};

type Frage = Pick<Loeschkarte, 'verschickt' | 'antwort'> & {
  art: 'erste' | 'veraltet' | 'abgebrochen';
  /** Steht über den Angaben: warum noch einmal gefragt wird und wie es um die Karte steht. */
  vorweg: string;
  /** Zählt mit, damit jede neue Frage als neuer Dialog aufgeht. */
  runde: number;
};

/** Was seit der vorigen Frage dazukam. Nur das ändert etwas an der Zustimmung. */
function neuigkeit(vorher: Pick<Frage, 'verschickt' | 'antwort'>, jetzt: Pick<Frage, 'verschickt' | 'antwort'>): string {
  const wurdeVerschickt = jetzt.verschickt && !vorher.verschickt;
  const wurdeBeantwortet = jetzt.antwort && !vorher.antwort;
  if (wurdeVerschickt && wurdeBeantwortet) return 'Inzwischen ist die Karte verschickt, und eine Antwort ist eingetroffen.';
  return wurdeBeantwortet ? 'Inzwischen ist eine Antwort eingetroffen.' : 'Inzwischen ist die Karte verschickt oder geöffnet worden.';
}

const UNTERBROCHEN: Kartenergebnis = { art: 'abgebrochen', nochDa: null, grund: 'Der Server ist nicht erreichbar.' };

/** Der Knopf „Löschen …“ zu einer Karte, samt Rückfrage. Die Person bleibt immer. */
export default function KarteLoeschen({ karte, onGeloescht }: {
  karte: Loeschkarte;
  /** Bekommt den fertigen Satz für die `Rueckmeldung`. Dieser Knopf ist dann meist schon mit seiner Zeile verschwunden. */
  onGeloescht: (text: string) => void;
}) {
  const router = useRouter();
  const [frage, setFrage] = useState<Frage | null>(null);
  const [laeuft, starte] = useTransition();
  const { id, name, kuerzel, aussendung, ohnePerson } = karte;
  const wessen = name ? `Karte von ${name}` : 'Karte ohne Person';

  // Festgehalten wird, was der Dialog zeigt. Lädt die Liste dahinter neu, gilt die Zustimmung nur für das Gezeigte.
  const oeffne = () => setFrage({ verschickt: karte.verschickt, antwort: karte.antwort, art: 'erste', vorweg: '', runde: 0 });

  const schliesse = () => {
    setFrage(null);
    // Die Seite dahinter zeigt noch den alten Stand.
    if (frage && frage.art !== 'erste') router.refresh();
  };

  const loesche = ({ verschickt, antwort, runde }: Frage) => starte(async () => {
    const ergebnis = await entferneKarte(id, [{ id, verschickt, antwort }]).catch(() => UNTERBROCHEN);
    if (ergebnis.art === 'geloescht') {
      setFrage(null);
      onGeloescht(ergebnis.karten ? `Die ${wessen} ist gelöscht${ergebnis.antworten ? ', dazu die Antwort' : ''}.` : `Die ${wessen} war schon gelöscht.`);
    } else if (ergebnis.art === 'veraltet') {
      const jetzt = { verschickt: ergebnis.verschickt > 0, antwort: ergebnis.antworten > 0 };
      setFrage({ ...jetzt, art: 'veraltet', runde: runde + 1, vorweg: `${neuigkeit({ verschickt, antwort }, jetzt)} Es ist noch nichts gelöscht.` });
    } else {
      const { nochDa, grund } = ergebnis;
      setFrage({
        verschickt, antwort, art: 'abgebrochen', runde: runde + 1,
        vorweg: `${nochDa ? 'Es ist nichts gelöscht, die Karte ist noch da.' : 'Ob die Karte noch da ist, ist unbekannt.'} ${grund}`,
      });
    }
  });

  return (
    <>
      <button type="button" className="taste" onClick={oeffne}>
        Löschen …<span className="nur-vorleser"> {[wessen, aussendung, kuerzel && `Kurzlink ${kuerzel}`].filter(Boolean).join(', ')}</span>
      </button>
      {frage && (
        <Rueckfrage
          key={frage.runde}
          titel={frage.art === 'abgebrochen' ? 'Das Löschen hat nicht geklappt' : `${wessen} löschen?`}
          knoepfe={[{ text: frage.art === 'abgebrochen' ? 'Noch einmal versuchen' : 'Karte löschen', art: 'gefahr', bleibt: true, tu: () => loesche(frage) }]}
          laeuft={laeuft ? 'Wird gelöscht …' : ''}
          onZu={schliesse}
        >
          {frage.vorweg && <p className="bau-wichtig">{frage.vorweg}</p>}
          <ul>
            <li>{aussendung && `${aussendung}, `}{kuerzel ? <>Kurzlink <span className="link">/{kuerzel}</span></> : 'noch ohne Kurzlink'}</li>
            <li>{frage.verschickt ? 'Die Karte ist verschickt.' : 'Die Karte ist noch nicht verschickt.'}</li>
            <li>{frage.antwort ? `Die Antwort${name && ` von ${name}`} geht verloren.` : 'keine Antwort'}</li>
            {name && !ohnePerson && <li>{name} bleibt als Person bestehen.</li>}
          </ul>
          {LOESCHFOLGEN.map((satz) => <p key={satz}>{satz}</p>)}
        </Rueckfrage>
      )}
    </>
  );
}
