'use server';

import { revalidatePath } from 'next/cache';
import { aendereEmpfaenger, legeEmpfaengerAn } from '@/lib/baserow';
import { leseEinstellung, type Einstellung } from '@/lib/karte';
import { kiVorschlag } from '@/lib/ki';
import { jetztInBerlin, neuesKuerzel } from '@/lib/text';
import type { Anrede } from '@/lib/typen';
import { codeStimmt, istAngemeldet, merkeAnmeldung } from '@/lib/zugang';

export async function anmelden(_vorher: string, daten: FormData): Promise<string> {
  const eingabe = String(daten.get('code') ?? '');
  if (!codeStimmt(eingabe)) return 'Der Code stimmt nicht.';
  await merkeAnmeldung();
  revalidatePath('/versand');
  return '';
}

export async function alsAngeschrieben(id: number): Promise<void> {
  if (!(await istAngemeldet())) throw new Error('Nicht angemeldet');
  await aendereEmpfaenger(id, { status: 'angeschrieben', angeschrieben: jetztInBerlin() });
  revalidatePath('/versand');
}

export async function zuruecksetzen(id: number): Promise<void> {
  if (!(await istAngemeldet())) throw new Error('Nicht angemeldet');
  await aendereEmpfaenger(id, { status: '', angeschrieben: '' });
  revalidatePath('/versand');
}

export async function neuerEmpfaenger(_vorher: string, daten: FormData): Promise<string> {
  if (!(await istAngemeldet())) return 'Nicht angemeldet.';
  const name = String(daten.get('name') ?? '').trim();
  if (!name) return 'Bitte einen Namen eintragen.';
  try {
    await legeEmpfaengerAn({
      name,
      telefon: String(daten.get('telefon') ?? '').trim(),
      anrede: daten.get('anrede') === 'sie' ? 'sie' : 'du',
      gruss: String(daten.get('gruss') ?? '').trim(),
      kuerzel: neuesKuerzel(name),
    });
  } catch (fehler) {
    return `Speichern fehlgeschlagen: ${fehler instanceof Error ? fehler.message : 'unbekannter Fehler'}`;
  }
  revalidatePath('/versand');
  return '';
}

export async function speichereKarte(id: number, gruss: string, roh: unknown): Promise<string> {
  if (!(await istAngemeldet())) return 'Nicht angemeldet.';
  try {
    await aendereEmpfaenger(id, { gruss: gruss.trim().slice(0, 400), karte: JSON.stringify(leseEinstellung(roh)) });
  } catch (fehler) {
    return `Speichern fehlgeschlagen: ${fehler instanceof Error ? fehler.message : 'unbekannter Fehler'}`;
  }
  revalidatePath('/versand');
  return '';
}

export async function holeKiVorschlag(
  name: string, anrede: Anrede, roh: unknown,
): Promise<{ fehler: string; einstellung?: Einstellung; gruss?: string }> {
  if (!(await istAngemeldet())) return { fehler: 'Nicht angemeldet.' };
  try {
    const ergebnis = await kiVorschlag({ name: name.slice(0, 80), anrede, bisher: leseEinstellung(roh) });
    return { fehler: '', ...ergebnis };
  } catch (fehler) {
    return { fehler: fehler instanceof Error ? fehler.message : 'Unbekannter Fehler' };
  }
}
