// Rechnet Umrisse und Kerning der Kartenschriften vorab: npm run umrisse
// Von Hand starten, wenn eine Schrift oder ihr Paket neu ist, und das Ergebnis einchecken.
// Der Build braucht dieses Werkzeug nicht, harfbuzzjs und wawoff2 sind nur Entwicklungspakete.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as hb from 'harfbuzzjs';
import wawoff2 from 'wawoff2';

const WURZEL = new URL('../', import.meta.url);
const ZIEL = new URL('public/umrisse/', WURZEL);
const VERZEICHNIS = new URL('lib/umrissdateien.ts', WURZEL);

const EINHEIT = 1000;
const GROESSTE_OPSZ = 96;
/** Zwischenwerte werden auf diesem Raster je Achse mit HarfBuzz verglichen. */
const RASTER = 16;
const WARNUNG = 1;
const ABBRUCH = 1.5;
const HOECHSTENS = 150 * 1024;

// `stuetzen` sind die Achsenpunkte je Schrift in Sechzehnteln: zuerst die mit höchstens 1 % Abweichung,
// danach, falls die Datei sonst zu groß wird, die gröberen mit höchstens 1,5 %.
const SCHRIFTEN = [
  { id: 'bricolage-grotesque', paketdatei: 'standard', stuetzen: [{ breite: [0, 16], staerke: [0, 16] }] },
  { id: 'anybody', paketdatei: 'wdth', stuetzen: [{ breite: [0, 8, 16], staerke: [0, 2, 4, 6, 10, 16] }] },
  {
    id: 'archivo',
    paketdatei: 'wdth',
    stuetzen: [
      { breite: [0, 7, 10, 16], staerke: [0, 2, 10, 13, 16] },
      { breite: [0, 10, 16], staerke: [0, 2, 10, 13, 16] },
    ],
  },
  { id: 'schibsted-grotesk', paketdatei: 'wght', stuetzen: [{ breite: [0], staerke: [0, 5, 16] }] },
  { id: 'big-shoulders-display', paketdatei: 'wght', stuetzen: [{ breite: [0], staerke: [0, 4, 6, 10, 16] }] },
  { id: 'unbounded', paketdatei: 'wght', stuetzen: [{ breite: [0], staerke: [0, 5, 7, 11, 16] }] },
  { id: 'fraunces', paketdatei: 'standard', stuetzen: [{ breite: [0], staerke: [0, 4, 6, 10, 12, 16] }] },
  { id: 'playfair', paketdatei: 'standard', stuetzen: [{ breite: [0, 8, 16], staerke: [0, 9, 16] }] },
  { id: 'newsreader', paketdatei: 'opsz', stuetzen: [{ breite: [0], staerke: [0, 3, 5, 6, 13, 16] }] },
  { id: 'cinzel', paketdatei: 'wght', stuetzen: [{ breite: [0], staerke: [0, 16] }] },
  { id: 'roboto-slab', paketdatei: 'wght', stuetzen: [{ breite: [0], staerke: [0, 4, 6, 8, 16] }] },
  { id: 'hepta-slab', paketdatei: 'wght', stuetzen: [{ breite: [0], staerke: [0, 2, 4, 9, 12, 14, 16] }] },
  { id: 'pixelify-sans', paketdatei: 'wght', stuetzen: [{ breite: [0], staerke: [0, 16] }] },
];

const bereich = (von, bis) => Array.from({ length: bis - von + 1 }, (_, i) => String.fromCodePoint(von + i));
const GRUNDSATZ = [
  ...bereich(0x41, 0x5a),
  ...bereich(0x61, 0x7a),
  ...bereich(0xc0, 0xff).filter((z) => z !== '×' && z !== '÷'),
  ...'Œœ0123456789 &-–—.,:;!?¡¿()\'"„“”‚‘’…·ẞ°',
];
// « » braucht nur ein spanischer Spruch, und Sprüche stehen im Kleintext. Im Grundsatz kosteten sie jede Karte Platz.
const ERWEITERT = [...bereich(0x100, 0x17f), ...bereich(0x218, 0x21b), ...'«»'].filter((z) => !GRUNDSATZ.includes(z));
const PFLICHT = [...bereich(0x41, 0x5a), ...bereich(0x61, 0x7a), ...'ÄÖÜäöüß'];
/** Wandern in die erweiterte Datei, wenn der Grundsatz sonst zu groß wird. */
const SELTEN = [...'ÃÌÒÕÙÚÛÝÐÞðýþÿŒ\'"„“”‚‘():;—'];

