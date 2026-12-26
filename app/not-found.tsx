import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { spracheDesBrowsers, type Sprache } from '@/lib/sprache';
import { WOERTERBUCH } from '@/lib/woerterbuch';

/** Diese Seite kennt keinen Empfänger. Sie nimmt die Sprache des Browsers wie die allgemeine Karte. */
async function sprache(): Promise<Sprache> {
  return spracheDesBrowsers((await headers()).get('accept-language'));
}

export async function generateMetadata(): Promise<Metadata> {
  // Auch die Beschreibung: sonst stünde unter einem englischen Titel der deutsche Satz aus dem Layout.
  const { fehlt } = WOERTERBUCH[await sprache()];
  return { title: fehlt.titel, description: fehlt.text };
}

export default async function NichtGefunden() {
  const gewaehlt = await sprache();
  const { fehlt } = WOERTERBUCH[gewaehlt];
  return (
    // Das Layout sagt `lang="de"`, deshalb trägt der Inhalt seine Sprache selbst.
    <main className="fehlt" lang={gewaehlt}>
      <h1>{fehlt.titel}</h1>
      <p>{fehlt.text}</p>
    </main>
  );
}
