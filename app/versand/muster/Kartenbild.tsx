'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ZeigerEreignis } from 'react';
import {
  bauePlakat, plakatFeld, richteLeinwand, spuleVor, zeichneBild, type Augenblick, type Plakat, type Zeiger,
} from '@/components/szenen';
import type { Umriss } from '@/components/umriss';
import type { KartenDaten } from '@/lib/karte';
import { saetze } from '@/lib/text';
import { WOERTERBUCH, fuelle } from '@/lib/woerterbuch';
import { meldeAn } from './schleife';
import type { Zeitwahl } from './stand';

import { PRUEFBILDER, zaehleUnterFuss, type Befund } from './fusskante';
import type { Format } from './stand';

/** Name und Umrisse, die zusammen geladen sind. `umriss: null` ergibt das Ersatzplakat. */
export type Vorlage = { name: string; schrift: string; umriss: Umriss | null };

type Props = {
  karte: KartenDaten;
  station: string;
  /** `null`, solange noch nichts geladen ist. */
  vorlage: Vorlage | null;
  t: Zeitwahl;
  /** Reduzierte Bewegung. */
  ruhig: boolean;
  /** Nur dann wird gebaut und gezeichnet. */
  aktiv: boolean;
  /** Das Plakat reagiert auf Finger und Maus. */
  beruehrbar?: boolean;
  /** Logische Größe der Karte in px. */
  format: Format;
  /** Zählt einmal je Bau über eine ganze Runde, was unter die Fußkante fiele, und meldet das Ergebnis. */
  pruefe?: (befund: Befund) => void;
};

type Szene = {
  ctx: CanvasRenderingContext2D;
  baue: () => Plakat | null;
  plakat: Plakat | null;
  /** Eigene Zeit der Physik. Sie zählt ab dem Bau und steht, solange die Kachel nicht zu sehen ist. */
  uhr: number;
  /** Bis hierher ist die Physik für ein festes Bild vorgerechnet, `null` nach laufender Bewegung. */
  fest: number | null;
};

