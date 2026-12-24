// Eine Schleife für alle Kacheln. Sie läuft nur, solange etwas angemeldet und der Tab sichtbar ist.

/** `t` ist die gemeinsame Uhr in Sekunden, `dt` ihr Zuwachs seit dem letzten Bild. */
type Takt = (t: number, dt: number) => void;

const HOECHSTENS = 0.05;
const angemeldet = new Set<Takt>();
let bild = 0;
let zuletzt = 0;
let uhr = 0;

function rahmen(jetzt: number) {
  bild = requestAnimationFrame(rahmen);
  const dt = Math.max(0, Math.min((jetzt - zuletzt) / 1000, HOECHSTENS));
  zuletzt = jetzt;
  uhr += dt;
  for (const takt of angemeldet) takt(uhr, dt);
}

function pruefe() {
  const soll = angemeldet.size > 0 && !document.hidden;
  if (soll && !bild) {
    zuletzt = performance.now();
    bild = requestAnimationFrame(rahmen);
  } else if (!soll && bild) {
    cancelAnimationFrame(bild);
    bild = 0;
  }
}

/** Ruft `takt` ab jetzt in jedem Bild auf. Die Rückgabe meldet wieder ab. */
export function meldeAn(takt: Takt): () => void {
  if (!angemeldet.size) document.addEventListener('visibilitychange', pruefe);
  angemeldet.add(takt);
  pruefe();
  return () => {
    angemeldet.delete(takt);
    if (!angemeldet.size) document.removeEventListener('visibilitychange', pruefe);
    pruefe();
  };
}
