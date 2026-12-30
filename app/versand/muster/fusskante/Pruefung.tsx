'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { fuerKarte, type KartenDaten } from '@/lib/karte';
import { schriftZu } from '@/lib/schriften';
import { SPRACHEN, sprachName } from '@/lib/sprache';
import { erlaubnis, istSchlecht, type Befund } from '../fusskante';
import Kartenbild from '../Kartenbild';
import { FORMATE, MUSTERBILDER, alsAdresse, formatName, gezeigterName, musterkarte, stationenFuer, type Format, type Stand } from '../stand';
import { useVorlage, type Vorlage } from '../useVorlage';

/** Die vier Größen der Abnahme, ohne die Vorgabe des Musterbogens. */
const GROESSEN = FORMATE.slice(1);

const schluesselZu = (format: Format, station: string) => `${formatName(format)} ${station}`;

type Melde = (schluessel: string, befund: Befund) => void;

/**
 * Jede Station der Karte in den vier Größen der Abnahme. Unter jedem Bild steht, wie viele Pixel das Plakat über
 * eine ganze Runde unter die Fußkante gezeichnet hätte. Verlangt ist überall 0, bei den Ausnahmen für die Bewegung nur im
 * Ruhefenster. Nur Ringe, Linien und das Wasser im Horizont dürfen immer bis dorthin reichen.
 */
export default function Pruefung({ stand }: { stand: Stand }) {
  const { schrift, sprache } = stand;
  const name = gezeigterName(stand.name);
  const [befunde, setBefunde] = useState<Record<string, Befund>>({});
  const muster = useMemo(() => musterkarte(stand), [stand]);
  const karte = useMemo(() => fuerKarte(muster), [muster]);
  const stationen = stationenFuer(muster);
  const { vorlage } = useVorlage(karte, MUSTERBILDER[stand.anlass]);

  const melde = useCallback<Melde>((schluessel, befund) => setBefunde((bisher) => ({ ...bisher, [schluessel]: befund })), []);
  const erwartet = GROESSEN.length * stationen.length;
  const fertig = Object.keys(befunde).length;
  const hat = (wann: ReturnType<typeof erlaubnis>) => stationen.some(({ id }) => erlaubnis(id) === wann);
  const [bewegung, immer] = [hat('bewegung'), hat('immer')];
  const schlecht = GROESSEN.flatMap((format) => stationen.map(({ id }) => ({ id, befund: befunde[schluesselZu(format, id)] })))
    .filter(({ id, befund }) => befund && istSchlecht(id, befund)).length;

  return (
    <div className="versand muster muster-pruefung">
      <header>
        <Link href={`/versand/muster${alsAdresse(stand)}`} prefetch={false}>← Musterbogen</Link>
        <h1>Fußkante prüfen</h1>
        <p>
          {name} in {schriftZu(schrift).name}, Karte auf {sprachName(sprache)}. Jedes Plakat läuft einmal ganz durch, ohne dass an der Fußkante
          abgeschnitten wird. Gezählt sind die Pixel, die darunter gefallen wären.
          {bewegung && ' „Erlaubt“ steht bei Plakaten, die in der Bewegung angeschnitten sein dürfen. Im Ruhefenster gilt auch für sie 0.'}
          {immer && ' Ringe, Linien und Wasser dürfen immer an der Fußkante enden. Ob die Zahl oder der Ort darüber bleibt, bitte am Bild ansehen.'}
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
              ? `${schlecht} von ${erwartet} Plakaten zeichnen unerlaubt unter die Fußkante.`
              : `Alle ${erwartet} Plakate bleiben über der Fußkante${bewegung ? ' oder dürfen in der Bewegung darunter' : immer ? ' oder dürfen darunter' : ''}.`}
        </p>
      </header>
      {GROESSEN.map((format) => (
        <section key={format.name}>
          <h2>{format.name} Pixel</h2>
          <ul className="muster-bogen">
            {stationen.map((station) => (
              <Pruefkachel key={station.id} {...station} karte={karte} vorlage={vorlage} format={format} befund={befunde[schluesselZu(format, station.id)]} melde={melde} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

const mitZeit = ({ pixel, t }: Pick<Befund, 'pixel' | 't'>) => `${pixel} Pixel${pixel ? ` bei t = ${t.toFixed(2).replace('.', ',')}` : ''}`;

function befundtext(station: string, befund: Befund): string {
  const darf = erlaubnis(station);
  if (darf === 'nie') return mitZeit(befund);
  if (darf === 'immer') return `erlaubt: ${mitZeit(befund)}, Ringe, Linien oder Wasser`;
  return `erlaubt: ${befund.pixel} Pixel in der Bewegung, im Ruhefenster ${mitZeit(befund.ruhe)}`;
}

function Pruefkachel({ id, name, karte, vorlage, format, befund, melde }: {
  id: string; name: string; karte: KartenDaten; vorlage: Vorlage | null; format: Format; befund: Befund | undefined; melde: Melde;
}) {
  const schluessel = schluesselZu(format, id);
  const pruefe = useCallback((ergebnis: Befund) => melde(schluessel, ergebnis), [melde, schluessel]);
  const schlecht = befund !== undefined && istSchlecht(id, befund);
  return (
    <li data-station={id} data-pixel={befund?.pixel} data-ruhe={befund?.ruhe.pixel}>
      <Kartenbild karte={karte} station={id} vorlage={vorlage} t="ruhe" ruhig={false} aktiv format={format} pruefe={pruefe} />
      <span className="muster-name">{name}</span>
      <span className={`muster-befund${schlecht ? ' schlecht' : ''}`}>{befund ? befundtext(id, befund) : '…'}</span>
    </li>
  );
}
