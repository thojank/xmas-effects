'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent, PointerEvent as ZeigerEreignis } from 'react';
import { STANDARD_WORTE, type KartenDaten } from '@/lib/karte';
import {
  F, SANS, baueFinale, baueFlocken, baueKugel, bewegeKugel, setzeLook, zeichneAuftakt, zeichneBaum, zeichneEcho,
  zeichneFinale, zeichneFlocken, zeichneKranz, zeichneKugel, zeichneWortkugel, type Finale, type Kugel, type Zeiger,
} from './szenen-alt';

type Props = {
  karte: KartenDaten;
  /** Kürzel des Empfängers; nur wenn gesetzt, zählen Öffnen und „Danke“. */
  code?: string;
  /** Vorschau der Versandseite: zeigt „Danke“, sendet aber nichts. */
  vorschau?: boolean;
  /** Startstation, nur mit `vorschau`. */
  ab?: string;
};

/** Als Wisch zählt nur eine kurze, klar waagerechte Bewegung. Langsames Rühren gehört den Effekten. */
const WISCH = { weg: 48, verhaeltnis: 2, dauer: 600 } as const;
/** Bis zu dieser Strecke in Pixeln gilt ein Klick auf die Fläche als Tipp. */
const TIPP_WEG = 10;
/** So lange nach einem Wisch, in Millisekunden, gehört ein Klick noch zu derselben Berührung. */
const KLICK_NACH_WISCH = 400;

/** Meldet still an den Server. Ein Fehler darf die Karte nie stören, der Server protokolliert selbst. */
function melde(pfad: '/api/geoeffnet' | '/api/danke', code: string) {
  fetch(pfad, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
    keepalive: true,
  }).catch(() => {
    // Ohne Netz geht nur die Zählung verloren.
  });
}

/** Lange Texte und solche mit vielen Absätzen brauchen kleinere Schrift, damit nichts abgeschnitten wird. */
function laengenKlasse(text: string) {
  const gewicht = text.length + 35 * (text.split('\n').length - 1);
  return gewicht > 420 ? 'sehr-lang' : gewicht > 160 ? 'lang' : '';
}

