# Typografie-Befund zur Karte, Stand Runde 1

Stand: 24.12.2026 · geprüft: `main` bei Commit `1027440` · Maßstab: Skill `typografie` · gehört zu `docs/briefing-p0-runde-2.md`

## Kurzurteil

Technisch ist die Karte sauber gebaut. Gestalterisch ist sie eine Sammlung von Szenen mit Schmuck, keine typografische Arbeit: Die Schrift wird verschoben und gedreht, aber nie verformt, sie füllt das Format nur bei sehr kurzen Namen, und auf jeder Seite konkurrieren fünf Schriftrollen und vier Farben.

## So wurde geprüft

- Quelltext gelesen: `components/szenen.ts`, `components/Karte.tsx`, `lib/karte.ts`, `app/globals.css`, `app/layout.tsx`.
- Karte mit Beispieldaten gebaut und auf 390 × 780 Pixel gerendert, jede der sechs Seiten als Standbild nach rund drei Sekunden.
- Vier Namen: „Mara“, „Familie Müller“, „Maximilian-Alexander“ (20 Zeichen), „Jonas Beispiel“ (Eigenschaft gediegen, also Serife).
- Schriftdateien mit fontTools ausgelesen: Achsen, Zeichenvorrat, Merkmale.
- Kontraste der sechs Paletten gerechnet.

Größenangaben in Pixel gelten für 390 Pixel Breite. Werte mit „etwa“ sind aus dem Bild gemessen.

## Mängel

Spalte „Briefing“: **steht** heißt, Runde 2 verlangt die Korrektur bereits. **neu** heißt, der Punkt kommt durch diesen Befund hinzu.

### A. Plakatwirkung

| Nr. | Befund | Beleg | Korrektur | Briefing |
|---|---|---|---|---|
| A1 | Der Auftakt füllt das Format nur bei kurzen Namen. Der Name steht immer in einer Zeile und schrumpft: „Mara“ 101 px, „Familie Müller“ etwa 43 px, „Maximilian-Alexander“ etwa 29 px. Darunter bleibt mehr als die Hälfte der Seite leer. | `szenen.ts:46–50`, `94–99` | Namen an Leerzeichen und Bindestrich in Zeilen teilen. Jede Zeile einzeln auf die Breite einpassen, die Zeilen dürfen verschieden groß sein. Der Block reicht von oben bis in die untere Hälfte. Zeilenabstand 0,85 bis 1,0, mit Umlauten prüfen. | steht im Grundsatz, Umbruchregel **neu** |
| A2 | Bei langen Namen fehlt der Größenkontrast: „Für“ 22 px neben dem Namen mit etwa 29 px. | `szenen.ts:100` | „Für“ klein und fest am Rasterplatz, oder streichen. Zwischen groß und klein mindestens das Sechsfache. | **neu** |
| A3 | Fünf Schriftrollen je Seite: Grotesk 800 in Versalien (Effekt), Serife 28 px (Spruch), Serife kursiv 18 px (Absender), Grotesk 14 px (Hinweis), Grotesk 700 16 px (Knopf). Dazu vier Farben: Text, Gold, Akzent, Grau. | `globals.css:32–34`, `76–79`; `szenen.ts:28` | Eine Displayschrift und eine Textschrift, gern aus derselben Familie. Zwei Farben, Abstufung nur über Deckkraft. | steht |
| A4 | Beiwerk: Stern, Lichterkette, Stamm, Beeren, Kugelrand mit Glanz und Sockel, Dauerschnee, Verlauf unter dem Text. | `szenen.ts:52`, `262–277`, `313–320`, `328`, `332`, `372–382`; `Karte.tsx:230`; `globals.css:25` | Streichen. Schnee je Karte schaltbar, Standard aus. | steht |
| A5 | Der gefüllte weiße Knopf ist nach dem Namen das lauteste Element jeder Seite. | `globals.css:76–79` | Textknopf ohne Fläche. | steht |
| A6 | Der Absender ist die kleinste Schrift der Karte: 18 px, kursiv, gold. Der Umbruch trennt die Namensliste: „Claudia, / Thorsten, Arthur, Richard“. | `globals.css:34` | „Die Jankowskis“ als Plakatzeile. Die vier Namen als eigene Zeile, nie mitten in der Liste umbrechen. | steht, Umbruch **neu** |
| A7 | Das Schlussbild aus Punkten wirkt wie niedrige Auflösung und steht im oberen Drittel, der Rest ist leer. | `szenen.ts:391–468` | Als Schluss ersetzen durch das Absender-Plakat. | steht |
| A8 | Kein Effekt verformt Schrift. Auftakt versetzt Zeichen, Echo verschiebt Zeilen, Kranz und Wortkugel drehen, der Baum ist ein Laufband, die Kugel streut. Stärke und Breite bleiben überall gleich. | `szenen.ts` gesamt | Mindestens ein Effekt je Familie arbeitet mit Stärke, Breite oder Pfadverformung. | steht |
| A9 | Die Schrift könnte mehr: Das Paket enthält eine Datei mit den Achsen Stärke 200–800, Breite 75–100 und optische Größe 12–96. Geladen wird nur die Datei mit der Stärke-Achse. | `layout.tsx:2`; Paketdatei `standard.css` | `@fontsource-variable/bricolage-grotesque/standard.css` laden. Für Breite und optische Größe auf Canvas den Weg aus dem Machbarkeitstest nehmen. | **neu** |