// Der Zeichenkern kennt keine Ligaturen und je Zeichen nur eine Form, sonst ließe sich nicht mischen.
// `rvrn` und `rlig` tauschen Zeichen je nach Achsenwert aus: Fraunces ab opsz 18 (h m n s &), Unbounded ab
// wght 725 (G Q e s ø). Hier gilt überall die Grundform, so stehen die Zeichen auch in den Entwürfen.
const OHNE_WECHSEL = ['liga', 'clig', 'dlig', 'hlig', 'calt', 'rvrn', 'rlig'].map((name) => new hb.Feature(name, 0));

/** Bricht vor dem Schreiben ab, damit nie halbe Ergebnisse im Repo liegen. */
function brichAb(text) {
  console.error(`Abbruch: ${text}`);
  process.exit(1);
}

// ---------------------------------------------------------------- Schriftdateien

async function oeffneDatei(id, teil, paketdatei) {
  const pfad = new URL(`node_modules/@fontsource-variable/${id}/files/${id}-${teil}-${paketdatei}-normal.woff2`, WURZEL);
  const ttf = Uint8Array.from(await wawoff2.decompress(readFileSync(pfad)));
  const face = new hb.Face(new hb.Blob(ttf.buffer));
  return { face, font: new hb.Font(face), masstab: EINHEIT / face.upem };
}

async function oeffneSchrift({ id, paketdatei }) {
  const latin = await oeffneDatei(id, 'latin', paketdatei);
  const latinExt = await oeffneDatei(id, 'latin-ext', paketdatei);
  const achsen = latin.face.getAxisInfos();
  if (JSON.stringify(achsen) !== JSON.stringify(latinExt.face.getAxisInfos())) brichAb(`${id}: latin und latin-ext haben verschiedene Achsen.`);
  for (const name of Object.keys(achsen)) {
    if (!['wdth', 'wght', 'opsz'].includes(name)) brichAb(`${id}: unbekannte Achse ${name}.`);
  }
  return { id, latin, latinExt, achsen };
}

/** Nennt immer alle Achsen: Der Vorgabewert in der Datei ist nicht der aus den Metadaten. */
function stelleAchsen(schrift, breite, staerke) {
  const { wdth, wght, opsz } = schrift.achsen;
  const werte = [new hb.Variation('wght', wght.min + staerke * (wght.max - wght.min))];
  if (wdth) werte.push(new hb.Variation('wdth', wdth.min + breite * (wdth.max - wdth.min)));
  if (opsz) werte.push(new hb.Variation('opsz', Math.min(GROESSTE_OPSZ, opsz.max)));
  schrift.latin.font.setVariations(werte);
  schrift.latinExt.font.setVariations(werte);
}

/** Der Browser nimmt ein Zeichen aus `latin`, wenn es dort liegt, sonst aus `latin-ext`. */
function findeGlyphe(schrift, zeichen) {
  for (const datei of [schrift.latin, schrift.latinExt]) {
    const glyphe = datei.font.nominalGlyph(zeichen.codePointAt(0));
    if (glyphe) return { zeichen, datei, glyphe };
  }
  return null;
}

// ---------------------------------------------------------------- Umrisse

function leseUmriss({ datei, glyphe }) {
  const befehle = datei.font.glyphToJson(glyphe);
  return {
    p: befehle.map((b) => b.type).join(''),
    k: befehle.flatMap((b) => b.values).map((wert) => wert * datei.masstab),
    b: datei.font.glyphHAdvance(glyphe) * datei.masstab,
  };
}

