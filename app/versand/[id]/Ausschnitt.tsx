'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { PointerEvent as ZeigerEreignis } from 'react';
import { FENSTER, baueFenster, ueberstand, type Foto } from '@/components/effekte/fenster';
import { nurZeichenbares } from '@/components/effekte/vertrag';
import { plakatFeld, richteLeinwand, texteZumLaden, type Plakattexte } from '@/components/szenen';
import { ladeUmriss, type Umriss } from '@/components/umriss';
import type { Kartenbild } from '@/lib/bild';
import type { Farben } from '@/lib/farben';

type Punkt = Kartenbild['punkt'];

/** Die Karte, wie sie in der Vorschau steht (`.geraet iframe`), mit der Höhe des Fußes bei einem einzeiligen Spruch. In px. */
const KARTE = { breite: 390, hoehe: 780, fuss: 87 } as const;
const FELD = plakatFeld(KARTE.breite, KARTE.hoehe, KARTE.fuss);
/** Zu sehen ist nur das Plakat, der Fuß bliebe hier leer. */
const HOEHE = FELD.y + FELD.h;
/** Ragt das Bild weniger px über, ist in dieser Richtung nichts zu verschieben. */
const SPIEL = 2;
/** So oft in ms erfährt die Vorschau beim Ziehen vom neuen Ausschnitt. */
const TAKT = 150;

const RUHIG = { t: FENSTER.standbild, dt: 0, ruhig: true, unruhe: 0, zeiger: { x: 0, y: 0, vx: 0, vy: 0, aktiv: false }, stoss: { x: 0, y: 0 } };

/** Drei Stellen sind auf jedem Bildschirm genauer als ein px. */
const anteil = (wert: number) => Math.round(1000 * Math.min(1, Math.max(0, wert))) / 1000;

function Regler({ name, wert, von, grund, aendere, fertig }: {
  name: string;
  wert: number;
  /** Von welcher Kante der Wert zählt. */
  von: 'links' | 'oben';
  /** Warum der Regler gesperrt ist. Leer heißt: Er ist es nicht. */
  grund: string;
  aendere: (wert: number) => void;
  fertig: () => void;
}) {
  const id = useId();
  const prozent = Math.round(100 * wert);
  const text = `${prozent} % von ${von}`;
  return (
    <div className="regler">
      <label htmlFor={id}>{name}</label>
      {!grund && <span aria-hidden="true">{text}</span>}
      <input
        id={id} type="range" min={0} max={100} value={prozent} aria-valuetext={text} disabled={grund !== ''} aria-describedby={grund ? `${id}-grund` : undefined}
        onChange={(ev) => aendere(Number(ev.target.value) / 100)} onPointerUp={fertig} onKeyUp={fertig} onBlur={fertig}
      />
      {grund && <small id={`${id}-grund`}>Gesperrt: {grund}</small>}
    </div>
  );
}

/**
 * Verschiebt das Bild hinter den Buchstaben, mit Finger, Maus oder zwei Reglern. Gezeigt wird der Ruhepunkt der Karte als
 * stehendes Bild. Neu gezeichnet wird nur, wenn sich etwas ändert, höchstens einmal je Bild des Bildschirms.
 */