/** Eine Station der Karte in Handygröße, verkleinert auf die Breite des Elternelements. Nur `span`, passt in Knöpfe. */
export default function Kartenbild({ karte, station, vorlage, t, ruhig, aktiv, beruehrbar = false, format, pruefe }: Props) {
  const { b: BREITE, h: HOEHE } = format;
  const { look, worte, sprache, grusswort, ersatzworte } = karte;
  const { farben, unruhe } = look;
  const absender = karte.absender.gross;
  const leinwand = useRef<HTMLCanvasElement>(null);
  const fuss = useRef<HTMLSpanElement>(null);
  const [masse, setMasse] = useState<{ breite: number; fuss: number } | null>(null);
  const szene = useRef<Szene | null>(null);
  const zeiger = useRef<Zeiger>({ x: 0, y: 0, vx: 0, vy: 0, aktiv: false });
  const aktuelleFarben = useRef(farben);
  /** Zeichnet das feste Bild noch einmal. In der Schleife `null`, dort folgt ohnehin das nächste Bild. */
  const maleFest = useRef<(() => void) | null>(null);

  useEffect(() => {
    const cv = leinwand.current;
    const unten = fuss.current;
    if (!cv || !unten) return;
    const miss = new ResizeObserver(() => {
      // Beide Werte gelten vor der Verkleinerung, der Fuß also in logischen Pixeln.
      const neu = { breite: cv.clientWidth, fuss: unten.offsetHeight };
      setMasse((alt) => (alt?.breite === neu.breite && alt.fuss === neu.fuss ? alt : neu));
    });
    miss.observe(cv);
    miss.observe(unten);
    return () => miss.disconnect();
  }, []);

  // Neue Farben brauchen kein neues Plakat.
  useEffect(() => {
    aktuelleFarben.current = farben;
    maleFest.current?.();
  }, [farben]);

  // Gebaut wird erst unten, wenn die Kachel zu sehen ist.
  useEffect(() => {
    szene.current = null;
  }, [masse, vorlage, station, worte, absender, sprache, grusswort, ersatzworte, BREITE, HOEHE]);

  useEffect(() => {
    if (!pruefe || !masse?.breite || !vorlage) return;
    const feld = plakatFeld(BREITE, HOEHE, masse.fuss);
    const baue = () => bauePlakat(station, { feld, umriss: vorlage.umriss, name: vorlage.name, worte, absender, sprache, grusswort, ersatzworte });
    // Nach dem ersten Bild der Kachel, damit die Seite beim Zählen nicht leer steht.
    const warte = setTimeout(() => pruefe(zaehleUnterFuss(baue, BREITE, HOEHE, aktuelleFarben.current, PRUEFBILDER)), 50);
    return () => clearTimeout(warte);
  }, [pruefe, masse, vorlage, station, worte, absender, sprache, grusswort, ersatzworte, BREITE, HOEHE]);

  useEffect(() => {
    const cv = leinwand.current;
    if (!aktiv || !cv || !masse?.breite || !vorlage) return;

    if (!szene.current) {
      const ctx = richteLeinwand(cv, BREITE, HOEHE, masse.breite / BREITE);
      if (!ctx) return;
      const feld = plakatFeld(BREITE, HOEHE, masse.fuss);
      const baue = () => bauePlakat(station, { feld, umriss: vorlage.umriss, name: vorlage.name, worte, absender, sprache, grusswort, ersatzworte });
      szene.current = { ctx, baue, plakat: baue(), uhr: 0, fest: null };
    }
    const s = szene.current;
    if (!s.plakat) return;

    const augenblick = (zeit: number, dt: number): Augenblick => ({
      t: zeit, dt, ruhig: false, unruhe, farben: aktuelleFarben.current, zeiger: zeiger.current, stoss: { x: 0, y: 0 },
    });
    const male = (zeit: number, dt: number) =>
      zeichneBild(s.ctx, { W: BREITE, H: HOEHE, plakat: s.plakat, schnee: null, schneeZeit: 0, a: augenblick(zeit, dt) });

    const zeitpunkt = t === 'ruhe' || (t === null && ruhig) ? s.plakat.standbild : t;
    if (zeitpunkt !== null) {
      zeiger.current.aktiv = false;
      if (s.plakat.rechne && s.fest !== zeitpunkt) {
        // Nur ein frisches Plakat ergibt bei gleichem Zeitpunkt immer dasselbe Bild.
        s.plakat = s.baue();
        if (s.plakat) spuleVor(s.plakat, augenblick(0, 0), zeitpunkt);
        s.uhr = zeitpunkt;
        s.fest = zeitpunkt;
      }
      maleFest.current = () => male(zeitpunkt, 0);
      maleFest.current();
      return () => {
        maleFest.current = null;
      };
    }

    s.fest = null;
    return meldeAn((gemeinsam, dt) => {
      s.uhr += dt;
      male(s.plakat?.rechne ? s.uhr : gemeinsam, dt);
      zeiger.current.vx *= 0.8;
      zeiger.current.vy *= 0.8;
    });
  }, [masse, vorlage, station, worte, absender, sprache, grusswort, ersatzworte, unruhe, t, ruhig, aktiv, BREITE, HOEHE]);

  const bewegt = (e: ZeigerEreignis<HTMLElement>) => {
    const { left, top, width } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) * BREITE) / width;
    const y = ((e.clientY - top) * BREITE) / width;
    const vorher = zeiger.current;
    // Ein neu aufgesetzter Finger hat noch keinen Weg hinter sich.
    zeiger.current = { x, y, vx: vorher.aktiv ? x - vorher.x : 0, vy: vorher.aktiv ? y - vorher.y : 0, aktiv: true };
  };
  const weg = () => {
    zeiger.current.aktiv = false;
  };

  return (
    <span
      className={`muster-karte${beruehrbar ? ' beruehrbar' : ''}`}
      style={{ '--muster-grund': farben.grund, '--muster-schrift': farben.schrift, '--muster-b': BREITE, '--muster-h': HOEHE } as CSSProperties}
      {...(beruehrbar && { onPointerDown: bewegt, onPointerMove: bewegt, onPointerUp: weg, onPointerCancel: weg, onPointerLeave: weg })}
    >
      <canvas ref={leinwand} aria-hidden="true" />
      <span className="muster-fuss" ref={fuss} lang={sprache}>
        <Kleintext karte={karte} station={station} />
        <Leiste karte={karte} station={station} />
      </span>
    </span>
  );
}

function Kleintext({ karte, station }: { karte: KartenDaten; station: string }) {
  if (station === 'auftakt') return <span className="muster-klein">{fuelle(WOERTERBUCH[karte.sprache].titel.fuer, { name: karte.name })}</span>;
  if (station === 'schluss') {
    return (
      <>
        {/* Auf der Karte hält diese Zeile den Platz für die Antwort auf „Danke“ frei. */}
        <span className="muster-klein muster-dank" />
        {karte.absender.klein && <span className="muster-klein">{karte.absender.klein}</span>}
      </>
    );
  }
  const szene = karte.szenen.find(({ effekt }) => effekt === station);
  return (
    <>
      {szene && saetze(szene.spruch).map((satz) => <span className="muster-klein" key={satz}>{satz}</span>)}
      {szene?.hinweis && <span className="muster-klein muster-hinweis">{szene.hinweis}</span>}
    </>
  );
}

/** Nachgestellt, damit der Fuß so hoch ist wie auf der Karte. Hier ist nichts zu bedienen. */
function Leiste({ karte, station }: { karte: KartenDaten; station: string }) {
  const alle = ['auftakt', 'anschreiben', ...karte.szenen.map(({ effekt }) => effekt), 'schluss'];
  const { knopf } = WOERTERBUCH[karte.sprache];
  return (
    <span className="muster-leiste" aria-hidden="true">
      <span className="muster-weg">
        {alle.map((id) => <i key={id} className={id === station ? 'an' : undefined} />)}
      </span>
      <span className="muster-worte">
        {station === 'schluss' ? <><span>{knopf.danke}</span><span>{knopf.nochmal}</span></> : <span>{knopf.weiter}</span>}
      </span>
    </span>
  );
}
