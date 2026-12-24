'use server';

import { revalidatePath } from 'next/cache';
import { codeStimmt, merkeAnmeldung } from '@/lib/zugang';

// Eigene Anmeldung statt der aus app/versand/aktionen.ts: Jene Datei lädt lib/baserow.ts, der Musterbogen soll ohne auskommen.
export async function anmelden(_vorher: string, daten: FormData): Promise<string> {
  if (!codeStimmt(String(daten.get('code') ?? ''))) return 'Der Code stimmt nicht.';
  await merkeAnmeldung();
  revalidatePath('/versand/muster');
  return '';
}
