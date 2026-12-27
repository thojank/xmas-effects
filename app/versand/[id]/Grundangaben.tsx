import Link from 'next/link';
import type { ReactNode } from 'react';
import { ANREDEN, anspracheVon, sprachName, type Sprache } from '@/lib/sprache';
import { wirkung } from '../aussendungen/angaben';
import type { Formular } from './formular';
import './bezug.css';

// Was die Grundgestaltung einer Aussendung anstelle des Empfängers zeigt: worauf sie wirkt und was in der Vorschau erfunden ist.

/** Was nur die Grundgestaltung hat. */
export type Grundbezug = {
  art: 'grund';
  /** Titel der Aussendung. */
  titel: string;
  /** Karten der Aussendung, die noch folgen, und solche, die fest sind. */
  offene: number;
  feste: number;
  /** Offene Karten, an denen selbst etwas geändert ist. */
  abweichende: number;
};

const WIRKUNG = 'bezug-wirkung';
const SPRACHE = 'bezug-textsprache';

/** Der Satz vor dem Speichern. */
function wirkungssatz({ offene, feste, abweichende }: Grundbezug): string {
  if (!offene && !feste) return 'Noch gibt es hier keine Karte. Jede neue beginnt mit dieser Grundgestaltung.';
  if (!abweichende) return wirkung(offene, feste);
  return `${wirkung(offene, feste)} ${abweichende === 1 ? '1 offene Karte hat eigene Abweichungen, die bleiben.' : `${abweichende} offene Karten haben eigene Abweichungen, die bleiben.`}`;
}

export function Grundkopf({ id, grund, sprache, ohneOrt, sprachwahl, speichern }: {
  id: number;
  grund: Grundbezug;
  sprache: Sprache;
  /** Gespeichert ist eine Urlaubsaussendung ohne Ort. */
  ohneOrt: boolean;
  /** Auswahl der Sprache und Taste zum Speichern, wie im Kopf einer Karte. */
  sprachwahl: (name: string, hinweis: string) => ReactNode;
  speichern: (hinweis: string) => ReactNode;
}) {
  return (
    <>
      <header className="oben">
        {/* Ohne Vorausladen, die Seite der Aussendung fragt Baserow. */}
        <Link href={`/versand/aussendungen/${id}`} prefetch={false}>← Aussendung</Link>
        <h1>Grundgestaltung „{grund.titel}“</h1>
        <span className="kopfsprache">
          {sprachwahl('Sprache der eigenen Texte', SPRACHE)}
          <small id={SPRACHE} className="bezug-sprache">Eigene Texte stehen nur auf Karten auf {sprachName(sprache)}, andere zeigen die Standardtexte.</small>
        </span>
        {ohneOrt && <small>Ohne Ort zeigen offene Karten „Es fehlt noch der Ort“. Er steht im Reiter „Auftakt“.</small>}
        <span className="bezug-speichern">{speichern(WIRKUNG)}</span>
      </header>
      <p className="bezug-wirkung" id={WIRKUNG}>{wirkungssatz(grund)}</p>
    </>
  );
}

/** Steht im Reiter „Auftakt“ anstelle von Name, Ansprache, Link und Telefon. */
export function Beispielangaben({ form: { name, typ } }: { form: Pick<Formular, 'name' | 'typ'> }) {
  return (
    <p className="unter bezug-zeile">
      Die Vorschau zeigt einen erfundenen Namen: <strong>{name}</strong>, angesprochen mit „{ANREDEN.de[anspracheVon(typ)]}“. Auf jeder Karte stehen Name, Ansprache und Link der Person.
    </p>
  );
}

/** Der Standardtext steht schon im Feld. Gespeichert wird er nicht, deshalb folgt er auf jeder Karte ihrer Person. */
export const anschreibensatz = (eigen: boolean): string => (eigen
  ? 'Dein Text steht auf jeder Karte gleich, auch wenn sie an eine Familie geht.'
  : 'Der Standardtext passt sich jeder Karte an, je nachdem, ob sie an eine Person oder eine Familie geht.');

/** Unter dem Ort, anstelle des Wohnorts. */
export function Wohnorthinweis() {
  return <p className="unter bezug-zeile">Der Ort darf noch fehlen. Die Entfernung zum Empfänger rechnet jede Karte selbst, aus dem Wohnort ihrer Person.</p>;
}

/** Anstelle von Geburtstag und Jahr. */
export function Beispieltag({ form: { geburtstag, einstellung: { fuerJahr } }, titel }: { form: Pick<Formular, 'geburtstag' | 'einstellung'>; titel: string }) {
  return (
    <p className="unter bezug-zeile">
      Der Geburtstag in der Vorschau ist erfunden: <strong>{geburtstag}</strong>. Gespeichert wird er nie, auf jeder Karte zählt der Tag der Person.
      {fuerJahr !== null && <> Karten für das Jahr <strong>{fuerJahr}</strong>, aus der Aussendung „{titel}“.</>}
    </p>
  );
}
