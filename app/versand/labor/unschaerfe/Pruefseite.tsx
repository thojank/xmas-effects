'use client';

import Link from 'next/link';
import { STANDARD_SPRACHE } from '@/components/labor/texte';
import { PRUEFSZENEN } from '@/components/labor/unschaerfe/pruefszenen';
import type { Weg } from '@/components/labor/unschaerfe/vertrag';
import { WEGE } from '@/components/labor/unschaerfe/wege';
import Laborplatz from '../Laborplatz';
import Pult from '../Pult';
import { LABORPFAD, bogenlink, type Laborstand } from '../stand';
import { useLaborstand } from '../useLaborstand';
import Wegwahl from './Wegwahl';

const sprache = STANDARD_SPRACHE;
const ALLE_WEGE: readonly Weg[] = WEGE.map(({ weg }) => weg);
/** Welche Wege eine Szene zeigt. Schmelzen können nur zwei, die anderen liehen sich ohnehin den Weg „Stufen“. */
const WEGE_JE_SZENE: Readonly<Record<string, readonly Weg[]>> = { schmelze: ['stufen', 'webgl'] };

/**
 * Eine Szene auf einem Weg, in voller Kartengröße und mit ihrer Bildrate: Am iPhone zählen mindestens 50 Bilder je
 * Sekunde, ohne Flackern und ohne Rand. Es läuft immer nur dieser eine Weg. Liefen mehrere nebeneinander, bremsten
 * sie sich gegenseitig, und keine Messung gälte für ihren Weg. Die anderen Wege stehen als Standbild daneben.
 */
export default function Pruefseite({ anfang }: { anfang: Laborstand }) {
  const { stand, vorlage, ruhig, laedt, aendereBogen, aendereWerte, waehleWeg, waehleSzene } = useLaborstand(anfang, PRUEFSZENEN, sprache);
  const { bogen } = stand;
  const szene = PRUEFSZENEN.find(({ id }) => id === stand.szene) ?? PRUEFSZENEN[0];
  const wege = WEGE_JE_SZENE[szene.id] ?? ALLE_WEGE;
  // Ein Weg, den die Szene nicht zeigt, kann aus einer Adresse kommen (`weg=css` für alle).
  const weg = wege.includes(stand.wege[szene.id]) ? stand.wege[szene.id] : wege[0];
  const werte = stand.werte[szene.id];

  return (
    <div className="versand muster labor">
      <header className="labor-kopfzeile">
        <Link href={bogenlink(LABORPFAD, bogen)} prefetch={false}>← Typo-Labor</Link>
        <h1 className="labor-titel">Unschärfe prüfen <small>{szene.punkt}</small></h1>
        <div className="chips" role="group" aria-label="Szene">
          {PRUEFSZENEN.map((eintrag) => (
            <button key={eintrag.id} type="button" className="chip" aria-pressed={eintrag.id === szene.id} onClick={() => waehleSzene(eintrag.id)}>{eintrag.name}</button>
          ))}
        </div>
      </header>

      <Pult bogen={bogen} aendere={aendereBogen} />

      <Laborplatz
        experiment={szene}
        werte={werte}
        aendereWerte={(neu) => aendereWerte(szene, neu)}
        weg={weg}
        bogen={bogen}
        aendereBogen={aendereBogen}
        vorlage={vorlage}
        sprache={sprache}
        ruhig={ruhig}
        laedt={laedt}
      >
        <Wegwahl
          szene={szene}
          werte={werte}
          wege={wege}
          weg={weg}
          waehle={(neu) => waehleWeg(szene, neu)}
          vorlage={vorlage}
          farben={bogen.farben}
          sprache={sprache}
          format={bogen.format}
          t={bogen.t}
        />
      </Laborplatz>
    </div>
  );
}
