import type { Anrede } from './typen';

/** Vorname in Kleinbuchstaben plus vier Zufallszeichen, damit Links nicht erratbar sind. */
export function neuesKuerzel(name: string): string {
  const vorname = name.trim().split(/\s+/)[0] ?? '';
  const basis = vorname
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[^a-z0-9]/g, '')
    .slice(0, 20) || 'gruss';
  const zeichen = 'abcdefghjkmnpqrstuvwxyz23456789';
  const zufall = new Uint32Array(4);
  crypto.getRandomValues(zufall);
  let ende = '';
  for (const z of zufall) ende += zeichen[z % zeichen.length];
  return `${basis}-${ende}`;
}

/** Deutsche Nummern in das Format für wa.me bringen: nur Ziffern, mit Ländervorwahl. */
export function telefonFuerWhatsApp(telefon: string): string {
  let n = telefon.replace(/[^\d+]/g, '');
  if (n.startsWith('+')) n = n.slice(1);
  else if (n.startsWith('00')) n = n.slice(2);
  else if (n.startsWith('0')) n = `49${n.slice(1)}`;
  return n.replace(/\D/g, '');
}

export function jetztInBerlin(): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).format(new Date());
}

export function standardGruss(anrede: Anrede): string {
  return anrede === 'sie'
    ? 'Wir wünschen Ihnen ruhige Tage und einen guten Start ins neue Jahr.'
    : 'Wir wünschen dir ruhige Tage und einen guten Start ins neue Jahr.';
}

export const VORLAGE: Record<Anrede, string> = {
  du: 'Hallo {name}, wir haben dir etwas Kleines zu Weihnachten gebaut: {link}',
  sie: 'Hallo {name}, ein kleiner Weihnachtsgruß von uns für Sie: {link}',
};

export const ABSENDER = process.env.NEXT_PUBLIC_ABSENDER ?? 'Claudi, Thorsten, Arthur und Richard Jankowski';
