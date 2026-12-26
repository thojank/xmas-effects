'use client';

import { useLayoutEffect, useRef } from 'react';
import { schriftZu, taugtFuerAnschreiben } from '@/lib/schriften';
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
/** „Kein Wort allein“ darf die Schrift um höchstens 10 % verkleinern, gemessen an der Größe ohne die Regel. */
const KLEINSTER_ANTEIL = 0.9;
/**
 * Umbrüche vom strengsten zum freien, je mit der Klasse am Absatz. Es gilt der erste, der nicht zu viel Größe kostet:
 * die Regel ganz, dann ohne die Absätze aus drei Wörtern („Liebe Familie Müller,“ passt in einer breiten Schrift nur
 * klein in eine Zeile), sonst der Umbruch ohne die Regel.
 */
const UMBRUECHE = ['', 'dreier-frei', 'ohne-regel'] as const;
/** Ein Wort hat mindestens einen Buchstaben oder eine Ziffer. Ein Gedankenstrich allein ist keins. */
const WORT = /[\p{L}\p{N}]/u;

/** Ein Stück des Texts. `fest` bleibt in einer Zeile, `dreier` ist dabei ein ganzer Absatz aus drei Wörtern. */
type Stueck = { text: string; fest?: true; dreier?: boolean };

/**
 * Teilt den Text so, dass in der ersten und in der letzten Zeile jedes Absatzes mindestens zwei Wörter stehen:
 * Die ersten beiden und die letzten beiden Wörter werden je ein Stück, das nicht umbricht. Absätze aus zwei oder
 * drei Wörtern sind damit ein einziges Stück, ein einzelnes Wort bleibt frei. Zeichen ohne Buchstaben und Ziffern
 * bleiben bei ihrem Nachbarn. Die Stücke ergeben aneinandergereiht genau den Text: Vorlesen und Kopieren ändern
 * sich nicht, deshalb auch kein geschütztes Leerzeichen.
 */
function gliedere(text: string): Stueck[] {
  const stuecke: Stueck[] = [];
  const frei = (teil: string) => {
    const zuletzt = stuecke.at(-1);
    if (zuletzt && !zuletzt.fest) zuletzt.text += teil;
    else if (teil) stuecke.push({ text: teil });
  };
  // Die Klammer behält den Zeilenwechsel als eigenes Stück.
  for (const absatz of text.split(/(\n)/)) {
    const teile = [...absatz.matchAll(/\S+/g)].map((treffer) => ({ von: treffer.index, bis: treffer.index + treffer[0].length, wort: WORT.test(treffer[0]) }));
    const worte = teile.filter(({ wort }) => wort);
    if (worte.length < 2) {
      frei(absatz);
      continue;
    }
    const [von, bis] = [teile[0].von, teile[teile.length - 1].bis];
    frei(absatz.slice(0, von));
    if (worte.length <= 3) stuecke.push({ text: absatz.slice(von, bis), fest: true, dreier: worte.length === 3 });
    else {
      const [vorn, hinten] = [worte[1].bis, worte[worte.length - 2].von];
      stuecke.push({ text: absatz.slice(von, vorn), fest: true });
      frei(absatz.slice(vorn, hinten));
      stuecke.push({ text: absatz.slice(hinten, bis), fest: true });
    }
    frei(absatz.slice(bis));
  }
  return stuecke;
}

/**
 * Name der Schrift in `kartenschriften.css`. Taugt die Schrift der Karte nicht für Fließtext (Versalien, Pixel),
 * steht der Grußtext in der Textschrift der Seite. Vorabladen und Messen richten sich danach.
 */
export const kartenschrift = (id: string) => (taugtFuerAnschreiben(id) ? `'Karte ${schriftZu(id).id}'` : `'Instrument Serif'`);

/** Lädt die Schrift der Karte vorab, damit das Anschreiben nicht erst in der Ersatzschrift erscheint. */
export function ladeKartenschrift(id: string, text: string): Promise<unknown> {
  return document.fonts.load(`400 ${PROBE}px ${kartenschrift(id)}`, text).catch(() => null);
}

function zeilenabstand(px: number): number {
  const anteil = Math.max(0, Math.min(1, (px - ZEILE.von) / (ZEILE.bis - ZEILE.von)));
  return ZEILE.klein + (ZEILE.gross - ZEILE.klein) * anteil;
}

