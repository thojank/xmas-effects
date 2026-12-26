# Backlog Grußkarte

> Stand 25.12.2026: Die Punkte 1 (Übersicht), 3 (Typo-Experimente) und 5 (Sprachen) sind in `docs/briefing-p0-v2.md` ausgearbeitet. Für weitere Anlässe gibt es drei Entwürfe: `docs/briefing-p0-anlaesse-grundlage.md`, `docs/briefing-p0-urlaub.md` und `docs/briefing-p0-geburtstag.md`.

Gesammelt von Thorsten, sortiert von Claude. Ein Auftrag an p0 entsteht erst durch ein Briefing.

## Ideen

### 1. Übersicht der Empfänger verbessern

- Namen besser darstellen: Bei über 50 Empfängern reicht die einfache Liste nicht mehr.
- Zähler oben: angelegt, verschickt, geöffnet, geantwortet.
- Kleine Vorschau je Gruß in den Farben und der Schrift der Karte.

Hinweis: Das Vorschaubild je Karte gibt es schon unter `/[code]/opengraph-image`. Es lässt sich als Miniatur verwenden.

### 2. Geburtstage: Kalender und Bezüge zum Tag

Besprochen und getestet am 25.12.2026. Die Karte ist in `docs/briefing-p0-geburtstag.md` ausgearbeitet. Kalender und Erinnerung übernimmt ein Skill in Claude, nicht p0.

Die Idee hat zwei Hälften:

- **Buchhaltung:** Geburtstage aus dem Kalender lesen und pflegen, in den Kalender zurückschreiben, verschickte Grüße am Geburtstag der Person festhalten.
- **Stoff:** Der Tag selbst wird Material der Karte. Wer hat am selben Tag Geburtstag, im selben oder in einem anderen Jahr? Was ist an dem Tag Schönes geschehen? Welche Bezüge hat der Tag, bis zum Sternzeichen?

Was der Test mit drei Geburtstagen gezeigt hat:

- Der Tag gibt genug her. Stark ist ein einzelner Aufhänger je Tag („Das Kino hat mit dir Geburtstag“), nicht die Liste.
- Die Namen bekannter Menschen mit demselben Geburtstag taugen als typografisches Material: der Name des Empfängers in einer Kugel aus Namen, nur seiner in der Akzentfarbe. Das Datum steht groß, wo heute der Gruß steht.
- Auswählen muss ein Mensch. Die rohen Listen enthalten auch Namen, mit denen niemand den Tag teilen will. Der Ablauf ist wie bei den Sprüchen: Vorschlag, dann Thorstens Wahl.
- „Selber Tag, selbes Jahr“ trägt selten. Nur bei einem Glückstreffer nehmen.
- Quelle im Test waren die Tagesseiten der deutschen Wikipedia. Jeder Fakt wird vor der Karte an der Quelle geprüft.

Zur Buchhaltung:

- Thorstens Geburtstage liegen im eigenen Kalender „Geburtstage“: 94 gewöhnliche Termine mit Name und oft dem Jahr im Titel. Elf Tage sind doppelt belegt, einer dreifach.
- Weil es gewöhnliche Termine sind, passen verschickte Grüße in die Beschreibung des Termins.
- Vorschlag: Der Kalender bleibt außerhalb der App. Lesen und Zurückschreiben übernimmt Claude über den Kalender-Connector, wie beim Adress-Skill. Die App braucht dann keine eigene Google-Anmeldung.

Offen:

- Weihnachten ist ein Termin für viele Karten, Geburtstage sind viele Termine für je eine. Ohne Erinnerung schläft das ein. Das ist der zweite Teil von Punkt 4.
- Hängt an Punkt 4: Die Karte kennt bisher nur Weihnachten.

### 3. Mehr Typo-Experimente

- Weitere Effekte und Spielarten.
- Dazu gehören die 16 offenen Effekte aus `docs/briefing-p0-runde-2.md`, Stufen 2 und 3.
- Der Musterbogen unter `/versand/muster` ist der Ort zum Ausprobieren.

### 4. Mehr Anlässe und automatische Erinnerung

Der Anlass je Karte ist in `docs/briefing-p0-anlaesse-grundlage.md` ausgearbeitet, Teil 1.

