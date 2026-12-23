'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { HINWEISE, STANDARD_WORTE, ableiten, spruchFuer, type Einstellung } from '@/lib/karte';
import {
  F, SANS, SERIF, baueFinale, baueFlocken, baueKugel, setzeLook, zeichneAuftakt, zeichneBaum, zeichneEcho, zeichneFinale,
  zeichneFlocken, zeichneKranz, zeichneKugel, zeichneWortkugel, type Finale, type Kugel, type Zeiger,
} from './szenen';

type Props = {
  name: string;
  gruss: string;
  absender: string;
  einstellung: Einstellung;
  /** Kürzel des Empfängers; nur wenn gesetzt, wird das Öffnen gezählt. */
  code?: string;
};

export default function Karte({ name, gruss, absender, code, einstellung }: Props) {
  const szenen = einstellung.szenen;
  const LETZTE = szenen.length;
  const look = ableiten(einstellung);
  const lookSchluessel = JSON.stringify([look, einstellung.worte, einstellung.insta, szenen]);
  const leinwand = useRef<HTMLCanvasElement>(null);
  const [szene, setSzene] = useState(-1);
  const szeneRef = useRef(-1);
  const startRef = useRef(0);
  const gezaehlt = useRef(false);

  const sprueche = szenen.map((id, i) => einstellung.sprueche[id] || spruchFuer(id, einstellung.saat + i));
  const hinweise = szenen.map((id) => HINWEISE[id] ?? '');

  const gehe = useCallback((ziel: number) => {
    szeneRef.current = ziel;
    startRef.current = performance.now();
    setSzene(ziel);
  }, []);

  const oeffnen = useCallback(() => {
    // iOS gibt Bewegungsdaten erst nach einer Freigabe aus einer Berührung heraus frei.
    const DME = (window as unknown as { DeviceMotionEvent?: { requestPermission?: () => Promise<string> } }).DeviceMotionEvent;
    if (DME?.requestPermission) DME.requestPermission().catch(() => {});
    if (code && !gezaehlt.current) {
      gezaehlt.current = true;
      fetch('/api/geoeffnet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
        keepalive: true,
      }).catch(() => {});
    }
    gehe(0);
  }, [code, gehe]);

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
    const flocken = baueFlocken(70);
    let kugel: Kugel | null = null;
    let finale: Finale | null = null;
    const jahr = new Date().getFullYear() + (new Date().getMonth() >= 6 ? 1 : 0);
    const worte = einstellung.worte.length ? einstellung.worte : STANDARD_WORTE;
    const innen = einstellung.insta ? `@${einstellung.insta}` : einstellung.worte.length ? einstellung.worte.join(' · ') : `${jahr} kann kommen`;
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

      ctx.fillStyle = F.grund;
      ctx.fillRect(0, 0, W, H);
      zeichneFlocken(ctx, W, H, zeit, ruhig ? 0 : dt * look.tempo, flocken);

      const nr = szeneRef.current;
      const baustein = nr < 0 ? 'auftakt' : nr >= szenen.length ? 'schluss' : szenen[nr];
      switch (baustein) {
        case 'auftakt':
          zeichneAuftakt(ctx, W, H, ruhig ? 0 : zeit * look.tempo, name);
          break;
        case 'kugel':
          if (!kugel) kugel = baueKugel(W, H, name);
          zeichneKugel(ctx, (jetzt - startRef.current) / 1000, dt, kugel, zeiger, stoss, ruhig);
          break;
        case 'baum':
          zeichneBaum(ctx, W, H, ruhig ? langsam : t, name, einstellung.worte);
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
      ? document.fonts.load(look.serif ? `400 40px ${SERIF}` : `800 40px ${SANS}`).catch(() => undefined)
      : Promise.resolve();
    Promise.race([schrift, new Promise((r) => setTimeout(r, 1500))]).then(() => {
      kugel = null;
      finale = null;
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
    '--grund': look.farben.grund, '--text': look.farben.text, '--akzent': look.farben.akzent, '--gold': look.farben.gold,
    background: look.farben.grund, color: look.farben.text,
  } as CSSProperties;

  return (
    <main className="karte" style={farben}>
      <canvas ref={leinwand} className="karte-leinwand" aria-hidden="true" />

      {szene === -1 && (
        <div className="karte-unten">
          <h1 className="nur-vorleser">Ein Weihnachtsgruß für {name}</h1>
          <button className="knopf knopf-gross" onClick={oeffnen}>Öffnen</button>
        </div>
      )}

      {szene >= 0 && szene < LETZTE && (
        <div className="karte-unten" key={szene}>
          <p className="spruch">{sprueche[szene]}</p>
          {hinweise[szene] && <p className="hinweis">{hinweise[szene]}</p>}
          <div className="leiste">
            <span className="punkte" aria-hidden="true">
              {[...szenen, 'schluss'].map((id, i) => (
                <i key={id} className={i === szene ? 'an' : ''} />
              ))}
            </span>
            <button className="knopf" onClick={() => gehe(szene + 1)}>Weiter</button>
          </div>
        </div>
      )}

      {szene >= LETZTE && (
        <div className="karte-unten karte-schluss">
          <h1 className="nur-vorleser">Frohe Weihnachten</h1>
          <p className="spruch">{gruss}</p>
          <p className="absender">{absender}</p>
          <div className="leiste">
            <span className="punkte" aria-hidden="true">
              {[...szenen, 'schluss'].map((id, i) => (
                <i key={id} className={i === LETZTE ? 'an' : ''} />
              ))}
            </span>
            <button className="knopf knopf-leise" onClick={() => gehe(0)}>Nochmal</button>
          </div>
        </div>
      )}
    </main>
  );
}
