// Zeichenfunktionen der Karte. Jede Szene ist eine Funktion der Zeit t (Sekunden seit Szenenbeginn).

import type { Look } from '@/lib/karte';

// Farben und Schriftwahl der laufenden Karte. setzeLook stellt sie vor dem ersten Bild ein.
export const F = {
  grund: '#0b0f0d',
  text: '#f3efe6',
  akzent: '#e4572e',
  gold: '#d9b45a',
  leise: 'rgba(243,239,230,0.28)',
};
const S = { blinken: true, unruhe: 1 };

export function setzeLook(look: Look) {
  const { grund, schrift, akzent } = look.farben;
  // Gold gibt es nicht mehr. Bis die neuen Szenen da sind, steht dort der Akzent.
  Object.assign(F, { grund, text: schrift, akzent, gold: akzent });
  const n = Number.parseInt(schrift.slice(1), 16);
  F.leise = `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},0.28)`;
  // Nur „reizarm“ setzt die Unruhe auf null, dort soll weiterhin nichts blinken.
  S.blinken = look.unruhe > 0;
  S.unruhe = look.unruhe;
}

export const SANS = '"Bricolage Grotesque Variable", "Helvetica Neue", Arial, sans-serif';
export const SERIF = '"Instrument Serif", Georgia, serif';

/** Schrift für alles Große. */
const titel = (px: number, gewicht = 800) => `${gewicht} ${px}px ${SANS}`;

type Ctx = CanvasRenderingContext2D;

export type Zeiger = { x: number; y: number; vx: number; vy: number; aktiv: boolean };

