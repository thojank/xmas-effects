import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource/instrument-serif/400.css';
import { STANDARD_ANLASS, texteZu } from '@/lib/anlass';
import { STANDARD_SPRACHE } from '@/lib/sprache';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASIS_URL || 'http://localhost:3000'),
  title: texteZu(STANDARD_ANLASS, STANDARD_SPRACHE).gruss.ganz,
  description: texteZu(STANDARD_ANLASS, STANDARD_SPRACHE).linkBeschreibung.alle,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0b0f0d',
};

// Das Layout kennt den Empfänger nicht, deshalb `lang="de"`. Die Karte trägt ihre Sprache selbst, siehe components/Karte.tsx.
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
