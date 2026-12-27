// Lässt Skripte die Module aus lib/ und daten/ laden, wie sie sind:
//
//   import './lader.mjs';
//   const { FELDER } = await import('@/lib/modell');
//
// Node streicht die Typen selbst weg, findet aber weder `@/…` noch Importe ohne Endung. Nur das kommt hier dazu, und nur
// für Dateien des Repos. Pakete und `node:…` sucht Node wie immer.
//
// Die Module müssen mit `await import()` geladen werden: Feste Importe löst Node auf, bevor dieser Lader gilt. Sie dürfen
// weder `enum` noch `server-only` noch `next/*` enthalten, `lib/baserow.ts` geht deshalb nicht.

// Als Ganzes geladen: Fehlt `registerHooks`, bräche ein Import des Namens ab, bevor die Meldung unten erscheint.
import * as modul from 'node:module';
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const WURZEL = new URL('../', import.meta.url);
const ENDUNGEN = ['', '.ts', '/index.ts'];

if (!modul.registerHooks || !process.features.typescript) {
  console.error(`Dieses Skript braucht Node ab 22.18, hier läuft ${process.version}. Bitte Node aktualisieren und erneut starten.`);
  process.exit(1);
}

const gehoertZumRepo = (adresse) => adresse.startsWith(WURZEL.href) && !adresse.includes('/node_modules/');

/** Wohin ein Import zeigt. `null` heißt: Er geht diesen Lader nichts an. */
function findeZiel(angabe, herkunft) {
  // `@/` gilt auch für Prüfskripte außerhalb des Repos. Ein Paket kann so nicht heißen.
  if (angabe.startsWith('@/')) return new URL(angabe.slice(2), WURZEL);
  if (/^\.{1,2}\//.test(angabe) && herkunft && gehoertZumRepo(herkunft)) return new URL(angabe, herkunft);
  return null;
}

/** Die TypeScript-Datei zu einem Ziel, auch wenn die Endung fehlt. */
function findeDatei(ziel) {
  for (const endung of ENDUNGEN) {
    const datei = new URL(ziel);
    datei.pathname += endung;
    if (datei.pathname.endsWith('.ts') && statSync(fileURLToPath(datei), { throwIfNoEntry: false })?.isFile()) return datei.href;
  }
  return null;
}

modul.registerHooks({
  resolve(angabe, kontext, weiter) {
    const ziel = findeZiel(angabe, kontext.parentURL);
    if (!ziel || !gehoertZumRepo(ziel.href)) return weiter(angabe, kontext);
    const datei = findeDatei(ziel);
    // Ohne `format` rät Node das Modulformat und warnt bei jeder Datei, weil package.json keinen `type` nennt.
    if (datei) return { url: datei, format: 'module-typescript', shortCircuit: true };
    // Alles andere, etwa eine .mjs-Datei, lädt Node selbst. Gibt es sie nicht, nennt sein Fehler den vollen Pfad.
    return weiter(ziel.href, kontext);
  },
});