function zufall(saat: number) {
  let a = saat >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Größte Schriftgröße, bei der der Text in maxBreite passt. */
function passe(ctx: Ctx, text: string, maxBreite: number, maxPx: number) {
  ctx.font = titel(100);
  const breite = ctx.measureText(text).width || 1;
  return Math.min(maxPx, (100 * maxBreite) / breite);
}

function stern(ctx: Ctx, x: number, y: number, r: number, drehung: number, zacken = 8) {
  ctx.beginPath();
  for (let i = 0; i < zacken * 2; i++) {
    const radius = i % 2 === 0 ? r : r * 0.42;
    const w = drehung + (i * Math.PI) / zacken;
    const px = x + Math.cos(w) * radius;
    const py = y + Math.sin(w) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

const weich = (x: number) => {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
};

/* ---------- Schnee im Hintergrund ---------- */

export type Flocke = { x: number; y: number; r: number; v: number; phase: number };

export function baueFlocken(anzahl: number): Flocke[] {
  const z = zufall(2412);
  return Array.from({ length: anzahl }, () => ({ x: z(), y: z(), r: 0.6 + z() * 1.6, v: 0.015 + z() * 0.04, phase: z() * 6.28 }));
}

export function zeichneFlocken(ctx: Ctx, W: number, H: number, zeit: number, dt: number, flocken: Flocke[]) {
  ctx.fillStyle = F.leise;
  for (const f of flocken) {
    f.y += f.v * dt;
    if (f.y > 1.02) f.y = -0.02;
    const x = (f.x + Math.sin(zeit * 0.4 + f.phase) * 0.012) * W;
    ctx.beginPath();
    ctx.arc(x, f.y * H, f.r, 0, 6.2832);
    ctx.fill();
  }
}

/* ---------- Auftakt ---------- */

export function zeichneAuftakt(ctx: Ctx, W: number, H: number, t: number, name: string) {
  const mitteY = H * 0.4;
  const groesse = passe(ctx, name, W * 0.84, Math.min(W * 0.26, H * 0.2));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = F.gold;
  ctx.font = `italic 400 ${Math.max(22, groesse * 0.34)}px ${SERIF}`;
  ctx.fillText('Für', W / 2, mitteY - groesse * 0.72);

  ctx.font = titel(groesse);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = F.text;
  let x = W / 2 - ctx.measureText(name).width / 2;
  for (let i = 0; i < name.length; i++) {
    const zeichen = name[i];
    const dy = Math.sin(t * 1.6 + i * 0.55) * groesse * 0.05;
    ctx.fillText(zeichen, x, mitteY + dy);
    x += ctx.measureText(zeichen).width;
  }
}

/* ---------- Szene 1: Schneekugel ---------- */

type Koerper = { x: number; y: number; vx: number; vy: number; w: number; r: number; z: string; farbe: string };
export type Kugel = { koerper: Koerper[]; cx: number; cy: number; R: number; boe: number };

export function baueKugel(W: number, H: number, name: string): Kugel {
  const z = zufall(7);
  const R = Math.min(W * 0.42, H * 0.3);
  const cx = W / 2;
  const cy = H * 0.38;
  // Buchstaben aller Sprachen behalten, sonst wird aus „René“ „REN“.
  const buchstaben = Array.from(name.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '') || 'FROH');
  const anzahl = Math.max(22, Math.min(38, buchstaben.length * Math.ceil(22 / buchstaben.length)));
  const r = R * Math.sqrt(0.36 / anzahl);
  const koerper: Koerper[] = [];
  for (let i = 0; i < anzahl; i++) {
    const winkel = z() * 6.2832;
    const abstand = Math.sqrt(z()) * (R - r * 1.5);
    koerper.push({
      x: cx + Math.cos(winkel) * abstand,
      y: cy + Math.sin(winkel) * abstand,
      vx: (z() - 0.5) * 80,
      vy: (z() - 0.5) * 80,
      w: z() * 6.28,
      r,
      z: buchstaben[i % buchstaben.length],
      farbe: i % 7 === 3 ? F.akzent : i % 5 === 1 ? F.gold : F.text,
    });
  }
  return { koerper, cx, cy, R, boe: 0 };
}

/** Rechnet die Buchstaben um `dt` weiter, ohne zu zeichnen. */
export function bewegeKugel(
  t: number, dt: number, k: Kugel, zeiger: Zeiger, stoss: { x: number; y: number }, ruhig: boolean,
) {
  const { koerper, cx, cy, R } = k;
  const schwere = R * 5.5;
  const neigung = Math.sin(t * 0.45) * 0.55;
  const gx = Math.sin(neigung) * schwere;
  const gy = Math.cos(neigung) * schwere;

  // Alle paar Sekunden ein Windstoß, damit die Kugel auch ohne Zutun lebt.
  if (!ruhig && S.unruhe > 0 && t - k.boe > 6.5 / S.unruhe) {
    k.boe = t;
    for (const b of koerper) {
      b.vx += (Math.random() - 0.5) * R * 5 * S.unruhe;
      b.vy -= Math.random() * R * 6 * S.unruhe;
    }
  }
  if (stoss.x || stoss.y) {
    for (const b of koerper) {
      b.vx += stoss.x * R * (0.6 + Math.random() * 0.8);
      b.vy += stoss.y * R * (0.6 + Math.random() * 0.8);
    }
    stoss.x = 0;
    stoss.y = 0;
  }

  const schritte = 2;
  const h = dt / schritte;
  for (let s = 0; s < schritte; s++) {
    for (const b of koerper) {
      b.vx += gx * h;
      b.vy += gy * h;
      if (zeiger.aktiv) {
        const dx = b.x - zeiger.x;
        const dy = b.y - zeiger.y;
        const d = Math.hypot(dx, dy) || 1;
        const reichweite = R * 0.34;
        if (d < reichweite) {
          const kraft = (1 - d / reichweite) * R * 40;
          b.vx += ((dx / d) * kraft + zeiger.vx * 6) * h;
          b.vy += ((dy / d) * kraft + zeiger.vy * 6) * h;
        }
      }
      b.vx *= 0.999;
      b.vy *= 0.999;
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.w += (b.vx / b.r) * h * 0.6;
    }
    for (let i = 0; i < koerper.length; i++) {
      const a = koerper[i];
      for (let j = i + 1; j < koerper.length; j++) {
        const b = koerper[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const nx = dx / d;
        const ny = dy / d;
        const ueber = (min - d) / 2;
        a.x -= nx * ueber;
        a.y -= ny * ueber;
        b.x += nx * ueber;
        b.y += ny * ueber;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const impuls = -rel * 0.65;
          a.vx -= nx * impuls;
          a.vy -= ny * impuls;
          b.vx += nx * impuls;
          b.vy += ny * impuls;
        }
      }
    }
    for (const b of koerper) {
      const dx = b.x - cx;
      const dy = b.y - cy;
      const d = Math.hypot(dx, dy) || 1;
      const grenze = R - b.r - 2;
      if (d > grenze) {
        const nx = dx / d;
        const ny = dy / d;
        b.x = cx + nx * grenze;
        b.y = cy + ny * grenze;
        const vn = b.vx * nx + b.vy * ny;
        if (vn > 0) {
          b.vx -= nx * vn * 1.35;
          b.vy -= ny * vn * 1.35;
        }
        b.vx *= 0.985;
        b.vy *= 0.985;
      }
    }
  }
}

export function zeichneKugel(ctx: Ctx, k: Kugel) {
  const { koerper, cx, cy, R } = k;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const groesse = koerper[0].r * 1.9;
  ctx.font = titel(groesse);
  for (const b of koerper) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.w);
    ctx.fillStyle = b.farbe;
    ctx.fillText(b.z, 0, groesse * 0.04);
    ctx.restore();
  }

  ctx.lineWidth = 2;
  ctx.strokeStyle = F.text;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, 6.2832);
  ctx.stroke();
  ctx.strokeStyle = F.leise;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.88, Math.PI * 1.12, Math.PI * 1.38);
  ctx.stroke();
  // Sockel
  ctx.fillStyle = F.text;
  const sb = R * 0.9;
  ctx.fillRect(cx - sb / 2, cy + R + 6, sb, 3);
  ctx.fillRect(cx - sb * 0.62, cy + R + 16, sb * 1.24, 3);
}

