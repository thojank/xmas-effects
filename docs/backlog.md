# Backlog Grußkarte

> Stand 25.12.2026: Die Punkte 1 (Übersicht), 3 (Typo-Experimente) und 5 (Sprachen) sind in `docs/briefing-p0-v2.md` ausgearbeitet.

Stand: 24.12.2026 · gesammelt von Thorsten, sortiert von Claude · noch kein Auftrag an p0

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

Für das Release nach Version 2.0. Thorsten lädt beim Gestalten ein Bild hoch, die Animation baut es ein.

- Beides soll gehen: ein Bild für alle Karten und ein eigenes Bild je Empfänger.
- Gestaltungsregel: Das Bild wird in die Farben der Karte umgefärbt, nie bunt gezeigt.
- Drei Arten: Bild in der Schrift (der Name ist das Fenster), Bild als unscharfer Grund, Bild als Übergang (zerfließt zum Namen).
- Hängt am Ergebnis der Unschärfe-Prüfung aus Stufe 3 von Version 2.0: Bilder in bewegter Schrift brauchen auf dem iPhone WebGL.
- Zu klären: Speicherort, Verkleinern und Entfernen der Ortsdaten beim Hochladen, Hinweis, dass jeder mit dem Link das Bild sieht.
- Kleinster Test vorab: ein Experiment im Labor mit einem festen Testbild, ohne Hochladen und ohne Speicher.
- Löst den Wunsch nach Bildern von Unsplash ab oder ergänzt ihn.

## Vorschlag zur Reihenfolge

1. Idee 1: klein, und sie hilft sofort beim Verschicken.
2. Ideen 4 und 5 zusammen: Beide machen die Texte der Karte austauschbar, einmal nach Anlass, einmal nach Sprache. Das ist derselbe Umbau.
3. Idee 2: baut auf Idee 4 auf.
4. Idee 6: als erster Schritt reicht ein Standbild der Karte in den Social-Formaten.
5. Idee 3: läuft nebenher, Effekt für Effekt.

## Offen aus den bisherigen Runden

- Drei Nacharbeiten aus der Abnahme von Runde 3:
  - Anschreiben: kein einzelnes Wort allein in der ersten oder letzten Zeile.
  - Zusammenfinden: Bahnen „FROHE“ und „WEIHNACHTEN“ gleich breit.
  - Danke-Formular: Das Schlussplakat rückt nach oben, statt verdeckt zu werden.
- Entscheidung vor Stufe 2: Gilt „alle Stile aktiv“ auch bei 22 Effekten?
- Auf dem iPhone ungeprüft: Vorschaubild in WhatsApp, unterer Ring im Kreis, Textfeld über der Tastatur.
