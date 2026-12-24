import type { Empfaenger } from '@/lib/typen';

// Nur für die lokale Vorschau, solange Baserow nicht eingerichtet ist.
// Private Felder tragen „merktext“, damit ein Leck im Quelltext der Karte auffällt.
const ANFANG: Empfaenger[] = [
  {
    id: 1, name: 'Mara', typ: 'person', telefon: '0171 0000001', link: 'https://www.instagram.com/merktext.link.mara',
    kuerzel: 'k7m3xq', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-mara', karte: '',
  },
  {
    id: 2, name: 'Familie Müller', typ: '', telefon: '', link: '',
    kuerzel: 'mueller-h4tz', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: '', karte: '',
  },
  {
    // Karte aus der Zeit vor den Kurzlinks: ohne Palette, mit eigenen Sprüchen und Instagram-Namen.
    id: 3, name: 'Jonas Beispiel', typ: 'person', telefon: '+49 171 0000003', link: '',
    kuerzel: 'jonas-p7wd', kuerzelAlt: '', anschreiben: '', gruss: 'Danke für die gemeinsamen Touren in diesem Jahr.',
    status: '', angeschrieben: '', geoeffnet: '', aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-jonas',
    karte: JSON.stringify({
      eigenschaften: ['gediegen'],
      szenen: ['echo', 'worte', 'kranz'],
      worte: ['Rennrad', 'Espresso', 'Ostsee'],
      sprueche: { echo: 'Gegenwind war gestern.', kranz: 'Noch eine Runde, dann Kekse.' },
      insta: 'merktext.insta.jonas',
      notiz: 'merktext-kartennotiz-jonas',
    }),
  },
];

// Next.js bündelt Seiten und Route Handler getrennt, jedes Bündel hätte sonst seine eigene Liste und
// ein gezähltes Öffnen käme nie in der Übersicht an. Änderungen an ANFANG wirken erst nach einem Neustart.
const speicher = globalThis as typeof globalThis & { beispielEmpfaenger?: Empfaenger[] };
export const BEISPIELE: Empfaenger[] = (speicher.beispielEmpfaenger ??= ANFANG);
