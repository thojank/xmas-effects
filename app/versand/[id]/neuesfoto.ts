import { useEffect, useRef, useState } from 'react';
import type { Vorratsbild } from '@/lib/bildspeicher';
import { leseFotodaten, type Fotodaten } from '@/lib/fotodaten';
import { UNLESBAR, ladeHoch, nameAusDatei } from '@/lib/hochladen';
import type { Sprache } from '@/lib/sprache';
import { verkleinere } from '@/lib/verkleinern';
import { gradText, type Ortsformular } from '../Ortsfelder';

// Der Weg eines neuen Fotos: Ort lesen, verkleinern, in den Vorrat, auf die Karte. Er gehört zur ganzen Gestaltung und
// nicht zum Reiter „Auftakt“, sonst bräche er ab, sobald jemand während des Hochladens weiterblättert.

export type Fotolauf = {
  stand: 'ruht' | 'laeuft' | 'gescheitert';
  name: string;
  /** Was gerade geschieht oder woran es lag. */
  text: string;
  /** Verkleinert ist das Foto schon, nur das Hochladen ging schief. */
  nochmal?: boolean;
};

const RUHT: Fotolauf = { stand: 'ruht', name: '', text: '' };

type Ortsangaben = Partial<Omit<Ortsformular, 'ebene' | 'entfernung'>>;
const FELDER = ['name', 'region', 'land', 'breite', 'laenge', 'hoehe', 'datum'] as const satisfies readonly (keyof Ortsangaben)[];

const istText = (wert: unknown): wert is string => typeof wert === 'string';

/** Fragt die eigene Route nach dem Namen. Nur hier verlassen genaue Koordinaten den Browser. */
async function frageNamen({ breite, laenge }: Fotodaten, sprache: Sprache): Promise<Ortsangaben | null> {
  try {
    const antwort = await fetch('/versand/ort', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ breite, laenge, sprache }),
    });
    const d = antwort.ok ? (await antwort.json()) as Record<string, unknown> | null : null;
    return d && istText(d.name) && istText(d.region) && istText(d.land) ? { name: d.name, region: d.region, land: d.land } : null;
  } catch {
    return null;
  }
}

/** Ob ein Feld schon etwas anderes sagt als das Foto. */
const widerspricht = (ort: Ortsformular, neu: Ortsangaben) => FELDER.some((feld) => neu[feld] && ort[feld].trim() && ort[feld].trim() !== neu[feld]);

/** Nur, was im Formular noch leer ist. */
const fuerLuecken = (ort: Ortsformular, neu: Ortsangaben): Ortsangaben => Object.fromEntries(FELDER.filter((feld) => neu[feld] && !ort[feld].trim()).map((feld) => [feld, neu[feld]]));

type Aufgaben = {
  /** Die Karte hat einen Ort. Dann liest der Browser ihn aus dem Original. */
  mitOrt: boolean;
  /** Es gibt einen Speicher für Bilder. Ohne ihn bleibt es beim Lesen des Orts. */
  speicher: boolean;
  sprache: Sprache;
  ort: Ortsformular;
  aendereOrt: (teil: Partial<Ortsformular>) => void;
  /** Das Foto liegt im Vorrat, auch wenn es die Karte inzwischen nicht mehr will. */
  nimmAuf: (bild: Vorratsbild) => void;
  /** Das Foto soll auf die Karte, außer `gilt` sagt nach dem Lesen, dass inzwischen ein anderes gewählt ist. */
  aufDieKarte: (bild: Vorratsbild, jpeg: Blob, gilt: () => boolean) => Promise<void>;
};

