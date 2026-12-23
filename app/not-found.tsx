import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Nicht gefunden' };

export default function NichtGefunden() {
  return (
    <main className="fehlt">
      <h1>Nicht gefunden</h1>
      <p>Unter diesem Link liegt keine Karte. Vielleicht fehlt ein Zeichen, der ganze Link hilft meistens weiter.</p>
    </main>
  );
}
