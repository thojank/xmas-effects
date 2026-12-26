import type { Empfaenger } from '@/lib/typen';

// Nur für die lokale Vorschau, solange Baserow nicht eingerichtet ist.
// Private Felder tragen „merktext“, damit ein Leck im Quelltext der Karte auffällt.
const ANFANG: Empfaenger[] = [
  {
    id: 1, name: 'Mara', typ: 'person', sprache: 'de', telefon: '0171 0000001', link: 'https://www.instagram.com/merktext.link.mara',
    kuerzel: 'k7m3xq', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-mara', karte: '',
  },
  {
    id: 2, name: 'Familie Müller', typ: '', sprache: 'de', telefon: '', link: '',
    kuerzel: 'mueller-h4tz', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: '', karte: '',
  },
  {
    // Karte aus der Zeit vor den Kurzlinks: ohne Palette, mit eigenen Sprüchen und Instagram-Namen.
    id: 3, name: 'Jonas Beispiel', typ: 'person', sprache: 'de', telefon: '+49 171 0000003', link: '',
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
  // Je Sprache eine Person und mehrere, für alles, was Englisch und Spanisch anders machen als Deutsch.
  {
    id: 4, name: 'Emily Carter', typ: 'person', sprache: 'en', telefon: '+44 7700 900004', link: 'https://www.instagram.com/merktext.link.emily',
    kuerzel: 'emc4rt', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-emily', karte: '',
  },
  {
    id: 5, name: 'The Hartley Family', typ: 'familie', sprache: 'en', telefon: '', link: '',
    kuerzel: 'hrt7fy', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-hartley', karte: '',
  },
  {
    id: 6, name: 'Lucía Romero', typ: 'person', sprache: 'es', telefon: '+34 000 000 006', link: 'https://www.instagram.com/merktext.link.lucia',
    kuerzel: 'ucm8ra', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-lucia', karte: '',
  },
  {
    id: 7, name: 'Familia Ortega', typ: 'familie', sprache: 'es', telefon: '', link: '',
    kuerzel: 'rtg9fa', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-ortega', karte: '',
  },
];

// Next.js bündelt Seiten und Route Handler getrennt, jedes Bündel hätte sonst seine eigene Liste und
// ein gezähltes Öffnen käme nie in der Übersicht an. Änderungen an ANFANG wirken erst nach einem Neustart.
const speicher = globalThis as typeof globalThis & { beispielEmpfaenger?: Empfaenger[] };
export const BEISPIELE: Empfaenger[] = (speicher.beispielEmpfaenger ??= ANFANG);
