# Briefing für p0: Urlaubsgruß, Teil 1 – Ortsinfos und Freitext

**Status: Entwurf vom 25.12.2026, noch kein Auftrag.** Acht Entscheidungen von Thorsten stehen am Ende offen.

**Voraussetzung:** Version 2.0 ist bis einschließlich Stufe 2 zusammengeführt (`docs/briefing-p0-v2.md`). Dieses Briefing baut auf dem Wörterbuch je Sprache auf und darauf, dass kein Satz an den Empfänger mehr fest im Code steht.

Es löst aus `docs/backlog.md` den bildlosen Teil von Punkt 9 (Urlaubsgrüße) ein, dazu Punkt 10 (Absender je Karte) und den kleinsten nötigen Teil von Punkt 4 (Anlässe).

## Worum es geht

Die Karte bekommt einen zweiten Anlass: den Urlaubsgruß. Dieser erste Teil kommt ohne Fotos aus. Der Ort liefert den Stoff, also Wörter, Zahlen und den Gruß. Dazu kommen Seiten mit freiem Text und ein Absender, der sich je Karte ändern lässt.

Drei Teile, in dieser Reihenfolge, je ein Pull Request:

1. **Anlass:** die Grundlage. Eine Karte weiß, ob sie ein Weihnachtsgruß oder ein Urlaubsgruß ist.
2. **Ortsinfos:** Ort erfassen, Infos vorschlagen lassen, auswählen, auf Seiten der Karte zeigen.
3. **Freitext:** freie Textseiten und ein Absender je Karte.

Fotos in der Schrift („Fenster“) folgen in einem eigenen Briefing nach `docs/konzept-bilder.md`. Was hier entsteht, soll dem nicht im Weg stehen: Der Auftakt mit dem Ortsnamen ist die Stelle, an der später das Foto durch die Buchstaben scheint.

## Was für alle Teile gilt

- **Verschickte Karten ändern sich nicht.** Eine Karte ohne Anlass ist eine Weihnachtskarte und sieht aus wie vorher, samt Linkvorschau. Beleg je Teil: drei Karten aus `daten/beispiel.ts` als Bildvergleich.
- **Nichts nach `main` ohne Thorstens Freigabe.**
- **Die `.env.local` im Workspace zeigt auf die echte Tabelle.** Nur ansehen. Keine Testpersonen, keine Zeile ändern, keine Empfängerdaten in Berichten oder Bildern.
- **Keine Geheimnisse ins Repo.**
- **`AGENTS.md` beachten.** Deutsch im Code. Keine neue Bibliothek ohne Rückfrage im Plan.
- **Am Bild prüfen.** Was du als erledigt meldest, hast du gerendert und angesehen. Was nur am iPhone prüfbar ist, meldest du als „nicht geprüft“.
- **Du erfindest keine Texte.** Sprüche und Standardtexte liefert Thorsten in `docs/texte-urlaub.md`.

---

## Teil 1: Anlass

### Heute

Die Karte kennt nur Weihnachten. Der Gruß steht in drei Effekten (`kreis.ts`, `textbaum.ts`, `zusammenfinden.ts`), die Sprüche in `lib/sprueche.ts`, die Stichworte in `STANDARD_WORTE`, und der Auftrag an die KI in `lib/ki.ts` spricht von einer Weihnachtskarte.

### A1 Der Anlass gehört zur Karte

- Neues Feld in der Einstellung der Karte (JSON im Baserow-Feld `Karte`): `anlass`, Werte `weihnachten` und `urlaub`.
- Fehlt das Feld, gilt `weihnachten`. So bleiben alle gespeicherten Karten, was sie sind.
- `leseEinstellung` in `lib/karte.ts` prüft den Wert wie die anderen Felder.

### A2 Was am Anlass hängt

- der Gruß in den Effekten (für den Urlaub kommt er vom Ort, siehe O4)
- die Liste der Sprüche: je Anlass eine eigene, mit eigenen IDs
- der Standardspruch je Baustein
- die Standard-Stichworte
- das Standard-Anschreiben
- Titel der Seite, Text im Bild der Linkvorschau und Beschreibung des Links
- der Auftrag an die KI
- Schnee: nur bei Weihnachten wählbar

Baue das als eine Stelle, die je Anlass und Sprache antwortet, nicht als Abfragen quer durch den Code.

### A3 Eine Zeile bleibt eine Karte

