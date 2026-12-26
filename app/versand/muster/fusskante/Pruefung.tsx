'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ladeErsatzschrift } from '@/components/szenen';
import { ladeUmriss } from '@/components/umriss';
import { BAUSTEINE, STANDARD, fuerKarte, type KartenDaten } from '@/lib/karte';
import { schriftZu } from '@/lib/schriften';
import { SPRACHEN, sprachName } from '@/lib/sprache';
import type { Befund } from '../fusskante';
import Kartenbild, { type Vorlage } from '../Kartenbild';
import { FORMATE, STATIONEN, alsAdresse, formatName, gezeigterName, type Format, type Stand } from '../stand';

/** Die vier Größen der Abnahme, ohne die Vorgabe des Musterbogens. */
const GROESSEN = FORMATE.slice(1);

type Melde = (schluessel: string, befund: Befund) => void;

/**
 * Jede Station der Karte in den vier Größen der Abnahme. Unter jedem Bild steht, wie viele Pixel das Plakat über
 * eine ganze Runde unter die Fußkante gezeichnet hätte. Verlangt ist überall 0.
 */
export default function Pruefung({ stand }: { stand: Stand }) {
  const { schrift, sprache, farben } = stand;
  const name = gezeigterName(stand.name);
  const [vorlage, setVorlage] = useState<Vorlage | null>(null);
  const [befunde, setBefunde] = useState<Record<string, Befund>>({});
  const karte = useMemo(() => fuerKarte({
    name, typ: '', sprache, anschreiben: '', gruss: '', einstellung: { ...STANDARD, farben, schrift, szenen: BAUSTEINE.map(({ id }) => id) },
  }), [name, sprache, farben, schrift]);
  const absender = karte.absender.gross;

  useEffect(() => {
    let gilt = true;
    const lade = async () => {
      const umriss = await ladeUmriss(schrift, [name, absender]);
      if (!umriss) await ladeErsatzschrift(name + absender);
      if (gilt) setVorlage({ name, schrift, umriss });
    };
    void lade();
    return () => {
      gilt = false;
    };
  }, [name, schrift, absender]);

  const melde = useCallback<Melde>((schluessel, befund) => setBefunde((bisher) => ({ ...bisher, [schluessel]: befund })), []);
  const erwartet = GROESSEN.length * STATIONEN.length;
  const fertig = Object.keys(befunde).length;
  const schlecht = Object.values(befunde).filter(({ pixel }) => pixel > 0).length;

  return (
    <div className="versand muster muster-pruefung">
      <header>
        <Link href={`/versand/muster${alsAdresse(stand)}`} prefetch={false}>← Musterbogen</Link>
        <h1>Fußkante prüfen</h1>
        <p>
          {name} in {schriftZu(schrift).name}, Karte auf {sprachName(sprache)}. Jedes Plakat läuft einmal ganz durch, ohne dass an der Fußkante
          abgeschnitten wird. Gezählt sind die Pixel, die darunter gefallen wären.
        </p>
        {/* Der Gruß ist je Sprache verschieden lang, deshalb gilt ein Ergebnis nur für eine Sprache. */}
        <div className="chips" role="group" aria-label="Sprache der Karte">
          {SPRACHEN.map((wahl) => (
            <Link key={wahl.id} className="chip" aria-current={wahl.id === sprache ? 'page' : undefined} href={`/versand/muster/fusskante${alsAdresse({ ...stand, sprache: wahl.id })}`} prefetch={false}>
              {wahl.name}
            </Link>
          ))}
        </div>
        <p className="muster-ergebnis" role="status" aria-busy={fertig < erwartet} data-schlecht={schlecht} data-sprache={sprache}>
          {`${sprachName(sprache)}: `}
          {fertig < erwartet
            ? `Geprüft: ${fertig} von ${erwartet} …`
            : schlecht
              ? `${schlecht} von ${erwartet} Plakaten zeichnen unter die Fußkante.`
              : `Alle ${erwartet} Plakate bleiben über der Fußkante.`}
        </p>
      </header>
      {GROESSEN.map((format) => (
        <section key={format.name}>
          <h2>{format.name} Pixel</h2>
          <ul className="muster-bogen">
            {STATIONEN.map((station) => (
              <Pruefkachel key={station.id} {...station} karte={karte} vorlage={vorlage} format={format} befund={befunde[`${formatName(format)} ${station.id}`]} melde={melde} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Pruefkachel({ id, name, karte, vorlage, format, befund, melde }: {
  id: string; name: string; karte: KartenDaten; vorlage: Vorlage | null; format: Format; befund: Befund | undefined; melde: Melde;
}) {
  const schluessel = `${formatName(format)} ${id}`;
  const pruefe = useCallback((ergebnis: Befund) => melde(schluessel, ergebnis), [melde, schluessel]);
  return (
    <li data-station={id} data-pixel={befund?.pixel}>
      <Kartenbild karte={karte} station={id} vorlage={vorlage} t="ruhe" ruhig={false} aktiv format={format} pruefe={pruefe} />
      <span className="muster-name">{name}</span>
      <span className={`muster-befund${befund?.pixel ? ' schlecht' : ''}`}>
        {befund ? `${befund.pixel} Pixel${befund.pixel ? ` bei t = ${befund.t.toFixed(2).replace('.', ',')}` : ''}` : '…'}
      </span>
    </li>
  );
}