- Weitere Anlässe neben Weihnachten: Ostern, Geburtstag, Neujahr und andere.
- Automatische Erinnerung zum Anlass: „Es ist Ostern, wie wäre es mit …“

Was dafür nötig wird:

- Der Anlass wird eine Eigenschaft der Karte, mit eigenen Wörtern in den Effekten, eigenen Sprüchen und eigenem Standardtext.
- Adresse und Projektname heißen heute „weihnachtsgruss“. Entschieden am 25.12.2026: eine neue, neutrale Adresse für alle Anlässe, die alte bleibt für die verschickten Links. Der Name ist „holahallohey“, der Gruß in den drei Sprachen der Karte.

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

Geparkt seit dem 25.12.2026. Thorsten bleibt bei Baserow, bis es an Grenzen stößt. Briefing und Schema liegen bereit: `docs/briefing-p0-supabase.md` und `supabase/migrations/`.

- Es gibt schon ein eigenes Supabase-Konto: Organisation „holahallohey“, Projekt „greeting cards“, Free-Tarif. Ungenutzt hält Supabase es nach einer Woche an. Das schadet nicht, es hängt nichts daran.
- Der Plan: zwei Tabellen statt einer, Personen und Karten. p0 baut den Code, die echten Daten kopiert nur Thorsten, umgeschaltet wird in einer ruhigen Zeit.
- Woran man die Grenze erkennt: Dieselbe Person steht in vielen Zeilen und ihre Angaben laufen auseinander, Aufrufe werden falsch gezählt, oder Baserow begrenzt Zeilen und Zugriffe.
- Die Geburtstage (Punkt 2) warten nicht mehr auf den Umzug. Am 26.12.2026 hat Thorsten entschieden, dass sie zuerst auf Baserow laufen: mit dem Geburtstag als Feld in der Zeile und einer neuen Zeile je Person und Jahr. Damit wächst genau die Doppelung, an der man die Grenze erkennt.

### 9. Urlaubsgrüße

Besprochen und getestet am 25.12.2026. Urteil: weiterverfolgen. Der Teil ohne Fotos ist in `docs/briefing-p0-urlaub.md` ausgearbeitet, das Gemeinsame in `docs/briefing-p0-anlaesse-grundlage.md`.

Im Urlaub ein Foto machen, den Ort nutzen und daraus einen typografischen Gruß schicken.

- Vorbild sind die amerikanischen „Greetings from“-Postkarten: Fotos in den großen Buchstaben des Ortsnamens.
- Der Ort liefert das Material: Ortsname als Plakat, Koordinaten als Ziffernzeile, Entfernung nach Hause, das Wort für „Hallo“ in der Landessprache.
- Passt zum heutigen Modell: ein Anlass, viele Empfänger, ein Schwung.

Test mit einem Foto aus Nerja, drei Standbilder im Format der Karte:

- **A Fenster:** Der Ortsname steht quer und formatfüllend, das Foto ist nur in den Buchstaben zu sehen. **Thorstens Wahl.**
- **B Grund:** Foto unscharf hinter der Schrift. Schwach, hinter formatfüllender Schrift bleibt vom Foto fast nichts.
- **C Band:** Ort und Koordinaten groß, das ganze Foto in zwei Farben darunter.

Was der Test gezeigt hat:

- Das Fenster braucht Landschaft. Buchstaben zerschneiden Gesichter. Im Test ist der Ausschnitt auf Himmel, Berge und Palme gezoomt, die Menschen sind nicht im Bild.
- Die Karte hat Stationen. Fenster und ganzes Foto schließen sich deshalb nicht aus: der Ort als Fenster im Auftakt, das Foto mit den Menschen ganz auf einer eigenen Station.
- Querformat passt schlecht in die hohe Karte. Als Hintergrund sind nur 35 Prozent der Bildbreite zu sehen.
- Der Ort kommt aus dem Foto, wenn es Ortsdaten trägt. Fehlen sie, tippt Thorsten den Ort ein. Im Test hatte ein Foto keine, das zweite alle.
- Die Ortsdaten eines Fotos sind hausgenau, im Test auf 33 Meter. Die Karte zeigt nur den Ort, rundet Koordinaten auf zwei Nachkommastellen und entfernt die Daten aus dem Bild.
- Die Zeichen für Minuten und Sekunden fehlen in Anybody und Instrument Serif. Koordinaten stehen als Dezimalgrad, oder die Zeichen kommen in den Vorrat.
- Annahme, im Labor zu prüfen: Für ein scharfes Foto hinter einer bewegten Buchstabenmaske reicht Canvas 2D. WebGL braucht erst ein Bild, das selbst unscharf wird oder sich verformt.

