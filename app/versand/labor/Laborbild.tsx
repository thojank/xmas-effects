'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, RefObject } from 'react';
import { baueLaborplakat, type Laborplakat } from '@/components/labor/plakat';
import { laborTexte, type Sprache } from '@/components/labor/texte';
import { baueStufenwerk } from '@/components/labor/unschaerfe/stufen';
import type { Weg, Weichwerk } from '@/components/labor/unschaerfe/vertrag';
import { ladeWeg, wegName } from '@/components/labor/unschaerfe/wege';
import type { Experiment, Hilfen, Werte } from '@/components/labor/vertrag';
import { plakatFeld, richteLeinwand, spuleVor, zeichneBild, type Augenblick } from '@/components/szenen';
import { STANDARD_ABSENDER, absenderIn } from '@/lib/absender';
import type { Farben } from '@/lib/farben';
import { PRUEFBILDER, zaehleUnterFuss, type Befund } from '../muster/fusskante';
import type { Vorlage } from './useLaborstand';
import { meldeAn } from '../muster/schleife';
import type { Format, Zeitwahl } from '../muster/stand';

/** Was die Kachel vom Bild abrufen kann. */
export type Bildgriff = {
  /** Zählt über eine ganze Runde, was unter die Fußkante fiele. `null`, solange nichts gebaut ist. */
  zaehleFuss: () => Befund | null;
};

type Props = {
  experiment: Experiment;
  werte: Werte;
  /** Name und Umrisse, die zusammen geladen sind. `null`, solange noch nichts geladen ist. */
  vorlage: Vorlage | null;
  /** `akzent` darf leer sein, dann gilt die Schriftfarbe. */
  farben: Farben;
  sprache: Sprache;
  /** Weg der Unschärfe. Ohne Bedeutung für Experimente, die `hilfen.weich` nicht benutzen. */
  weg: Weg;
  t: Zeitwahl;
  /** Reduzierte Bewegung. */
  ruhig: boolean;
  /** Nur dann wird gebaut und gezeichnet. */
  aktiv: boolean;
  /** Logische Größe der Karte in px. */
  format: Format;
  /** Hierhin schreibt das Bild Bildrate und Rechenzeit, etwa einmal je Sekunde. Kein Zustand, damit nichts neu rendert. */
  anzeige?: RefObject<HTMLElement | null>;
  /** Die Zeile, die das Experiment über seinen Bau meldet. */
  meldeBefund?: (befund: string) => void;
  griff?: RefObject<Bildgriff | null>;
};

type Szene = {
  ctx: CanvasRenderingContext2D;
  baue: () => Laborplakat;
  plakat: Laborplakat;
  /** Eigene Zeit der Physik, wie im Musterbogen. */
  uhr: number;
  /** Bis hierher ist die Physik für ein festes Bild vorgerechnet, `null` nach laufender Bewegung. */
  fest: number | null;
  /** Der Weg fiel aus, zu sehen ist das Standbild des Ruhepunkts in 2D. */
  ersatz: boolean;
};

/** Ein Weg, der auf diesem Gerät nicht geht, und warum. */
type Ausfall = { weg: Weg; grund: string };

/** Über so viele Millisekunden wird die Bildrate gemittelt. */
const MESSFENSTER = 1000;
const RUHENDER_ZEIGER = { x: 0, y: 0, vx: 0, vy: 0, aktiv: false };
/** Der Fuß einer Karte mit fünf Stationen, nur als Maß. */
const WEGMARKEN = [0, 1, 2, 3, 4];

const alsZahl = (wert: number, stellen: number) => wert.toFixed(stellen).replace('.', ',');
const fehlertext = (fehler: unknown) => (fehler instanceof Error ? fehler.message : String(fehler));

/**
 * Ein Experiment in Kartengröße, verkleinert auf die Breite des Elternelements. Nur `span`, passt in Knöpfe und Links.
 * Mit festem `t` (auch `ruhe`) wird einmal gezeichnet und danach nur noch, wenn sich eine Eingabe ändert.
 */
