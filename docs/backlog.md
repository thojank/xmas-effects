# Backlog Grußkarte

> Stand 25.12.2026: Die Punkte 1 (Übersicht), 3 (Typo-Experimente) und 5 (Sprachen) sind in `docs/briefing-p0-v2.md` ausgearbeitet.

Gesammelt von Thorsten, sortiert von Claude. Ein Auftrag an p0 entsteht erst durch ein Briefing.

## Ideen

### 1. Übersicht der Empfänger verbessern

- Namen besser darstellen: Bei über 50 Empfängern reicht die einfache Liste nicht mehr.
- Zähler oben: angelegt, verschickt, geöffnet, geantwortet.
- Kleine Vorschau je Gruß in den Farben und der Schrift der Karte.

Hinweis: Das Vorschaubild je Karte gibt es schon unter `/[code]/opengraph-image`. Es lässt sich als Miniatur verwenden.

### 2. Geburtstage aus dem Kalender

- Kalender automatisch nach Geburtstagen auswerten.
- Daraus Geburtstagsgrüße vorbereiten.

Hängt an Idee 4: Die Karte kennt bisher nur Weihnachten.

### 3. Mehr Typo-Experimente

- Weitere Effekte und Spielarten.
- Dazu gehören die 16 offenen Effekte aus `docs/briefing-p0-runde-2.md`, Stufen 2 und 3.
- Der Musterbogen unter `/versand/muster` ist der Ort zum Ausprobieren.

### 4. Mehr Anlässe und automatische Erinnerung

- Weitere Anlässe neben Weihnachten: Ostern, Geburtstag, Neujahr und andere.
- Automatische Erinnerung zum Anlass: „Es ist Ostern, wie wäre es mit …“

Was dafür nötig wird:

- Der Anlass wird eine Eigenschaft der Karte, mit eigenen Wörtern in den Effekten, eigenen Sprüchen und eigenem Standardtext.
- Adresse und Projektname heißen heute „weihnachtsgruss“. Für andere Anlässe braucht es einen neutralen Namen oder eine zweite Adresse.

### 5. Internationalisierung

- Karten in anderen Sprachen, wählbar je Empfänger.

Was dafür nötig wird:

- Die Sprache wird eine Eigenschaft der Karte, wie der Anlass in Idee 4.
- Betroffen sind alle Texte: Wörter in den Effekten, Sprüche, Standardtext, Bedienung („Weiter“, „Danke“), Rückkanal und Linkvorschau.
- Die Anrede „dir“ oder „euch“ funktioniert in jeder Sprache anders.
- Die Umrissdaten der Schriften enthalten nur lateinische Zeichen. Andere Schriftsysteme wären ein eigener Schritt.

### 6. Allgemeine Seiten für Instagram und Social Media

- Grüße ohne persönlichen Empfänger, die sich öffentlich teilen lassen.

Was dafür nötig wird:

- Instagram zeigt keine Webseiten im Beitrag. Es braucht Bild oder Video in den passenden Formaten: quadratisch, hochkant für Beiträge, hochkant für Storys.
- Die allgemeine Karte unter `/` gibt es schon, sie ist der Ausgangspunkt.
- Heute sind alle Seiten für Suchmaschinen gesperrt. Für öffentliche Seiten ist das neu zu entscheiden.

### 7. Eigene Bilder in der Typo-Animation

Für das Release nach Version 2.0. Thorsten lädt beim Gestalten ein Bild hoch, die Animation baut es ein. Ausgearbeitet in `docs/konzept-bilder.md`.

- Beides soll gehen: ein Bild für alle Karten und ein eigenes Bild je Empfänger.
- Gestaltungsregel: Das Bild wird in die Farben der Karte umgefärbt, nie bunt gezeigt.
- Drei Arten: Bild in der Schrift (der Name ist das Fenster), Bild als unscharfer Grund, Bild als Übergang (zerfließt zum Namen).
- Hängt am Ergebnis der Unschärfe-Prüfung aus Stufe 3 von Version 2.0: Bilder in bewegter Schrift brauchen auf dem iPhone WebGL.
- Speicher entschieden am 25.12.2026: Vercel Blob privat. Offen sind die Entscheidungen B2 bis B5 im Konzept.
- Kleinster Test vorab: ein Experiment im Labor mit einem festen Testbild, ohne Hochladen und ohne Speicher.
- Löst den Wunsch nach Bildern von Unsplash ab oder ergänzt ihn.

### 8. Umzug der Daten zu Supabase

Entschieden am 25.12.2026: Für Version 2.0 und das Bilder-Release bleibt es bei Baserow und Vercel Blob. Der Umzug kommt mit einem späteren großen Release.

- Anlass ist „mehr Anlässe“ (Punkt 4): Sobald eine Person mehrere Karten bekommt, braucht es Empfänger, Anlässe und Karten als getrennte Tabellen.
- Dafür ein neues, eigenes Supabase-Konto, getrennt von den bestehenden Projekten.
- Die Bilder ziehen dann mit um, von Vercel Blob in den Speicher von Supabase.
- Zu beachten: Im Free-Tarif hält Supabase ein Projekt nach einer Woche ohne Aktivität an, auch in einem neuen Konto. Eine Karte, die elf Monate still liegt, braucht den Pro-Tarif oder einen regelmäßigen Aufruf.
- Nicht während der Saison umziehen. Verschickte Links und Kürzel müssen weiter gelten.
- Der Adress-Skill in Claude arbeitet heute auf Baserow und muss dann neu gebaut werden.

## Vorschlag zur Reihenfolge

Stand 25.12.2026.

1. Version 2.0 nach `docs/briefing-p0-v2.md`: Vorarbeit, dann Punkt 1, Punkt 5 mit der neuen Schriftliste, Punkt 3.
2. Punkt 7, eigene Bilder: das Release nach 2.0, auf Baserow und Vercel Blob.
3. Punkte 4 und 8 zusammen, mehr Anlässe und der Umzug zu Supabase: ein großes Release, außerhalb der Saison.
4. Punkt 2, Geburtstage: baut auf Punkt 4 auf.
5. Punkt 6, Social Media: hängt an nichts und passt in jede Lücke. Als erster Schritt reicht ein Standbild der Karte in den Social-Formaten.

## Offen aus den bisherigen Runden

- Drei Nacharbeiten aus der Abnahme von Runde 3, seit 25.12.2026 als Vorarbeit im Briefing für Version 2.0 (N1 bis N3):
  - Anschreiben: kein einzelnes Wort allein in der ersten oder letzten Zeile.
  - Zusammenfinden: Bahnen „FROHE“ und „WEIHNACHTEN“ gleich breit.
  - Danke-Formular: Das Schlussplakat rückt nach oben, statt verdeckt zu werden.
- Entscheidung vor Stufe 2: Gilt „alle Stile aktiv“ auch bei 22 Effekten?
- Auf dem iPhone ungeprüft: Vorschaubild in WhatsApp, unterer Ring im Kreis, Textfeld über der Tastatur.