/** Umrisse aller Zeichen auf dem ganzen Raster, Schlüssel `breite/staerke` in Sechzehnteln. */
function rechneRaster(schrift, glyphen) {
  const raster = new Map();
  const breiten = schrift.achsen.wdth ? Array.from({ length: RASTER + 1 }, (_, i) => i) : [0];
  const aufbau = new Map();
  for (const breite of breiten) {
    for (let staerke = 0; staerke <= RASTER; staerke++) {
      stelleAchsen(schrift, breite / RASTER, staerke / RASTER);
      const punkt = new Map();
      for (const g of glyphen) {
        const umriss = leseUmriss(g);
        if (!/^[MLQCZ]*$/.test(umriss.p)) brichAb(`${schrift.id}: „${g.zeichen}“ hat unbekannte Pfadbefehle.`);
        if ((aufbau.get(g.zeichen) ?? umriss.p) !== umriss.p) {
          brichAb(`${schrift.id}: „${g.zeichen}“ hat nicht an allen Achsenpunkten denselben Pfadaufbau.`);
        }
        aufbau.set(g.zeichen, umriss.p);
        punkt.set(g.zeichen, umriss);
      }
      raster.set(`${breite}/${staerke}`, punkt);
    }
  }
  return { breiten, punkte: raster };
}

/** Lage eines Werts zwischen zwei Stützstellen. */
function zwischen(stellen, wert) {
  let i = 0;
  while (i < stellen.length - 2 && wert >= stellen[i + 1]) i++;
  const j = Math.min(i + 1, stellen.length - 1);
  return { i, j, anteil: j === i ? 0 : (wert - stellen[i]) / (stellen[j] - stellen[i]) };
}

/** Vier Stützstellen mit Gewicht, dieselbe Rechnung wie `mischeZeichen` in components/umriss.ts. */
function gewichte(stuetzen, breite, staerke) {
  const b = zwischen(stuetzen.breite, breite);
  const s = zwischen(stuetzen.staerke, staerke);
  const n = stuetzen.staerke.length;
  return [
    [b.i * n + s.i, (1 - b.anteil) * (1 - s.anteil)],
    [b.j * n + s.i, b.anteil * (1 - s.anteil)],
    [b.i * n + s.j, (1 - b.anteil) * s.anteil],
    [b.j * n + s.j, b.anteil * s.anteil],
  ].filter(([, gewicht]) => gewicht > 0);
}

const mische = (anteile, werte, stelle) => anteile.reduce((summe, [n, g]) => summe + werte[n][stelle] * g, 0);

const achsenpunkte = ({ breite, staerke }) => breite.flatMap((b) => staerke.map((s) => [b, s]));

/** Ganzzahlige Umrisse an den Stützstellen, noch ohne Differenzen. */
function sammleZeichen(raster, stuetzen, glyphen) {
  const ergebnis = new Map();
  for (const { zeichen } of glyphen) {
    const stufen = achsenpunkte(stuetzen).map(([b, s]) => raster.punkte.get(`${b}/${s}`).get(zeichen));
    ergebnis.set(zeichen, {
      p: stufen[0].p,
      b: stufen.map((u) => Math.round(u.b)),
      k: stufen.map((u) => u.k.map(Math.round)),
    });
  }
  return ergebnis;
}

/** Größte Abweichung eines gemischten Werts von HarfBuzz in Prozent des Gevierts. */
function vergleicheUmrisse(raster, stuetzen, zeichen) {
  let groesste = { prozent: 0, wo: '' };
  for (const breite of raster.breiten) {
    for (let staerke = 0; staerke <= RASTER; staerke++) {
      const anteile = gewichte(stuetzen, breite, staerke);
      for (const [name, gemischt] of zeichen) {
        const echt = raster.punkte.get(`${breite}/${staerke}`).get(name);
        const merke = (abstand) => {
          const prozent = (Math.abs(abstand) / EINHEIT) * 100;
          if (prozent > groesste.prozent) groesste = { prozent, wo: `„${name}“` };
        };
        merke(mische(anteile, gemischt.b.map((b) => [b]), 0) - echt.b);
        echt.k.forEach((wert, stelle) => merke(mische(anteile, gemischt.k, stelle) - wert));
      }
    }
  }
  return groesste;
}

// ---------------------------------------------------------------- Kerning

// Ein Puffer für alle Paare. Ein neuer je Paar füllt den Speicher von HarfBuzz, danach kommen stumm leere Ergebnisse.
const puffer = new hb.Buffer();

