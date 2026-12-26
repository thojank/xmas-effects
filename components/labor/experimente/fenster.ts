// Fenster (Stufe 1 aus `docs/konzept-bilder.md`): Der Name steht quer und füllt das Format, seine Buchstaben sind das
// Fenster zu einem Foto. Gezeichnet wird mit demselben Kern wie auf der Karte, `components/effekte/fenster.ts`. Dort steht
// auch, wie er arbeitet. Hier liegt nur, was das Labor dazugibt: Regler, drei Testbilder mit eigenen Halten und die
// Aufteilung des Namens nach größter Fläche. Die Karte teilt ihn dagegen wie im Auftakt.
//
// Ohne Foto (nicht geladen) steht der Name voll in der Schriftfarbe.

import { BILDARTEN } from '@/lib/bild';
import { baueKern, wiederholt, zeitenFuer, type Ausschnitt } from '../../effekte/fenster';
import { namenszeilen } from '../../effekte/vertrag';
import { fotoZu, ladeFoto } from '../foto';
import { teilungen } from '../satz';
import { wahl, zahl, type Experiment } from '../vertrag';

const ORDNER = '/labor/fenster/';
const adresseZu = (foto: string) => `${ORDNER}${foto}.jpg`;

/** Dauer einer Fahrt bei Tempo 1. */
const FAHRT = 3;

/** Halte je Testbild. Der erste ist der Ruhepunkt und zeigt, worum es im Bild geht. */
const HALTE: Readonly<Record<string, readonly [Ausschnitt, Ausschnitt, Ausschnitt]>> = {
  landschaft: [{ u: 0.52, v: 0.5, nah: 1 }, { u: 0.08, v: 0.5, nah: 1.12 }, { u: 0.9, v: 0.35, nah: 1.3 }],
  bauwerk: [{ u: 0.42, v: 0.5, nah: 1 }, { u: 0.06, v: 0.55, nah: 1.15 }, { u: 0.75, v: 0.1, nah: 1.3 }],
  stillleben: [{ u: 0.45, v: 0.5, nah: 1 }, { u: 0.95, v: 0.45, nah: 1.15 }, { u: 0.1, v: 0.8, nah: 1.3 }],
};

/** Aufteilungen, unter denen der Kern die mit der größten Fläche wählt. Die Teilung in lauter einzelne Teile kommt zuerst. */
function aufteilungen(name: string): string[][] {
  const teile = namenszeilen(name);
  return teile.length === 1 ? wiederholt([name]) : teilungen(teile).reverse();
}

export const fenster: Experiment = {
  id: 'fenster',
  name: 'Fenster',
  punkt: 'Bildprobe',
  satz: 'Der Name steht quer und still, seine Buchstaben sind das Fenster zu einem Foto. Das Foto fährt langsam dahinter vorbei, immer in den Farben der Karte.',
  regler: [
    { id: 'staerke', name: 'Schriftstärke', min: 0, max: 1, schritt: 0.05, standard: 0.65 },
    { id: 'tempo', name: 'Tempo der Bewegung', min: 0.5, max: 2, schritt: 0.05, standard: 1 },
    { id: 'umfang', name: 'Tonumfang', min: 0.2, max: 1, schritt: 0.05, standard: 0.9 },
    { id: 'raster', name: 'Rastergröße', min: 3, max: 16, schritt: 0.5, standard: 5.5, einheit: 'px' },
  ],
  wahlen: [
    { id: 'art', name: 'Behandlung', standard: 'raster', werte: [{ wert: 'duoton', name: 'Duoton' }, { wert: 'raster', name: 'Raster' }, { wert: 'schwelle', name: 'Schwelle' }] },
    { id: 'foto', name: 'Foto', standard: 'landschaft', werte: [{ wert: 'landschaft', name: 'Landschaft' }, { wert: 'bauwerk', name: 'Bauwerk' }, { wert: 'stillleben', name: 'Stillleben' }] },
  ],
  lade: (werte) => ladeFoto(adresseZu(wahl(werte, 'foto'))),
  effekt: (werte) => {
    const motiv = wahl(werte, 'foto');
    const art = BILDARTEN.find(({ id }) => id === wahl(werte, 'art'))?.id ?? 'raster';
    const fahrt = FAHRT / zahl(werte, 'tempo');
    const halte = HALTE[motiv];
    return {
      ...zeitenFuer(halte.length, fahrt),
      baue: ({ feld, umriss, name }) => {
        const { bahnen, groesse, punkte, zeige, zeichne } = baueKern({ umriss, feld }, {
          art, fahrt, halte, staerke: zahl(werte, 'staerke'), umfang: zahl(werte, 'umfang'), abstand: zahl(werte, 'raster'), aufteilungen: aufteilungen(name),
        });
        const satz = `${bahnen} ${bahnen === 1 ? 'Bahn' : 'Bahnen'}, Schrift bis ${Math.round(groesse)} px`;
        const foto = fotoZu(adresseZu(motiv));
        if (!foto) return { befund: `${satz}. Das Foto ließ sich nicht laden, der Name steht ohne Bild.`, zeichne };
        zeige(foto, true);
        return { befund: art === 'raster' ? `${satz}, ${punkte} Rasterpunkte` : satz, zeichne };
      },
    };
  },
};
