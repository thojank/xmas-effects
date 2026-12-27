'use client';

import { useEffect, useEffectEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useKartei } from './zugang';

/** Meldet, dass es die gesuchte Person nicht gibt, und räumt die Adresse auf. Sonst käme die Meldung bei jedem Neuladen wieder. */
export default function Unbekannt() {
  const { melde } = useKartei();
  const router = useRouter();
  const sage = useEffectEvent(() => {
    melde({ text: 'Diese Person gibt es nicht oder nicht mehr.', art: 'fehler' });
    router.replace('/versand/personen');
    // Wer aus der Liste kam, hatte eine veraltete vor sich.
    router.refresh();
  });
  useEffect(() => sage(), []);
  return null;
}