function messePaar(schrift, links, rechts) {
  puffer.reset();
  puffer.addText(links.zeichen + rechts.zeichen);
  puffer.setDirection(hb.Direction.LTR);
  puffer.setScript('Latn');
  puffer.setLanguage('de');
  hb.shape(schrift.latin.font, puffer, OHNE_WECHSEL);
  const glyphen = puffer.getGlyphInfosAndPositions();
  if (glyphen.length !== 2 || glyphen[0].codepoint !== links.glyphe || glyphen[1].codepoint !== rechts.glyphe) {
    brichAb(`${schrift.id}: Das Paar „${links.zeichen}${rechts.zeichen}“ lässt sich nicht einzeln messen.`);
  }
  const { font, masstab } = schrift.latin;
  const [a, b] = glyphen;
  return (a.xAdvance + (b.xOffset ?? 0) - (a.xOffset ?? 0) - font.glyphHAdvance(links.glyphe)) * masstab;
}

/** Fasst Zeilen mit gleichem Inhalt zusammen. So entstehen die Klassen, nach denen die Schrift selbst ordnet. */
function fasseZusammen(glyphen, inhalt) {
  const klassen = new Map();
  glyphen.forEach((glyphe, i) => {
    const werte = inhalt(i);
    if (werte.every((wert) => wert === 0)) return;
    const schluessel = werte.join();
    klassen.set(schluessel, [...(klassen.get(schluessel) ?? []), glyphe]);
  });
  return [...klassen.values()];
}

/** Abstände gibt es nur zwischen Zeichen derselben Schriftdatei, wie im Browser. Das ẞ hat deshalb keine. */
function rechneKerning(schrift, stuetzen, glyphen) {
  const eigene = glyphen.filter((g) => g.datei === schrift.latin);
  const n = eigene.length;
  const stufen = achsenpunkte(stuetzen).map(([b, s]) => {
    stelleAchsen(schrift, b / RASTER, s / RASTER);
    return eigene.flatMap((links) => eigene.map((rechts) => Math.round(messePaar(schrift, links, rechts))));
  });
  const links = fasseZusammen(eigene, (i) => stufen.flatMap((stufe) => stufe.slice(i * n, i * n + n)));
  const rechts = fasseZusammen(eigene, (j) => stufen.flatMap((stufe) => eigene.map((_, i) => stufe[i * n + j])));
  const stelle = new Map(eigene.map((g, i) => [g, i]));
  const werte = stufen.map((stufe) => links.flatMap((l) => rechts.map((r) => stufe[stelle.get(l[0]) * n + stelle.get(r[0])])));
  return { links, rechts, werte };
}

/** Prüft je Klassenpaar einen Vertreter an jedem zweiten Rasterpunkt gegen HarfBuzz. */
function vergleicheKerning(schrift, raster, stuetzen, kern) {
  let groesste = { prozent: 0, wo: '' };
  if (!kern.links.length) return groesste;
  for (const breite of raster.breiten.filter((b) => b % 2 === 0)) {
    for (let staerke = 0; staerke <= RASTER; staerke += 2) {
      stelleAchsen(schrift, breite / RASTER, staerke / RASTER);
      const anteile = gewichte(stuetzen, breite, staerke);
      kern.links.forEach((l, i) => kern.rechts.forEach((r, j) => {
        const links = l[l.length - 1];
        const rechts = r[r.length - 1];
        const abstand = mische(anteile, kern.werte, i * kern.rechts.length + j) - messePaar(schrift, links, rechts);
        const prozent = (Math.abs(abstand) / EINHEIT) * 100;
        if (prozent > groesste.prozent) groesste = { prozent, wo: `„${links.zeichen}${rechts.zeichen}“` };
      }));
    }
  }
  return groesste;
}

// ---------------------------------------------------------------- Dateien

/** Jeder Punkt minus Vorpunkt, x und y getrennt. */
const alsSchritte = (k) => k.map((wert, i) => (i < 2 ? wert : wert - k[i - 2]));
const minus = (a, b) => a.map((wert, i) => wert - b[i]);

function packeZeichen(zeichen) {
  return Object.fromEntries([...zeichen].map(([name, { p, b, k }]) => [
    name,
    { p, b, k: k.map((stufe, n) => alsSchritte(n === 0 ? stufe : minus(stufe, k[0]))) },
  ]));
}

