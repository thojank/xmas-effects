import 'server-only';
import { tagesadresse, tagestitel } from './geburtstag';
import type { Sprache } from './sprache';
import type { Tag } from './zahlform';

// Wer an einem Tag geboren ist und was an ihm geschah, von der Tagesseite der Wikipedia in der Sprache der Karte.
//
// Gefragt wird nur, wenn jemand auf der Versandseite Vorschläge holt, nie beim Öffnen einer Karte: je Seite eine
// Anfrage, danach eine Woche aus dem Zwischenspeicher. Die Regeln der Wikimedia verlangen eine erkennbare Kennung und
// bitten um eine Kontaktangabe. Die steht hier nicht im Code, sondern freiwillig in `WIKIPEDIA_KONTAKT`.

/** Eine Zeile der Tagesseite. `zeile` ist ihr Wortlaut mit Jahr, `text` dasselbe ohne. */
export type Tageszeile = { zeile: string; jahr: number; text: string };

export type Tagesseite = { adresse: string; personen: readonly Tageszeile[]; ereignisse: readonly Tageszeile[] };

const EINE_WOCHE = 7 * 24 * 60 * 60;

const ABSCHNITTE: Readonly<Record<Sprache, { personen: string; ereignisse: string }>> = {
  de: { personen: 'Geboren', ereignisse: 'Ereignisse' },
  en: { personen: 'Births', ereignisse: 'Events' },
  es: { personen: 'Nacimientos', ereignisse: 'Acontecimientos' },
};

/** Nur die deutsche Seite ordnet Ereignisse nach Gebieten. Diese hier geben für einen Gruß nichts her. */
const OHNE = ['Politik und Weltgeschehen', 'Katastrophen', 'Religion'];

/** Je Zeile ein Jahr, dann Doppelpunkt oder Strich. Manche deutschen Zeilen tragen ein Zeichen, das nur so aussieht. */
const ZEILE = /^(\d{1,4})\s*[:ː–—-]\s*(\S.*)$/;

const einzeilig = (text: string) => text.normalize('NFC').replace(/\s+/g, ' ').trim();

/** Zerlegt den reinen Text der Seite. Was keine Zeile mit Jahr ist, etwa eine Einleitung, fällt weg. */
export function leseTagestext(text: string, sprache: Sprache): Omit<Tagesseite, 'adresse'> {
  const gefunden: { personen: Tageszeile[]; ereignisse: Tageszeile[] } = { personen: [], ereignisse: [] };
  let abschnitt: keyof typeof gefunden | null = null;
  let gebiet = '';
  for (const roh of text.split('\n')) {
    const zeile = einzeilig(roh);
    const kopf = /^(=+) (.+) \1$/.exec(zeile);
    if (kopf) {
      if (kopf[1].length === 2) {
        const { personen, ereignisse } = ABSCHNITTE[sprache];
        abschnitt = kopf[2] === personen ? 'personen' : kopf[2] === ereignisse ? 'ereignisse' : null;
        gebiet = '';
      } else if (kopf[1].length === 3) gebiet = kopf[2];
      continue;
    }
    const treffer = abschnitt && !OHNE.includes(gebiet) ? ZEILE.exec(zeile) : null;
    if (abschnitt && treffer) gefunden[abschnitt].push({ zeile, jahr: Number(treffer[1]), text: treffer[2] });
  }
  return gefunden;
}

const istObjekt = (wert: unknown): wert is Record<string, unknown> => typeof wert === 'object' && wert !== null && !Array.isArray(wert);

function kennung(): string {
  // Eine Kopfzeile verträgt keine Umbrüche, und Klammern begrenzen die Angabe.
  const kontakt = (process.env.WIKIPEDIA_KONTAKT ?? '').replace(/[^\x20-\x7e]|[()]/g, '').trim();
  return `digitale-postkarte/1.0${kontakt && ` (${kontakt})`}`;
}

/** Holt die Tagesseite. Wirft mit einem Satz für Thorsten, wenn sie nicht zu haben ist. */
export async function holeTagesseite(tag: Tag, sprache: Sprache): Promise<Tagesseite> {
  const angaben = new URLSearchParams({
    action: 'query', prop: 'extracts', explaintext: '1', redirects: '1', format: 'json', formatversion: '2',
    titles: tagestitel(tag, sprache),
  });
  let daten: unknown;
  try {
    const antwort = await fetch(`https://${sprache}.wikipedia.org/w/api.php?${angaben}`, {
      cache: 'force-cache',
      next: { revalidate: EINE_WOCHE },
      headers: { Accept: 'application/json', 'User-Agent': kennung() },
      signal: AbortSignal.timeout(10000),
    });
    if (!antwort.ok) throw new Error(String(antwort.status));
    daten = await antwort.json();
  } catch (fehler) {
    throw new Error('Die Tagesseite der Wikipedia ist gerade nicht erreichbar.', { cause: fehler });
  }
  const abfrage = istObjekt(daten) && istObjekt(daten.query) ? daten.query : {};
  const seite: unknown = Array.isArray(abfrage.pages) ? abfrage.pages[0] : null;
  const text = istObjekt(seite) && typeof seite.extract === 'string' ? seite.extract : '';
  const gelesen = leseTagestext(text, sprache);
  if (!gelesen.personen.length) throw new Error('Auf der Tagesseite der Wikipedia stand nichts Lesbares.');
  return { adresse: tagesadresse(tag, sprache), ...gelesen };
}
