import 'server-only';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { Ablage } from './bildspeicher';

// Die Ablage in einem Ordner, für die Entwicklung und zum Prüfen. Sie verhält sich wie Vercel Blob, samt Konflikten
// beim Schreiben, und hält jeden Zugriff in `zugriffe.log` fest: So lässt sich zählen, was eine Handlung den Store kostet.

const PROTOKOLL = 'zugriffe.log';

/** Ein Store antwortet nie sofort. Ohne die Pause überholten sich gleichzeitige Anfragen hier nie, und kein Konflikt fiele auf. */
const LAUFZEIT = 5;

type Art = 'put' | 'list' | 'get' | 'get frisch' | 'del';

const etagVon = (bytes: Uint8Array) => `"${createHash('md5').update(bytes).digest('hex')}"`;

/** Gibt es den Ordner noch nicht, beginnt er mit `anfang`. Ein geleerter Ordner bleibt leer, sonst kehrten gelöschte Bilder zurück. */
export function ordnerAblage(angabe: string, anfang: () => Iterable<readonly [pfad: string, inhalt: Uint8Array]>): Ablage {
  // Ohne den Hinweis nähme der Bau das ganze Projekt als mögliche Datei dieses Ordners in die Funktionen auf.
  const ordner = resolve(/* turbopackIgnore: true */ process.cwd(), angabe);
  const ort = (pfad: string) => join(/* turbopackIgnore: true */ ordner, pfad);
  const lege = (pfad: string, inhalt: Uint8Array) => {
    mkdirSync(dirname(ort(pfad)), { recursive: true });
    writeFileSync(ort(pfad), inhalt);
  };
  const lies = (pfad: string) => (existsSync(ort(pfad)) ? readFileSync(ort(pfad)) : null);

  /**
   * Alle Zugriffe auf die Platte laufen ohne `await` am Stück. Zwischen Vergleich und Schreiben kommt deshalb keine
   * andere Anfrage, auch keine aus einem anderen Bündel von Next.js.
   */
  async function zugriff<T>(art: Art, pfad: string, tu: () => { ergebnis: T; ausgang: string }): Promise<T> {
    await new Promise((weiter) => { setTimeout(weiter, LAUFZEIT); });
    if (!existsSync(ordner)) for (const [ziel, inhalt] of anfang()) lege(ziel, inhalt);
    const { ergebnis, ausgang } = tu();
    mkdirSync(ordner, { recursive: true });
    appendFileSync(ort(PROTOKOLL), `${[new Date().toISOString(), art, pfad, ausgang].join('\t')}\n`);
    return ergebnis;
  }

  return {
    lies: (pfad, frisch) => zugriff(frisch ? 'get frisch' : 'get', pfad, () => {
      const bytes = lies(pfad);
      return { ergebnis: bytes && { bytes: new Uint8Array(bytes), etag: etagVon(bytes) }, ausgang: bytes ? 'ok' : 'fehlt' };
    }),
    schreibe: (pfad, inhalt, wenn) => zugriff('put', pfad, () => {
      const alt = wenn === 'immer' ? null : lies(pfad);
      const passt = wenn === 'immer' || (wenn === 'neu' ? !alt : alt !== null && etagVon(alt) === wenn.etag);
      if (passt) lege(pfad, inhalt);
      return { ergebnis: passt, ausgang: passt ? 'ok' : 'Konflikt' };
    }),
    zaehleAuf: (praefix) => zugriff('list', praefix, () => {
      const namen = existsSync(ordner) ? readdirSync(ordner, { recursive: true, encoding: 'utf8' }) : [];
      const dateien = namen.filter((name) => name.startsWith(praefix)).map((pfad) => ({ pfad, stand: statSync(ort(pfad)) }))
        .filter(({ stand }) => stand.isFile()).map(({ pfad, stand }) => ({ pfad, bytes: stand.size, zeit: stand.mtime }));
      return { ergebnis: dateien, ausgang: String(dateien.length) };
    }),
    loesche: (pfade) => zugriff('del', pfade.join(' '), () => {
      for (const pfad of pfade) rmSync(ort(pfad), { force: true });
      return { ergebnis: undefined, ausgang: String(pfade.length) };
    }),
  };
}