Zweiter Test mit einem iPhone-Foto aus Clausthal-Zellerfeld, Ort aus dem Foto gelesen:

- Ein Foto liefert mehr als den Ort: Höhe (568 m), Datum und Uhrzeit, Blickrichtung. Das ist Material für die Ziffernzeile.
- Lange Ortsnamen stehen in zwei Bahnen wie „FROHE“ und „WEIHNACHTEN“: „CLAUSTHAL“ und „ZELLERFELD“.
- Die Ebene ist eine Wahl je Karte: Ort oder Region. „HARZ“ gibt mit vier Buchstaben größere Fenster.
- Ganze Figuren aus Abstand funktionieren im Fenster. Zerschnitten werden nur nahe Gesichter wie im Selfie.
- Die Schrift darf nicht zu fett sein. Bei Stärke 640 bis 700 und engster Breite liefen die Innenräume zu, das Wort war ein Foto mit Schlitzen. Lesbar wurde es bei Stärke 560 bis 620 und etwas mehr Breite.
- In Instrument Serif sieht die 1 aus wie ein kleines l. Zeilen mit Ziffern stehen deshalb in der Schrift der Karte.

Weitere Seiten, von Thorsten am 25.12.2026 verlangt: Der Urlaubsgruß hat wie die Weihnachtskarte mehrere typografische Seiten, mit Infos zum Ort und mit Grüßen, die zum Ort passen.

- Der Ort spielt die Rolle, die bei den Geburtstagen der Tag spielt: Er liefert den Stoff. Die Bausteine bleiben dieselben.
- Stichworte kommen vom Ort statt aus der festen Liste: was es dort gibt, was man dort isst, wofür der Ort bekannt ist. Sie füllen Kreis, Kugel und Textbaum.
- Der Gruß kommt vom Ort: das Wort, mit dem man sich dort begrüßt. Im Oberharz ist das „Glück auf“, in Nerja „Hola“.
- Zahlen des Orts als eigene Seite: Höhe, Koordinaten, Entfernung nach Hause, Datum.
- Sprüche zum Urlaub statt zu Weihnachten, als eigene Liste je Anlass.
- Das ganze Foto auf einer eigenen Seite, in zwei Farben.
- Wie bei den Geburtstagen gilt: Die Infos zum Ort sind ein Vorschlag, Thorsten wählt aus, Fakten werden an der Quelle geprüft.

Die zwei riskantesten Annahmen:

- Thorsten baut im Urlaub wirklich eine Karte. Sie muss am Handy in drei Schritten fertig sein: Foto, Ort, Empfänger.
- Das Fenster wirkt auch bewegt und auf dem iPhone. Geprüft sind nur Standbilder aus Chrome.

Hängt an Punkt 7 (eigene Bilder) und Punkt 4 (Anlässe). Der Urlaubsgruß ist der erste Anwendungsfall für beides.

### 10. Absender je Karte

Von Thorsten am 25.12.2026 verlangt: Der Absender muss sich je Karte ändern lassen. Ausgearbeitet in `docs/briefing-p0-anlaesse-grundlage.md`, Teil 3.

