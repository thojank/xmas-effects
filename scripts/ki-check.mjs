// Prüft Schlüssel und Modell bei OpenRouter: npm run ki:check
// Schickt eine winzige Anfrage ohne Daten über Personen.
//
// Mit einer Sprache prüft es stattdessen die echten Aufträge aus lib/ki.ts an einer erfundenen Karte:
//   npm run ki:check -- --sprache=es      (de, en, es oder alle)
//   npm run ki:check -- --sprache=de --anlass=weihnachten
// Je Sprache laufen „Mit KI verbessern“, „KI ändern lassen“ und „Mit KI übersetzen“ für eine Person und für mehrere. Ausgegeben wird,
// was zurückkommt, zum Lesen: Ob ein Text gut klingt, entscheidet kein Skript.
import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const schluessel = process.env.OPENROUTER_API_KEY;
const modell = process.env.MODELL_ID || 'openrouter/auto';
const adresse = process.env.OPENROUTER_URL || 'https://openrouter.ai/api/v1/chat/completions';

if (!schluessel) {
  console.error('OPENROUTER_API_KEY fehlt in .env.local. Ohne Schlüssel sperrt die App die KI-Knöpfe.');
  process.exit(1);
}
console.log(`Modell: ${modell}`);

const angabe = (name) => process.argv.find((teil) => teil.startsWith(`--${name}=`))?.slice(name.length + 3);
const wahl = angabe('sprache');
if (wahl !== undefined) {
  await pruefeSprachen(wahl, angabe('anlass') ?? 'weihnachten');
  process.exit(0);
}

const start = Date.now();
let antwort;
try {
  antwort = await fetch(adresse, {
    method: 'POST',
    headers: { Authorization: `Bearer ${schluessel}`, 'Content-Type': 'application/json', 'X-Title': 'xmas-effects' },
    body: JSON.stringify({
      model: modell,
      max_tokens: 200,
      messages: [
        { role: 'system', content: 'Antworte nur mit einem JSON-Objekt.' },
        { role: 'user', content: 'Gib {"ok": true, "gruss": "<drei Worte zu Weihnachten>"} zurück.' },
      ],
    }),
    signal: AbortSignal.timeout(40000),
  });
} catch (fehler) {
  console.error(`OpenRouter ist nicht erreichbar: ${fehler instanceof Error ? fehler.message : fehler}`);
  process.exit(1);
}
const dauer = ((Date.now() - start) / 1000).toFixed(1);
const inhalt = await antwort.text();

if (!antwort.ok) {
  console.error(`OpenRouter antwortet mit HTTP ${antwort.status} nach ${dauer} s:`);
  console.error(inhalt.slice(0, 400));
  const tipp = {
    401: 'Der Schlüssel ist ungültig oder widerrufen.',
    402: 'Das Guthaben bei OpenRouter reicht nicht.',
    404: 'Dieses Modell gibt es unter dieser ID nicht. MODELL_ID prüfen.',
    429: 'Zu viele Anfragen oder Limit des Schlüssels erreicht.',
  }[antwort.status];
  if (tipp) console.error(`\n${tipp}`);
  process.exit(1);
}

let text = '';
try {
  text = JSON.parse(inhalt).choices?.[0]?.message?.content ?? '';
} catch {
  /* unten gemeldet */
}
if (!text) {
  console.error(`HTTP 200 nach ${dauer} s, aber ohne Text in der Antwort:`);
  console.error(inhalt.slice(0, 400));
  process.exit(1);
}
console.log(`Antwort nach ${dauer} s: ${text.replace(/\s+/g, ' ').slice(0, 200)}`);
console.log('\nSchlüssel und Modell funktionieren.');

/* ---------- Lauf je Sprache ---------- */

/** Erfundene Empfänger, dieselben Namen wie in daten/beispiel.ts. Mehr geht nicht hinaus. */
function erfunden() {
  return {
    de: { person: 'Mara', familie: 'Familie Müller', worte: ['Rennrad', 'Espresso', 'Ostsee'] },
    en: { person: 'Emily Carter', familie: 'The Hartley Family', worte: ['Allotment', 'Tea', 'Cornwall'] },
    es: { person: 'Lucía Romero', familie: 'Familia Ortega', worte: ['Bicicleta', 'Café', 'Cantábrico'] },
  };
}

/** Erfundene eigene Texte in einer anderen Sprache als der Karte. Name und Ostsee müssen stehen bleiben. */
function fremdeTexte(sprache, name, typ) {
  return sprache === 'de'
    ? { anschreiben: `${name}, the coffee in Whitstable is on me next year. Bring the bikes.`, gruss: 'See you by the sea.', worte: ['Bicycle', 'Coffee', 'Whitstable'], spruch: 'One more lap, then biscuits.', zeilen: ['Tailwind', 'all year long'] }
    : { anschreiben: `${name}, der Kaffee an der Ostsee geht nächstes Jahr auf mich. Bring${typ === 'person' ? '' : 't'} die Räder mit.`, gruss: 'Bis bald am Meer.', worte: ['Rennrad', 'Kaffee', 'Ostsee'], spruch: 'Noch eine Runde, dann Kekse.', zeilen: ['Rückenwind', 'das ganze Jahr'] };
}

