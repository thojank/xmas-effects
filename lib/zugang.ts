import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

const KEKS = 'versand';
const hash = (wert: string) => createHash('sha256').update(`xmas:${wert}`).digest('hex');

export const zugangEingerichtet = Boolean(process.env.VERSAND_CODE);

export function codeStimmt(eingabe: string): boolean {
  const soll = process.env.VERSAND_CODE;
  if (!soll) return false;
  const a = Buffer.from(hash(eingabe));
  const b = Buffer.from(hash(soll));
  return timingSafeEqual(a, b);
}

export async function istAngemeldet(): Promise<boolean> {
  const soll = process.env.VERSAND_CODE;
  // Ohne Code nur lokal offen, nie im Betrieb.
  if (!soll) return process.env.NODE_ENV !== 'production';
  const keks = (await cookies()).get(KEKS)?.value ?? '';
  const a = Buffer.from(keks);
  const b = Buffer.from(hash(soll));
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function merkeAnmeldung(): Promise<void> {
  (await cookies()).set(KEKS, hash(process.env.VERSAND_CODE ?? ''), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 30,
  });
}