export default function Karte({ karte, code, vorschau = false, ab }: Props) {
  const { anschreiben, gruss, szenen, look } = karte;
  const absender = [karte.absender.gross, karte.absender.klein].filter(Boolean).join(': ');
  // Vom Mac kopierte Namen tragen Akzente oft als eigenes Zeichen, das die Effekte einzeln zeichnen würden.
  const name = karte.name.normalize('NFC');
  const stationen = ['auftakt', 'anschreiben', ...szenen.map((s) => s.effekt), 'schluss'];
  const stationenSchluessel = stationen.join();
  const lookSchluessel = JSON.stringify([look, karte.worte, szenen]);
  const leinwand = useRef<HTMLCanvasElement>(null);
  // Unbekannte Namen ergeben den Auftakt.
  const [nr, setNr] = useState(() => (vorschau && ab ? Math.max(0, stationen.indexOf(ab)) : 0));
  const [gedankt, setGedankt] = useState(false);
  const nrRef = useRef(nr);
  const startRef = useRef(0);
  const gezaehlt = useRef(false);
  const bereitGemeldet = useRef(false);
  const bewegungsdaten = useRef<'offen' | 'gefragt' | 'erledigt'>('offen');
  const druck = useRef<{ id: number; x: number; y: number; zeit: number } | null>(null);
  const letzterWisch = useRef(-Infinity);

  const springe = useCallback((ziel: number) => {
    // Die Versandseite nennt nach dem Laden die Station, die schon läuft. Sie soll nicht neu beginnen.
    if (ziel === nrRef.current) return;
    nrRef.current = ziel;
    startRef.current = performance.now();
    setNr(ziel);
  }, []);

  /** Wechsel durch Wisch, Knopf oder Taste. An beiden Enden passiert nichts. */
  const gehe = useCallback((ziel: number) => {
    const namen = stationenSchluessel.split(',');
    if (ziel < 0 || ziel >= namen.length) return;
    if (code && nrRef.current === 0 && !gezaehlt.current) {
      gezaehlt.current = true;
      melde('/api/geoeffnet', code);
    }
    springe(ziel);
    if (vorschau && window.parent !== window) {
      window.parent.postMessage({ quelle: 'karte', art: 'station', ab: namen[ziel] }, window.location.origin);
    }
  }, [code, vorschau, stationenSchluessel, springe]);

  /**
   * iOS gibt Bewegungsdaten erst nach einer Freigabe aus einer Nutzeraktion heraus frei. Eine Berührung gilt
   * erst beim Loslassen als solche. Lehnt Safari ohne Rückfrage ab, folgt beim nächsten Tipp ein neuer Versuch.
   */
  const frageBewegungsdaten = () => {
    const DME = (window as unknown as { DeviceMotionEvent?: { requestPermission?: () => Promise<string> } }).DeviceMotionEvent;
    if (!DME?.requestPermission || bewegungsdaten.current !== 'offen') return;
    bewegungsdaten.current = 'gefragt';
    DME.requestPermission().then(
      () => { bewegungsdaten.current = 'erledigt'; },
      () => { bewegungsdaten.current = 'offen'; },
    );
  };

  const gedrueckt = (e: ZeigerEreignis) => {
    if (!e.isPrimary) return;
    letzterWisch.current = -Infinity;
    druck.current = e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY, zeit: e.timeStamp } : null;
  };

  const losgelassen = (e: ZeigerEreignis) => {
    frageBewegungsdaten();
    const d = druck.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    const waagerecht = Math.abs(dx) >= WISCH.weg && Math.abs(dx) >= WISCH.verhaeltnis * Math.abs(dy);
    if (!waagerecht || e.timeStamp - d.zeit > WISCH.dauer) return;
    letzterWisch.current = e.timeStamp;
    gehe(nrRef.current + (dx < 0 ? 1 : -1));
  };

  const abgebrochen = (e: ZeigerEreignis) => {
    if (e.pointerId === druck.current?.id) druck.current = null;
  };

  // Mit der Maus folgt auf einen Wisch noch ein Klick. Er darf weder den Knopf darunter noch die Fläche auslösen.
  const klickPruefen = (e: MouseEvent) => {
    if (e.timeStamp - letzterWisch.current < KLICK_NACH_WISCH) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    frageBewegungsdaten();
  };

  // Nur am Auftakt führt ein Tipp auf die Fläche weiter. Knöpfe lösen selbst aus.
  const flaecheGetippt = (e: MouseEvent) => {
    if (nrRef.current !== 0 || (e.target as Element).closest('button')) return;
    const d = druck.current;
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) <= TIPP_WEG) gehe(1);
  };

  const danke = () => {
    if (gedankt) return;
    setGedankt(true);
    if (code) melde('/api/danke', code);
  };

  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      // Mit Zusatztaste gehören die Pfeile dem Browser, etwa Alt und Pfeil links für den Verlauf.
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === 'ArrowRight') gehe(nrRef.current + 1);
      if (e.key === 'ArrowLeft') gehe(nrRef.current - 1);
    };
    window.addEventListener('keydown', taste);
    return () => window.removeEventListener('keydown', taste);
  }, [gehe]);

  // Kopplung mit den Reitern der Versandseite, die diese Karte als iframe zeigt.
  useEffect(() => {
    if (!vorschau || window.parent === window) return;
    const nachricht = (e: MessageEvent<unknown>) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      const d = e.data as { quelle?: unknown; ab?: unknown } | null;
      if (d?.quelle !== 'gestalten' || typeof d.ab !== 'string') return;
      springe(Math.max(0, stationenSchluessel.split(',').indexOf(d.ab)));
    };
    window.addEventListener('message', nachricht);
    if (!bereitGemeldet.current) {
      bereitGemeldet.current = true;
      window.parent.postMessage({ quelle: 'karte', art: 'bereit' }, window.location.origin);
    }
    return () => window.removeEventListener('message', nachricht);
  }, [vorschau, stationenSchluessel, springe]);

  useEffect(() => {
    const cv = leinwand.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let bild = 0;
    let zuletzt = performance.now();
    let laeuft = true;
    const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const zeiger: Zeiger = { x: 0, y: 0, vx: 0, vy: 0, aktiv: false };
    const stoss = { x: 0, y: 0 };
    let geruehrt = 0;
    const flocken = baueFlocken(70);
    let kugel: Kugel | null = null;
    let finale: Finale | null = null;
    let beginn = startRef.current;
    const jahr = new Date().getFullYear() + (new Date().getMonth() >= 6 ? 1 : 0);
    const worte = karte.worte.length ? karte.worte : STANDARD_WORTE;
    const innen = karte.worte.length ? karte.worte.join(' · ') : `${jahr} kann kommen`;
    setzeLook(look);
    startRef.current = zuletzt;

    const groesse = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      kugel = null;
      finale = null;
    };

    const rahmen = (jetzt: number) => {
      if (!laeuft) return;
      const dt = Math.min((jetzt - zuletzt) / 1000, 0.05);
      zuletzt = jetzt;
      const zeit = jetzt / 1000;
      const t = ruhig ? 30 : ((jetzt - startRef.current) / 1000) * look.tempo;
      const langsam = 30 + zeit * 0.12;

      // Jeder Stationswechsel setzt startRef. Kugel und Schlussbild rechnen ab dann neu, sonst blieben nach
      // dem Zurückwischen die Windstöße aus. Ebenso darf Schütteln von vorher nicht nachwirken.
      if (beginn !== startRef.current) {
        beginn = startRef.current;
        kugel = null;
        finale = null;
        stoss.x = 0;
        stoss.y = 0;
      }

      ctx.fillStyle = F.grund;
      ctx.fillRect(0, 0, W, H);
      if (look.schnee) zeichneFlocken(ctx, W, H, zeit, ruhig ? 0 : dt * look.tempo, flocken);

      switch (stationen[nrRef.current]) {
        case 'auftakt':
          zeichneAuftakt(ctx, W, H, ruhig ? 0 : zeit * look.tempo, name);
          break;
        case 'anschreiben':
          // Nur Grund und, wenn gewählt, Flocken: Das Anschreiben soll in Ruhe lesbar sein.
          break;
        case 'kugel':
          if (!kugel) {
            kugel = baueKugel(W, H, name);
            // Bei reduzierter Bewegung liegen die Buchstaben schon, statt erst herabzustürzen.
            if (ruhig) for (let i = 0; i < 400; i++) bewegeKugel(0, 1 / 60, kugel, zeiger, stoss, ruhig);
          }
          if (!ruhig) bewegeKugel((jetzt - startRef.current) / 1000, dt, kugel, zeiger, stoss, ruhig);
          // Bei reduzierter Bewegung rührt sich nur etwas, wenn jemand rührt, und kommt danach wieder zur Ruhe.
          else if (geruehrt > startRef.current && jetzt - geruehrt < 4000) bewegeKugel(0, dt, kugel, zeiger, stoss, ruhig);
          zeichneKugel(ctx, kugel);
          break;
        case 'baum':
          zeichneBaum(ctx, W, H, ruhig ? langsam : t, name, karte.worte);
          break;
        case 'kranz':
          zeichneKranz(ctx, W, H, ruhig ? langsam : t, name, innen);
          break;
        case 'echo':
          zeichneEcho(ctx, W, H, ruhig ? langsam : t, name);
          break;
        case 'worte':
          zeichneWortkugel(ctx, W, H, ruhig ? langsam : t, name, worte);
          break;
        default:
          if (!finale) finale = baueFinale(W, H);
          zeichneFinale(ctx, t, dt, finale, zeiger, ruhig);
      }
      zeiger.vx *= 0.8;
      zeiger.vy *= 0.8;
      bild = requestAnimationFrame(rahmen);
    };

    const bewegt = (e: PointerEvent) => {
      zeiger.vx = e.clientX - zeiger.x;
      zeiger.vy = e.clientY - zeiger.y;
      zeiger.x = e.clientX;
      zeiger.y = e.clientY;
      zeiger.aktiv = true;
      geruehrt = performance.now();
    };
    const weg = () => {
      zeiger.aktiv = false;
    };

    // Schütteln: Sprünge in der Beschleunigung werden zu Stößen. Das Vorzeichen ist je nach
    // Betriebssystem verschieden, für den Effekt aber unerheblich.
    let ax = 0;
    let ay = 0;
    let erste = true;
    const geschuettelt = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null || ruhig) return;
      if (!erste) {
        const dx = a.x - ax;
        const dy = a.y - ay;
        if (Math.hypot(dx, dy) > 2.2) {
          stoss.x += Math.max(-6, Math.min(6, dx)) * 0.9;
          stoss.y += Math.max(-6, Math.min(6, -dy)) * 0.9;
        }
      }
      erste = false;
      ax = a.x;
      ay = a.y;
    };

    const sichtbar = () => {
      if (document.hidden) {
        laeuft = false;
        cancelAnimationFrame(bild);
      } else if (!laeuft) {
        laeuft = true;
        zuletzt = performance.now();
        bild = requestAnimationFrame(rahmen);
      }
    };

    groesse();
    window.addEventListener('resize', groesse);
    window.addEventListener('pointermove', bewegt);
    window.addEventListener('pointerdown', bewegt);
    window.addEventListener('pointerup', weg);
    window.addEventListener('pointercancel', weg);
    window.addEventListener('devicemotion', geschuettelt);
    document.addEventListener('visibilitychange', sichtbar);

    // Erst zeichnen, wenn die Schrift da ist, sonst misst die Leinwand mit der Ersatzschrift.
    const schrift = document.fonts?.load
      ? document.fonts.load(`800 40px ${SANS}`).catch(() => undefined)
      : Promise.resolve();
    Promise.race([schrift, new Promise((r) => setTimeout(r, 1500))]).then(() => {
      kugel = null;
      finale = null;
      // Wer den Tab vor dem Laden der Schrift gewechselt hat, hätte sonst zwei Schleifen.
      cancelAnimationFrame(bild);
      bild = requestAnimationFrame(rahmen);
    });

    return () => {
      laeuft = false;
      cancelAnimationFrame(bild);
      window.removeEventListener('resize', groesse);
      window.removeEventListener('pointermove', bewegt);
      window.removeEventListener('pointerdown', bewegt);
      window.removeEventListener('pointerup', weg);
      window.removeEventListener('pointercancel', weg);
      window.removeEventListener('devicemotion', geschuettelt);
      document.removeEventListener('visibilitychange', sichtbar);
    };
    // lookSchluessel fasst alle Einstellungen zusammen, die das Bild verändern.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, lookSchluessel]);

  const farben = {
    '--grund': look.farben.grund, '--text': look.farben.schrift, '--akzent': look.farben.akzent, '--gold': look.farben.akzent,
    background: look.farben.grund, color: look.farben.schrift,
  } as CSSProperties;

  const station = stationen[nr];
  const amSchluss = station === 'schluss';
  const szene = szenen.find((s) => s.effekt === station);

  return (
    <main
      className="karte"
      style={farben}
      onPointerDown={gedrueckt}
      onPointerUp={losgelassen}
      onPointerCancel={abgebrochen}
      onClickCapture={klickPruefen}
      onClick={flaecheGetippt}
    >
      <canvas ref={leinwand} className="karte-leinwand" aria-hidden="true" />

      <div className={`karte-unten${station === 'anschreiben' ? ' karte-brief' : ''}`}>
        <div className="karte-ansage" role="status">
          <div className="karte-text" key={station}>
            <p className="nur-vorleser">Seite {nr + 1} von {stationen.length}</p>
            {station === 'auftakt' && <h1 className="nur-vorleser">Ein Weihnachtsgruß für {name}</h1>}
            {station === 'anschreiben' && (
              <>
                <p className={`anschreiben ${laengenKlasse(anschreiben)}`}>{anschreiben}</p>
                <p className="absender">{absender}</p>
              </>
            )}
            {szene && <p className="spruch">{szene.spruch}</p>}
            {szene?.hinweis && <p className="hinweis">{szene.hinweis}</p>}
            {amSchluss && (
              <>
                <h1 className="nur-vorleser">Frohe Weihnachten</h1>
                {gruss && <p className={`spruch gruss ${laengenKlasse(gruss)}`}>{gruss}</p>}
                <p className="absender">{absender}</p>
              </>
            )}
          </div>
        </div>
        {amSchluss && (code || vorschau) && (
          <p className="hinweis dank" role="status">{gedankt && 'Danke zurück! Wir freuen uns.'}</p>
        )}
        <div className="leiste">
          <span className="punkte" aria-hidden="true">
            {stationen.map((id) => <i key={id} className={id === station ? 'an' : ''} />)}
          </span>
          <span className="knoepfe">
            {amSchluss && (code || vorschau) && (
              <button className="knopf" aria-disabled={gedankt} onClick={danke}>Danke</button>
            )}
            {/* Ein einziger Knopf für alle Stationen, damit er beim Wechsel den Tastaturfokus behält. Rechts
                außen steht am Schluss „Nochmal“, damit ein doppelter Tipp auf „Weiter“ kein „Danke“ auslöst. */}
            <button className={`knopf${amSchluss ? ' knopf-leise' : ''}`} onClick={() => gehe(amSchluss ? 0 : nr + 1)}>
              {amSchluss ? 'Nochmal' : 'Weiter'}
            </button>
          </span>
        </div>
      </div>
    </main>
  );
}
