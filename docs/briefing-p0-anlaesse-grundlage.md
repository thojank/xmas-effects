# Briefing für p0: Grundlage für mehrere Anlässe

**Status: Entwurf vom 25.12.2026, noch kein Auftrag.** Die sechs Entscheidungen hat Thorsten am 25.12.2026 getroffen, sie stehen am Ende.

**Voraussetzung:** Version 2.0 ist bis einschließlich Stufe 2 zusammengeführt (`docs/briefing-p0-v2.md`). Dieses Briefing baut auf dem Wörterbuch je Sprache auf und darauf, dass kein Satz an den Empfänger mehr fest im Code steht.

**Darauf bauen auf:** `docs/briefing-p0-urlaub.md` und `docs/briefing-p0-geburtstag.md`. Was beide brauchen, steht hier und wird einmal gebaut.

Es löst aus `docs/backlog.md` Punkt 10 (Absender je Karte) ein und den kleinsten nötigen Teil von Punkt 4 (Anlässe).

## Worum es geht

Die Karte kennt heute nur Weihnachten. Sie soll weitere Anlässe tragen können, zuerst den Urlaubsgruß, später den Geburtstag. Jeder Anlass bringt seinen eigenen Stoff mit: Der Urlaub hat den Ort, der Geburtstag den Tag. Das Muster ist immer dasselbe: Der Stoff liefert Vorschläge, Thorsten wählt aus.

Drei Teile, in dieser Reihenfolge, je ein Pull Request:

1. **Anlass:** Eine Karte weiß, welcher Anlass sie ist.
2. **Stoff und Zahlen:** die gemeinsame Mechanik für Vorschlag und Auswahl, ein Gruß, der vom Anlass kommt, und ein neuer Baustein für Zahlen.
3. **Freitext und Absender:** freie Textseiten und ein Absender, der sich je Karte ändern lässt.

Nach diesem Briefing sieht ein Empfänger noch nichts Neues, außer freien Seiten und einem anderen Absender. Die neuen Anlässe selbst kommen mit ihren eigenen Briefings.

## Was für alle Teile gilt

- **Verschickte Karten ändern sich nicht.** Eine Karte ohne Anlass ist eine Weihnachtskarte und sieht aus wie vorher, samt Linkvorschau. Beleg je Teil: drei Karten aus `daten/beispiel.ts` als Bildvergleich.
- **Nichts nach `main` ohne Thorstens Freigabe.**
- **Die `.env.local` im Workspace zeigt auf die echte Tabelle.** Nur ansehen. Keine Testpersonen, keine Zeile ändern, keine Empfängerdaten in Berichten oder Bildern.
- **Keine Geheimnisse ins Repo.**
- **`AGENTS.md` beachten.** Deutsch im Code. Keine neue Bibliothek ohne Rückfrage im Plan.
- **Am Bild prüfen.** Was du als erledigt meldest, hast du gerendert und angesehen. Was nur am iPhone prüfbar ist, meldest du als „nicht geprüft“.
- **Du erfindest keine Texte.** Sprüche und Standardtexte liefert Thorsten.

---

## Teil 1: Anlass

### Heute

Der Gruß steht fest in drei Effekten (`kreis.ts`, `textbaum.ts`, `zusammenfinden.ts`), die Sprüche in `lib/sprueche.ts`, die Stichworte in `STANDARD_WORTE`, und der Auftrag an die KI in `lib/ki.ts` spricht von einer Weihnachtskarte.

### A1 Der Anlass gehört zur Karte

- Neues Feld in der Einstellung der Karte (JSON im Baserow-Feld `Karte`): `anlass`.
- Bekannt ist zunächst nur `weihnachten`. Die Liste der Anlässe ist eine Stelle im Code, an der die späteren Briefings `urlaub` und `geburtstag` eintragen.
- Fehlt das Feld, gilt `weihnachten`. So bleiben alle gespeicherten Karten, was sie sind.
- `leseEinstellung` in `lib/karte.ts` prüft den Wert wie die anderen Felder.

### A2 Was am Anlass hängt

- der Gruß in den Effekten
- was groß im Auftakt steht
- die Liste der Sprüche: je Anlass eine eigene, mit eigenen IDs
- der Standardspruch je Baustein
- die Standard-Stichworte
- das Standard-Anschreiben
- Titel der Seite, Text im Bild der Linkvorschau und Beschreibung des Links
- der Auftrag an die KI
- welche Bausteine es gibt, Schnee etwa nur bei Weihnachten

Baue das als eine Stelle, die je Anlass und Sprache antwortet, nicht als Abfragen quer durch den Code. Ein neuer Anlass ist dann ein neuer Eintrag und seine Texte.

### A3 Eine Zeile bleibt eine Karte