- Bekommt eine Person einen zweiten Gruß, ist das eine zweite Zeile mit eigenem Kürzel. Die erste Zeile bleibt unberührt, ihr Link gilt weiter.
- Neu in der Versandübersicht: „Empfänger übernehmen“. Thorsten wählt vorhandene Zeilen und einen Anlass. Daraus entstehen neue Zeilen mit Name, Typ, Telefon, Sprache, Link und Notiz. Kürzel, Status, Zeitpunkte, Aufrufe, Antwort und Gestaltung bleiben leer.
- Vor dem Anlegen zeigt die Seite, wie viele Zeilen entstehen, und wartet auf Bestätigung.
- Siehe Entscheidung U1.

### A4 Übersicht

- Neue Spalte „Anlass“ und ein Filter danach. Die sechs Zähler zählen, was der Filter zeigt.
- Beim Anlegen einer Karte wählt Thorsten den Anlass. Vorgabe ist der zuletzt gewählte.

### Abnahme Teil 1

1. Eine Karte ohne `anlass` und alle Beispielkarten sind bildgleich mit vorher.
2. Eine Karte mit `anlass: urlaub` zeigt an keiner Stelle „Weihnachten“, auch nicht in Linkvorschau, Seitentitel und KI-Vorschlag. Solange Thorstens Texte fehlen, steht dort ein sichtbarer Platzhalter und kein erfundener Satz.
3. „Empfänger übernehmen“ ändert keine vorhandene Zeile. Geprüft mit den Beispieldaten.
4. `tsc` und `next build` laufen sauber.

---

## Teil 2: Ortsinfos

### Grundsatz

Der Ort ist der Stoff der Karte. Thorsten gibt den Ort, die Karte schlägt vor, was es dazu zu sagen gibt, Thorsten wählt aus. Nichts kommt ungefragt auf die Karte.

### O1 Der Ort einer Karte

Neues Feld `ort` in der Einstellung:

| Feld | Inhalt | Grenze |
|---|---|---|
| `name` | Ortsname, wie er auf der Karte steht | 40 Zeichen |
| `region` | Region oder Landschaft, etwa „Harz“ | 40 Zeichen |
| `land` | Land | 40 Zeichen |
| `ebene` | `ort` oder `region`: was groß auf dem Auftakt steht | |
| `breite`, `laenge` | Koordinaten in Dezimalgrad | zwei Nachkommastellen |
| `hoehe` | Höhe in ganzen Metern | |
| `datum` | Tag der Aufnahme oder des Grußes, ohne Uhrzeit | |

Alles außer `name` darf fehlen. Eine Urlaubskarte ohne Ort lässt sich nicht speichern.

### O2 Erfassen

Zwei Wege, beide im Formular der Gestaltung:

- **Tippen:** Name, Region, Land. Das muss immer gehen.
- **Aus einem Foto lesen:** Thorsten wählt ein Foto. Der Browser liest daraus Koordinaten, Höhe und Datum und füllt die Felder. Das Foto verlässt den Browser nicht und wird nicht gespeichert. In diesem Teil ist es nur eine Eingabehilfe.

Aus dem Test vom 25.12.2026: Von zwei Fotos trug eines alle Ortsdaten, das andere keine. Fehlen sie, sagt das Formular das in einem Satz und lässt die Felder leer.

Den Namen des Orts tippt Thorsten auch dann selbst, wenn die Koordinaten aus dem Foto kommen. Ob ein Dienst den Namen aus den Koordinaten liefert, ist Entscheidung U3.

Zum Lesen der Fotodaten: Schlag im Plan vor, ob du es selbst schreibst oder eine kleine Bibliothek nimmst, mit Größe und Lizenz.

### O3 Schutz der Daten

- **Koordinaten werden gerundet, bevor sie irgendwohin gehen.** Zwei Nachkommastellen, das ist etwa ein Kilometer. Genauer wird nichts gespeichert, angezeigt oder an die KI geschickt. Das Testfoto war auf 33 Meter genau.
- **Vom Datum bleibt der Tag,** nicht die Uhrzeit.
- **Die KI bekommt Name, Region und Land,** keine Koordinaten.
- Die Seiten bleiben für Suchmaschinen gesperrt wie heute. Ein Urlaubsgruß sagt auch, dass niemand zu Hause ist.

### O4 Was der Ort liefert

Vier Arten von Infos. Jede hat ihren Platz auf der Karte.