/**
 * Lädt lib/ki.ts, wie es ist. Node streicht die Typen selbst, braucht dafür aber Hilfe bei drei Dingen, die sonst
 * Next erledigt: Importe ohne Endung, der Alias `@/` und das Paket `server-only`.
 */
async function ladeKi() {
  const wurzel = new URL('../', import.meta.url);
  registerHooks({
    resolve(angabe, kontext, weiter) {
      if (angabe === 'server-only') return { url: 'data:text/javascript,', shortCircuit: true };
      const ziel = angabe.startsWith('@/') ? new URL(angabe.slice(2), wurzel) : angabe.startsWith('.') ? new URL(angabe, kontext.parentURL) : null;
      if (ziel && !/\.[a-z]+$/.test(ziel.pathname) && existsSync(fileURLToPath(`${ziel}.ts`))) return { url: `${ziel}.ts`, shortCircuit: true };
      return weiter(angabe, kontext);
    },
  });
  try {
    const [ki, karte] = await Promise.all([import(new URL('lib/ki.ts', wurzel)), import(new URL('lib/karte.ts', wurzel))]);
    return { ...ki, standardFuer: karte.standardFuer, fuerKarte: karte.fuerKarte };
  } catch (fehler) {
    console.error(`lib/ki.ts ließ sich nicht laden (${process.version}). Der Lauf je Sprache braucht Node ab 22.18.`);
    console.error(fehler instanceof Error ? fehler.message : fehler);
    process.exit(1);
  }
}

async function pruefeSprachen(gewaehlt, anlass) {
  const alle = erfunden();
  const sprachen = gewaehlt === 'alle' ? Object.keys(alle) : [gewaehlt];
  if (sprachen.some((sprache) => !Object.hasOwn(alle, sprache))) {
    console.error(`Unbekannte Sprache „${gewaehlt}“. Erlaubt: ${Object.keys(alle).join(', ')} oder alle.`);
    process.exit(1);
  }
  const { kiAnschreiben, kiAnweisung, kiUebersetzung, standardFuer, fuerKarte } = await ladeKi();
  let fehler = 0;
  const versuche = async (titel, lauf) => {
    try {
      console.log(`  ${titel}: ${await lauf()}`);
    } catch (grund) {
      fehler += 1;
      console.log(`  ${titel}: ABGELEHNT – ${grund instanceof Error ? grund.message : grund}`);
    }
  };
  for (const sprache of sprachen) {
    console.log(`\n=== ${sprache}, ${anlass} ===`);
    for (const typ of ['person', 'familie']) {
      const stand = { name: alle[sprache][typ], typ, sprache, anschreiben: '', gruss: '', geburtstag: '', einstellung: { ...standardFuer(anlass), worte: alle[sprache].worte } };
      // Der Standardtext dieser Sprache und Ansprache, wie ihn die Karte zeigt.
      const { anschreiben } = fuerKarte(stand);
      console.log(`${stand.name} (${typ})`);
      await versuche('verbessern  ', () => kiAnschreiben({ ...stand, anschreiben }));
      await versuche('Vorschlag   ', async () => {
        const neu = await kiAnweisung({ stand, link: '', anweisung: '' });
        return `\n    Anschreiben: ${neu.anschreiben}\n    Gruß: ${neu.gruss}\n    Stichworte: ${neu.einstellung.worte.join(', ')}`;
      });
      await versuche('übersetzen  ', async () => {
        const { spruch, zeilen, worte, ...texte } = fremdeTexte(sprache, stand.name, typ);
        const fremd = { ...stand, ...texte, einstellung: { ...stand.einstellung, worte, spruch: { echo: { text: spruch } }, freitext: { text1: zeilen } } };
        const stellen = ['anschreiben', 'gruss', 'worte', 'spruch:echo', 'text1'];
        const ergebnis = await kiUebersetzung(fremd, stellen);
        return stellen.map((stelle) => `\n    ${stelle}: ${ergebnis[stelle].map(({ alt, neu }) => `${alt} → ${neu}`).join(' | ') || 'nichts Brauchbares'}`).join('');
      });
    }
  }
  console.log(fehler
    ? `\n${fehler} Antworten hat die Prüfung in lib/ki.ts abgelehnt. Das kann am Modell liegen: noch einmal laufen lassen und die Gründe lesen.`
    : '\nAlle Antworten haben die Prüfung in lib/ki.ts bestanden. Sprache und Ton bitte selbst lesen.');
}