function packeKerning({ links, rechts, werte }) {
  const alsText = (klasse) => klasse.map((g) => g.zeichen).join('');
  return {
    links: links.map(alsText),
    rechts: rechts.map(alsText),
    werte: werte.map((stufe, n) => (n === 0 ? stufe : minus(stufe, werte[0]))),
  };
}

function rechneNormal({ wdth, wght }) {
  return {
    breite: wdth ? (100 - wdth.min) / (wdth.max - wdth.min) : 0,
    staerke: (400 - wght.min) / (wght.max - wght.min),
  };
}

/** Maße am Normalwert. Sie gelten für den ganzen Grundsatz, auch wenn seltene Zeichen in der zweiten Datei liegen. */
function messeMasse(schrift, glyphen, normal) {
  stelleAchsen(schrift, normal.breite, normal.staerke);
  const kanten = new Map(glyphen.map((g) => {
    const { yBearing, height } = g.datei.font.glyphExtents(g.glyphe);
    return [g.zeichen, { oben: yBearing * g.datei.masstab, unten: (yBearing + height) * g.datei.masstab }];
  }));
  return {
    versal: Math.round(kanten.get('H').oben),
    klein: Math.round(kanten.get('x').oben),
    ober: Math.round(Math.max(...[...kanten.values()].map((k) => k.oben))),
    unter: Math.round(Math.min(...[...kanten.values()].map((k) => k.unten))),
  };
}

function alsDatei(id, zusatz, inhalt) {
  const text = JSON.stringify(inhalt);
  const fassung = createHash('sha256').update(text).digest('hex').slice(0, 8);
  return { name: `${id}${zusatz}.${fassung}.json`, text, groesse: gzipSync(text, { level: 9 }).length };
}

/** Stufen in der Reihenfolge, in der die Größe gesenkt wird. */
function* groessenschritte({ stuetzen: [fein, grob] }) {
  yield { name: 'keiner', stuetzen: fein, selten: false, nurBuchstaben: false };
  if (grob) yield { name: '1, Abweichung bis 1,5 %', stuetzen: grob, selten: false, nurBuchstaben: false };
  yield { name: '2, seltene Zeichen in der erweiterten Datei', stuetzen: fein, selten: true, nurBuchstaben: false };
  if (grob) yield { name: '1 und 2', stuetzen: grob, selten: true, nurBuchstaben: false };
  yield { name: '3, Kerning nur für Buchstabenpaare', stuetzen: grob ?? fein, selten: true, nurBuchstaben: true };
}

function baueDateien(schrift, raster, glyphen, kopf, schritt) {
  const inBasis = ({ zeichen }) => GRUNDSATZ.includes(zeichen) && !(schritt.selten && SELTEN.includes(zeichen));
  const basis = glyphen.filter(inBasis);
  const zusatz = glyphen.filter((g) => !inBasis(g));
  const kernzeichen = schritt.nurBuchstaben ? basis.filter((g) => /\p{L}/u.test(g.zeichen)) : basis;
  const kern = rechneKerning(schrift, schritt.stuetzen, kernzeichen);
  const zeichen = sammleZeichen(raster, schritt.stuetzen, basis);
  const weitere = sammleZeichen(raster, schritt.stuetzen, zusatz);
  const gemeinsam = {
    ...kopf,
    breite: schritt.stuetzen.breite.map((b) => b / RASTER),
    staerke: schritt.stuetzen.staerke.map((s) => s / RASTER),
  };
  return {
    kern,
    alle: new Map([...zeichen, ...weitere]),
    zahl: [zeichen.size, weitere.size],
    grundsatz: alsDatei(schrift.id, '', { ...gemeinsam, kern: packeKerning(kern), zeichen: packeZeichen(zeichen) }),
    erweitert: alsDatei(schrift.id, '.erweitert', { ...gemeinsam, zeichen: packeZeichen(weitere) }),
  };
}

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
const prozent = ({ prozent: wert, wo }) => `${wert.toFixed(2)} %${wo && ` bei ${wo}`}`;