| Info | Woher | Grenze | Wohin |
|---|---|---|---|
| **Gruß des Orts,** etwa „Glück auf“, „Hola“, „Moin“ | Vorschlag der KI oder getippt | ein oder zwei Wörter, je höchstens 12 Zeichen | ersetzt „Frohe Weihnachten“ in Kreis, Textbaum und Zusammenfinden |
| **Stichworte des Orts** | Vorschlag der KI oder getippt | wie heute: bis 8, je 24 Zeichen | Kreis, Kugel, Textbaum |
| **Sätze zum Ort** | Vorschlag der KI oder getippt | wie ein Spruch: 90 Zeichen | als Spruch einer Szene wählbar |
| **Zahlen:** Höhe, Koordinaten, Datum, Entfernung nach Hause | gerechnet aus `ort`, nie von der KI | | Seite „Zahlen“ (O6) und Kleintext im Auftakt |

- Fehlt der Gruß des Orts, steht in den Effekten der Ortsname an seiner Stelle.
- Die Effekte müssen mit einem Gruß aus einem Wort umgehen. Heute stehen in Textbaum und Zusammenfinden fest zwei Wörter.
- Die Entfernung nach Hause braucht einen Heimatort. Siehe Entscheidung U4.

### O5 Vorschlag und Auswahl

- Neuer Auftrag in `lib/ki.ts`: Aus Name, Region und Land entstehen ein bis drei Grüße des Orts, bis zu zwölf Stichworte und bis zu fünf Sätze. Sprache ist die der Karte.
- Die Regeln zum Ton gelten weiter: Du, nichts über Arbeit, kein Kitsch. Dazu neu: nur, was sich nachprüfen lässt. Landschaft, Essen, Mundart, Bauwerke. Keine Jahreszahlen, keine Einwohnerzahlen, keine Rekorde.
- Die Antwort wird geprüft wie bisher: Längen, Zeichen, Form. Was nicht passt, fällt weg.
- **Im Formular steht jeder Vorschlag mit einem Häkchen, und keines ist gesetzt.** Auf die Karte kommt nur, was Thorsten anhakt. Über der Liste steht: „Vorschläge der KI, nicht geprüft.“
- Daneben steht ein Link zur Suche nach dem Ort, damit Thorsten einen Fakt nachsehen kann.
- Jedes Feld lässt sich auch von Hand füllen. Ohne `OPENROUTER_API_KEY` bleibt nur das.
- Siehe Entscheidung U8.

### O6 Die Seiten

Für den Anlass `urlaub`:

- **Auftakt:** Der Ortsname steht quer und formatfüllend, wo heute der Name des Empfängers steht. Was dort steht, bestimmt `ebene`: Ort oder Region. Ein Name mit Bindestrich oder aus zwei Wörtern steht in zwei Bahnen wie „FROHE“ und „WEIHNACHTEN“, im Test „CLAUSTHAL“ und „ZELLERFELD“. „Für {name}“ bleibt im Kleintext, darunter eine Zeile mit Region, Land und Datum.
- **Die sechs Bausteine** bleiben. Sie zeigen weiter den Namen des Empfängers, den Gruß des Orts und die Stichworte des Orts.
- **Neuer Baustein „Zahlen“** (ID `zahlen`): Die Zahlen des Orts als Plakat. Eine Zahl steht groß, im Test die Höhe „568 m“. Koordinaten, Datum und Entfernung laufen als Ziffernzeilen. Er hält den Vertrag in `components/effekte/vertrag.ts` ein, mit Ruhepunkt und Fußkante. Fehlen alle Zahlen, wird der Baustein nicht angeboten.
- **Schluss:** der Absender, wie heute. Siehe F3.

Der Baustein „Zahlen“ ist ein neuer Effekt. Er entsteht im Musterbogen und kommt erst nach Thorstens Freigabe in Karten, wie in E7 von Version 2.0. Siehe Entscheidung U7.

### O7 Schrift und Zeichen

- Im `GRUNDSATZ` von `scripts/umrisse.mjs` fehlt das Gradzeichen `°`. Nimm es auf, rechne die Umrisse neu und prüfe die Grenze von 150 KB je Datei. Prüfe je Schrift, ob sie das Zeichen hat.
- Koordinaten stehen als Dezimalgrad: `51,80° N · 10,33° O`. Die Zeichen für Minuten und Sekunden fehlen in den geprüften Schriften.
- Dezimalzeichen und Himmelsrichtung folgen der Sprache der Karte: deutsch Komma und „O“, englisch Punkt und „E“.
- Zeilen mit Ziffern stehen in der Schrift der Karte, nicht in Instrument Serif. Dort sieht die 1 aus wie ein kleines l.
- Ortsnamen stehen in lateinischer Schrift. Kennt die gewählte Schrift ein Zeichen nicht, sagt das Formular, welches. Es fällt nicht stumm weg.
- Aus dem Test: Bei sehr fetter, sehr schmaler Schrift laufen die Innenräume zu, und der Ortsname ist nicht mehr zu lesen. Stärke und Breite des Auftakts richten sich nach der Länge des Namens, nicht nach dem Höchstwert der Schrift.