/* ---------- Szene 2: Baum aus Text ---------- */

export function zeichneBaum(ctx: Ctx, W: number, H: number, t: number, name: string, worte: string[]) {
  const reihen = 9;
  const oben = H * 0.15;
  const unten = H * 0.62;
  const hoehe = (unten - oben) / reihen;
  const halb = Math.min(W * 0.44, (unten - oben) * 0.52);
  const cx = W / 2;
  const satz = ['FROHE WEIHNACHTEN', name, ...worte].map((w) => w.toUpperCase()).join(' · ') + ' · ';
  const groesse = hoehe * 0.96;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = titel(groesse);
  const satzBreite = ctx.measureText(satz).width || 1;

  for (let i = 0; i < reihen; i++) {
    const auf = weich((t - i * 0.11) / 0.5);
    if (auf <= 0) continue;
    const w = halb * ((i + 1.2) / (reihen + 0.2)) * auf;
    const y = oben + i * hoehe;
    const richtung = i % 2 === 0 ? 1 : -1;
    const tempo = 26 + i * 5;
    let start = ((t * tempo * richtung + i * 97) % satzBreite) - satzBreite;
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - w, y, w * 2, hoehe);
    ctx.clip();
    ctx.fillStyle = i % 3 === 1 ? F.gold : F.text;
    for (let x = cx - w + start; x < cx + w; x += satzBreite) ctx.fillText(satz, x, y + hoehe * 0.54);
    ctx.restore();

    // Lichterkette an den Rändern
    for (const seite of [-1, 1]) {
      const an = S.blinken ? 0.35 + 0.65 * Math.max(0, Math.sin(t * 3 + i * 1.7 + seite)) : 0.85;
      ctx.globalAlpha = an * auf;
      ctx.fillStyle = (i + (seite > 0 ? 1 : 0)) % 2 === 0 ? F.akzent : F.gold;
      ctx.beginPath();
      ctx.arc(cx + seite * (w + hoehe * 0.32), y + hoehe * 0.5, hoehe * 0.15, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const sternAuf = weich((t - 1.0) / 0.5);
  if (sternAuf > 0) {
    ctx.fillStyle = F.gold;
    stern(ctx, cx, oben - hoehe * 0.75, hoehe * 0.6 * sternAuf * (1 + Math.sin(t * 2.4) * 0.07), t * 0.5);
  }
  const stamm = weich((t - 1.1) / 0.4);
  ctx.fillStyle = F.text;
  ctx.fillRect(cx - hoehe * 0.55, unten + hoehe * 0.12, hoehe * 1.1, hoehe * 0.85 * stamm);
}

/* ---------- Szene 3: Kranz ---------- */

function textImKreis(ctx: Ctx, cx: number, cy: number, r: number, satz: string, groesse: number, drehung: number, farbe: string) {
  ctx.font = titel(groesse, 700);
  ctx.fillStyle = farbe;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const breiten = Array.from(satz, (z) => ctx.measureText(z).width);
  const summe = breiten.reduce((a, b) => a + b, 0) || 1;
  const umfang = 6.2832 * r;
  const wiederholungen = Math.max(1, Math.round(umfang / summe));
  const faktor = umfang / (wiederholungen * summe);
  let weg = 0;
  for (let n = 0; n < wiederholungen; n++) {
    for (let i = 0; i < satz.length; i++) {
      const winkel = drehung + ((weg + breiten[i] / 2) * faktor) / r;
      ctx.save();
      ctx.translate(cx + Math.cos(winkel) * r, cy + Math.sin(winkel) * r);
      ctx.rotate(winkel + Math.PI / 2);
      ctx.fillText(satz[i], 0, 0);
      ctx.restore();
      weg += breiten[i];
    }
  }
}

export function zeichneKranz(ctx: Ctx, W: number, H: number, t: number, name: string, innen: string) {
  const cx = W / 2;
  const cy = H * 0.38;
  const R = Math.min(W * 0.4, H * 0.28);
  const auf = weich(t / 0.9);
  const gr = R * 0.15;
  ctx.globalAlpha = auf;
  textImKreis(ctx, cx, cy, R * (1.25 - 0.25 * auf), 'FROHE WEIHNACHTEN · ', gr, t * 0.22, F.text);
  textImKreis(ctx, cx, cy, R * 0.76 * auf, `${name.toUpperCase()} · `, gr * 0.92, -t * 0.3, F.gold);
  textImKreis(ctx, cx, cy, R * 0.53 * auf, `${innen.toUpperCase()} · `, gr * 0.8, t * 0.38, F.text);

  // Beeren
  for (let i = 0; i < 10; i++) {
    const winkel = (i / 10) * 6.2832 - t * 0.1;
    const puls = S.blinken ? 1 + Math.sin(t * 2.2 + i * 1.3) * 0.25 : 1;
    ctx.fillStyle = F.akzent;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(winkel) * R * 1.17, cy + Math.sin(winkel) * R * 1.17, R * 0.028 * puls, 0, 6.2832);
    ctx.fill();
  }
  ctx.fillStyle = F.gold;
  stern(ctx, cx, cy, R * 0.2 * (1 + Math.sin(t * 2) * 0.06), -t * 0.4);
  ctx.globalAlpha = 1;
}

/* ---------- Szene 4: Schnee wird Schrift ---------- */

type Punkt = { x: number; y: number; vx: number; vy: number; zx: number; zy: number; ab: number; gold: boolean };
export type Finale = { punkte: Punkt[]; kante: number };

export function baueFinale(W: number, H: number): Finale {
  const b = Math.floor(W);
  const h = Math.floor(H);
  const leinwand = document.createElement('canvas');
  leinwand.width = b;
  leinwand.height = h;
  const o = leinwand.getContext('2d', { willReadFrequently: true })!;
  const groesse = passe(o, 'Weihnachten', Math.min(b * 0.88, 760), h * 0.13);
  o.font = titel(groesse);
  o.textAlign = 'center';
  o.textBaseline = 'middle';
  o.fillStyle = '#fff';
  const cy = h * 0.32;
  o.fillText('Frohe', b / 2, cy - groesse * 0.5);
  o.fillText('Weihnachten', b / 2, cy + groesse * 0.5);
  const daten = o.getImageData(0, 0, b, h).data;

  let schritt = Math.max(3, Math.round(b / 140));
  let ziele: [number, number][] = [];
  for (;;) {
    ziele = [];
    for (let y = 0; y < h; y += schritt) {
      for (let x = 0; x < b; x += schritt) {
        if (daten[(y * b + x) * 4 + 3] > 120) ziele.push([x, y]);
      }
    }
    if (ziele.length <= 2600) break;
    schritt += 1;
  }
  const z = zufall(99);
  const punkte = ziele.map(([zx, zy]) => ({
    x: z() * b,
    y: -z() * h * 0.9,
    vx: 0,
    vy: 30 + z() * 60,
    zx,
    zy,
    ab: 0.3 + z() * 1.6,
    gold: z() < 0.12,
  }));
  return { punkte, kante: Math.max(1.8, schritt * 0.8) };
}

export function zeichneFinale(ctx: Ctx, t: number, dt: number, f: Finale, zeiger: Zeiger, ruhig: boolean) {
  const daempfung = Math.pow(0.0009, dt);
  for (const p of f.punkte) {
    if (ruhig) {
      p.x = p.zx;
      p.y = p.zy;
    } else if (t < p.ab) {
      p.y += p.vy * dt;
      p.x += Math.sin(t * 2 + p.zx) * 12 * dt;
    } else {
      const zielX = p.zx + Math.sin(t * 1.3 + p.zy * 0.05) * 0.6;
      p.vx += (zielX - p.x) * 34 * dt;
      p.vy += (p.zy - p.y) * 34 * dt;
      if (zeiger.aktiv) {
        const dx = p.x - zeiger.x;
        const dy = p.y - zeiger.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 6400 && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const kraft = (1 - d / 80) * 2600;
          p.vx += (dx / d) * kraft * dt;
          p.vy += (dy / d) * kraft * dt;
        }
      }
      p.vx *= daempfung;
      p.vy *= daempfung;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
  const k = f.kante;
  ctx.fillStyle = F.text;
  for (const p of f.punkte) if (!p.gold) ctx.fillRect(p.x - k / 2, p.y - k / 2, k, k);
  ctx.fillStyle = F.gold;
  for (const p of f.punkte) if (p.gold) ctx.fillRect(p.x - k / 2, p.y - k / 2, k, k);
}

/* ---------- Szene: Echo ---------- */

export function zeichneEcho(ctx: Ctx, W: number, H: number, t: number, name: string) {
  const reihen = 9;
  const oben = H * 0.11;
  const unten = H * 0.64;
  const abstand = (unten - oben) / (reihen - 1);
  const groesse = Math.min(passe(ctx, name, W * 0.66, abstand * 2.1), H * 0.16);
  ctx.font = titel(groesse);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const mitte = (reihen - 1) / 2;
  for (let i = 0; i < reihen; i++) {
    const auf = weich((t - Math.abs(i - mitte) * 0.12) / 0.5);
    if (auf <= 0) continue;
    const x = W / 2 + Math.sin(t * 1.3 - i * 0.5) * W * 0.11;
    const y = oben + i * abstand;
    if (i === Math.round(mitte)) continue;
    ctx.globalAlpha = auf * (0.28 + 0.6 * (1 - Math.abs(i - mitte) / mitte));
    ctx.strokeStyle = i % 2 === 0 ? F.text : F.gold;
    ctx.lineWidth = Math.max(1, groesse * 0.018);
    ctx.strokeText(name, x, y);
  }
  ctx.globalAlpha = weich(t / 0.4);
  ctx.fillStyle = F.text;
  const m = Math.round(mitte);
  ctx.fillText(name, W / 2 + Math.sin(t * 1.3 - m * 0.5) * W * 0.11, oben + m * abstand);
  ctx.globalAlpha = 1;
}

/* ---------- Szene: Wortkugel ---------- */

export function zeichneWortkugel(ctx: Ctx, W: number, H: number, t: number, name: string, worte: string[]) {
  const cx = W / 2;
  const cy = H * 0.37;
  const R = Math.min(W * 0.36, H * 0.26);
  const anzahl = 26;
  const auf = weich(t / 1.1);
  const dreh = t * 0.45;
  const neigung = 0.35 + Math.sin(t * 0.3) * 0.12;
  const punkte: { x: number; y: number; z: number; w: string; i: number }[] = [];
  for (let i = 0; i < anzahl; i++) {
    const hoehe = 1 - (2 * (i + 0.5)) / anzahl;
    const radius = Math.sqrt(1 - hoehe * hoehe);
    const winkel = i * 2.39996 + dreh;
    const x0 = Math.cos(winkel) * radius;
    const z0 = Math.sin(winkel) * radius;
    const y = hoehe * Math.cos(neigung) - z0 * Math.sin(neigung);
    const z = hoehe * Math.sin(neigung) + z0 * Math.cos(neigung);
    punkte.push({ x: x0, y, z, w: i % 7 === 3 ? name : worte[i % worte.length], i });
  }
  punkte.sort((a, b) => a.z - b.z);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of punkte) {
    const tiefe = (p.z + 1) / 2;
    ctx.globalAlpha = auf * (0.18 + 0.82 * tiefe);
    ctx.font = titel(R * (0.075 + 0.085 * tiefe), 700);
    ctx.fillStyle = p.w === name ? F.akzent : p.i % 4 === 1 ? F.gold : F.text;
    ctx.fillText(p.w, cx + p.x * R * (1.25 - 0.25 * auf), cy + p.y * R * (1.25 - 0.25 * auf));
  }
  ctx.globalAlpha = 1;
}
