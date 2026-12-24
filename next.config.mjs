const VORSCHAU_DATEIEN = ['./public/umrisse/*.json', './node_modules/@fontsource/instrument-serif/files/*-400-normal.woff'];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Das Vorschaubild liest Umrisse und die Kleinschrift zur Laufzeit von der Platte (lib/vorschaubild.tsx).
  // Ohne diese Angabe fehlen die Dateien in der Funktion auf Vercel.
  outputFileTracingIncludes: {
    '/opengraph-image': VORSCHAU_DATEIEN,
    '/[code]/opengraph-image': VORSCHAU_DATEIEN,
    '/versand/muster/vorschaubild': VORSCHAU_DATEIEN,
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
