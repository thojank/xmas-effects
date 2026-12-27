// Prüft Token, Tabellen und Felder: npm run baserow:check
//
// Immer die Tabelle der Grüße. Stehen in .env.local auch die Nummern der drei neuen Tabellen, dann danach diese: Felder,
// Feldtypen, Ziele der Verknüpfungen und alle vier Rechte. Dafür entsteht je Tabelle eine Probezeile und wird wieder gelöscht.
// Ausgegeben werden nur Feldnamen, Nummern und Fehlercodes, nie der Inhalt einer Zeile und nie das Token.
const basis = (process.env.BASEROW_API_URL ?? 'https://api.baserow.io').replace(/\/$/, '');
const token = process.env.BASEROW_TOKEN;
const tabelle = process.env.BASEROW_TABLE_GRUESSE;
const soll = [
  'Name', 'Typ', 'Sprache', 'Geburtstag', 'Vorgaenger', 'Telefon', 'Link', 'Kuerzel', 'KuerzelAlt', 'Anschreiben', 'Gruss',
  'Status', 'Angeschrieben', 'Geoeffnet', 'Aufrufe', 'Danke', 'Antwort', 'Notiz', 'Karte',
];
const lang = ['Anschreiben', 'Gruss', 'Antwort', 'Notiz', 'Karte'];
/** Verknüpfung in der Tabelle Karten → Tabelle, auf die sie zeigen muss. */
const zielZu = { Person: 'personen', Aussendung: 'aussendungen' };

if (!token || !tabelle) {
  console.error('BASEROW_TOKEN oder BASEROW_TABLE_GRUESSE fehlt in .env.local');
  process.exit(1);
}
// Ein Zeichen, das nicht in eine Kopfzeile passt, meldete `fetch` mit dem ganzen Token im Fehlertext.
if (!/^[\x20-\x7e]+$/.test(token.trim())) {
  console.error('BASEROW_TOKEN enthält Umlaute, Zeilenumbrüche oder andere Zeichen, die in keinem Token vorkommen. Bitte neu kopieren.');
  process.exit(1);
}
const kopf = { Authorization: `Token ${token}`, 'Content-Type': 'application/json' };

const neueTabellen = leseNeueTabellen();
// Vor der ersten Anfrage geladen: Ist Node zu alt, soll keine Probezeile entstanden sein.
const FELDER = neueTabellen.length ? await ladeFelder() : null;

const altStimmt = await pruefeAlteTabelle();
const neuStimmt = !neueTabellen.length || (await pruefeNeueTabellen());
if (!altStimmt || !neuStimmt) process.exitCode = 1;

/* ---------- Tabelle der Grüße ---------- */

async function pruefeAlteTabelle() {
  const felder = await fetch(`${basis}/api/database/fields/table/${tabelle}/`, { headers: kopf });
  if (!felder.ok) {
    console.error(`Tabelle ${tabelle} nicht erreichbar (HTTP ${felder.status}).`);
    console.error('Meist gilt das Token nicht für diese Datenbank. Neues Datenbank-Token anlegen: Baserow → Konto → Datenbank-Token.');
    return false;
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
    return false;
  }

  // Schreibprobe: Zeile anlegen und wieder löschen.
  const neu = await fetch(`${basis}/api/database/rows/table/${tabelle}/?user_field_names=true`, {
    method: 'POST', headers: kopf, body: JSON.stringify({ Name: 'Schreibprobe', Notiz: 'kann weg' }),
  });
  if (!neu.ok) {
    console.error(`\nSchreiben nicht erlaubt (HTTP ${neu.status}). Das Token braucht Anlegen und Ändern für diese Tabelle.`);
    return false;
  }
  const zeile = await neu.json();
  const weg = await fetch(`${basis}/api/database/rows/table/${tabelle}/${zeile.id}/`, { method: 'DELETE', headers: kopf });
  console.log(weg.ok ? '\nLesen und Schreiben funktionieren.' : `\nSchreiben funktioniert. Die Probezeile ${zeile.id} bitte von Hand löschen.`);
  return true;
}

