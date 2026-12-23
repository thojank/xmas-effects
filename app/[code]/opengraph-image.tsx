import { ImageResponse } from 'next/og';
import { empfaengerPerKuerzel } from '@/lib/baserow';

export const alt = 'Frohe Weihnachten';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Vorschaubild für Messenger: Der Name ist schon zu sehen, bevor jemand den Link antippt.
export default async function Bild({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const e = await empfaengerPerKuerzel(code).catch(() => null);
  const name = e?.name ?? 'dich';
  const groesse = name.length > 14 ? 110 : name.length > 9 ? 150 : 200;
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          background: '#0b0f0d', color: '#f3efe6', position: 'relative',
        }}
      >
        <div style={{ position: 'absolute', top: 60, left: 70, width: 14, height: 14, borderRadius: 7, background: '#e4572e' }} />
        <div style={{ position: 'absolute', top: 140, right: 120, width: 10, height: 10, borderRadius: 5, background: '#d9b45a' }} />
        <div style={{ position: 'absolute', bottom: 110, left: 180, width: 10, height: 10, borderRadius: 5, background: '#d9b45a' }} />
        <div style={{ position: 'absolute', bottom: 70, right: 90, width: 14, height: 14, borderRadius: 7, background: '#e4572e' }} />
        <div style={{ fontSize: 54, color: '#d9b45a', fontStyle: 'italic' }}>Für</div>
        <div style={{ fontSize: groesse, fontWeight: 800, lineHeight: 1.05, letterSpacing: -4 }}>{name}</div>
        <div style={{ marginTop: 28, fontSize: 40, color: 'rgba(243,239,230,0.7)' }}>Frohe Weihnachten</div>
      </div>
    ),
    size,
  );
}
