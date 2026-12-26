// Miniatur einer Karte für die Versandübersicht: das Plakat des Auftakts im Hochformat als SVG, in den Farben und
// der Schrift der Karte. Ohne `next/og` und ohne Kleinschrift, siehe `lib/namensplakat.ts`.

import 'server-only';
import { createHash } from 'node:crypto';
import { teileBahnen } from '@/components/effekte/quergelesen';
import { stelleQuer, type Feld, type Kanten } from '@/components/umriss';
import { fuerKarte, standVon, type Look } from './karte';
import { namensplakat } from './namensplakat';
import type { Sprache } from './sprache';
import type { Empfaenger } from './typen';
import { UMRISSDATEIEN } from './umrissdateien';

/** `adresse` führt zum Bild, `grund` ist die Grundfarbe der Karte für den Ersatz bei Ladefehlern. */
export type Miniaturbild = { adresse: string; grund: string };

/**
 * Fassung der Zeichnung. Browser behalten Miniaturen dauerhaft. Ändert sich das Aussehen bei gleicher Karte, etwa
 * durch einen Umbau des Auftakts, muss diese Zahl steigen, sonst bleiben die alten Bilder stehen.
 */
const FASSUNG = 1;

/** Größe einer Karte. Der Auftakt rechnet mit festen Pixelwerten, in 48 × 96 px entstünde ein anderes Plakat. */
const FLAECHE = { w: 390, h: 780 };
const RAND = 20;
const FELD: Feld = { x: RAND, y: RAND, w: FLAECHE.w - 2 * RAND, h: FLAECHE.h - 2 * RAND };

/** `name` ist, was im Auftakt groß steht, bei Weihnachten der Name. */
function ansicht(e: Empfaenger): { name: string; look: Look; sprache: Sprache } {
  const { auftakt, look, sprache } = fuerKarte(standVon(e));
  return { name: auftakt, look, sprache };
}

// Ohne die Sprache: Der Auftakt zeigt nur den Namen, und die Adressen der Miniaturen sollen bleiben, wie sie sind.
function schluesselZu({ name, look }: { name: string; look: Look }): string {
  const { grund, schrift, akzent } = look.farben;
  const { grundsatz, erweitert } = UMRISSDATEIEN[look.schrift];
  const inhalt = JSON.stringify([FASSUNG, name, look.schrift, grund, schrift, akzent, grundsatz, erweitert]);
  return createHash('sha256').update(inhalt).digest('hex').slice(0, 16);
}

/** Ändert sich genau dann, wenn sich das Bild ändern kann. Steht in Adressen und verrät deshalb nichts über die Karte. */
export function miniaturSchluessel(e: Empfaenger): string {
  return schluesselZu(ansicht(e));
}

export function miniaturbild(e: Empfaenger): Miniaturbild {
  const karte = ansicht(e);
  return { adresse: `/versand/miniatur/${e.id}?s=${schluesselZu(karte)}`, grund: karte.look.farben.grund };
}

const ZEICHEN_IN_XML: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Steuerzeichen fallen weg: In XML sind sie auch maskiert verboten, das ganze Bild bliebe leer. */
function maskiere(text: string): string {
  return text.replace(/[\u0000-\u001f\u007f\ufffe\uffff]/g, '').replace(/[&<>"']/g, (zeichen) => ZEICHEN_IN_XML[zeichen]);
}

/**
 * Geschätzte Zeichenbreiten in Tausendsteln der Schriftgröße, der erste Treffer gilt. Auf dem Server lässt sich eine
 * Systemschrift nicht messen. Die Werte sind reichlich, damit der Name nicht über den Rand läuft.
 */
const BREITEN: readonly (readonly [RegExp, number])[] = [
  [/\p{Emoji_Presentation}/u, 1300],
  // Die breitesten Buchstaben und alles jenseits der europäischen Schriften, etwa chinesische Zeichen.
  [/[MWЖШЩЮ\u1100-\u{10ffff}]/u, 1050],
  [/[\p{Lu}mw&@]/u, 850],
];
const UEBRIGE = 600;

function schaetzeKanten(text: string): Kanten {
  const breite = (zeichen: string) => BREITEN.find(([muster]) => muster.test(zeichen))?.[1] ?? UEBRIGE;
  return { links: 0, rechts: [...text].reduce((summe, zeichen) => summe + breite(zeichen), 0), oben: 900, unten: -250 };
}

/** Der Name ohne Umrisse, gesetzt wie das Ersatzplakat der Karte: von unten nach oben, je Namensteil eine Bahn. */
function ersatz(name: string): string {
  const bahnen = teileBahnen(name.normalize('NFC'), FELD, schaetzeKanten);
  const kanten = bahnen.map(schaetzeKanten);
  return stelleQuer(kanten, FELD, { gedreht: true }).map(({ s, an }, i) => {
    const x = Math.round(an + kanten[i].oben * s);
    return `<text transform="translate(${x} ${FELD.y + FELD.h}) rotate(-90)" font-size="${Math.floor(1000 * s)}">${maskiere(bahnen[i])}</text>`;
  }).join('');
}

/** Das vollständige SVG. Ohne Umrisse steht der Name in einer Serifenschrift da, damit nie ein leeres Bild entsteht. */
export async function zeichneMiniatur(e: Empfaenger): Promise<string> {
  const { name, look, sprache } = ansicht(e);
  const { grund, schrift } = look.farben;
  // Ein Fehler beim Zeichnen zählt wie fehlende Umrisse, wie bei der Linkvorschau.
  const pfade = await namensplakat(name, look, { feld: FELD, stellen: 0, sprache }).catch(() => null);
  const inhalt = pfade
    ? pfade.map(({ d, deckkraft }) => `<path d="${d}"${deckkraft < 1 ? ` fill-opacity="${deckkraft}"` : ''}/>`).join('')
    : `<g font-family="Georgia, 'Times New Roman', serif">${ersatz(name)}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${FLAECHE.w}" height="${FLAECHE.h}" viewBox="0 0 ${FLAECHE.w} ${FLAECHE.h}" fill="${schrift}">`
    + `<rect width="${FLAECHE.w}" height="${FLAECHE.h}" fill="${grund}"/>${inhalt}</svg>`;
}
