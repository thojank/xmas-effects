import 'server-only';
import type { Ablage } from './bildspeicher';

// Die Ablage bei Vercel Blob, in einem privaten Store.
//
// Anmeldung: Vercel gibt der App mit jeder Anfrage einen kurzlebigen Ausweis (OIDC) und nennt den Store in
// `BLOB_STORE_ID`. Mehr braucht das Paket nicht, einen festen Schlüssel gibt es mit Absicht nicht.
//
// Im Hobby-Tarif sind je Monat 2.000 `put` und `list` frei und 10.000 Lesevorgänge, die der Zwischenspeicher nicht
// beantwortet. `del` ist frei. Darüber ist der Store 30 Tage gesperrt.

/**
 * Nach so vielen ms gilt ein Aufruf als gescheitert. Das Paket versucht es bei Störungen sonst zehnmal mit wachsender
 * Pause, und jeder Versuch kann als Operation zählen.
 */
const GEDULD = 15_000;
const EIN_JAHR = 60 * 60 * 24 * 365;

// Erst laden, wenn der Store gebraucht wird. Karten ohne Bild zahlen so nichts dafür.
const paket = () => import('@vercel/blob');

/** Die Fehler des Pakets sind englisch und nennen Schlüssel, die es hier nicht gibt. Der ursprüngliche bleibt für das Protokoll. */
async function versuche<T>(tu: () => Promise<T>): Promise<T> {
  try {
    return await tu();
  } catch (fehler) {
    const { BlobStoreSuspendedError } = await paket();
    throw new Error(
      fehler instanceof BlobStoreSuspendedError
        ? 'Der Bildspeicher ist gesperrt. Vermutlich ist das Kontingent dieses Monats bei Vercel verbraucht.'
        : 'Der Bildspeicher antwortet nicht. Bitte später noch einmal versuchen.',
      { cause: fehler },
    );
  }
}

export function blobAblage(storeId: string): Ablage {
  const zugriff = () => ({ access: 'private' as const, storeId, abortSignal: AbortSignal.timeout(GEDULD) });

  const lies: Ablage['lies'] = async (pfad, frisch) => {
    const { get } = await paket();
    const treffer = await get(pfad, { ...zugriff(), useCache: !frisch });
    if (treffer?.statusCode !== 200) return null;
    return {
      bytes: new Uint8Array(await new Response(treffer.stream).arrayBuffer()),
      // Kommt die Antwort gepackt, ist die Marke als schwach gekennzeichnet. Der Store vergleicht nur starke.
      etag: treffer.blob.etag.replace(/^W\//, ''),
    };
  };

  return {
    lies: (pfad, frisch) => versuche(() => lies(pfad, frisch)),
    schreibe: (pfad, inhalt, wenn) => versuche(async () => {
      const { put, BlobPreconditionFailedError } = await paket();
      try {
        await put(pfad, Buffer.from(inhalt), {
          ...zugriff(),
          contentType: pfad.endsWith('.json') ? 'application/json' : 'image/jpeg',
          cacheControlMaxAge: EIN_JAHR,
          ...(wenn === 'immer' ? { allowOverwrite: true } : wenn === 'neu' ? { allowOverwrite: false } : { ifMatch: wenn.etag }),
        });
        return true;
      } catch (fehler) {
        if (fehler instanceof BlobPreconditionFailedError) return false;
        // Für „gibt es schon“ hat das Paket keinen eigenen Fehler. Nachsehen ist sicherer als dessen Text zu deuten.
        if (wenn === 'neu' && await lies(pfad, true)) return false;
        throw fehler;
      }
    }),
    zaehleAuf: (anfang) => versuche(async () => {
      const { list } = await paket();
      const dateien: Awaited<ReturnType<Ablage['zaehleAuf']>> = [];
      let cursor: string | undefined;
      do {
        const seite = await list({ ...zugriff(), prefix: anfang, cursor });
        dateien.push(...seite.blobs.map(({ pathname, size, uploadedAt }) => ({ pfad: pathname, bytes: size, zeit: uploadedAt })));
        cursor = seite.hasMore ? seite.cursor : undefined;
      } while (cursor);
      return dateien;
    }),
    loesche: (pfade) => versuche(async () => {
      const { del } = await paket();
      await del([...pfade], zugriff());
    }),
  };
}
