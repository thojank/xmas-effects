import 'server-only';
import { karteAlsFelder, karteAusFeldern, type Rohzeile, type Versandkarte } from '@/lib/modell';
import { KUERZEL_MUSTER } from '@/lib/typen';
import { Ablagefehler, feldhinweis, feldnamen, meldeFehlendeFelder, zeilenablage, type Feldhinweis, type Tabellenzugriff, type Zeilenablage } from './tabelle';

/** Ohne Code ließe sich nach einem Fehler nicht zählen, welche Karten entstanden sind. */
export type NeueKarte = Partial<Omit<Versandkarte, 'id' | 'festUnlesbar'>> & { kuerzel: string; personId: number; aussendungId: number };

/**
 * Was von einem Stapel wirklich geschehen ist. Leerer `fehler` heißt: alles, auch wenn dafür nachgezählt werden musste.
 * `anzahl` ist `null`, wenn auch das Nachzählen scheiterte. Dann ist der Stand unbekannt.
 */
export type Stapelergebnis = { anzahl: number | null; fehler: string };

export type Kartenablage = Omit<Zeilenablage<Versandkarte>, 'alle' | 'legeAn' | 'loesche'> & {
  /** `mehrfach` sind die Nummern der Karten mit mehr als einer Person oder Aussendung. Bei ihnen gilt der erste Eintrag. */
  alle(): Promise<{ liste: Versandkarte[]; fehlendeFelder: Feldhinweis[]; mehrfach: number[] }>;
  /** Findet eine Karte über ihren Code (eine Anfrage) oder ihr altes Kürzel (zwei). */
  zuKuerzel(kuerzel: string): Promise<Versandkarte | null>;
  /** Ein Stapel, höchstens 200. `anzahl` zählt die Karten, die da sind. */
  legeAn(neue: readonly NeueKarte[]): Promise<Stapelergebnis>;
  /** Ein Stapel, höchstens 200. `anzahl` zählt die genannten Karten, die es nicht mehr gibt. */
  loesche(ids: readonly number[]): Promise<Stapelergebnis>;
};

type Bestand = Awaited<ReturnType<Tabellenzugriff['alle']>>;

const STAND_UNBEKANNT = 'Das Nachzählen ist auch gescheitert, der Stand ist unbekannt.';

const istMehrfach = ({ Person, Aussendung }: Rohzeile): boolean => [Person, Aussendung].some((wert) => Array.isArray(wert) && wert.length > 1);

function pruefeCodes(codes: readonly string[]): void {
  if (codes.includes('') || new Set(codes).size !== codes.length) throw new Error('Jede neue Karte braucht einen eigenen Code.');
}

export function kartenablage(zugriff: Tabellenzugriff): Kartenablage {
  const { eine, aendere, pruefeLoeschrecht } = zeilenablage<Versandkarte>('karten', zugriff, { ausFeldern: karteAusFeldern, alsFelder: karteAlsFelder });
  const alsKarte = (zeile: Rohzeile | undefined) => (zeile ? karteAusFeldern(zeile.id, zeile) : null);

  /**
   * Liest nach einem gescheiterten Stapel neu und zählt. Andere Fehler, etwa eine ungültige Nummer, gehen weiter: Dann
   * ging nichts hinaus.
   */
  async function zaehleNach(fehler: unknown, zaehle: (bestand: Bestand, fehler: Ablagefehler) => Stapelergebnis): Promise<Stapelergebnis> {
    if (!(fehler instanceof Ablagefehler)) throw fehler;
    const bestand = await zugriff.alle().catch(() => null);
    return bestand ? zaehle(bestand, fehler) : { anzahl: null, fehler: `${fehler.message} ${STAND_UNBEKANNT}` };
  }

  /** Solange das Feld in Baserow fehlt, scheitert diese Suche. Das darf keine Karte lahmlegen. */
  async function sucheAlt(kuerzel: string): Promise<Rohzeile[]> {
    try {
      return await zugriff.finde('KuerzelAlt', kuerzel);
    } catch (fehler) {
      if (!(fehler instanceof Ablagefehler) || fehler.code !== 'ERROR_FILTER_FIELD_NOT_FOUND') throw fehler;
      console.error('Suche nach altem Kürzel fehlgeschlagen', fehler.message);
      return [];
    }
  }

  return {
    eine,
    aendere,
    pruefeLoeschrecht,

    async alle() {
      const { zeilen, fehlendeFelder } = await zugriff.alle();
      return {
        liste: zeilen.map((zeile) => karteAusFeldern(zeile.id, zeile)),
        fehlendeFelder: fehlendeFelder.map((feld) => feldhinweis('karten', feld)),
        mehrfach: zeilen.filter(istMehrfach).map(({ id }) => id),
      };
    },

    async zuKuerzel(kuerzel) {
      if (!KUERZEL_MUSTER.test(kuerzel)) return null;
      const [treffer] = await zugriff.finde('Kuerzel', kuerzel);
      return alsKarte(treffer ?? (await sucheAlt(kuerzel))[0]);
    },

    async legeAn(neue) {
      const codes = neue.map(({ kuerzel }) => kuerzel);
      pruefeCodes(codes);
      // `Fest` geht immer mit, auch leer: Fehlt die Spalte, fällt es so beim Anlegen auf und nicht erst beim Einfrieren.
      const felder = neue.map((karte) => karteAlsFelder({ fest: null, ...karte }));
      try {
        return { anzahl: (await zugriff.legeAn(felder)).length, fehler: '' };
      } catch (fehler) {
        return zaehleNach(fehler, ({ zeilen, fehlendeFelder }, { message, ungewiss }) => {
          if (fehlendeFelder.includes('Kuerzel')) return { anzahl: null, fehler: `${message} ${STAND_UNBEKANNT}` };
          const vorhanden = new Set(zeilen.map((zeile) => String(zeile.Kuerzel ?? '').trim()));
          const anzahl = codes.filter((code) => vorhanden.has(code)).length;
          // Sind alle da, ging nur die Antwort verloren, und mit ihr die Prüfung, ob jedes Feld angekommen ist.
          const alleDa = ungewiss && anzahl === codes.length;
          return { anzahl, fehler: alleDa ? meldeFehlendeFelder('karten', feldnamen(felder).filter((feld) => fehlendeFelder.includes(feld))) : message };
        });
      }
    },

    async loesche(ids) {
      const nummern = [...new Set(ids)];
      try {
        await zugriff.loesche(nummern);
        return { anzahl: nummern.length, fehler: '' };
      } catch (fehler) {
        return zaehleNach(fehler, ({ zeilen }, { message }) => {
          const nochDa = new Set(zeilen.map(({ id }) => id));
          const anzahl = nummern.filter((id) => !nochDa.has(id)).length;
          return { anzahl, fehler: anzahl < nummern.length ? message : '' };
        });
      }
    },
  };
}