export default function Laborbild({ experiment, werte, vorlage, farben, sprache, weg, t, ruhig, aktiv, format, anzeige, meldeBefund, griff }: Props) {
  const { b: BREITE, h: HOEHE } = format;
  const leinwand = useRef<HTMLCanvasElement>(null);
  const fuss = useRef<HTMLSpanElement>(null);
  const buehne = useRef<HTMLSpanElement>(null);
  const [ausfall, setAusfall] = useState<Ausfall | null>(null);
  const [masse, setMasse] = useState<{ breite: number; fuss: number } | null>(null);
  const [szene, setSzene] = useState<Szene | null>(null);
  const [panne, setPanne] = useState('');
  const texte = laborTexte(sprache);
  const bildfarben = useMemo(() => ({ ...farben, akzent: farben.akzent || farben.schrift }), [farben]);
  const aktuelleFarben = useRef(bildfarben);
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
    aktuelleFarben.current = bildfarben;
    maleFest.current?.();
  }, [bildfarben]);

  // Bauen: bei neuer Größe, neuem Namen, neuer Schrift, neuem Weg und nach jedem Regler. Nur, solange die Kachel zu sehen ist.
  // Der Bau ist das Teure hier (Unschärfestufen: bis rund 100 ms), und er endet mit `setSzene`, also mit einem neuen
  // Renderlauf. Jede Abhängigkeit muss deshalb über Renderläufe hinweg dasselbe Objekt bleiben, solange sich ihr Inhalt
  // nicht ändert. Sonst baut die Kachel in einer Endlosschleife neu, auch als Standbild.
  useEffect(() => {
    const cv = leinwand.current;
    if (!aktiv || !cv || !masse?.breite || !vorlage) return;
    const ctx = richteLeinwand(cv, BREITE, HOEHE, masse.breite / BREITE);
    if (!ctx) return;
    const feld = plakatFeld(BREITE, HOEHE, masse.fuss);
    const kante = feld.y + feld.h;
    const dichte = cv.width / BREITE;
    if (buehne.current) buehne.current.style.height = `${kante}px`;
    const gefallen = ausfall?.weg === weg ? ausfall : null;
    let gilt = true;
    let werk: Weichwerk | null = null;

    const richteEin = async () => {
      // Fällt WebGL aus, zeigt die Kachel das Standbild in 2D. Den Filter ersetzt nichts: Er ist nur der Vergleich.
      const [bau] = await Promise.all([
        ladeWeg(gefallen ? 'stufen' : weg).catch(() => null),
        // Ohne das Geladene zeigt das Experiment seine Fassung ohne, das ist kein Fehler der Kachel.
        experiment.lade?.(werte).catch(() => undefined),
      ]);
      if (!gilt) return;
      if (gefallen && weg !== 'webgl') {
        ctx.fillStyle = aktuelleFarben.current.grund;
        ctx.fillRect(0, 0, BREITE, HOEHE);
        return;
      }
      if (!bau || !bau.verfuegbar()) {
        setAusfall({ weg, grund: bau ? 'nicht verfügbar' : 'ließ sich nicht laden' });
        return;
      }
      try {
        werk = bau.baue({
          dichte, breite: BREITE, hoehe: kante, buehne: buehne.current,
          verloren: () => gilt && setAusfall({ weg, grund: 'Kontext verloren' }),
        });
      } catch {
        setAusfall({ weg, grund: 'nicht verfügbar' });
        return;
      }
      const hilfen: Hilfen = { gruss: texte.gruss, sprache, weich: werk };
      const fertig = werk;
      const baue = () => {
        fertig.leere();
        return baueLaborplakat(experiment, werte, hilfen, {
          feld, umriss: vorlage.umriss, name: vorlage.name, worte: texte.worte, absender: absenderIn(STANDARD_ABSENDER, sprache).gross, sprache,
          grusswort: texte.grusswort, ersatzworte: texte.worte,
        });
      };
      try {
        const plakat = baue();
        setSzene({ ctx, baue, plakat, uhr: 0, fest: null, ersatz: Boolean(gefallen) });
        setPanne('');
        meldeBefund?.(plakat.befund ?? '');
      } catch (fehler) {
        // Ein Fehler im Experiment soll die Seite nicht mitnehmen: Die anderen Kacheln laufen weiter.
        setPanne(fehlertext(fehler));
      }
    };
    void richteEin();
    return () => {
      gilt = false;
      setSzene(null);
      werk?.raeume();
    };
  }, [aktiv, masse, vorlage, experiment, werte, weg, ausfall, texte, sprache, meldeBefund, BREITE, HOEHE]);

  // Zählt mit einem eigenen Werk auf dem Weg `stufen`: Nur der zeichnet ganz in die Fläche, die gezählt wird.
  const zaehle = useMemo(() => () => {
    if (!masse || !vorlage) return null;
    const feld = plakatFeld(BREITE, HOEHE, masse.fuss);
    const werk = baueStufenwerk({ dichte: 1, breite: BREITE, hoehe: feld.y + feld.h, buehne: null });
    const baue = () => baueLaborplakat(experiment, werte, { gruss: texte.gruss, sprache, weich: werk }, {
      feld, umriss: vorlage.umriss, name: vorlage.name, worte: texte.worte, absender: absenderIn(STANDARD_ABSENDER, sprache).gross, sprache,
      grusswort: texte.grusswort, ersatzworte: texte.worte,
    });
    return zaehleUnterFuss(baue, BREITE, HOEHE, aktuelleFarben.current, PRUEFBILDER);
  }, [masse, vorlage, experiment, werte, texte, sprache, BREITE, HOEHE]);

  useEffect(() => {
    if (!griff) return;
    griff.current = { zaehleFuss: zaehle };
    return () => {
      griff.current = null;
    };
  }, [griff, zaehle]);

  // Zeichnen: ein festes Bild oder die gemeinsame Schleife aller Kacheln.
  useEffect(() => {
    const schreibe = (text: string) => {
      if (anzeige?.current) anzeige.current.textContent = text;
    };
    if (!szene) {
      // Der Fehler selbst steht über dem Bild. Wo dafür kein Platz ist (Standbilder der Prüfseite), sagt es die Anzeige.
      schreibe(!aktiv ? 'pausiert' : panne ? 'Fehler beim Zeichnen' : ausfall?.weg === weg && weg !== 'webgl' ? 'nicht verfügbar' : '…');
      return;
    }
    const s = szene;
    const augenblick = (zeit: number, dt: number): Augenblick => ({
      t: zeit, dt, ruhig: false, unruhe: 0, farben: aktuelleFarben.current, zeiger: RUHENDER_ZEIGER, stoss: { x: 0, y: 0 },
    });
    const male = (zeit: number, dt: number): number => {
      const vorher = performance.now();
      zeichneBild(s.ctx, { W: BREITE, H: HOEHE, plakat: s.plakat, schnee: null, schneeZeit: 0, a: augenblick(zeit, dt) });
      return performance.now() - vorher;
    };
    const fange = (fehler: unknown) => {
      setPanne(fehlertext(fehler));
      setSzene(null);
    };

    const zeitpunkt = s.ersatz || t === 'ruhe' || (t === null && ruhig) ? s.plakat.standbild : t;
    if (zeitpunkt !== null) {
      if (s.plakat.rechne && s.fest !== zeitpunkt) {
        // Nur ein frisches Plakat ergibt bei gleichem Zeitpunkt immer dasselbe Bild.
        s.plakat = s.baue();
        spuleVor(s.plakat, augenblick(0, 0), zeitpunkt);
        s.uhr = zeitpunkt;
        s.fest = zeitpunkt;
      }
      maleFest.current = () => {
        try {
          // Fiel der Weg aus, steht ein Bild auf einem anderen Weg da. Das sagt die Anzeige, damit es niemand für den Weg hält.
          schreibe(`${s.ersatz ? 'Ersatz in 2D' : 'Standbild'} · ${alsZahl(male(zeitpunkt, 0), 1)} ms`);
        } catch (fehler) {
          fange(fehler);
        }
      };
      maleFest.current();
      return () => {
        maleFest.current = null;
      };
    }

    s.fest = null;
    let bilder = 0;
    let rechenzeit = 0;
    let seit = performance.now();
    schreibe('misst …');
    const melde = meldeAn((gemeinsam, dt) => {
      s.uhr += dt;
      try {
        rechenzeit += male(s.plakat.rechne ? s.uhr : gemeinsam, dt);
      } catch (fehler) {
        fange(fehler);
        return;
      }
      bilder++;
      const jetzt = performance.now();
      if (jetzt - seit < MESSFENSTER) return;
      schreibe(`${Math.round((1000 * bilder) / (jetzt - seit))} Bilder/s · ${alsZahl(rechenzeit / bilder, 1)} ms`);
      bilder = 0;
      rechenzeit = 0;
      seit = jetzt;
    });
    return melde;
  }, [szene, aktiv, anzeige, ausfall, panne, weg, t, ruhig, BREITE, HOEHE]);

  return (
    <span
      className="muster-karte labor-karte"
      style={{ '--muster-grund': farben.grund, '--muster-schrift': farben.schrift, '--muster-b': BREITE, '--muster-h': HOEHE } as CSSProperties}
    >
      <canvas ref={leinwand} aria-hidden="true" />
      {/* Hier liegen die Ebenen der Wege `css` und `webgl`, in logischen Pixeln und bis zur Fußkante. */}
      <span className="labor-buehne" ref={buehne} aria-hidden="true" />
      {/* Nachgestellt, damit das Feld so hoch ist wie auf einer Karte. Hier ist nichts zu bedienen. */}
      <span className="muster-fuss" ref={fuss}>
        <span className="muster-klein">{texte.fuss}</span>
        <span className="muster-leiste" aria-hidden="true">
          <span className="muster-weg">{WEGMARKEN.map((nr) => <i key={nr} className={nr === 2 ? 'an' : undefined} />)}</span>
          <span className="muster-worte"><span>Weiter</span></span>
        </span>
      </span>
      {ausfall?.weg === weg && (
        <span className="labor-ausfall" role="status">
          {weg === 'webgl'
            ? `WebGL: ${ausfall.grund}. Zu sehen ist das Standbild des Ruhepunkts.`
            : `${wegName(weg)}: ${ausfall.grund} in diesem Browser.`}
        </span>
      )}
      {panne && <span className="labor-panne" role="alert">Das Experiment meldet einen Fehler: {panne}</span>}
    </span>
  );
}