/**
 * Der Grußtext in der Schrift der Karte, siehe `kartenschrift`. Er füllt seinen Platz so weit wie möglich: kurze Texte groß, lange klein.
 * Die Größe hat drei Grenzen: nie unter dem Kleintext, eine Zeile fasst mindestens 14 Zeichen, und das längste
 * Wort passt ungetrennt in eine Zeile. Was bei kleinster Schrift nicht passt, rollt.
 * Kein Wort steht allein in der ersten oder letzten Zeile eines Absatzes, siehe `gliedere`. Umbruch und Größe
 * entstehen in derselben Messung, damit der Text nicht erst in der einen und dann in der anderen Fassung steht.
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
      const weite = (probe: string, px = PROBE) => {
        mass.style.fontSize = `${px}px`;
        mass.textContent = probe;
        return mass.offsetWidth / px;
      };
      const worte = text.split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length).slice(0, 6);
      const laengstes = Math.max(0.01, ...worte.map((wort) => weite(wort)));
      const fliess = text.replace(/\s+/g, ' ').trim().slice(0, 120);
      const mittel = Math.max(0.01, weite(fliess) / Math.max(1, [...fliess].length));

      let groesste = Math.max(kleinste, Math.min(breite / (ZEICHEN_JE_ZEILE * mittel), (breite - 1) / laengstes));
      // Schriften mit optischer Größe laufen klein weiter als in der Probe, das längste Wort bräche sonst mitten durch.
      // Jede kleinere Größe läuft wieder etwas weiter, deshalb ein paar Schritte.
      for (let i = 0; i < 4; i++) groesste = Math.max(kleinste, Math.min(groesste, (breite - 1) / Math.max(0.01, ...worte.map((wort) => weite(wort, groesste)))));
      mass.remove();

      const setze = (px: number) => {
        p.style.setProperty('--brief', `${px}px`);
        p.style.setProperty('--brief-zeile', zeilenabstand(px).toFixed(3));
      };
      // Auch die Breite: Ein festes Wortpaar bricht nicht um, es liefe sonst über den Rand hinaus.
      const passt = (px: number) => {
        setze(px);
        return p.scrollHeight <= hoehe && p.scrollWidth <= p.clientWidth;
      };
      /** Die größte Schrift, bei der der Text mit dem gerade geltenden Umbruch in den Platz passt. */
      const suche = () => {
        if (passt(groesste)) return groesste;
        let [unten, oben] = [kleinste, groesste];
        for (let i = 0; i < SCHRITTE; i++) {
          const mitte = (unten + oben) / 2;
          if (passt(mitte)) unten = mitte;
          else oben = mitte;
        }
        // Auf halbe Pixel abgerundet, damit eine neue Messung bei gleicher Fläche dieselbe Größe ergibt.
        return Math.max(kleinste, Math.floor(unten * 2) / 2);
      };

      p.classList.remove('rollt');
      const paare = [...p.querySelectorAll<HTMLElement>('.paar')];
      paare.forEach((paar) => paar.classList.remove('frei'));
      // Ein Paar, das selbst in der kleinsten Schrift breiter ist als die Zeile, darf umbrechen wie früher.
      setze(kleinste);
      const zuBreit = paare.filter((paar) => paar.offsetWidth > breite);
      zuBreit.forEach((paar) => paar.classList.add('frei'));

      const waehle = (umbruch: (typeof UMBRUECHE)[number]) => UMBRUECHE.forEach((name) => name && p.classList.toggle(name, name === umbruch));
      waehle('ohne-regel');
      const ohneRegel = suche();
      let groesse = ohneRegel;
      for (const umbruch of UMBRUECHE) {
        waehle(umbruch);
        groesse = umbruch === 'ohne-regel' ? ohneRegel : suche();
        if (groesse >= KLEINSTER_ANTEIL * ohneRegel) break;
      }
      p.classList.toggle('rollt', !passt(groesse));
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
      <Absatz ref={absatz} className="anschreiben" style={{ fontFamily: `${familie}, 'Instrument Serif', Georgia, serif` }}>
        {gliedere(text).map(({ text: stueck, fest, dreier }, i) => (fest ? <span key={i} className={dreier ? 'paar dreier' : 'paar'}>{stueck}</span> : stueck))}
      </Absatz>
    </div>
  );
}