/* ---------- Neue Tabellen: Personen, Aussendungen, Karten ---------- */

/** Leer heißt: Keine der drei Nummern ist gesetzt, dann bleibt es bei der alten Tabelle. */
function leseNeueTabellen() {
  // Die Reihenfolge zählt: Die Probekarte braucht eine Person und eine Aussendung.
  const tabellen = [
    { art: 'personen', name: 'Personen', variable: 'BASEROW_TABLE_PERSONEN' },
    { art: 'aussendungen', name: 'Aussendungen', variable: 'BASEROW_TABLE_AUSSENDUNGEN' },
    { art: 'karten', name: 'Karten', variable: 'BASEROW_TABLE_KARTEN' },
  ].map((t) => ({ ...t, nummer: process.env[t.variable]?.trim() ?? '' }));

  const fehlend = tabellen.filter((t) => !t.nummer);
  if (fehlend.length === tabellen.length) return [];
  if (fehlend.length) brichAb(`In .env.local fehlt: ${fehlend.map((t) => t.variable).join(', ')}. Die drei neuen Tabellen gehören zusammen, entweder alle Nummern eintragen oder keine.`);

  const falsch = tabellen.filter((t) => !/^[1-9]\d*$/.test(t.nummer));
  if (falsch.length) brichAb(`Keine Tabellennummer: ${falsch.map((t) => t.variable).join(', ')}. Gemeint ist nur die Zahl, in Baserow steht sie in der Adresse hinter „table“.`);

  const doppelt = findeDoppelte([{ variable: 'BASEROW_TABLE_GRUESSE', nummer: tabelle }, ...tabellen]);
  if (doppelt) brichAb(`${doppelt.map((t) => t.variable).join(' und ')} nennen dieselbe Tabelle ${doppelt[0].nummer}. Jede Tabelle braucht ihre eigene Nummer.`);
  return tabellen;
}

function findeDoppelte(tabellen) {
  // Als Zahl verglichen, denn für Baserow ist 0123 dieselbe Tabelle wie 123.
  const gruppen = tabellen.map((t) => tabellen.filter((andere) => Number(andere.nummer) === Number(t.nummer)));
  return gruppen.find((gruppe) => gruppe.length > 1);
}

function brichAb(meldung) {
  console.error(`${meldung}\nAbgebrochen vor der ersten Anfrage, in Baserow ist nichts passiert.`);
  process.exit(1);
}

async function ladeFelder() {
  await import('./lader.mjs');
  return (await import('@/lib/modell')).FELDER;
}

async function pruefeNeueTabellen() {
  let stimmt = true;
  for (const t of neueTabellen) stimmt = (await pruefeFelder(t)) && stimmt;
  if (!stimmt) {
    console.log('\nDie neuen Tabellen stimmen noch nicht, deshalb gab es dort keine Schreibprobe. Bitte in Baserow ändern, Schreibweise genau so, und erneut prüfen.');
    return false;
  }
  return pruefeRechte();
}

/** Eine Anfrage, die nie wirft. `status` 0 heißt: keine Antwort. */
async function frage(methode, pfad, inhalt) {
  try {
    const antwort = await fetch(`${basis}/api/database/${pfad}`, {
      method: methode, headers: kopf, body: inhalt && JSON.stringify(inhalt), signal: AbortSignal.timeout(30000),
    });
    // Beim Löschen kommt kein Inhalt zurück. Die Meldung des Parsers zitiert den Inhalt und bleibt deshalb hier.
    const daten = await antwort.json().catch(() => null);
    const code = /^ERROR_[A-Z_]+$/.test(daten?.error) ? daten.error : '';
    return { ok: antwort.ok, status: antwort.status, code, daten };
  } catch {
    // Keine Verbindung oder keine Antwort in 30 Sekunden. Der Aufrufer meldet das mit Tabelle und Zeile.
    return { ok: false, status: 0, code: '', daten: null };
  }
}

