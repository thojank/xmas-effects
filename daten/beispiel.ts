import type { Empfaenger } from '@/lib/typen';

// Nur für die lokale Vorschau, solange Baserow nicht eingerichtet ist.
// Private Felder tragen „merktext“, damit ein Leck im Quelltext der Karte auffällt.
type Beispiel = Omit<Empfaenger, 'geburtstag' | 'vorgaenger'> & Partial<Pick<Empfaenger, 'geburtstag' | 'vorgaenger'>>;

const ANFANG: Beispiel[] = [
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
  // Drei Urlaubskarten: kurzer Ort, langer Ort in zwei Bahnen, Region. Die Orte sind echt, die Namen erfunden.
  {
    id: 8, name: 'Tomke Probst', typ: 'person', sprache: 'de', telefon: '', link: '',
    kuerzel: 'tmk8pr', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-tomke',
    karte: JSON.stringify({
      anlass: 'urlaub', farben: { grund: '#f4f1ea', schrift: '#15171a', akzent: '#c2410c' },
      ort: { name: 'Nerja', region: 'Andalusien', land: 'Spanien', ebene: 'ort', breite: 36.75, laenge: -3.88, hoehe: 21, datum: '2026-01-11' },
      grusswort: 'Hola', worte: ['Meer', 'Balkon', 'Mandelblüte', 'Sardinen', 'Höhle'],
      szenen: ['zahlen', 'kranz', 'echo', 'worte', 'kugel', 'finden'], zahlen: [{ id: 'hoehe' }, { id: 'koordinaten' }, { id: 'datum' }],
    }),
  },
  {
    id: 9, name: 'Familie Albers', typ: 'familie', sprache: 'de', telefon: '', link: '',
    kuerzel: 'ab9rsk', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-albers',
    karte: JSON.stringify({
      anlass: 'urlaub', absender: 'thorsten',
      ort: { name: 'Clausthal-Zellerfeld', region: 'Harz', land: 'Deutschland', ebene: 'ort', breite: 51.81, laenge: 10.34, hoehe: 568, datum: '2026-01-11' },
      szenen: ['zahlen', 'kranz', 'echo', 'worte', 'kugel', 'finden'], zahlen: [{ id: 'hoehe' }, { id: 'koordinaten' }, { id: 'datum' }],
    }),
  },
  {
    id: 10, name: 'Nora Ellison', typ: 'person', sprache: 'en', telefon: '', link: '',
    kuerzel: 'nr7ksn', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-nora',
    karte: JSON.stringify({
      anlass: 'urlaub', farben: { grund: '#0f2a1f', schrift: '#f1ead9', akzent: '' }, schrift: 'fraunces',
      ort: { name: 'Schierke', region: 'Harz', land: 'Germany', ebene: 'region', breite: 51.77, laenge: 10.66, datum: '2026-01-11' },
      grusswort: 'Glück auf', szenen: ['zahlen', 'kranz', 'echo', 'worte', 'kugel', 'finden'], zahlen: [{ id: 'koordinaten' }, { id: 'datum' }],
    }),
  },
  // Drei Geburtstagskarten: ohne Jahr, mit Jahr und Alter aus, mit Jahr und Alter an.
  {
    id: 11, name: 'Jette', typ: 'person', sprache: 'de', geburtstag: '28.12.', telefon: '', link: '',
    kuerzel: 'jt4smf', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-jette',
    karte: JSON.stringify({
      anlass: 'geburtstag', fuerJahr: 2026, farben: { grund: '#f4f1ea', schrift: '#15171a', akzent: '#c2410c' },
      szenen: ['zahlen', 'kranz', 'echo', 'worte', 'kugel', 'finden'], zahlen: [{ id: 'datum' }, { id: 'sternzeichen' }],
    }),
  },
  {
    id: 12, name: 'Henrik Vosswinkel', typ: 'person', sprache: 'de', geburtstag: '02.01.1971', telefon: '', link: '',
    kuerzel: 'hn5vkw', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-henrik',
    karte: JSON.stringify({
      anlass: 'geburtstag', absender: 'thorsten', fuerJahr: 2027, worte: ['Segeln', 'Rotwein', 'Vinyl'],
      szenen: ['zahlen', 'kranz', 'echo', 'worte', 'kugel', 'finden'], zahlen: [{ id: 'datum' }, { id: 'sternzeichen' }],
    }),
  },
  {
    id: 13, name: 'Alba Serrano', typ: 'person', sprache: 'es', geburtstag: '30.06.1964', telefon: '', link: '',
    kuerzel: 'ab6sra', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-alba',
    karte: JSON.stringify({
      anlass: 'geburtstag', fuerJahr: 2027, alterZeigen: true, farben: { grund: '#0f2a1f', schrift: '#f1ead9', akzent: '' }, schrift: 'fraunces',
      szenen: ['zahlen', 'kranz', 'echo', 'worte', 'kugel', 'finden', 'baum'],
      zahlen: [{ id: 'alter' }, { id: 'datum' }, { id: 'sternzeichen' }, { id: 'wochentag' }, { id: 'tage' }],
    }),
  },
  // Für die Übersicht der Geburtstage: einer ist vorbei und verschickt, eine teilt den Tag mit Henrik Vosswinkel.
  {
    id: 14, name: 'Bjarne Lohmann', typ: 'person', sprache: 'de', geburtstag: '11.11.1980', telefon: '', link: '',
    kuerzel: 'bj4hmn', kuerzelAlt: '', anschreiben: 'Bjarne, auf dich.', gruss: 'Bis bald', status: 'verschickt',
    angeschrieben: '2026-11-11 08:15', geoeffnet: '', aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-bjarne',
    karte: JSON.stringify({
      anlass: 'geburtstag', absender: 'thorsten', fuerJahr: 2026, alterZeigen: true, farben: { grund: '#0f2a1f', schrift: '#f1ead9', akzent: '#c2410c' }, schrift: 'fraunces',
      grusswort: 'Moin', worte: ['Regatta', 'Kaffee', 'Kompass'],
      szenen: ['kugel', 'zahlen', 'kranz', 'echo'], zahlen: [{ id: 'alter' }, { id: 'datum' }],
    }),
  },
  {
    id: 15, name: 'Greta Oduya', typ: 'person', sprache: 'en', geburtstag: '02.01.', telefon: '', link: '',
    kuerzel: 'gr5tad', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-greta',
    karte: JSON.stringify({
      anlass: 'geburtstag', fuerJahr: 2027, szenen: ['zahlen', 'kranz', 'echo', 'worte', 'kugel', 'finden'], zahlen: [{ id: 'datum' }],
    }),
  },
  // Zwei Urlaubskarten mit Wohnort des Empfängers: eine Person, mehrere. Der Wohnort ist erfunden und privat wie eine Notiz.
  {
    id: 16, name: 'Wiebke Tanning', typ: 'person', sprache: 'de', telefon: '', link: '',
    kuerzel: 'wb6tng', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-wiebke',
    karte: JSON.stringify({
      anlass: 'urlaub', farben: { grund: '#f4f1ea', schrift: '#15171a', akzent: '#c2410c' },
      ort: { name: 'Schierke', region: 'Harz', land: 'Deutschland', ebene: 'ort', breite: 51.77, laenge: 10.66, hoehe: 640, datum: '2026-01-11', entfernung: 200, zumEmpfaenger: 180 },
      wohnort: { name: 'merktext-wohnort-wiebke', breite: 53.33, laenge: 11.11 },
      szenen: ['zahlen', 'kranz', 'echo', 'worte', 'kugel', 'finden'], zahlen: [{ id: 'hoehe' }, { id: 'entfernung' }, { id: 'datum' }],
    }),
  },
  {
    id: 17, name: 'Familia Quintana', typ: 'familie', sprache: 'es', telefon: '', link: '',
    kuerzel: 'qn7tfa', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-quintana',
    karte: JSON.stringify({
      anlass: 'urlaub', absender: 'thorsten', farben: { grund: '#0f2a1f', schrift: '#f1ead9', akzent: '' }, schrift: 'fraunces',
      ort: { name: 'Clausthal-Zellerfeld', region: 'Harz', land: 'Alemania', ebene: 'ort', breite: 51.81, laenge: 10.34, hoehe: 568, datum: '2026-01-11', entfernung: 200, zumEmpfaenger: 1580 },
      wohnort: { name: 'merktext-wohnort-quintana', breite: 41.11, laenge: -3.33 },
      szenen: ['zahlen', 'kranz', 'echo', 'worte', 'kugel', 'finden'], zahlen: [{ id: 'hoehe' }, { id: 'entfernung' }, { id: 'datum' }],
    }),
  },
  // Dieselbe Person zu Weihnachten: „Empfänger übernehmen“ findet ihren Wohnort auf der Urlaubskarte.
  {
    id: 18, name: 'Wiebke Tanning', typ: 'person', sprache: 'de', telefon: '', link: '',
    kuerzel: 'wb8xms', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-wiebke', karte: '',
  },
  // Drei Karten mit eigenem Bild, je Anlass und je Behandlung eine: langer Name in zwei Bahnen auf dunklem Grund, kurzer
  // Name auf hellem, ein Ort. Die Bilder sind die Testbilder, mit denen der Ordner-Speicher beginnt (lib/bildspeicher.ts).
  {
    id: 19, name: 'Familie Winterfeld', typ: 'familie', sprache: 'de', telefon: '', link: '',
    kuerzel: 'wnt4fd', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-winterfeld',
    karte: JSON.stringify({
      spruch: {}, szenen: ['kranz', 'echo', 'worte', 'kugel', 'finden', 'fenster'],
      bild: { id: '1f07e4cba317797d', punkt: { x: 0.52, y: 0.5 }, art: 'raster' },
    }),
  },
  {
    id: 20, name: 'Ylvi', typ: 'person', sprache: 'de', geburtstag: '14.01.', telefon: '', link: '',
    kuerzel: 'yv5gbt', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-ylvi',
    karte: JSON.stringify({
      anlass: 'geburtstag', fuerJahr: 2027, farben: { grund: '#f4f1ea', schrift: '#15171a', akzent: '#c2410c' },
      szenen: ['kranz', 'echo', 'worte', 'kugel', 'finden', 'fenster'],
      bild: { id: 'd1de5880a3a64f51', punkt: { x: 0.5, y: 0.5 }, art: 'duoton' },
    }),
  },
  {
    id: 21, name: 'Joris Halvensleben', typ: 'person', sprache: 'de', telefon: '', link: '',
    kuerzel: 'jh8urb', kuerzelAlt: '', anschreiben: '', gruss: '', status: '', angeschrieben: '', geoeffnet: '',
    aufrufe: 0, danke: '', antwort: '', notiz: 'merktext-notiz-joris',
    karte: JSON.stringify({
      anlass: 'urlaub', farben: { grund: '#0f2a1f', schrift: '#f1ead9', akzent: '' }, schrift: 'fraunces',
      ort: { name: 'Schierke', region: 'Harz', land: 'Deutschland', ebene: 'ort', breite: 51.77, laenge: 10.66, datum: '2026-01-11' },
      szenen: ['kranz', 'echo', 'worte', 'kugel', 'finden', 'fenster'],
      bild: { id: 'a077369a217e889d', punkt: { x: 0.5, y: 0.35 }, art: 'schwelle' },
    }),
  },
];

// Next.js bündelt Seiten und Route Handler getrennt, jedes Bündel hätte sonst seine eigene Liste und
// ein gezähltes Öffnen käme nie in der Übersicht an. Änderungen an ANFANG wirken erst nach einem Neustart.
const speicher = globalThis as typeof globalThis & { beispielEmpfaenger?: Empfaenger[] };
export const BEISPIELE: Empfaenger[] = (speicher.beispielEmpfaenger ??= ANFANG.map((e) => ({ geburtstag: '', vorgaenger: '', ...e })));
