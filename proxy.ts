import { NextResponse, type NextRequest } from 'next/server';

/**
 * Diese Adresse gibt es nicht, also antwortet `app/not-found.tsx` mit 404. Sie muss auch an jeder Route mit `[…]`
 * vorbeigehen: Landet sie bei einer, dekodiert Next.js dort die ursprüngliche Adresse noch einmal und bricht doch ab.
 */
const UNBEKANNT = '/-/-';

function istLesbar(pfad: string): boolean {
  try {
    decodeURIComponent(pfad);
    return true;
  } catch {
    // Etwa `/%FF`. Genau danach wird hier gefragt.
    return false;
  }
}

/**
 * Next.js dekodiert den Pfad beim Zuordnen der Route und bricht dabei mit einem nackten Fehler ab, bevor eine Seite
 * antworten kann. Deshalb bekommen unlesbare Adressen schon hier die Seite für unbekannte Links.
 */
export function proxy(anfrage: NextRequest) {
  if (istLesbar(anfrage.nextUrl.pathname)) return NextResponse.next();
  return NextResponse.rewrite(new URL(UNBEKANNT, anfrage.url));
}

export const config = {
  // Nur Pfade mit `%`. Kein Kurzlink und kein altes Kürzel enthält das Zeichen, sie laufen also nie hier durch.
  // Dateien unter `/_next/` dürfen es im Namen tragen und bleiben ebenfalls außen vor.
  matcher: '/((?!_next/).*%.*)',
};
