# Briefing für p0: Urlaubsgruß – Ort und Ortsinfos

**Status: Entwurf vom 25.12.2026, noch kein Auftrag.** Beide Entscheidungen hat Thorsten am 25.12.2026 getroffen, sie stehen am Ende.

**Voraussetzung:** `docs/briefing-p0-anlaesse-grundlage.md` ist ganz zusammengeführt. Von dort kommen der Anlass je Karte, die Vorschlagsliste mit Häkchen, der Gruß aus der Vorgabe, der Auftakt in zwei Bahnen, der Baustein „Zahlen“, die freien Seiten und der Absender je Karte. Dieses Briefing baut davon nichts neu.

Es löst aus `docs/backlog.md` den Teil von Punkt 9 (Urlaubsgrüße) ein, der ohne Fotos auskommt. Bis zum 25.12.2026 hieß diese Datei `briefing-p0-ortsinfos-freitext.md`.

## Worum es geht

Ein neuer Anlass: der Urlaubsgruß. Sein Stoff ist der Ort. Thorsten gibt den Ort an, die Karte schlägt vor, was es dazu zu sagen gibt, Thorsten wählt aus. Der Ortsname steht groß im Auftakt, der Gruß des Orts in den Effekten, die Zahlen des Orts auf einer eigenen Seite.

Ein Teil, ein Pull Request.

Fotos in der Schrift („Fenster“) folgen in einem eigenen Briefing nach `docs/konzept-bilder.md`. Der Auftakt mit dem Ortsnamen ist die Stelle, an der später das Foto durch die Buchstaben scheint.

## Was gilt

Alles aus „Was für alle Teile gilt“ in der Grundlage. Dazu:

- **Das Foto verlässt den Browser nicht.** In diesem Briefing ist es nur eine Eingabehilfe für Zahlen.
- **Du erfindest keine Texte.** Sprüche und Standardtexte für den Urlaub liefert Thorsten in `docs/texte-urlaub.md`.

---

## O1 Der Anlass `urlaub`

- Neuer Eintrag in der Liste der Anlässe.
- Im Auftakt steht groß der Ort, nicht der Name des Empfängers.
- Schnee gibt es nicht.
- Sprüche, Standard-Anschreiben, Titel und Linkvorschau kommen aus `docs/texte-urlaub.md`.

## O2 Der Ort einer Karte

Neues Feld `ort` in der Einstellung:

| Feld | Inhalt | Grenze |
|---|---|---|
| `name` | Ortsname, wie er auf der Karte steht | 40 Zeichen |
| `region` | Region oder Landschaft, etwa „Harz“ | 40 Zeichen |
| `land` | Land | 40 Zeichen |
| `ebene` | `ort` oder `region`: was groß im Auftakt steht | |
| `breite`, `laenge` | Koordinaten in Dezimalgrad | zwei Nachkommastellen |
| `hoehe` | Höhe in ganzen Metern | |
| `datum` | Tag der Aufnahme oder des Grußes, ohne Uhrzeit | |

Alles außer `name` darf fehlen. Eine Urlaubskarte ohne Ort lässt sich nicht speichern.

## O3 Erfassen

Zwei Wege, beide im Formular der Gestaltung:

- **Tippen:** Name, Region, Land. Das muss immer gehen.
- **Aus einem Foto lesen:** Thorsten wählt ein Foto. Der Browser liest daraus Koordinaten, Höhe und Datum und füllt die Felder.

Aus dem Test vom 25.12.2026: Von zwei Fotos trug eines alle Ortsdaten, das andere keine. Fehlen sie, sagt das Formular das in einem Satz und lässt die Felder leer.

**Der Ortsname kommt von einem Dienst** (Entscheidung U1):

- Liegen Koordinaten vor, fragt der Server einen Dienst nach Ort, Region und Land. Das Ergebnis ist ein Vorschlag in den drei Feldern. Thorsten kann ihn ändern, gespeichert wird erst mit „Speichern“.
- Die Anfrage geht über eine Route des Servers. Der Schlüssel des Dienstes steht nie im Browser und nie im Repo.
- Antwortet der Dienst nicht oder kennt er den Ort nicht, bleiben die Felder leer, und Thorsten tippt.
- Schlag im Plan einen Dienst vor, mit Lizenz, Kosten, Grenzen je Tag, Pflicht zur Nennung der Quelle und dem, was der Dienst mit den Anfragen tut. Thorsten wählt aus.

Zum Lesen der Fotodaten: Schlag im Plan vor, ob du es selbst schreibst oder eine kleine Bibliothek nimmst, mit Größe und Lizenz.

## O4 Schutz der Daten

- **Koordinaten werden gerundet.** Zwei Nachkommastellen, das ist etwa ein Kilometer. Genauer wird nichts gespeichert, angezeigt oder an die KI geschickt. Das Testfoto war auf 33 Meter genau.
- **Einzige Ausnahme ist die Frage nach dem Ortsnamen.** Dafür gehen die genauen Koordinaten einmal vom Server an den Dienst. Sie werden dabei nicht gespeichert und nicht protokolliert.
- **Vom Datum bleibt der Tag,** nicht die Uhrzeit.
- **Die KI bekommt Name, Region und Land,** keine Koordinaten.
- Die Seiten bleiben für Suchmaschinen gesperrt wie heute. Ein Urlaubsgruß sagt auch, dass niemand zu Hause ist.

## O5 Was der Ort liefert

Der Ort füllt die vier Arten von Inhalten aus S1 der Grundlage:

| Inhalt | Beispiel | Woher |
|---|---|---|
| **Gruß des Orts** | „Glück auf“ im Oberharz, „Hola“ in Nerja, „Moin“ an der Küste | Vorschlag der KI oder getippt |
| **Stichworte des Orts** | was es dort gibt, was man dort isst, wofür der Ort bekannt ist | Vorschlag der KI oder getippt |
| **Sätze zum Ort** | ein Aufhänger, der zum Ort passt | Vorschlag der KI oder getippt |
| **Zahlen** | Höhe, Koordinaten, Datum, Entfernung nach Hause | gerechnet aus `ort`, nie von der KI |

- Fehlt der Gruß des Orts, steht in den Effekten der Ortsname an seiner Stelle.
- Die Entfernung nach Hause braucht einen Heimatort (Entscheidung U2). Er steht als Umgebungsvariable mit zwei Nachkommastellen in der `.env.local`, nicht im Repo. Die Karte zeigt nur die Entfernung, auf zehn Kilometer gerundet, nie den Heimatort. Fehlt die Variable, entfällt die Entfernung.

## O6 Der Auftrag an die KI

- Neuer Auftrag in `lib/ki.ts`: Aus Name, Region und Land entstehen ein bis drei Grüße des Orts, bis zu zwölf Stichworte und bis zu fünf Sätze. Sprache ist die der Karte.
- Die Regeln zum Ton gelten weiter: Du, nichts über Arbeit, kein Kitsch.
- Neu: nur, was sich nachprüfen lässt. Landschaft, Essen, Mundart, Bauwerke. Keine Jahreszahlen, keine Einwohnerzahlen, keine Rekorde.
- Die Vorschläge erscheinen in der Liste aus S2 der Grundlage, mit dem Hinweis „nicht geprüft“. Daneben steht ein Link zur Suche nach dem Ort.

## O7 Die Seiten

- **Auftakt:** Der Ortsname steht quer und formatfüllend. Was dort steht, bestimmt `ebene`: Ort oder Region. Ein Name mit Bindestrich oder aus zwei Wörtern steht in zwei Bahnen, im Test „CLAUSTHAL“ und „ZELLERFELD“. Im Kleintext steht „Für {name}“, darunter eine Zeile mit Region, Land und Datum.
- **Die sechs Bausteine** zeigen weiter den Namen des Empfängers, dazu den Gruß des Orts und die Stichworte des Orts.
- **„Zahlen“:** Groß steht die Höhe. Fehlt sie, steht groß das Datum. Darunter laufen Koordinaten, Datum und Entfernung.
- **Freie Seiten und Schluss** wie in der Grundlage.

## O8 Schrift und Zeichen

- Im `GRUNDSATZ` von `scripts/umrisse.mjs` fehlt das Gradzeichen `°`. Nimm es auf, rechne die Umrisse neu und prüfe die Grenze von 150 KB je Datei. Prüfe je Schrift, ob sie das Zeichen hat.
- Koordinaten stehen als Dezimalgrad: `51,80° N · 10,33° O`. Die Zeichen für Minuten und Sekunden fehlen in den geprüften Schriften.
- Die Himmelsrichtung folgt der Sprache der Karte. Osten heißt deutsch „O“, englisch und spanisch „E“. Achtung: Im Spanischen steht „O“ für Westen.
- Ortsnamen stehen in lateinischer Schrift. Kennt die gewählte Schrift ein Zeichen nicht, sagt das Formular, welches. Es fällt nicht stumm weg.

## Abnahme

1. Drei Urlaubskarten vollständig durchgespielt, mit kurzem Ort („Nerja“), langem Ort in zwei Bahnen („Clausthal-Zellerfeld“) und Region („Harz“), bei 390 × 664 und 390 × 844: Format gefüllt, Fußkante gehalten, Ortsname lesbar.
2. Eine Urlaubskarte zeigt an keiner Stelle „Weihnachten“, auch nicht in Linkvorschau, Seitentitel und KI-Vorschlag.
3. Ein Foto mit Ortsdaten füllt Koordinaten, Höhe und Datum. Ein Foto ohne Ortsdaten ergibt den Hinweis. In beiden Fällen geht keine Anfrage mit dem Foto hinaus. Ungerundete Koordinaten gehen nur an den Dienst für den Ortsnamen. Beleg: Liste der Netzanfragen.
4. Im gespeicherten JSON und im Quelltext der Kartenseite stehen Koordinaten mit höchstens zwei Nachkommastellen und kein Zeitpunkt.
5. Kein Vorschlag der KI erscheint auf einer Karte, ohne angehakt zu sein.
6. Die Umrissdateien bleiben unter 150 KB.
7. Weihnachtskarten und Beispielkarten sind bildgleich mit vorher.
8. `tsc` und `next build` laufen sauber.

---

## Nicht in diesem Briefing

- Fotos in der Schrift, Hochladen und Speichern von Bildern (`docs/konzept-bilder.md`)
- alles, was in der Grundlage steht
- Geburtstage, Kalender, Erinnerungen

## Entscheidungen

Von Thorsten am 25.12.2026 entschieden.

| Nr. | Frage | Entschieden |
|---|---|---|
| U1 | Ortsname aus Koordinaten | Ein Dienst von Anfang an. p0 schlägt einen vor, Thorsten wählt. Tippen geht immer. |
| U2 | Entfernung nach Hause | Ja, mit einem Heimatort als Umgebungsvariable. |

## Was Thorsten noch liefert

- die Wahl des Dienstes für den Ortsnamen, nach deinem Vorschlag
- den Heimatort für die `.env.local`
- `docs/texte-urlaub.md`: Sprüche für den Urlaub, Standard-Anschreiben, Titel und Text der Linkvorschau, je Sprache
- Prüfung am iPhone

## Dein erster Schritt

Lies dieses Briefing, die Grundlage und `docs/backlog.md` Punkt 9. Schreib einen Plan mit deinen offenen Fragen und warte auf die Freigabe.