export default function Ausschnitt({ foto, texte, schrift, farben, art, punkt, aendere }: {
  foto: Foto;
  /** Was die Plakate dieser Karte zeigen. */
  texte: Plakattexte;
  schrift: string;
  farben: Farben;
  art: Kartenbild['art'];
  punkt: Punkt;
  /** Kommt beim Ziehen gebremst und am Ende noch einmal. */
  aendere: (punkt: Punkt) => void;
}) {
  const leinwand = useRef<HTMLCanvasElement>(null);
  /** `undefined` heißt: noch nicht da, `null`: nicht zu laden. */
  const [umriss, setUmriss] = useState<Umriss | null>();
  /** Der Ausschnitt, solange ihn die Seite noch nicht kennt. */
  const [hier, setHier] = useState<Punkt | null>(null);
  const druck = useRef<{ id: number; x: number; y: number; punkt: Punkt } | null>(null);
  const offen = useRef<Punkt | null>(null);
  const takt = useRef<ReturnType<typeof setTimeout>>(undefined);
  const melde = useRef(aendere);
  useEffect(() => { melde.current = aendere; }, [aendere]);
  useEffect(() => () => clearTimeout(takt.current), []);

  const { x, y } = hier ?? punkt;
  const { grund, schrift: schriftfarbe } = farben;
  const ueber = ueberstand(foto, FELD);
  const [quer, hoch] = [ueber.x >= SPIEL, ueber.y >= SPIEL];

  // Als Zeichenkette, denn das Objekt ist bei jedem Zeichnen der Seite ein neues.
  const schluessel = JSON.stringify(texte);
  useEffect(() => {
    let gilt = true;
    void ladeUmriss(schrift, texteZumLaden(JSON.parse(schluessel) as Plakattexte)).then((neu) => {
      if (gilt) setUmriss(neu);
    });
    return () => {
      gilt = false;
    };
  }, [schrift, schluessel]);

  useEffect(() => {
    if (!umriss) return;
    const anfrage = requestAnimationFrame(() => {
      const cv = leinwand.current;
      const ctx = cv && richteLeinwand(cv, KARTE.breite, HOEHE, cv.clientWidth / KARTE.breite);
      if (!ctx) return;
      ctx.fillStyle = grund;
      ctx.fillRect(0, 0, KARTE.breite, HOEHE);
      const { auftakt, freitext: _, ...rest } = JSON.parse(schluessel) as Plakattexte;
      const name = nurZeichenbares(umriss, auftakt);
      if (!name) return;
      const plakat = baueFenster({ ...rest, name, umriss, feld: FELD, zeilen: [] }, { punkt: { x, y }, art });
      plakat.zeige(foto, true);
      plakat.zeichne(ctx, { ...RUHIG, farben: { grund, schrift: schriftfarbe, akzent: schriftfarbe } });
    });
    return () => cancelAnimationFrame(anfrage);
  }, [umriss, schluessel, foto, art, x, y, grund, schriftfarbe]);

  const liefere = () => {
    clearTimeout(takt.current);
    takt.current = undefined;
    if (!offen.current) return;
    melde.current(offen.current);
    offen.current = null;
    setHier(null);
  };

  const bewege = (neu: Punkt) => {
    offen.current = neu;
    setHier(neu);
    takt.current ??= setTimeout(liefere, TAKT);
  };

  const gedrueckt = (ev: ZeigerEreignis<HTMLCanvasElement>) => {
    if (!ev.isPrimary || ev.button !== 0) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    druck.current = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, punkt: { x, y } };
  };

  const gezogen = (ev: ZeigerEreignis<HTMLCanvasElement>) => {
    const d = druck.current;
    if (d?.id !== ev.pointerId) return;
    // Das Bild folgt dem Finger. Nach rechts gezogen, steht links weniger über.
    const px = KARTE.breite / ev.currentTarget.clientWidth;
    const neu = {
      x: quer ? anteil(d.punkt.x - ((ev.clientX - d.x) * px) / ueber.x) : d.punkt.x,
      y: hoch ? anteil(d.punkt.y - ((ev.clientY - d.y) * px) / ueber.y) : d.punkt.y,
    };
    if (neu.x !== x || neu.y !== y) bewege(neu);
  };

  const losgelassen = () => {
    druck.current = null;
    liefere();
  };

  // Der Finger wollte die Seite rollen. Was sich bis dahin verschoben hat, war nicht gemeint.
  const abgebrochen = () => {
    const d = druck.current;
    if (d && (d.punkt.x !== x || d.punkt.y !== y)) bewege(d.punkt);
    losgelassen();
  };

  return (
    <fieldset className="ausschnitt">
      <legend>Ausschnitt</legend>
      <p className="unter">
        {umriss === null ? 'Die Schrift lädt gerade nicht. Der Ausschnitt lässt sich trotzdem über die Regler stellen.'
          : quer || hoch ? 'Zieh das Bild, bis es stimmt, oder nimm die Regler. So steht es in Ruhe, dazwischen fährt es langsam umher.'
            : 'Hier ist das ganze Bild zu sehen.'}
      </p>
      <div className="ausschnitt-werkzeug">
        {umriss !== null && (
          // Die Zeichenfläche ist nur für Finger und Maus. Alles, was sie kann, können auch die Regler.
          <canvas
            ref={leinwand} width={KARTE.breite} height={HOEHE} aria-hidden="true" className={quer ? 'quer' : hoch ? 'hoch' : undefined}
            onPointerDown={gedrueckt} onPointerMove={gezogen} onPointerUp={losgelassen} onPointerCancel={abgebrochen}
          />
        )}
        <div className="ausschnitt-regler">
          <Regler name="Waagerecht" wert={x} von="links" grund={quer ? '' : 'In der Breite ist das ganze Bild zu sehen.'} aendere={(neu) => bewege({ x: neu, y })} fertig={liefere} />
          <Regler name="Senkrecht" wert={y} von="oben" grund={hoch ? '' : 'In der Höhe ist das ganze Bild zu sehen.'} aendere={(neu) => bewege({ x, y: neu })} fertig={liefere} />
        </div>
      </div>
    </fieldset>
  );
}