function meldeErgebnis(id, schritt, dateien, umriss, kerning, eszett) {
  console.log(`${id}
  Zeichen       ${dateien.zahl[0]} im Grundsatz, ${dateien.zahl[1]} erweitert, großes ẞ ${eszett ? 'vorhanden' : 'fehlt'}
  Abweichung    Umriss ${prozent(umriss)}, Kerning ${prozent(kerning)}
  Größe (gzip)  ${kb(dateien.grundsatz.groesse)} Grundsatz, ${kb(dateien.erweitert.groesse)} erweitert
  Größenschritt ${schritt.name}`);
}

async function verarbeite(eintrag) {
  const schrift = await oeffneSchrift(eintrag);
  const glyphen = [...GRUNDSATZ, ...ERWEITERT].map((z) => findeGlyphe(schrift, z)).filter(Boolean);
  const vorhanden = new Set(glyphen.map((g) => g.zeichen));
  const fehlt = PFLICHT.filter((z) => !vorhanden.has(z));
  if (fehlt.length) brichAb(`${schrift.id}: Es fehlt „${fehlt.join('')}“.`);

  const raster = rechneRaster(schrift, glyphen);
  const normal = rechneNormal(schrift.achsen);
  const eszett = vorhanden.has('ẞ');
  const imGrundsatz = glyphen.filter((g) => GRUNDSATZ.includes(g.zeichen));
  const kopf = { schrift: schrift.id, einheit: EINHEIT, normal, masse: messeMasse(schrift, imGrundsatz, normal), eszett };

  for (const schritt of groessenschritte(eintrag)) {
    const dateien = baueDateien(schrift, raster, glyphen, kopf, schritt);
    if (dateien.grundsatz.groesse > HOECHSTENS) continue;
    const umriss = vergleicheUmrisse(raster, schritt.stuetzen, dateien.alle);
    const kerning = vergleicheKerning(schrift, raster, schritt.stuetzen, dateien.kern);
    meldeErgebnis(schrift.id, schritt, dateien, umriss, kerning, eszett);
    for (const [was, wert] of [['Umriss', umriss], ['Kerning', kerning]]) {
      if (wert.prozent > ABBRUCH) brichAb(`${schrift.id}: ${was} weicht um ${prozent(wert)} ab, erlaubt sind ${ABBRUCH} %.`);
      if (wert.prozent > WARNUNG) console.warn(`  Warnung       ${was} weicht um mehr als ${WARNUNG} % ab.`);
    }
    return { id: schrift.id, grundsatz: dateien.grundsatz, erweitert: dateien.erweitert };
  }
  return brichAb(`${schrift.id}: Der Grundsatz bleibt über ${kb(HOECHSTENS)}.`);
}

function schreibeErgebnis(ergebnisse) {
  mkdirSync(ZIEL, { recursive: true });
  const dateien = ergebnisse.flatMap((e) => [e.grundsatz, e.erweitert]);
  const gueltig = new Set(dateien.map((d) => d.name));
  for (const name of readdirSync(ZIEL)) {
    if (name.endsWith('.json') && !gueltig.has(name)) rmSync(new URL(name, ZIEL));
  }
  for (const { name, text } of dateien) writeFileSync(new URL(name, ZIEL), text);

  const zeilen = ergebnisse.map(({ id, grundsatz, erweitert }) => `  '${id}': {
    grundsatz: '/umrisse/${grundsatz.name}',
    erweitert: '/umrisse/${erweitert.name}',
  },`);
  writeFileSync(VERZEICHNIS, `// Erzeugt von scripts/umrisse.mjs, nicht von Hand ändern.

export type Umrissadressen = { grundsatz: string; erweitert: string };

/** Aktuelle Adressen je Schrift. Der Name enthält die Fassung, deshalb darf der Browser sie dauerhaft behalten. */
export const UMRISSDATEIEN: Readonly<Record<string, Umrissadressen>> = {
${zeilen.join('\n')}
};
`);
}

const ergebnisse = [];
for (const eintrag of SCHRIFTEN) ergebnisse.push(await verarbeite(eintrag));
schreibeErgebnis(ergebnisse);
console.log(`Fertig: ${ergebnisse.length * 2} Dateien in public/umrisse und lib/umrissdateien.ts.`);