### B. Lesbarkeit

| Nr. | Befund | Beleg | Korrektur | Briefing |
|---|---|---|---|---|
| B1 | Wortkugel: Wörter 10 bis 22 px, sie überlappen sich („RennradJonas Beispiel“), die Deckkraft beginnt bei 0,18. In der Serife zusätzlich zu dünn. | `szenen.ts:504–531` | Nichts unter 12 px. Weniger Wörter, größer, ohne Überlappung im Vordergrund. | **neu** |
| B2 | Echo mit Serife: Kontur von 1 px an einer feinen Schrift mit nur einem Schnitt, die Zeilen zerfallen. | `szenen.ts:492` | Konturen nur mit kräftigem Schnitt. Eine Displayschrift braucht mindestens einen fetten Schnitt, das gilt für die Schriftliste. | **neu** |
| B3 | Kugel und Baum zeigen den Namen in keinem Moment lesbar. Der Baum schneidet Zeilen mitten im Buchstaben ab. | Standbilder | Jeder Effekt hat einen Ruhepunkt, in dem der Name einmal ganz und klar steht. | **neu** |
| B4 | Der Spruch bricht mitten im Satz um: „Mehr Lametta. Mehr / Zeit füreinander.“ | `globals.css:32` | An der Satzgrenze umbrechen, jeder Satz eine Zeile. | **neu** |
| B5 | Langes Anschreiben: zentriert bei bis zu 60 Zeichen je Zeile, Zeilenabstand 1,3 und für die längste Stufe 1,25, Wörter brechen ohne Trennstrich. | `globals.css:41–43` | Ab der Stufe „lang“ linksbündig, Zeilenabstand 1,4 bis 1,5, `hyphens: auto`. | **neu** |

### C. Sprache und Technik

| Nr. | Befund | Beleg | Korrektur | Briefing |
|---|---|---|---|---|
| C1 | Namen mit ß werden in Versalien zu SS: „Weiß“ wird „WEISS“. Beide Schriften enthalten das große ẞ. | `szenen.ts:127`, `289`, `369` | Vor dem Großschreiben ß durch ẞ ersetzen. Entscheidung bei Thorsten. | **neu** |
| C2 | Der Auftakt zeichnet Zeichen einzeln über `name[i]`. Das zerreißt zusammengesetzte Zeichen und verliert das Kerning, das die Schrift mitbringt. | `szenen.ts:107–112` | Mit `Array.from` oder `Intl.Segmenter` zerlegen. Position aus der Breite des Teilstrings. | **neu** |
| C3 | Text wird in jedem Bild neu gemessen. | `szenen.ts:47–48`, `107–112`, `295`, `342` | Je Name und Größe einmal messen und ablegen. Wichtig bei 22 Effekten auf einem Mittelklasse-Handy. | **neu** |
| C4 | Zoomen ist auf allen Seiten gesperrt, auch auf der Versandseite. | `layout.tsx:17` | `maximumScale` streichen. | **neu** |
| C5 | Kontrast unter 4,5 zu 1: Akzent in „Tanne“ 3,7. In „Schnee“ Gold 4,3 und Akzent 4,4, dort steht die Absenderzeile in Gold. | `lib/karte.ts:86`, `88` | Entfällt mit freier Farbwahl und Kontrastwarnung. Die neuen Vorlagen vorab rechnen. | steht |

## In Ordnung

- Schriften selbst gehostet, WOFF2, `font-display: swap`.
- Die Karte wartet auf die Schrift, bevor sie zeichnet (`Karte.tsx:325`).
- Zeichenfläche folgt `devicePixelRatio` (`Karte.tsx:200–205`).
- `lang="de"` gesetzt, `prefers-reduced-motion` beachtet, Schleife hält bei verborgenem Tab.
- Canvas ist für Screenreader ausgeblendet, der Text steht daneben im DOM.
- Beide Schriften enthalten Umlaute, ß, ẞ, „ “, ’, –, … und ×.
- Standardtexte und Sprüche ohne gerade Anführungszeichen oder falsche Striche.

## Nicht geprüft

- Echte Handys.
- Die Paletten Rot, Schnee, Neon und Bonbon im Bild (nur gerechnet).
- Ein langes Anschreiben im Bild (B5 stammt aus dem Quelltext).
- Bewegung und Schleifenübergänge, geprüft wurde je ein Standbild.
- Die Versandseite.

## Entscheidungen bei Thorsten

1. C1: ẞ oder SS bei Namen in Versalien.
2. A2: „Für“ über dem Namen behalten oder streichen.
3. B3: Darf ein Effekt reine Textur sein, wenn der Name auf derselben Seite klein lesbar steht?
