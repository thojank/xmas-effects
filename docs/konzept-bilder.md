# Konzept: Eigene Bilder in der Typo-Animation

Stand: 25.12.2026. Für das Release nach Version 2.0. Noch kein Auftrag an p0.

Das ist ein Konzept, kein Briefing. Es hält fest, was durchdacht ist und was noch entschieden werden muss. Das Briefing entsteht, wenn Stufe 3 von Version 2.0 gezeigt hat, welcher Weg für Unschärfe auf dem iPhone trägt.

## Idee

Thorsten lädt beim Gestalten einer Karte ein Bild hoch. Die Animation baut es ein: in die Buchstaben, als Grund oder als Übergang. Es gibt ein Bild für alle Karten und eigene Bilder je Empfänger.

## Grundsätze

1. **Das Bild ist nie bunt.** Es erscheint in den Farben der Karte. So bleibt die Karte typografisch, und auch ein mittelmäßiges Handyfoto sieht gut aus.
2. **Der Name bleibt lesbar.** Im Ruhepunkt steht er ganz, aufrecht und scharf. Das Bild ordnet sich unter.
3. **Jede Szene funktioniert ohne Bild.** Lädt das Bild nicht, zeigt die Karte die Fassung ohne.
4. **Verschickte Karten ändern sich nie von selbst.**
5. **Die Linkvorschau bleibt ohne Foto.**

## Ablauf für Thorsten

1. In der Gestaltung einer Karte: Bild aus dem Vorrat wählen oder ein neues hochladen.
2. Auf die Stelle tippen, die immer zu sehen sein soll, etwa ein Gesicht. Die Karte schneidet je Format selbst zu.
3. Behandlung und Art wählen (siehe unten). Die Vorschau zeigt das Ergebnis sofort in den Kartenfarben, noch vor dem Speichern.
4. Speichern. Erst dann wird hochgeladen.

## Der Vorrat

- Alle hochgeladenen Bilder liegen in einem Vorrat, mit kleiner Vorschau und einem Namen.
- Ein Bild im Vorrat kann als **Standardbild** markiert sein.
- Jede Karte hat eine von drei Einstellungen: kein Bild, Standardbild, eigenes Bild.
- Neue Karten starten ohne Bild, solange Thorsten nichts anderes festlegt (Entscheidung B2).

### Die Falle beim Standardbild

Wird das Standardbild ausgetauscht, dürfen sich verschickte Karten nicht mitändern. Deshalb merkt sich jede Karte beim Speichern das konkrete Bild, nicht „das Standardbild“. Ein neues Standardbild gilt nur für Karten, die danach gespeichert werden. Die Übersicht zeigt, welche Karten noch das alte tragen.

## Wie das Bild zur Schrift wird

### Behandlung

| Behandlung | Wirkung | Stärke |
|---|---|---|
| Duoton | weich, Helligkeit wird auf Grund- und Schriftfarbe gelegt | nah am Foto |
| Raster | Punkte wie im Zeitungsdruck, in der Schriftfarbe | verzeiht schlechte Fotos am besten |
| Schwelle | nur zwei Flächen, wie eine Schablone | am nächsten an Schrift |

Die Behandlung entsteht beim Zeichnen, nicht beim Hochladen. Ändert Thorsten die Farben der Karte, folgt das Bild.

### Art

| Art | Beschreibung |
|---|---|
| Fenster | Der Name ist das Fenster, das Bild liegt dahinter und bewegt sich langsam. |
| Grund | Das Bild liegt unscharf und im Tonumfang gedämpft hinter der Schrift. |
| Übergang | Das Bild zerfließt und zieht sich zum Namen zusammen, wie im Experiment „Schmelzen“. |

### Lesbarkeit

- Fenster: Das Bild im Buchstaben reicht nie bis zur Grundfarbe. Der Tonumfang bleibt so, dass die Form des Buchstabens gegen den Grund steht.
- Grund: Der Tonumfang wird zum Grund hin gestaucht, bis die Schrift den Mindestkontrast aus `lib/farben.ts` hält.
- Beides prüft die Karte beim Speichern und sagt, wenn ein Bild zu unruhig ist.

### Wo in der Karte

- Ein neuer Baustein „Bild“, nur wählbar, wenn die Karte ein Bild hat.
- Dazu wahlweise das Bild als Grund für Auftakt und Schluss.
- Die sechs bestehenden Effekte bleiben ohne Bild.

## Speicher

### Empfehlung: Vercel Blob, privat

- Private Stores gibt es laut Vercel seit Ende Juni 2026 in allen Tarifen.
- Ein privates Bild wird nicht über eine öffentliche Adresse geholt, sondern über eine Funktion der Anwendung.
- Die Karte holt ihr Bild über eine eigene Route mit dem Kurzcode, etwa `/[code]/bild`. Die Speicheradresse sieht niemand.
- Dieselbe Herkunft wie die Karte löst nebenbei ein Problem: WebGL darf ein Bild nur nutzen, wenn es von derselben Herkunft kommt oder ausdrücklich freigegeben ist.
- Im Hobby-Tarif ist Blob innerhalb der Grenzen kostenlos. Darüber wird der Zugriff gesperrt. 50 Karten mit je 300 KB sind 15 MB und weit davon entfernt. Trotzdem gilt Grundsatz 3.

### Alternative: Baserow

Alles an einem Ort, die Bilder wären in der Tabelle sichtbar. Offen ist, ob das Token der Karte Dateien hochladen darf. Die Angaben dazu widersprechen sich. Vor einer Entscheidung für Baserow muss p0 das an der aktuellen Doku prüfen.

### Wo die Zuordnung steht

