import Link from 'next/link';
import { basisAdresse } from '@/lib/adresse';
import { baserowAktiv, feldHinweis, feldTyp, geburtstagsfeldDa, ladeTabelle, sprachfeldDa, umzugGesperrt, vergibCodes, type Tabelle } from '@/lib/baserow';
import { bildspeicher } from '@/lib/bildspeicher';
import { miniaturbild } from '@/lib/miniatur';
import { heuteInBerlin } from '@/lib/text';
import { istAngemeldet, zugangEingerichtet } from '@/lib/zugang';
import Anmeldung from './Anmeldung';
import VersandListe from './VersandListe';
import './versand.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Versand' };

export default async function Seite() {
  if (!(await istAngemeldet())) {
    return (
      <div className="versand">
        <h1>Versand</h1>
        {zugangEingerichtet ? <Anmeldung /> : <p className="meldung">VERSAND_CODE ist nicht gesetzt. Bitte in den Umgebungsvariablen anlegen.</p>}
      </div>
    );
  }

  let tabelle: Tabelle = { liste: [], fehlendeFelder: [], vergeben: new Set() };
  let fehler = '';
  try {
    tabelle = await ladeTabelle();
    fehler = await vergibCodes(tabelle);
  } catch (f) {
    fehler = f instanceof Error ? f.message : 'Unbekannter Fehler';
  }
  const { liste, fehlendeFelder } = tabelle;
  const gesperrt = umzugGesperrt(tabelle);

  return (
    <div className="versand uebersicht">
      <header className="kopf">
        <h1>Versand</h1>
        <p>
          {baserowAktiv
            ? 'Empfänger kommen aus Baserow. Neue Zeilen dort erscheinen hier nach dem Neuladen.'
            : 'Baserow ist nicht eingerichtet. Du siehst Beispieldaten, Änderungen werden nicht gespeichert.'}
        </p>
        <p><Link href="/versand/muster">Musterbogen: alle Effekte, Schriften und Farben ansehen</Link></p>
        {/* Ohne Vorausladen: Die Übersicht soll vom Labor nichts mitladen, auch nicht im Hintergrund. */}
        <p><Link href="/versand/labor" prefetch={false}>Typo-Labor: Schriftexperimente mit Reglern</Link></p>
        {/* Ohne Vorausladen: Jeder Blick in den Vorrat kostet einen Zugriff auf den Speicher, und die sind im Monat gezählt. */}
        {bildspeicher() && <p><Link href="/versand/bilder" prefetch={false}>Bilder: eigene Fotos hochladen und ordnen</Link></p>}
      </header>
      {fehler && <p className="meldung" role="alert">Baserow antwortet nicht wie erwartet: {fehler}</p>}
      {fehlendeFelder.length > 0 && (
        <div className="meldung">
          In der Baserow-Tabelle fehlen Felder. Bitte genau so anlegen:
          <ul>
            {fehlendeFelder.map((feld) => <li key={feld}><strong>{feld}</strong> ({feldTyp(feld)}){feldHinweis(feld) && ` ${feldHinweis(feld)}`}</li>)}
          </ul>
        </div>
      )}
      {gesperrt && (
        <p className="meldung">
          {gesperrt.anzahl === 1 ? 'Ein altes Kürzel bleibt' : `${gesperrt.anzahl} alte Kürzel bleiben`} vorerst bestehen.{' '}
          {gesperrt.grund === 'feld'
            ? 'Grund: Das Feld KuerzelAlt fehlt. Ohne dieses Feld gingen schon verschickte Links verloren.'
            : 'Grund: Das hier ist nicht die veröffentlichte Fassung. Neue Kurzlinks entstehen erst dort. Bitte auch Links nur dort kopieren.'}
        </p>
      )}
      <VersandListe
        empfaenger={liste}
        basis={await basisAdresse()}
        sprachfeld={sprachfeldDa(tabelle)}
        geburtstagsfeld={geburtstagsfeldDa(tabelle)}
        heute={heuteInBerlin()}
        miniaturen={Object.fromEntries(liste.map((e) => [e.id, miniaturbild(e)]))}
      />
    </div>
  );
}