### Abnahme Teil 2

1. Drei Urlaubskarten vollständig durchgespielt, mit kurzem Ort („Nerja“), langem Ort in zwei Bahnen („Clausthal-Zellerfeld“) und Region („Harz“), bei 390 × 664 und 390 × 844: Format gefüllt, Fußkante gehalten, Ortsname lesbar.
2. Jeder Effekt mit einem Gruß aus einem Wort und aus zwei Wörtern gerendert.
3. Ein Foto mit Ortsdaten füllt Koordinaten, Höhe und Datum. Ein Foto ohne Ortsdaten ergibt den Hinweis. In beiden Fällen geht keine Anfrage mit dem Foto oder mit ungerundeten Koordinaten hinaus. Beleg: Liste der Netzanfragen.
4. Im gespeicherten JSON und im Quelltext der Kartenseite stehen Koordinaten mit höchstens zwei Nachkommastellen und kein Zeitpunkt.
5. Kein Vorschlag der KI erscheint auf einer Karte, ohne angehakt zu sein.
6. Der Baustein „Zahlen“ besteht die Prüfung unter `/versand/muster/fusskante`.
7. Die Umrissdateien bleiben unter 150 KB.
8. Weihnachtskarten und Beispielkarten sind bildgleich mit vorher.

---

## Teil 3: Freitext

### F1 Freie Seiten

- Drei neue Bausteine mit den IDs `text1`, `text2`, `text3`, Anzeigename „Freitext“. Sie teilen sich einen Effekt.
- Thorsten schreibt je Seite bis zu vier Zeilen, je höchstens 18 Zeichen. Der Zeilenumbruch ist seiner, es wird nichts selbst umbrochen.
- Der Effekt setzt die Zeilen als Plakat: Jede Zeile füllt die Breite und bekommt daraus ihre Größe. Die Bewegung läuft über Stärke und Breite der Schrift, mit Ruhepunkt, in dem der Text ganz und still steht.
- Der Text liegt in der Einstellung unter `freitext`, je ID ein Eintrag. Eine freie Seite ohne Text gibt es nicht: Sie lässt sich erst einschalten, wenn etwas drinsteht.
- Die freien Seiten gibt es für jeden Anlass. In `STANDARD.szenen` stehen sie nicht, neue Karten starten also ohne sie.
- Jede freie Seite kann wie die anderen einen Spruch im Kleintext tragen.
- Die Reihenfolge aller Seiten lässt sich in der Gestaltung ändern, wenn das heute schon geht. Wenn nicht, stehen freie Seiten in der Folge dort, wo Thorsten sie einschaltet. Sag im Plan, was der Code heute kann.
- Auch dieser Effekt kommt erst nach Freigabe am Musterbogen in Karten.

### F2 Sprüche und Grüße je Anlass

- Der eigene Spruch je Szene bleibt, wie er ist: freier Text bis 90 Zeichen.
- Für den Urlaub gibt es eine eigene Liste von Sprüchen aus `docs/texte-urlaub.md`.
- Angehakte Sätze zum Ort aus O5 stehen in der Auswahl der Sprüche dieser Karte ganz oben.

### F3 Absender je Karte

- Neues Feld `absender` in der Einstellung, freier Text bis 60 Zeichen. Leer heißt Vorgabe: der Absender aus dem Wörterbuch der Sprache, im Deutschen aus `NEXT_PUBLIC_ABSENDER`.
- Die Form bleibt: Vor dem ersten Doppelpunkt steht, was groß erscheint, dahinter die einzelnen Namen. Ohne Doppelpunkt steht alles groß.
- Das Formular bietet die Absender an, die in anderen Karten schon vorkommen. Tippen geht immer. Siehe Entscheidung U5.
- Betroffen:
  - das Schlussplakat mit seiner Regel für den Artikel in `quergelesen.ts`
  - die Absenderzeile im Anschreiben und am Schluss
  - der Text im Bild der Linkvorschau
  - die Beschreibung des Links: Mit eigenem Absender lautet sie „{Gruß} · {Absender groß}“. Der feste Satz „… von den Jankowskis“ bleibt der Vorgabe vorbehalten, weil sich die Beugung nicht aus freiem Text ableiten lässt.