- Bekommt eine Person einen zweiten Gruß, ist das eine zweite Zeile mit eigenem Kürzel. Die erste Zeile bleibt unberührt, ihr Link gilt weiter.
- Neu in der Versandübersicht: „Empfänger übernehmen“. Thorsten wählt vorhandene Zeilen und einen Anlass. Daraus entstehen neue Zeilen mit Name, Typ, Telefon, Sprache, Link und Notiz. Kürzel, Status, Zeitpunkte, Aufrufe, Antwort und Gestaltung bleiben leer.
- Vor dem Anlegen zeigt die Seite, wie viele Zeilen entstehen, und wartet auf Bestätigung.
- Siehe Entscheidung G1.

### A4 Übersicht

- Neue Spalte „Anlass“ und ein Filter danach. Die sechs Zähler zählen, was der Filter zeigt.
- Beim Anlegen einer Karte wählt Thorsten den Anlass. Vorgabe ist der zuletzt gewählte.
- Solange es nur Weihnachten gibt, bleiben Spalte und Filter verborgen.

### Abnahme Teil 1

1. Eine Karte ohne `anlass` und alle Beispielkarten sind bildgleich mit vorher.
2. Ein Probe-Anlass, der nur im Musterbogen wählbar ist, zeigt an keiner Stelle „Weihnachten“: nicht in den Effekten, nicht in Linkvorschau, Seitentitel und KI-Auftrag. Wo Texte fehlen, steht ein sichtbarer Platzhalter und kein erfundener Satz.
3. „Empfänger übernehmen“ ändert keine vorhandene Zeile. Geprüft mit den Beispieldaten.
4. `tsc` und `next build` laufen sauber.

---

## Teil 2: Stoff und Zahlen

### S1 Das Muster

Jeder Anlass kann einen Stoff haben, aus dem Inhalte der Karte kommen. Beim Urlaub ist es der Ort, beim Geburtstag der Tag. Vier Arten von Inhalten, für jeden Anlass gleich:

| Inhalt | Grenze | Wohin auf der Karte |
|---|---|---|
| **Gruß** | ein oder zwei Wörter, je höchstens 12 Zeichen | Kreis, Textbaum, Zusammenfinden, Linkvorschau |
| **Stichworte** | wie heute: bis 8, je 24 Zeichen | Kreis, Kugel, Textbaum |
| **Sätze** | wie ein Spruch: 90 Zeichen | als Spruch einer Szene wählbar |
| **Zahlen** | eine große Zahl und bis zu vier Zeilen | Baustein „Zahlen“ (Z1) |

Woher die Vorschläge kommen, legt der Anlass fest. Diese Grundlage baut nur das Gefäß.

### S2 Vorschlag und Auswahl

Ein Baustein im Formular der Gestaltung, den jeder Anlass nutzt:

- Vorschläge stehen als Liste, nach den vier Arten geordnet. **Jeder hat ein Häkchen, und keines ist gesetzt.** Auf die Karte kommt nur, was Thorsten anhakt.
- Über Vorschlägen, die von der KI oder aus einer fremden Quelle stammen, steht: „Vorschläge, nicht geprüft.“ Hat ein Vorschlag eine Quelle, steht ihr Link daneben.
- Was der Code selbst rechnet, etwa ein Datum, trägt den Hinweis nicht.
- Jedes Feld lässt sich auch von Hand füllen. Ohne `OPENROUTER_API_KEY` bleibt nur das.
- Die Auswahl wird mit der Karte gespeichert, die nicht gewählten Vorschläge nicht.
- Was von außen kommt, wird geprüft wie bisher die Antwort der KI: Längen, Zeichen, Form. Was nicht passt, fällt weg.

### S3 Der Gruß kommt vom Anlass

- Die Effekte lesen den Gruß nicht mehr aus dem Code, sondern bekommen ihn mit der Vorgabe (`Vorgabe` in `components/effekte/vertrag.ts`).
- Der Gruß hat ein oder zwei Wörter. Heute stehen in Textbaum und Zusammenfinden fest zwei.
- Jeder Effekt, der den Gruß setzt, füllt das Format mit Wörtern von 2 bis 12 Zeichen und hält die Fußkante.
- Für Weihnachten ändert sich nichts am Bild.

### S4 Was groß im Auftakt steht

- Heute ist es der Name des Empfängers. Der Anlass darf etwas anderes bestimmen, der Urlaub etwa den Ortsnamen.
- Der Auftakt setzt einen Text aus zwei Wörtern oder mit Bindestrich in zwei Bahnen, wie Zusammenfinden „FROHE“ und „WEIHNACHTEN“ setzt.
- Stärke und Breite der Schrift richten sich nach der Länge des Texts. Aus einem Test: Bei sehr fetter, sehr schmaler Schrift laufen die Innenräume zu, und das Wort ist nicht mehr zu lesen.
- „Für {name}“ bleibt im Kleintext.

