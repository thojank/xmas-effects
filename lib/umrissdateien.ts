// Erzeugt von scripts/umrisse.mjs, nicht von Hand ändern.

export type Umrissadressen = { grundsatz: string; erweitert: string };

/** Aktuelle Adressen je Schrift. Der Name enthält die Fassung, deshalb darf der Browser sie dauerhaft behalten. */
export const UMRISSDATEIEN: Readonly<Record<string, Umrissadressen>> = {
  'bricolage-grotesque': {
    grundsatz: '/umrisse/bricolage-grotesque.f291e66c.json',
    erweitert: '/umrisse/bricolage-grotesque.erweitert.332bfa45.json',
  },
  'anybody': {
    grundsatz: '/umrisse/anybody.4050fe9a.json',
    erweitert: '/umrisse/anybody.erweitert.b0e6ea2e.json',
  },
  'archivo': {
    grundsatz: '/umrisse/archivo.caab03c4.json',
    erweitert: '/umrisse/archivo.erweitert.212fc38b.json',
  },
  'big-shoulders-display': {
    grundsatz: '/umrisse/big-shoulders-display.7680dbfd.json',
    erweitert: '/umrisse/big-shoulders-display.erweitert.07d4a2de.json',
  },
  'unbounded': {
    grundsatz: '/umrisse/unbounded.e1812247.json',
    erweitert: '/umrisse/unbounded.erweitert.d1e3535b.json',
  },
  'fraunces': {
    grundsatz: '/umrisse/fraunces.60b2c1d5.json',
    erweitert: '/umrisse/fraunces.erweitert.61754fc7.json',
  },
  'playfair': {
    grundsatz: '/umrisse/playfair.7b185311.json',
    erweitert: '/umrisse/playfair.erweitert.4c5bbcbf.json',
  },
  'martian-mono': {
    grundsatz: '/umrisse/martian-mono.c10b3177.json',
    erweitert: '/umrisse/martian-mono.erweitert.8a832897.json',
  },
};