function nenneFehler({ status, code }) {
  return status ? `HTTP ${status}${code && `, ${code}`}` : 'keine Antwort';
}

/* Felder */

async function pruefeFelder(t) {
  console.log(`\nTabelle ${t.name} (${t.nummer}):`);
  const antwort = await frage('GET', `fields/table/${t.nummer}/`);
  if (!antwort.ok || !Array.isArray(antwort.daten)) {
    console.error(`Nicht erreichbar (${nenneFehler(antwort)}). Stimmt ${t.variable}, und gilt BASEROW_TOKEN auch für diese Tabelle?`);
    return false;
  }
  const soll = Object.entries(FELDER[t.art]);
  const maengel = soll.map(([name, typ]) => {
    const mangel = findeMangel(name, typ, antwort.daten.find((f) => f.name === name));
    console.log(mangel ?? `ok         ${name}`);
    return mangel;
  });
  nenneHinweise(soll.map(([name]) => name), antwort.daten);
  return maengel.every((mangel) => mangel === null);
}

function findeMangel(name, typ, feld) {
  const ziel = typ === 'link_row' ? neueTabellen.find((t) => t.art === zielZu[name]) : null;
  const sollTyp = { text: '„Einzeiliger Text“', long_text: '„Langer Text“', link_row: `„Link zu Tabelle“ mit dem Ziel ${ziel?.name}` }[typ];
  if (!feld) return `fehlt      ${name}, anlegen als ${sollTyp}`;
  if (feld.type !== typ) return `falsch     ${name} hat den Typ ${feld.type}, nötig ist ${sollTyp}`;
  // `link_row_table` ist der ältere Name, den eigene Installationen von Baserow noch liefern können.
  const zeigtAuf = feld.link_row_table_id ?? feld.link_row_table;
  if (ziel && zeigtAuf !== Number(ziel.nummer)) return `falsch     ${name} zeigt auf Tabelle ${zeigtAuf ?? 'ohne Nummer'}, nötig ist ${ziel.name} (${ziel.nummer})`;
  return null;
}

/** Was auffällt, aber nichts verhindert. */
function nenneHinweise(soll, felder) {
  const hauptfeld = felder.find((f) => f.primary)?.name;
  if (hauptfeld !== soll[0]) console.log(`Hinweis    Hauptfeld ist ${hauptfeld ?? 'unbekannt'}, vorgesehen ist ${soll[0]}. Baserow zeigt es bei Verknüpfungen an.`);
  const fremd = felder.map((f) => f.name).filter((name) => !soll.includes(name));
  // Zu jeder Verknüpfung legt Baserow von selbst ein Gegenfeld in der Zieltabelle an.
  if (fremd.length) console.log(`Nicht vom Code genutzt: ${fremd.join(', ')}. Das stört nicht.`);
}

/* Rechte */

/** Legt je Tabelle eine Probezeile an und räumt sie in jedem Fall wieder weg. */
async function pruefeRechte() {
  console.log('\nSchreibprobe in den neuen Tabellen:');
  const zeilen = [];
  let stimmt;
  try {
    stimmt = await probiereTabellen(zeilen);
  } finally {
    // Rückwärts, damit die Karte weg ist, bevor Person und Aussendung gehen.
    for (const zeile of zeilen.reverse()) zeile.weg = await loescheProbe(zeile);
  }
  const allesWeg = zeilen.every((zeile) => zeile.weg);
  console.log(stimmt && allesWeg ? '\nLesen, Anlegen, Ändern und Löschen funktionieren in allen drei neuen Tabellen.' : '\nDie neuen Tabellen sind noch nicht bereit, siehe oben.');
  return stimmt && allesWeg;
}

