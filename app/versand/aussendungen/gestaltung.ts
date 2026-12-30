// Was die Seiten der Aussendungen über eine Grundgestaltung wissen müssen, ohne sie zu bearbeiten.

import { anlassZu, fruehereVorgaben } from '@/lib/anlass';
import { eigeneTexte } from '@/lib/eigentexte';
import { fehltNoch, leseEinstellung, standardFuer } from '@/lib/karte';
import type { Aussendung, Versandkarte } from '@/lib/modell';

/** Namen der eigenen Texte in der Grundgestaltung, etwa „Anschreiben“. Sie stehen in der Textsprache. */
export function eigeneTexteVon({ textsprache, anschreiben, gruss, gestaltung }: Aussendung): string[] {
  return eigeneTexte({ name: '', typ: '', sprache: textsprache, anschreiben, gruss, geburtstag: '', einstellung: gestaltung }).map(({ name }) => name);
}

/** Ob einem Urlaub noch der Ort fehlt. Der Geburtstag gehört der Person und zählt hier nicht. */
export const ohneOrt = ({ gestaltung }: Aussendung): boolean => fehltNoch({ geburtstag: '', einstellung: gestaltung }) === 'der Ort';

/** Ob deshalb etwas liegen bleibt. Nach dem Umzug trägt jede Urlaubskarte ihren Ort selbst, dann ist nichts zu tun. */
export const brauchtOrt = (aussendung: Aussendung, karten: readonly Versandkarte[]): boolean =>
  ohneOrt(aussendung) && (!karten.length || karten.some(({ fest, abweichung }) => !fest && !abweichung.ort));

/**
 * Ob noch die Vorgaben des Anlasses gelten, die heutigen oder frühere: Eine unveränderte Aussendung aus der Zeit vor neuen
 * Plakaten hat niemand gestaltet. Alle Seiten gehen durch denselben Leser, damit nur Inhalte zählen.
 */
export function istUngestaltet({ anlass, anschreiben, gruss, gestaltung }: Aussendung): boolean {
  const inhalt = JSON.stringify(leseEinstellung({ ...gestaltung }));
  return !anschreiben && !gruss && [anlassZu(anlass), ...fruehereVorgaben(anlass)].some((vorgabe) => JSON.stringify(leseEinstellung(standardFuer(anlass, vorgabe))) === inhalt);
}