- Heute gilt ein Absender für alle Karten, aus `NEXT_PUBLIC_ABSENDER`: „Die Jankowskis: Claudia, Thorsten, Arthur, Richard“.
- Soll: Die Vorgabe bleibt. Je Karte lässt sich ein anderer Absender wählen.
- Entschieden am 25.12.2026: feste Auswahl aus sieben Absendern, kein freies Tippen. Die Jankowskis, Claudia und Thorsten, Arthur und Richard, Thorsten, Claudia, Arthur, Richard. Schreibt eine Person, stehen die Texte in der Ich-Form.
- Betroffen sind das Schlussplakat mit seiner Regel für den Artikel, die Absenderzeile im Anschreiben und am Schluss, der Text im Bild der Linkvorschau und die Beschreibung des Links („… von den Jankowskis“).
- Bei Stufe 2 von Version 2.0 mitdenken: `docs/texte-v2.md` führt `absender` und `link.beschreibung` als feste Texte je Sprache. Mit einem Absender je Karte sind das nur noch die Vorgaben.
- Verschickte Karten behalten ihren Absender.

## Vorschlag zur Reihenfolge

Stand 26.12.2026.

1. Version 2.0 nach `docs/briefing-p0-v2.md`: seit dem 26.12.2026 in `main`, samt Labor auf Einzelseiten und umgebauter Prüfseite. Offen ist die Obergrenze für N1.

Die Punkte 2, 3 und 5 und die Probe aus Punkt 4 sind seit dem 26.12.2026 in `main` (`docs/sammelauftrag-p0.md`, #11 bis #18). Der Rest von Punkt 4, also Hochladen, Vorrat und das Bild in der Karte, läuft als `docs/sammelauftrag-2-p0.md` nach `docs/briefing-p0-bilder.md`. Der Blob-Store `card-blob` steht seit dem 26.12.2026. Im selben Auftrag: die Entfernung zum Empfänger statt nach Hause, die Einzahl „1 Jahr“ und der Fehler bei kaputten Adressen.
2. Grundlage für Anlässe nach `docs/briefing-p0-anlaesse-grundlage.md`: Anlass je Karte, Vorschlag und Auswahl, Baustein „Zahlen“, freie Seiten, Absender je Karte. Darin steckt Punkt 10.
3. Urlaubsgruß ohne Fotos nach `docs/briefing-p0-urlaub.md`: der erste Teil von Punkt 9.
4. Punkt 7, eigene Bilder, mit dem Fenster für den Urlaubsgruß: der zweite Teil von Punkt 9, mit Vercel Blob als Speicher.
5. Punkt 2, Geburtstage, nach `docs/briefing-p0-geburtstag.md`, zuerst auf Baserow.
6. Punkt 8, der Umzug zu Supabase, nach `docs/briefing-p0-supabase.md`: sobald Baserow an Grenzen stößt.
7. Punkt 6, Social Media: hängt an nichts und passt in jede Lücke. Als erster Schritt reicht ein Standbild der Karte in den Social-Formaten.

## Offen

- Neue Adresse „holahallohey“ bei Vercel einrichten, neben der alten. Ob der Name dort frei ist, zeigt erst der Versuch.
- `docs/texte-v2.md`: Gegenlesen der englischen und spanischen Texte durch Muttersprachler, danach die Freigabe.
- `docs/texte-ich-form.md`, `docs/texte-urlaub.md`, `docs/texte-geburtstag.md`: Entwürfe von Claude vom 26.12.2026, auch im Deutschen. Thorsten liest gegen, danach Muttersprachler für die Zeilen mit „prüfen“.
- In Baserow angelegt am 26.12.2026, alle leer: `Sprache`, `Geburtstag`, `Vorgaenger`.

## Offen aus den bisherigen Runden

- Aus der QA von Version 2.0, Stufe 1: Kaputte Adressen wie `/%FF` ergeben 500 statt 404, auf allen Seiten und schon vor Stufe 1. Klein, eigener Punkt.

- Drei Nacharbeiten aus der Abnahme von Runde 3, seit 25.12.2026 als Vorarbeit im Briefing für Version 2.0 (N1 bis N3):
  - Anschreiben: kein einzelnes Wort allein in der ersten oder letzten Zeile.
  - Zusammenfinden: Bahnen „FROHE“ und „WEIHNACHTEN“ gleich breit.
  - Danke-Formular: Das Schlussplakat rückt nach oben, statt verdeckt zu werden.
- Entscheidung vor Stufe 2: Gilt „alle Stile aktiv“ auch bei 22 Effekten?
- Auf dem iPhone ungeprüft: Vorschaubild in WhatsApp, unterer Ring im Kreis, Textfeld über der Tastatur.
