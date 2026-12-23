import 'server-only';
import { BEISPIELE } from '@/daten/beispiel';
import { KUERZEL_MUSTER, type Anrede, type Empfaenger } from './typen';

const BASIS = (process.env.BASEROW_API_URL ?? 'https://api.baserow.io').replace(/\/$/, '');
const TOKEN = process.env.BASEROW_TOKEN ?? '';
const TABELLE = process.env.BASEROW_TABLE_GRUESSE ?? '';

/** Ohne Token und Tabelle läuft die App mit Beispieldaten im Arbeitsspeicher. */
export const baserowAktiv = Boolean(TOKEN && TABELLE);

// Feldnamen in Baserow. Alle Felder als Text anlegen (siehe README).
const FELD = {
  name: 'Name',
  anrede: 'Anrede',
  telefon: 'Telefon',
  kuerzel: 'Kuerzel',
  gruss: 'Gruss',
  status: 'Status',
  angeschrieben: 'Angeschrieben',
  geoeffnet: 'Geoeffnet',
  aufrufe: 'Aufrufe',
  notiz: 'Notiz',
  karte: 'Karte',
} as const;

type Zeile = Record<string, unknown> & { id: number };

function text(wert: unknown): string {
  if (wert == null) return '';
  if (typeof wert === 'object') {
    const v = (wert as { value?: unknown }).value;
    return v == null ? '' : String(v);
  }
  return String(wert).trim();
}

function ausZeile(z: Zeile): Empfaenger {
  const anrede: Anrede = text(z[FELD.anrede]).toLowerCase().startsWith('s') ? 'sie' : 'du';
  return {
    id: z.id,
    name: text(z[FELD.name]),
    anrede,
    telefon: text(z[FELD.telefon]),
    kuerzel: text(z[FELD.kuerzel]),
    gruss: text(z[FELD.gruss]),
    status: text(z[FELD.status]),
    angeschrieben: text(z[FELD.angeschrieben]),
    geoeffnet: text(z[FELD.geoeffnet]),
    aufrufe: Number.parseInt(text(z[FELD.aufrufe]), 10) || 0,
    notiz: text(z[FELD.notiz]),
    karte: text(z[FELD.karte]),
  };
}

async function anfrage<T>(pfad: string, init?: RequestInit): Promise<T> {
  const url = pfad.startsWith('http') ? pfad : `${BASIS}/api/database/rows/table/${TABELLE}/${pfad}`;
  const antwort = await fetch(url, {
    ...init,
    cache: 'no-store',
    headers: { Authorization: `Token ${TOKEN}`, 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!antwort.ok) {
    const inhalt = await antwort.text().catch(() => '');
    throw new Error(`Baserow ${antwort.status}: ${inhalt.slice(0, 300)}`);
  }
  return (await antwort.json()) as T;
}

export async function alleEmpfaenger(): Promise<Empfaenger[]> {
  if (!baserowAktiv) return BEISPIELE;
  const liste: Empfaenger[] = [];
  let seite = 1;
  for (;;) {
    const daten = await anfrage<{ results: Zeile[]; next: string | null }>(
      `?user_field_names=true&size=200&page=${seite}`,
    );
    liste.push(...daten.results.map(ausZeile));
    if (!daten.next || seite > 50) break;
    seite += 1;
  }
  return liste.filter((e) => e.name);
}

export async function empfaengerPerKuerzel(kuerzel: string): Promise<Empfaenger | null> {
  if (!KUERZEL_MUSTER.test(kuerzel)) return null;
  if (!baserowAktiv) return BEISPIELE.find((e) => e.kuerzel === kuerzel) ?? null;
  const daten = await anfrage<{ results: Zeile[] }>(
    `?user_field_names=true&size=2&filter__${FELD.kuerzel}__equal=${encodeURIComponent(kuerzel)}`,
  );
  const treffer = daten.results.map(ausZeile).find((e) => e.kuerzel === kuerzel);
  return treffer ?? null;
}

type Aenderung = Partial<Pick<Empfaenger, 'name' | 'anrede' | 'telefon' | 'kuerzel' | 'gruss' | 'status' | 'angeschrieben' | 'geoeffnet' | 'notiz' | 'karte'>> & {
  aufrufe?: number;
};

function alsFelder(a: Aenderung): Record<string, string> {
  const felder: Record<string, string> = {};
  for (const [schluessel, wert] of Object.entries(a)) {
    if (wert === undefined) continue;
    const feld = FELD[schluessel as keyof typeof FELD];
    felder[feld] = schluessel === 'anrede' ? (wert === 'sie' ? 'Sie' : 'Du') : String(wert);
  }
  return felder;
}

export async function aendereEmpfaenger(id: number, aenderung: Aenderung): Promise<void> {
  if (!baserowAktiv) {
    const e = BEISPIELE.find((b) => b.id === id);
    if (e) Object.assign(e, aenderung);
    return;
  }
  await anfrage(`${id}/?user_field_names=true`, { method: 'PATCH', body: JSON.stringify(alsFelder(aenderung)) });
}

export async function legeEmpfaengerAn(neu: Aenderung): Promise<void> {
  if (!baserowAktiv) {
    BEISPIELE.push({
      id: Math.max(0, ...BEISPIELE.map((b) => b.id)) + 1,
      name: '', anrede: 'du', telefon: '', kuerzel: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '', aufrufe: 0, notiz: '', karte: '',
      ...neu,
    });
    return;
  }
  await anfrage(`?user_field_names=true`, { method: 'POST', body: JSON.stringify(alsFelder(neu)) });
}