/** Trägt jede angelegte Zeile sofort in `zeilen` ein, damit sie auch nach einem Fehler gelöscht wird. */
async function probiereTabellen(zeilen) {
  const [personen, aussendungen, karten] = neueTabellen;
  const person = await probiere(personen, { Name: 'Schreibprobe' }, zeilen);
  const aussendung = await probiere(aussendungen, { Titel: 'Schreibprobe' }, zeilen);
  if (!person.id || !aussendung.id) {
    console.error('Karten: nicht geprüft, dafür braucht es eine Probezeile in Personen und eine in Aussendungen.');
    return false;
  }
  const karte = await probiere(karten, { Kuerzel: 'Schreibprobe', Person: [person.id], Aussendung: [aussendung.id] }, zeilen);
  return person.stimmt && aussendung.stimmt && karte.stimmt;
}

async function probiere(t, felder, zeilen) {
  const neu = await frage('POST', `rows/table/${t.nummer}/?user_field_names=true`, felder);
  const id = neu.ok && Number.isSafeInteger(neu.daten?.id) ? neu.daten.id : null;
  if (!id) {
    console.error(`${t.name}: Anlegen gescheitert (${nenneFehler(neu)}). ${nenneRecht(neu, 'Anlegen')}`);
    // Nach einer Absage gibt es keine Zeile. Ohne lesbare Antwort oder bei einem Serverfehler weiß das niemand.
    if (neu.ok || neu.status === 0 || neu.status >= 500) console.error(`  Vielleicht ist die Zeile trotzdem entstanden. Bitte in Tabelle ${t.name} (${t.nummer}) nach „Schreibprobe“ sehen und sie von Hand löschen.`);
    return { id: null, stimmt: false };
  }
  zeilen.push({ tabelle: t, id });

  // Gelesen und geändert wird nur die eigene Zeile. Die Feldliste gibt Baserow auch ohne das Recht „Lesen“ heraus.
  const adresse = `rows/table/${t.nummer}/${id}/?user_field_names=true`;
  const lesen = await probiereRecht(t, id, 'Lesen', () => frage('GET', adresse));
  const aendern = await probiereRecht(t, id, 'Ändern', () => frage('PATCH', adresse, felder));
  if (lesen && aendern) console.log(`${t.name}: Anlegen, Lesen und Ändern funktionieren.`);
  return { id, stimmt: lesen && aendern };
}

async function probiereRecht(t, id, recht, versuche) {
  const antwort = await versuche();
  if (!antwort.ok) console.error(`${t.name}: ${recht} von Zeile ${id} gescheitert (${nenneFehler(antwort)}). ${nenneRecht(antwort, recht)}`);
  return antwort.ok;
}

async function loescheProbe({ tabelle: t, id }) {
  const antwort = await frage('DELETE', `rows/table/${t.nummer}/${id}/`);
  if (antwort.ok) {
    console.log(`${t.name}: Probezeile gelöscht.`);
    return true;
  }
  console.error(`${t.name}: Löschen von Zeile ${id} gescheitert (${nenneFehler(antwort)}). ${nenneRecht(antwort, 'Löschen')}`);
  console.error(`  Bitte Zeile ${id} in Tabelle ${t.name} (${t.nummer}) von Hand löschen.`);
  return false;
}

function nenneRecht({ status, code }, recht) {
  if (code.includes('LINKED_TABLE')) return 'BASEROW_TOKEN fehlt das Recht „Lesen“ für Personen oder Aussendungen.';
  if (code === 'ERROR_NO_PERMISSION_TO_TABLE') return `BASEROW_TOKEN fehlt das Recht „${recht}“ für diese Tabelle.`;
  return status === 401 || status === 403 ? `BASEROW_TOKEN gilt hier nicht oder hat das Recht „${recht}“ nicht.` : `Nötig ist das Recht „${recht}“, der Grund kann aber ein anderer sein.`;
}