export function useNeuesFoto(aufgaben: Aufgaben) {
  const [lauf, setLauf] = useState<Fotolauf>(RUHT);
  const [ortsmeldung, setOrtsmeldung] = useState('');
  /** Der Ort aus dem Foto, solange er auf eine Antwort wartet. */
  const [vorschlag, setVorschlag] = useState<Ortsangaben | null>(null);
  /** Zählt die Fotos. Was zu einem früheren noch ankommt, gilt nicht mehr. */
  const nr = useRef(0);
  const fertig = useRef<{ jpeg: Uint8Array<ArrayBuffer>; name: string } | null>(null);
  // Die Arbeit läuft über viele Zeichnungen hinweg und braucht den Stand von jetzt.
  const jetzt = useRef(aufgaben);
  useEffect(() => { jetzt.current = aufgaben; });

  const laeuft = lauf.stand === 'laeuft';
  useEffect(() => {
    if (!laeuft) return;
    const halt = (ev: BeforeUnloadEvent) => ev.preventDefault();
    addEventListener('beforeunload', halt);
    return () => removeEventListener('beforeunload', halt);
  }, [laeuft]);

  const beginne = () => {
    fertig.current = null;
    setLauf(RUHT);
    setOrtsmeldung('');
    setVorschlag(null);
    return ++nr.current;
  };

  const trageOrtEin = async (daten: Fotodaten | null, dieser: number) => {
    if (!daten) {
      setOrtsmeldung('In diesem Foto stehen keine Ortsdaten, bitte tippe den Ort.');
      return;
    }
    setOrtsmeldung('Der Ortsname zum Foto wird gesucht …');
    const name = await frageNamen(daten, jetzt.current.sprache);
    if (dieser !== nr.current) return;
    const neu: Ortsangaben = {
      ...name, breite: gradText(daten.breite), laenge: gradText(daten.laenge),
      hoehe: daten.hoehe === undefined ? '' : String(Math.round(daten.hoehe)), ...(daten.datum && { datum: daten.datum }),
    };
    const { ort, aendereOrt } = jetzt.current;
    if (widerspricht(ort, neu)) {
      setOrtsmeldung('');
      setVorschlag(neu);
      return;
    }
    const luecken = fuerLuecken(ort, neu);
    if (Object.keys(luecken).length) aendereOrt({ ...luecken, ...(luecken.breite && { entfernung: undefined }) });
    setOrtsmeldung(!name && !ort.name.trim() ? 'Koordinaten eingetragen. Ein Ortsname kam dazu nicht, bitte tippe ihn.'
      : Object.keys(luecken).length ? 'Ort aus dem Foto eingetragen. Bitte prüfen, alles lässt sich ändern.'
        : 'Der Ort im Foto passt zu deinen Angaben.');
  };

  const legeAb = async (jpeg: Uint8Array<ArrayBuffer>, name: string, dieser: number) => {
    setLauf({ stand: 'laeuft', name, text: 'Wird hochgeladen …' });
    const bild = await ladeHoch(jpeg, name);
    if (typeof bild !== 'string') jetzt.current.nimmAuf(bild);
    if (dieser !== nr.current) return;
    if (typeof bild === 'string') {
      fertig.current = { jpeg, name };
      setLauf({ stand: 'gescheitert', name, text: bild, nochmal: true });
      return;
    }
    await jetzt.current.aufDieKarte(bild, new Blob([jpeg], { type: 'image/jpeg' }), () => dieser === nr.current);
    if (dieser === nr.current) setLauf(RUHT);
  };

  const nimm = async (datei: File | undefined) => {
    if (!datei) return;
    const dieser = beginne();
    const { mitOrt, speicher } = jetzt.current;
    const name = nameAusDatei(datei);
    if (speicher) setLauf({ stand: 'laeuft', name, text: 'Wird verkleinert …' });
    if (mitOrt) {
      setOrtsmeldung('Der Ort wird aus dem Foto gelesen …');
      // Aus dem Original, denn die verkleinerte Fassung trägt keine Fotodaten mehr.
      const daten = await leseFotodaten(datei).catch(() => null);
      if (dieser !== nr.current) return;
      void trageOrtEin(daten, dieser);
    }
    if (!speicher) return;
    const jpeg = await verkleinere(datei);
    if (dieser !== nr.current) return;
    if (jpeg) await legeAb(jpeg, name, dieser);
    else setLauf({ stand: 'gescheitert', name, text: UNLESBAR });
  };

  return {
    lauf, ortsmeldung, vorschlag,
    nimm: (datei: File | undefined) => void nimm(datei),
    versucheErneut: () => {
      if (fertig.current && lauf.stand === 'gescheitert') void legeAb(fertig.current.jpeg, fertig.current.name, nr.current);
    },
    /** Bricht ab, was noch läuft. Ein schon verschicktes Foto kann trotzdem im Vorrat landen, auf die Karte kommt es nicht. */
    verwirf: () => { beginne(); },
    ausVorrat: () => {
      beginne();
      if (jetzt.current.mitOrt) setOrtsmeldung('Dieses Foto kommt aus deinen Bildern und hat keine Ortsdaten mehr. Den Ort tippst du selbst.');
    },
    /** Antwort auf den Vorschlag. Übernommen gilt das Foto ganz: Eine Höhe, die es nicht kennt, gehörte zum alten Ort. */
    entscheide: (uebernehmen: boolean) => {
      if (uebernehmen && vorschlag) jetzt.current.aendereOrt({ ...vorschlag, entfernung: undefined });
      setVorschlag(null);
      setOrtsmeldung(uebernehmen ? 'Ort aus dem Foto übernommen. Bitte prüfen, alles lässt sich ändern.' : 'Deine Angaben zum Ort bleiben.');
    },
  };
}

export type NeuesFoto = ReturnType<typeof useNeuesFoto>;