- Welche Karte welches Bild nutzt, steht in den Einstellungen der Karte, mit Fokuspunkt, Behandlung und Art.
- Der Vorrat selbst braucht einen eigenen Ort: eine zweite Tabelle in Baserow oder eine Liste im Blob-Store.

## Verarbeitung beim Hochladen

1. Im Browser: Bild lesen, drehen wie aufgenommen, auf höchstens 1600 px an der langen Seite verkleinern. Das dient der schnellen Vorschau.
2. Auf dem Server: prüfen, dass es ein Bild ist, und neu speichern. Dieser Schritt ist der verlässliche. Dabei fallen alle Zusatzdaten weg, auch der Aufnahmeort.
3. Zielgröße: höchstens 300 KB je Bild.
4. Das Original wird nirgends aufbewahrt.
5. Formate: JPEG, PNG, WebP. HEIC vom iPhone nur, wenn der Browser es lesen kann, sonst eine klare Meldung.
6. Hochladen darf nur, wer auf der Versandseite angemeldet ist.

## Privatsphäre

- **Sichtbarkeit:** Jeder mit dem Link der Karte kann das Bild sehen. Das steht als Hinweis am Upload.
- **Linkvorschau ohne Foto:** WhatsApp erzeugt die Vorschau auf dem Gerät des Absenders und schickt sie als Anhang mit. Ein Foto dort läge als Kopie in jedem Chat und ließe sich nicht zurückholen. Auch die Miniatur in der Übersicht bleibt typografisch, sie zeigt nur ein Zeichen „mit Bild“.
- **Löschen:** Wird ein Bild aus dem Vorrat gelöscht, verschwindet die Datei wirklich. Karten, die es nutzen, zeigen danach die Fassung ohne Bild. Vor dem Löschen nennt die Seite diese Karten.
- **Aufräumen:** ein Knopf „alle Bilder löschen“ für nach der Saison.
- **KI:** Kein Bild geht an das Modell.
- **Instagram:** Aus dem Link zur Person wird nichts geholt. Nur eigene Uploads.
- **Einverständnis:** Ob Abgebildete einverstanden sind, klärt Thorsten. Bei Geschäftskontakten genauer hinsehen als bei Freunden.

## Leistung und Ausfall

- Das Bild lädt erst nach dem Auftakt, nie davor.
- Dekodieren neben dem Hauptablauf, damit die Animation nicht stockt.
- Größte Textur 2048 px.
- Lange Speicherfrist im Browser, die Adresse trägt einen Schlüssel des Bildes.
- Kein WebGL, kein Bild oder Fehler beim Laden: Die Szene läuft ohne Bild weiter, ohne Meldung an den Empfänger.
- Reduzierte Bewegung: Das Bild steht still.

## Abgrenzung

Nicht Teil dieses Konzepts:

- Bilder von Unsplash. Der Weg wäre danach derselbe, mit den Auflagen von Unsplash zusätzlich.
- Bilder, die Empfänger zurückschicken.
- Video.
- Mehr als ein Bild je Karte.

## Voraussetzungen aus Version 2.0

- Stufe 3 hat einen Weg für Unschärfe gefunden, der auf dem iPhone trägt. Für Bilder in bewegter Schrift ist das voraussichtlich WebGL.
- Das Experiment „Schmelzen“ steht, für die Art „Übergang“.
- Die Versandübersicht aus Stufe 1 steht, für die Anzeige „mit Bild“.

## Vorschlag für die Stufen

1. **Probe im Labor:** ein Experiment „Fenster“ mit einem festen Testbild im Repo, alle drei Behandlungen umschaltbar. Kein Upload, kein Speicher. Hier fällt die Entscheidung, ob es sich lohnt.
2. **Verarbeitung, Speicher, Auslieferung:** Hochladen, Vorrat, Route je Karte, Löschen.
3. **Gestaltung:** Bildwahl, Fokuspunkt, Behandlung, Art, Vorschau.
4. **Karte:** Baustein „Bild“, Grund für Auftakt und Schluss, Ausfallwege.

## Entscheidungen für Thorsten

| Nr. | Frage | Empfehlung |
|---|---|---|
| B1 | Speicher: Vercel Blob privat oder Baserow? | Entschieden am 25.12.2026: Vercel Blob privat. Supabase erst mit dem späteren Umzug der Daten, siehe Backlog Punkt 8. |
| B2 | Starten neue Karten mit dem Standardbild oder ohne Bild? | Ohne. Das Bild ist eine bewusste Wahl je Karte. |
| B3 | Welche Behandlung ist die Vorgabe? | Raster. Verzeiht am meisten und ist am typografischsten. |
| B4 | Sollen Bilder nach einer Frist von selbst verschwinden? | Nein, aber der Knopf zum Aufräumen. |
| B5 | Testbilder für das Labor | Drei von Thorsten: ein Porträt, eine Gruppe, eine Landschaft. Keine privaten Fotos, falls das Repo öffentlich ist. |

## Risiken

| Risiko | Folge | Gegenmittel |
|---|---|---|
| WebGL läuft auf dem iPhone nicht flüssig | Bilder nur als stehender Grund möglich | Probe im Labor zuerst |
| Schlechte Fotos | Karte wirkt unruhig | Raster und Schwelle, Prüfung beim Speichern |
| Speichergrenze im Hobby-Tarif erreicht | Bilder laden nicht | Grundsatz 3, kleine Dateien |
| Foto gelangt über Vorschauen in Umlauf | nicht zurückholbar | Linkvorschau ohne Foto |
| Umfang wächst | Release verzögert sich | ein Bild je Karte, ein neuer Baustein, mehr nicht |