### Z1 Neuer Baustein „Zahlen“

- ID `zahlen`. Ein Plakat aus Ziffern: Eine Zahl steht groß, im Test die Höhe „568 m“. Bis zu vier weitere Zeilen laufen darunter als Ziffernzeilen.
- Er hält den Vertrag der Effekte ein, mit Ruhepunkt und Fußkante. In Ruhe steht alles ganz und lesbar.
- Welche Zahlen er zeigt, liefert der Anlass. Ohne Zahlen wird er nicht angeboten, bei Weihnachten also nicht.
- Zeilen mit Ziffern stehen überall in der Schrift der Karte, nicht in Instrument Serif. Dort sieht die 1 aus wie ein kleines l.
- Dezimalzeichen und Datumsform folgen der Sprache der Karte.
- Er entsteht im Musterbogen und kommt erst nach Thorstens Freigabe in Karten, wie in E7 von Version 2.0. Siehe Entscheidung G5.

### Abnahme Teil 2

1. Die Vorschlagsliste mit Probedaten im Musterbogen: nichts ist vorab angehakt, nur Angehaktes erscheint in der Vorschau.
2. Jeder Effekt mit einem Gruß aus einem Wort und aus zwei Wörtern, mit 2 und mit 12 Zeichen, bei 390 × 664 und 390 × 844: Format gefüllt, Fußkante gehalten.
3. Der Auftakt mit einem kurzen Wort, einem langen Wort und zwei Bahnen: lesbar, Format gefüllt.
4. Der Baustein „Zahlen“ besteht die Prüfung unter `/versand/muster/fusskante`, mit einer und mit fünf Zeilen.
5. Weihnachtskarten und Beispielkarten sind bildgleich mit vorher.
6. `tsc` und `next build` laufen sauber.

---

## Teil 3: Freitext und Absender

### F1 Freie Seiten

- Drei neue Bausteine mit den IDs `text1`, `text2`, `text3`, Anzeigename „Freitext“. Sie teilen sich einen Effekt.
- Thorsten schreibt je Seite bis zu vier Zeilen, je höchstens 18 Zeichen. Der Zeilenumbruch ist seiner, es wird nichts selbst umbrochen.
- Der Effekt setzt die Zeilen als Plakat: Jede Zeile füllt die Breite und bekommt daraus ihre Größe. Die Bewegung läuft über Stärke und Breite der Schrift, mit Ruhepunkt, in dem der Text ganz und still steht.
- Der Text liegt in der Einstellung unter `freitext`, je ID ein Eintrag. Eine freie Seite lässt sich erst einschalten, wenn etwas drinsteht.
- Die freien Seiten gibt es für jeden Anlass. In `STANDARD.szenen` stehen sie nicht, neue Karten starten also ohne sie.
- Jede freie Seite kann wie die anderen einen Spruch im Kleintext tragen.
- Zur Reihenfolge der Seiten: Sag im Plan, was die Gestaltung heute kann. Lässt sie sich nicht ändern, stehen freie Seiten vor dem Schluss.
- Auch dieser Effekt kommt erst nach Freigabe am Musterbogen in Karten.
- Siehe Entscheidung G4.

### F2 Absender je Karte

Thorsten wählt den Absender je Karte aus einer festen Liste. Frei tippen lässt er sich nicht. Siehe Entscheidung G3.

| ID | Groß | Klein | Es schreiben |
|---|---|---|---|
| `alle` | Die Jankowskis | Claudia, Thorsten, Arthur, Richard | mehrere |
| `claudia-thorsten` | Claudia und Thorsten | | mehrere |
| `arthur-richard` | Arthur und Richard | | mehrere |
| `thorsten` | Thorsten | | eine Person |
| `claudia` | Claudia | | eine Person |
| `arthur` | Arthur | | eine Person |
| `richard` | Richard | | eine Person |

- Neues Feld `absender` in der Einstellung, darin die ID. Fehlt es, gilt `alle`. Verschickte Karten haben das Feld nicht und behalten ihren Absender.
- Die Liste steht an einer Stelle im Code. Ein weiterer Absender ist dort ein neuer Eintrag.
- `alle` bleibt, was heute gilt: im Deutschen der Wert aus `NEXT_PUBLIC_ABSENDER`, in den anderen Sprachen der aus dem Wörterbuch.
- Die Namen bleiben in jeder Sprache gleich. Es ändern sich nur „Die Jankowskis“ (englisch „The Jankowskis“, spanisch „Los Jankowski“) und das „und“ zwischen zwei Namen (englisch „and“, spanisch „y“).
- Die Beschreibung des Links nennt den Absender: deutsch „{Gruß} von den Jankowskis“ für `alle`, sonst „{Gruß} von {Groß}“. Englisch „from the Jankowskis“ und „from {Groß}“, spanisch „de parte de los Jankowski“ und „de parte de {Groß}“.
- Betroffen sind außerdem das Schlussplakat mit seiner Regel für den Artikel in `quergelesen.ts`, die Absenderzeile im Anschreiben und am Schluss und der Text im Bild der Linkvorschau.
- Die Vorschau zeigt den gewählten Absender sofort, auch im Schlussplakat.

