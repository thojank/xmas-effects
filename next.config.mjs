/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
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