- Die Vorschau zeigt den neuen Absender sofort, auch im Schlussplakat.

### F4 Einer oder mehrere

Schreibt nur eine Person, stimmt „wir“ nicht mehr. Das betrifft das Standard-Anschreiben („Wir wünschen dir …“), die Rückfrage („Magst du uns …“), den Dank („Wir freuen uns“) und den Auftrag an die KI („Absender ist eine Familie, also wir“).

- Neuer Schalter neben dem Absender: „Es schreibt eine Person“. Vorgabe aus.
- Mit dem Schalter gelten die Texte in der Ich-Form. Sie stehen je Sprache und Ansprache ausgeschrieben im Wörterbuch, wie schon „dir“ und „euch“. Kein Ersetzen von Wörtern.
- Der Auftrag an die KI nennt, ob einer oder mehrere schreiben.
- Die Texte in der Ich-Form liefert Thorsten.

### Abnahme Teil 3

1. Eine Karte mit drei freien Seiten, kurzen und langen Zeilen, „ÄÖÜ ẞ“ und einer Zeile aus drei Zeichen, bei 390 × 664 und 390 × 844: Format gefüllt, Fußkante gehalten, Ruhepunkt bildgleich am Anfang und Ende des Fensters.
2. Eine Karte mit eigenem Absender aus einem Wort, aus zwei Wörtern und mit Artikel: Schlussplakat, Absenderzeile und Linkvorschau stimmen überein.
3. Eine Karte mit „Es schreibt eine Person“, je Sprache und Ansprache durchgespielt: kein „wir“, kein „uns“, auch nicht im Antwortformular und im Vorschlag der KI.
4. Karten ohne `absender` und ohne freie Seiten sind bildgleich mit vorher.
5. `tsc` und `next build` laufen sauber.

---

## Nicht in diesem Briefing

- Fotos in der Schrift, Hochladen und Speichern von Bildern (`docs/konzept-bilder.md`)
- Geburtstage, Kalender, Erinnerungen
- der Umzug zu Supabase
- eine neue Adresse für die Seite

## Entscheidungen, die bei Thorsten liegen

| Nr. | Frage | Empfehlung |
|---|---|---|
| U1 | Zweiter Gruß an dieselbe Person: neue Zeile in derselben Tabelle? | Ja. Das hält bis zum Umzug zu Supabase und lässt verschickte Links in Ruhe. Der Preis: Name und Telefon stehen dann doppelt. |
| U2 | Die Adresse heißt „weihnachtsgruss“. Bleibt sie für Urlaubsgrüße? | Neue, neutrale Adresse, bevor der erste Urlaubsgruß hinausgeht. Die alte bleibt für die verschickten Links bestehen. |
| U3 | Soll ein Dienst aus Koordinaten den Ortsnamen liefern? | Zuerst nein. Thorsten tippt den Namen, das Foto liefert die Zahlen. Ein Dienst kann später dazukommen, p0 schlägt dann einen mit Lizenz und Grenzen vor. |
| U4 | Heimatort für die Entfernung | Ein Ort mit zwei Nachkommastellen als Umgebungsvariable. Ohne sie entfällt die Entfernung. |
| U5 | Absender frei tippen oder feste Auswahl? | Frei, mit den schon benutzten Absendern als Vorschlag. |
| U6 | Wie viele freie Seiten je Karte? | Bis zu drei. |
| U7 | Baustein „Zahlen“ in diesem Teil? | Ja, er ist der Ort, an dem die Fotodaten sichtbar werden. |
| U8 | Dürfen Ortsinfos von der KI kommen? | Ja, als Vorschlag mit Häkchen und dem Hinweis „nicht geprüft“. Zahlen nie. |

## Was Thorsten noch liefert

- die Entscheidungen U1 bis U8
- `docs/texte-urlaub.md`: Sprüche für den Urlaub, Standard-Anschreiben, Titel und Text der Linkvorschau, alle Texte in der Ich-Form, je Sprache
- Freigabe der Effekte „Zahlen“ und „Freitext“ am Musterbogen
- Prüfung am iPhone

## Dein erster Schritt

Lies dieses Briefing, `docs/backlog.md` Punkte 9 und 10, den Vertrag der Effekte und `lib/karte.ts`, `lib/ki.ts`, `lib/text.ts`, `components/effekte/quergelesen.ts`. Schreib für Teil 1 einen Plan mit deinen offenen Fragen und warte auf die Freigabe. Die Teile 2 und 3 planst du jeweils erst, wenn der Teil davor abgenommen ist.