### F3 Einer oder mehrere

Schreibt nur eine Person, stimmt „wir“ nicht mehr. Das betrifft das Standard-Anschreiben („Wir wünschen dir …“), die Rückfrage („Magst du uns …“), den Dank („Wir freuen uns“) und den Auftrag an die KI („Absender ist eine Familie, also wir“).

- Ob einer oder mehrere schreiben, folgt aus dem gewählten Absender, Spalte „Es schreiben“ in F2. Einen eigenen Schalter gibt es nicht.
- Schreibt eine Person, gelten die Texte in der Ich-Form. Sie stehen je Sprache und Ansprache ausgeschrieben im Wörterbuch, wie schon „dir“ und „euch“. Kein Ersetzen von Wörtern.
- Der Auftrag an die KI nennt, ob einer oder mehrere schreiben.
- Die Texte in der Ich-Form liefert Thorsten in `docs/texte-ich-form.md`.

### Abnahme Teil 3

1. Eine Karte mit drei freien Seiten, kurzen und langen Zeilen, „ÄÖÜ ẞ“ und einer Zeile aus drei Zeichen, bei 390 × 664 und 390 × 844: Format gefüllt, Fußkante gehalten, Ruhepunkt bildgleich am Anfang und Ende des Fensters.
2. Alle sieben Absender gerendert, je Sprache: Schlussplakat, Absenderzeile, Bild und Beschreibung der Linkvorschau stimmen überein.
3. Eine Karte mit einem einzelnen Absender, je Sprache und Ansprache durchgespielt: kein „wir“, kein „uns“, auch nicht im Antwortformular und im Vorschlag der KI.
4. Karten ohne `absender` und ohne freie Seiten sind bildgleich mit vorher.
5. `tsc` und `next build` laufen sauber.

---

## Nicht in diesem Briefing

- der Urlaubsgruß mit Ort und Ortsinfos (`docs/briefing-p0-urlaub.md`)
- der Geburtstagsgruß (`docs/briefing-p0-geburtstag.md`)
- Fotos in der Schrift, Hochladen und Speichern von Bildern (`docs/konzept-bilder.md`)
- der Umzug zu Supabase
- eine neue Adresse für die Seite (Entscheidung G2)

## Entscheidungen

Von Thorsten am 25.12.2026 entschieden.

| Nr. | Frage | Entschieden |
|---|---|---|
| G1 | Zweiter Gruß an dieselbe Person | Neue Zeile in derselben Tabelle, bis zum Umzug zu Supabase. |
| G2 | Adresse der Seite | Eine neue, neutrale Adresse für alle Anlässe. Die alte bleibt für die verschickten Links. Der Name ist „holahallohey“: der Gruß in den drei Sprachen der Karte. Ob er als Adresse frei ist, zeigt der Versuch bei Vercel. |
| G3 | Absender | Feste Auswahl aus sieben Absendern, siehe F2. Kein freies Tippen. |
| G4 | Freie Seiten je Karte | Bis zu drei. |
| G5 | Baustein „Zahlen“ | Ja, in dieser Grundlage. |
| G6 | Vorschläge von der KI | Ja, mit Häkchen und dem Hinweis „nicht geprüft“. Zahlen rechnet immer der Code. |

## Was Thorsten noch liefert

- die neue Adresse „holahallohey“, eingerichtet bei Vercel neben der alten
- `docs/texte-ich-form.md`: Standard-Anschreiben, Rückfrage und Dank in der Ich-Form, je Sprache und Ansprache
- Freigabe der Effekte „Zahlen“ und „Freitext“ am Musterbogen
- Prüfung am iPhone

## Dein erster Schritt

Lies dieses Briefing, `docs/backlog.md` Punkte 4 und 10, den Vertrag der Effekte und `lib/karte.ts`, `lib/ki.ts`, `lib/text.ts`, `components/effekte/quergelesen.ts`. Schreib für Teil 1 einen Plan mit deinen offenen Fragen und warte auf die Freigabe. Die Teile 2 und 3 planst du jeweils erst, wenn der Teil davor abgenommen ist.
