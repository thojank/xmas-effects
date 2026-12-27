'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

/** Lädt nach einem Ausfall neu, aber nicht die ganze Seite: Sonst gingen Entwürfe verloren. */
export default function NochEinmal() {
  const router = useRouter();
  const [laeuft, starte] = useTransition();
  return <button type="button" className="taste" aria-disabled={laeuft} onClick={() => { if (!laeuft) starte(() => router.refresh()); }}>Erneut versuchen</button>;
}
