'use server';

import { revalidatePath } from 'next/cache';
import { codeStimmt, merkeAnmeldung } from '@/lib/zugang';

// Eigene Datei, damit das Formular auch im Musterbogen steht: aktionen.ts lädt lib/baserow.ts, der soll ohne auskommen.
export async function anmelden(_vorher: string, daten: FormData): Promise<string> {
  if (!codeStimmt(String(daten.get('code') ?? ''))) return 'Der Code stimmt nicht.';
  await merkeAnmeldung();
  // Gilt für alle Seiten unter /versand, die Anmeldung kann auf jeder von ihnen beginnen.
  revalidatePath('/versand', 'layout');
  return '';
}
