'use client';

import Link from 'next/link';
import { STANDARD_SPRACHE } from '@/components/labor/texte';
import { PRUEFSZENEN } from '@/components/labor/unschaerfe/pruefszenen';
import type { Weg } from '@/components/labor/unschaerfe/vertrag';
import { WEGE } from '@/components/labor/unschaerfe/wege';
import Laborgross from '../Laborgross';
import Laborkachel, { kachelId } from '../Laborkachel';
import Pult from '../Pult';
import Reglerpult from '../Reglerpult';
import type { Laborstand } from '../stand';
import { useLaborstand } from '../useLaborstand';
import Zeitleiste from '../Zeitleiste';

const sprache = STANDARD_SPRACHE;
/** Welche Wege eine Szene zeigt. Schmelzen können nur zwei, die anderen liehen sich ohnehin den Weg „Stufen“. */
const WEGE_JE_SZENE: Readonly<Record<string, readonly Weg[]>> = { schmelze: ['stufen', 'webgl'] };

/**
 * Dieselbe Szene auf allen Wegen nebeneinander, jede Kachel mit ihrer Bildrate. Ein Tipp zeigt einen Weg in voller
 * Kartengröße: Dort zählt die Bildrate, am iPhone mindestens 50 Bilder je Sekunde, ohne Flackern und ohne Rand.
 */
export default function Pruefseite({ anfang }: { anfang: Laborstand }) {
  const { stand, vorlage, ruhig, laedt, aendereBogen, aendereWerte, waehleWeg, zeigeGross } = useLaborstand(anfang, PRUEFSZENEN, sprache);
  const { bogen, gross } = stand;
  const offen = PRUEFSZENEN.find(({ id }) => id === gross);
  const bild = { vorlage, farben: bogen.farben, sprache, t: bogen.t, ruhig, format: bogen.format };
  const titel = (weg: Weg) => WEGE.find((eintrag) => eintrag.weg === weg)?.name ?? weg;

  return (
    <div className="versand muster labor">
      <header>
        <Link href="/versand/labor" prefetch={false}>← Typo-Labor</Link>
        <h1>Unschärfe prüfen</h1>
        <p>
          Dieselbe Szene auf vier Wegen. Jede Kachel zeigt ihre Bildrate und die Rechenzeit je Bild. Ein Tipp öffnet
          einen Weg in voller Kartengröße, dort zählt die Messung. three.js lädt erst, wenn die Kachel „WebGL“ zu sehen ist.
        </p>
      </header>

      <Pult bogen={bogen} aendere={aendereBogen} />

      <main aria-busy={laedt}>
        <Zeitleiste bogen={bogen} ruhig={ruhig} aendere={aendereBogen} />
        {PRUEFSZENEN.map((szene) => (
          <section className="labor-szene" key={szene.id}>
            <h2>{szene.name}</h2>
            <p className="labor-satz">{szene.satz}</p>
            <Reglerpult experiment={szene} werte={stand.werte[szene.id]} aendere={(werte) => aendereWerte(szene, werte)} weg={stand.wege[szene.id]} />
            <ul className="labor-bogen">
              {WEGE.filter(({ weg }) => (WEGE_JE_SZENE[szene.id] ?? WEGE.map((eintrag) => eintrag.weg)).includes(weg)).map(({ weg, text }) => (
                <Laborkachel
                  key={weg}
                  {...bild}
                  experiment={szene}
                  werte={stand.werte[szene.id]}
                  aendere={(werte) => aendereWerte(szene, werte)}
                  weg={weg}
                  titel={titel(weg)}
                  text={text}
                  ohneRegler
                  verdeckt={gross !== null}
                  oeffne={() => {
                    waehleWeg(szene, weg);
                    zeigeGross(szene.id);
                  }}
                />
              ))}
            </ul>
          </section>
        ))}
      </main>

      {offen && (
        <Laborgross
          key={`${offen.id}-${stand.wege[offen.id]}`}
          {...bild}
          experiment={offen}
          titel={`${offen.name}: ${titel(stand.wege[offen.id])}`}
          werte={stand.werte[offen.id]}
          aendere={(werte) => aendereWerte(offen, werte)}
          weg={stand.wege[offen.id]}
          waehleWeg={(weg) => waehleWeg(offen, weg)}
          geschlossen={() => {
            zeigeGross(null);
            document.getElementById(kachelId(offen.id, stand.wege[offen.id]))?.focus();
          }}
        />
      )}
    </div>
  );
}
