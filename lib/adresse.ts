import { headers } from 'next/headers';

/** Öffentliche Adresse ohne Schrägstrich am Ende, Grundlage aller Kurzlinks. */
export async function basisAdresse(): Promise<string> {
  const fest = process.env.NEXT_PUBLIC_BASIS_URL;
  if (fest) return fest.replace(/\/$/, '');
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const protokoll = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  return `${protokoll}://${host}`;
}
