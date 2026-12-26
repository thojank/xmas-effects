// Prüft Token, Tabelle und Felder: npm run baserow:check
const basis = (process.env.BASEROW_API_URL ?? 'https://api.baserow.io').replace(/\/$/, '');
const token = process.env.BASEROW_TOKEN;
const tabelle = process.env.BASEROW_TABLE_GRUESSE;
const soll = [
  'Name', 'Typ', 'Sprache', 'Geburtstag', 'Vorgaenger', 'Telefon', 'Link', 'Kuerzel', 'KuerzelAlt', 'Anschreiben', 'Gruss',
  'Status', 'Angeschrieben', 'Geoeffnet', 'Aufrufe', 'Danke', 'Antwort', 'Notiz', 'Karte',
];
const lang = ['Anschreiben', 'Gruss', 'Antwort', 'Notiz', 'Karte'];

if (!token || !tabelle) {
  console.error('BASEROW_TOKEN oder BASEROW_TABLE_GRUESSE fehlt in .env.local');
  process.exit(1);
}
const kopf = { Authorization: `Token ${token}`, 'Content-Type': 'application/json' };

const felder = await fetch(`${basis}/api/database/fields/table/${tabelle}/`, { headers: kopf });
if (!felder.ok) {
  console.error(`Tabelle ${tabelle} nicht erreichbar (HTTP ${felder.status}).`);
  console.error('Meist gilt das Token nicht für diese Datenbank. Neues Datenbank-Token anlegen: Baserow → Konto → Datenbank-Token.');
  process.exit(1);
}
const liste = await felder.json();
const vorhanden = new Map(liste.map((f) => [f.name, f.type]));

// Vollständige Feldliste der echten Tabelle, zum Abgleich mit Code und Doku.
console.log(`Tabelle ${tabelle} hat ${liste.length} Felder:`);
for (const f of liste) console.log(`  ${f.primary ? '*' : ' '} ${f.name}  (${f.type})`);
const fremd = liste.filter((f) => !soll.includes(f.name)).map((f) => f.name);
console.log(fremd.length ? `Nicht vom Code genutzt: ${fremd.join(', ')}` : 'Keine Felder außerhalb des Codes.');
console.log('\nAbgleich mit dem Code:');
let ok = true;
for (const name of soll) {
  const typ = vorhanden.get(name);
  if (!typ) {
    ok = false;
    console.log(`fehlt      ${name}, anlegen als „${lang.includes(name) ? 'Langer Text' : 'Einzeiliger Text'}“`);
  } else if (!['text', 'long_text'].includes(typ)) {
    console.log(`Hinweis    ${name} hat den Typ ${typ}. Sicher funktioniert Text.`);
  } else {
    console.log(`ok         ${name}`);
  }
}
if (!ok) {
  console.log('\nFehlende Felder in Baserow mit dem genannten Typ anlegen, Schreibweise genau so, und erneut prüfen.');
  process.exit(1);
}

// Schreibprobe: Zeile anlegen und wieder löschen.
const neu = await fetch(`${basis}/api/database/rows/table/${tabelle}/?user_field_names=true`, {
  method: 'POST', headers: kopf, body: JSON.stringify({ Name: 'Schreibprobe', Notiz: 'kann weg' }),
});
if (!neu.ok) {
  console.error(`\nSchreiben nicht erlaubt (HTTP ${neu.status}). Das Token braucht Anlegen und Ändern für diese Tabelle.`);
  process.exit(1);
}
const zeile = await neu.json();
const weg = await fetch(`${basis}/api/database/rows/table/${tabelle}/${zeile.id}/`, { method: 'DELETE', headers: kopf });
console.log(weg.ok ? '\nLesen und Schreiben funktionieren.' : `\nSchreiben funktioniert. Die Probezeile ${zeile.id} bitte von Hand löschen.`);
