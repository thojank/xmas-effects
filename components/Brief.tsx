'use client';

import { useLayoutEffect, useRef } from 'react';
import { schriftZu } from '@/lib/schriften';
import './kartenschriften.css';

/** Kleinste Schrift in rem, zugleich die Größe des Kleintexts (19 px). Darunter rollt der Text. */
const KLEINSTE = 1.1875;
/** Zeilenabstand: 1,45 bei 19 px, 1,15 ab 44 px, dazwischen gleichmäßig. */
const ZEILE = { klein: 1.45, gross: 1.15, von: 19, bis: 44 };
/** So viele Zeichen soll eine Zeile mindestens fassen. Daraus ergibt sich die größte Schrift. */
const ZEICHEN_JE_ZEILE = 14;
/** Bei dieser Größe in px werden Wortbreiten gemessen. */
const PROBE = 100;
const SCHRITTE = 8;

/** Name der Schrift in `kartenschriften.css`. */
export const kartenschrift = (id: string) => `'Karte ${schriftZu(id).id}'`;

/** Lädt die Schrift der Karte vorab, damit das Anschreiben nicht erst in der Ersatzschrift erscheint. */
export function ladeKartenschrift(id: string, text: string): Promise<unknown> {
  return document.fonts.load(`400 ${PROBE}px ${kartenschrift(id)}`, text).catch(() => null);
}

function zeilenabstand(px: number): number {
  const anteil = Math.max(0, Math.min(1, (px - ZEILE.von) / (ZEILE.bis - ZEILE.von)));
  return ZEILE.klein + (ZEILE.gross - ZEILE.klein) * anteil;
}

/**
 * Der Grußtext in der Schrift der Karte. Er füllt seinen Platz so weit wie möglich: kurze Texte groß, lange klein.
 * Die Größe hat drei Grenzen: nie unter dem Kleintext, eine Zeile fasst mindestens 14 Zeichen, und das längste
 * Wort passt ungetrennt in eine Zeile. Was bei kleinster Schrift nicht passt, rollt.
 * `als` gibt es für den Musterbogen: Dort gelten für Absätze die Regeln der Versandseite.
 */
export default function Brief({ text, schrift, als: Absatz = 'p' }: { text: string; schrift: string; als?: 'p' | 'div' }) {
  const platz = useRef<HTMLDivElement>(null);
  const absatz = useRef<HTMLParagraphElement & HTMLDivElement>(null);
  const familie = kartenschrift(schrift);

  useLayoutEffect(() => {
    const rahmen = platz.current;
    const p = absatz.current;
    if (!rahmen || !p) return;
    let gilt = true;

    const passeAn = () => {
      // Nicht `getBoundingClientRect`: Der Musterbogen zeigt die Seite verkleinert, gemessen wird das Layout davor.
      const { clientWidth: breite, clientHeight: hoehe } = rahmen;
      if (!gilt || !breite || !hoehe) return;
      const kleinste = KLEINSTE * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);

      const mass = document.createElement('span');
      mass.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font-size:${PROBE}px;line-height:1`;
      p.append(mass);
      const weite = (probe: string) => {
        mass.textContent = probe;
        return mass.offsetWidth / PROBE;
      };
      const worte = text.split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length).slice(0, 6);
      const laengstes = Math.max(0.01, ...worte.map(weite));
      const fliess = text.replace(/\s+/g, ' ').trim().slice(0, 120);
      const mittel = Math.max(0.01, weite(fliess) / Math.max(1, [...fliess].length));
      mass.remove();

      const groesste = Math.max(kleinste, Math.min(breite / (ZEICHEN_JE_ZEILE * mittel), (breite - 1) / laengstes));
      p.classList.remove('rollt');
      const passt = (px: number) => {
        p.style.setProperty('--brief', `${px}px`);
        p.style.setProperty('--brief-zeile', zeilenabstand(px).toFixed(3));
        return p.scrollHeight <= hoehe;
      };
      if (passt(groesste)) return;
      let [unten, oben] = [kleinste, groesste];
      for (let i = 0; i < SCHRITTE; i++) {
        const mitte = (unten + oben) / 2;
        if (passt(mitte)) unten = mitte;
        else oben = mitte;
      }
      // Auf halbe Pixel abgerundet, damit eine neue Messung bei gleicher Fläche dieselbe Größe ergibt.
      if (!passt(Math.max(kleinste, Math.floor(unten * 2) / 2))) p.classList.add('rollt');
    };

    passeAn();
    const beobachter = new ResizeObserver(passeAn);
    beobachter.observe(rahmen);
    // Mit der Ersatzschrift gemessen stimmt die Größe nicht. Sobald die richtige da ist, noch einmal.
    void ladeKartenschrift(schrift, text).then(passeAn);
    return () => {
      gilt = false;
      beobachter.disconnect();
    };
  }, [text, schrift]);

  return (
    <div ref={platz} className="brief-platz">
      <Absatz ref={absatz} className="anschreiben" style={{ fontFamily: `${familie}, 'Instrument Serif', Georgia, serif` }}>{text}</Absatz>
    </div>
  );
}
