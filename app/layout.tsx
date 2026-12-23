import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASIS_URL ?? 'http://localhost:3000'),
  title: 'Frohe Weihnachten',
  description: 'Ein kleiner Weihnachtsgruß zum Antippen.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0b0f0d',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
