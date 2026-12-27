const UMRISSE = './public/umrisse/*.json';
const VORSCHAU_DATEIEN = [UMRISSE, './node_modules/@fontsource/instrument-serif/files/*-400-normal.woff'];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Schaltet den Bilddienst `/_next/image` ab. Er holt auch Kartenbilder, behält sie öffentlich und zeigt sie noch, wenn
  // das Bild von der Karte genommen ist. Die App nutzt kein next/image.
  images: { unoptimized: true },
  // Das Vorschaubild liest Umrisse und die Kleinschrift zur Laufzeit von der Platte (lib/vorschaubild.tsx).
  // Ohne diese Angabe fehlen die Dateien in der Funktion auf Vercel.
  outputFileTracingIncludes: {
    '/opengraph-image': VORSCHAU_DATEIEN,
    '/[code]/opengraph-image': VORSCHAU_DATEIEN,
    // Der Stern statt `[marke]` aus demselben Grund wie unten bei den Miniaturen.
    '/gruss/*/opengraph-image': VORSCHAU_DATEIEN,
    '/versand/muster/vorschaubild': VORSCHAU_DATEIEN,
    // Miniaturen lesen nur Umrisse (lib/namensplakat.ts). Der Stern statt `[id]`, weil eckige Klammern hier ein
    // Muster sind und nicht den Ordnernamen treffen.
    '/versand/miniatur/*': [UMRISSE],
  },
  // Der Dateiname enthält die Fassung (scripts/umrisse.mjs), geänderter Inhalt bekommt also eine neue Adresse.
  async headers() {
    return [
      {
        source: '/umrisse/:datei*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
};
export default nextConfig;
