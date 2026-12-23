// Prüft Schlüssel und Modell bei OpenRouter: npm run ki:check
// Schickt eine winzige Anfrage ohne Daten über Personen.
const schluessel = process.env.OPENROUTER_API_KEY;
const modell = process.env.MODELL_ID || 'openrouter/auto';
const adresse = process.env.OPENROUTER_URL || 'https://openrouter.ai/api/v1/chat/completions';

if (!schluessel) {
  console.error('OPENROUTER_API_KEY fehlt in .env.local. Ohne Schlüssel sperrt die App die KI-Knöpfe.');
  process.exit(1);
}
console.log(`Modell: ${modell}`);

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
