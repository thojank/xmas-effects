# Sammelauftrag für p0: Anlässe, Urlaub, Geburtstag, Bildprobe

Stand: 26.12.2026. Ausgangspunkt ist `main` bei `5b891e6` (Version 2.0 mit Labor und Prüfseite ist zusammengeführt).

Dieser Auftrag läuft ohne Thorsten, wie der Nachtjob vom 26.12.2026. Er ersetzt für diesen Lauf alle Stellen in den Briefings, an denen du einen Plan schreibst und auf eine Freigabe wartest. Was gebaut wird und woran es gemessen wird, steht weiter in den Briefings. Wo dieser Auftrag einem Briefing widerspricht, gilt dieser Auftrag.

## Was am Ende da sein soll

Acht Blöcke, in dieser Reihenfolge, jeder mit eigenem Branch und eigenem Pull Request:

| Block | Inhalt | Quelle |
|---|---|---|
| 0 | N1 begrenzen | dieser Auftrag |
| 1 | Grundlage Teil 1: Anlass | `docs/briefing-p0-anlaesse-grundlage.md` |
| 2 | Grundlage Teil 2: Stoff und Zahlen | ebenda |
| 3 | Grundlage Teil 3: Freitext und Absender | ebenda |
| 4 | Urlaubsgruß ohne Fotos | `docs/briefing-p0-urlaub.md` |
| 5 | Geburtstag Teil 1: Tag und Zahlen | `docs/briefing-p0-geburtstag.md` |
| 6 | Geburtstag Teil 2: Bezüge zum Tag | ebenda |
| 7 | Bildprobe „Fenster“ im Labor | dieser Auftrag und `docs/konzept-bilder.md` |

Lieber fünf Blöcke ganz als acht halb. Reicht die Zeit nicht, schließ den laufenden Block sauber ab und hör auf.

Der Geburtstag steht vor der Bildprobe, weil er nur an der Grundlage hängt. Die Bildprobe hängt an nichts und berührt keine Karte, deshalb steht sie am Ende.

## Regeln für diesen Lauf

### Nichts geht nach `main`

- Du führst keinen Pull Request zusammen, auch nicht mit `gh pr merge` und nicht über die Oberfläche von GitHub.
- Du schiebst nichts direkt nach `main`.
- Jeder Block bleibt ein offener Pull Request, bis Thorsten ihn freigibt.

### Nur Beispieldaten

- Die `.env.local` zeigt auf die echte Tabelle mit 50 verschickten Karten. In diesem Lauf arbeitest du nicht mit ihr.
- Starte jeden Server so, dass `BASEROW_TOKEN` leer ist. Prüfe es an der Versandseite: Dort muss stehen „Baserow ist nicht eingerichtet. Du siehst Beispieldaten“.
- Brauchst du mehr Beispiele, ergänze `daten/beispiel.ts` mit erfundenen Namen. Die vorhandenen Beispielkarten bleiben, wie sie sind: Sie sind der Maßstab für „sieht aus wie vorher“.
- Öffne keine Vorschau auf Vercel.
- Die `.env.local` nutzt du nur für Läufe mit der KI, mit erfundenen Empfängern. Orte dürfen echt sein, etwa Nerja oder Clausthal-Zellerfeld.
- In Baserow gibt es die Felder `Sprache`, `Geburtstag` und `Vorgaenger` schon, alle einzeiliger Text und leer.

### Entscheiden statt fragen

Wo ein Briefing sagt „sag im Plan“, „schlag im Plan vor“, „Thorsten wählt“ oder „nach Thorstens Freigabe“, entscheidest du selbst und baust weiter. Dafür gilt:

- Nimm die Lösung, die an verschickten Karten nichts ändert und sich am leichtesten zurücknehmen lässt.
- Schreib jede solche Entscheidung in die Beschreibung des Pull Requests, unter „Ohne Rückfrage entschieden“: die Frage, deine Wahl, ein Satz Begründung, was die andere Wahl gekostet hätte.
- Die Entscheidungen in den Tabellen am Ende der Briefings stehen fest. Du änderst sie nicht.

Du lässt einen Schritt aus und meldest ihn, wenn er etwas davon verlangt:

- Schreiben in die echte Tabelle
- ein neues Geheimnis, etwa einen Schlüssel für einen Dienst
- Löschen von Dateien außerhalb des Repos
- eine neue Bibliothek, die weder ein Briefing noch dieser Auftrag nennt

### Texte

- Alle Texte an den Empfänger stehen in `docs/texte-v2.md`, `docs/texte-ich-form.md`, `docs/texte-urlaub.md` und `docs/texte-geburtstag.md`. Du übernimmst sie wortgetreu, auch die Zeilen mit dem Urteil „prüfen“.
- Fehlt ein Text, steht dort ein sichtbarer Platzhalter mit dem Schlüssel, kein erfundener Satz. Du listest die fehlenden Schlüssel im Pull Request auf.
- Die Versandseite bleibt deutsch. Ihre Beschriftungen schreibst du selbst, im Ton der vorhandenen.

### Branches und Pull Requests

- Die Blöcke bauen aufeinander auf. Block 0 zweigt von `main` ab, jeder weitere vom Branch davor.
- Alle Pull Requests zeigen auf `main`. In der Beschreibung steht oben: „Baut auf #n auf, erst danach zusammenführen.“
- Kleine Commits je Punkt (A1, S3, F2, O3, T4 …).
- Besteht ein Block seine Abnahme nicht, wird sein Pull Request ein Entwurf, mit der Liste dessen, was fehlt. Der nächste Block zweigt dann vom letzten Stand ab, der `tsc` und `next build` besteht. Hängt der nächste Block am gescheiterten, überspringst du ihn: Ohne die Grundlage gibt es weder Urlaub noch Geburtstag.

### Belege

- Was du als erledigt meldest, hast du gerendert und angesehen. Bilder kommen nach `docs/bilder/<block>/`, als JPEG, nur mit erfundenen Namen.
- Je Block der Bildvergleich der Beispielkarten vorher und nachher, samt Linkvorschau. Abweichen darf nur Block 0, und nur im Anschreiben.
- Was nur am iPhone prüfbar ist, heißt „nicht geprüft“.
- `tsc` und `next build` laufen am Ende jedes Blocks sauber.

### Die zwei Regeln aus dem Labor

- Kein frisch gebautes Objekt oder Array als Abhängigkeit eines Effekts, der ein Plakat baut.
- Keine Schleife für ein festes Bild. Seiten mit mehreren Effekten zeigen Standbilder.

---

## Block 0: N1 begrenzen

Seit der Vorarbeit sind 14 von 50 verschickten Karten im Anschreiben kleiner geworden, vier davon um 10 % oder mehr, eine um 26 %.

- Die Regel „kein Wort allein“ darf die Schrift des Anschreibens um höchstens 10 % verkleinern, gemessen an der Größe ohne die Regel.
- Reicht das nicht, bleibt der alte Umbruch.
- **Beleg:** die Grenzfälle aus `docs/bilder/v2-vorarbeit/n1-390-grenzfaelle.jpg` vorher und nachher, dazu die Beispielkarten.

## Blöcke 1 bis 3: Grundlage für Anlässe

Wie im Briefing, je Teil ein Pull Request. Für diesen Lauf:

- **„Zahlen“ und „Freitext“ kommen in die Gestaltung.** Das Briefing hält sie bis zu Thorstens Freigabe im Musterbogen. Urlaub und Geburtstag brauchen sie aber auf der Karte. Sie sind deshalb wählbar, stehen in keiner Vorgabe für neue Karten und erscheinen auf keiner verschickten Karte.
- **Textbaum bei anderen Anlässen:** Der Baustein `baum` zeichnet einen Tannenbaum. Bei Urlaub und Geburtstag ist er wählbar, in neuen Karten aber aus.
- **F1, Reihenfolge der Seiten:** Du findest heraus, was die Gestaltung kann. Lässt sich die Reihenfolge nicht ändern, stehen freie Seiten vor dem Schluss.
- **F3, Ich-Form:** Die Texte stehen in `docs/texte-ich-form.md`.
- Die neue Adresse „holahallohey“ richtet Thorsten ein. Sie gehört nicht zu diesem Lauf.

## Block 4: Urlaubsgruß ohne Fotos

Wie im Briefing. Für diesen Lauf:

- **Dienst für den Ortsnamen (U1):** Du wählst einen Dienst, der ohne Schlüssel auskommt und dessen Bedingungen diese Nutzung erlauben: wenige Anfragen am Tag, von einem Server, mit Zwischenspeicher. Halte dich an seine Regeln zu Kennung, Häufigkeit und Nennung der Quelle. Im Pull Request stehen Lizenz, Grenzen, Pflicht zur Nennung und was der Dienst mit den Anfragen tut. Der Dienst sitzt hinter einer Schnittstelle, damit Thorsten ihn tauschen kann. Gibt es keinen passenden ohne Schlüssel, baust du nur die Schnittstelle, und der Ortsname wird getippt.
- **Fotodaten lesen (O3):** Du schreibst es selbst oder nimmst eine kleine Bibliothek, die nur im Formular der Gestaltung lädt und nie auf der Karte. Größe und Lizenz stehen im Pull Request.
- **Testfotos:** Keine privaten Fotos, das Repo ist öffentlich. Für die Abnahme erzeugst du zwei Testbilder selbst: eines mit Ortsdaten, eines ohne.
- **Heimatort (U2):** Die Namen der Umgebungsvariablen legst du fest und trägst sie mit erfundenen Werten in `.env.example` ein. Die echten Werte setzt Thorsten später.
- **Texte:** `docs/texte-urlaub.md`, mit den Vorgaben je Baustein und den Zeilen der Seite „Zahlen“.

## Blöcke 5 und 6: Geburtstag

Wie im Briefing, je Teil ein Pull Request. Für diesen Lauf:

- Der Geburtstag steht im Feld `Geburtstag` der Zeile, in der Form `TT.MM.` oder `TT.MM.JJJJ`. Das Feld `Vorgaenger` trägt die Nummer der Zeile, aus der die Karte entstanden ist. Beide gibt es in Baserow schon.
- **T1, der 29.2.:** wie im Briefing vorgeschlagen, außer du findest einen Grund dagegen.
- **T7, Zugang zur Tagesseite:** Du wählst den Zugang und hältst dich an die Nutzungsregeln der Wikimedia-Schnittstellen, mit Kennung und Zwischenspeicher. Der Abruf läuft nur beim Gestalten, nie beim Öffnen einer Karte.
- **Texte:** `docs/texte-geburtstag.md`, mit Gruß, Sternzeichen und den Zeilen der Seite „Zahlen“.
- Kalender und Erinnerung gehören nicht dazu. Das übernimmt Claude.

## Block 7: Bildprobe „Fenster“ im Labor

Das ist Stufe 1 aus `docs/konzept-bilder.md`, und nur sie. Hochladen, Speicher, Vorrat und der Baustein „Bild“ in der Karte gehören **nicht** zu diesem Lauf. Dafür fehlen ein Blob-Store, den nur Thorsten anlegen kann, und der Test der Unschärfe am iPhone.

Die Probe soll zeigen, ob sich der Weg lohnt:

- Ein neues Experiment „Fenster“ im Typo-Labor, mit eigener Einzelseite wie die anderen sechs.
- Der Name oder ein Ortsname steht quer und formatfüllend, wie im Auftakt. Die Buchstaben sind das Fenster, dahinter liegt ein Foto und bewegt sich langsam.
- **Das Bild ist nie bunt.** Es erscheint in den Farben der Karte. Drei Behandlungen zum Umschalten: Duoton, Raster, Schwelle. Vorgabe ist Raster.
- **Die Form des Buchstabens bleibt lesbar:** Das Bild im Buchstaben reicht nie bis zur Grundfarbe.
- Regler: Schriftstärke, Tempo der Bewegung, Tonumfang, Rastergröße.
- Ruhepunkt, Schleife ohne Sprung, Fußkante und reduzierte Bewegung wie bei jedem Experiment. Die Behandlung entsteht beim Zeichnen, nicht vorab im Foto: Ändert man die Farben, folgt das Bild.
- Fang mit Canvas 2D an. WebGL nur, wenn Canvas 2D die 50 Bilder je Sekunde in voller Kartengröße nicht hält. Sag im Pull Request, was du gemessen hast.
- **Testbilder:** drei gemeinfreie Fotos (CC0 oder Public Domain), eine Landschaft, ein Bauwerk, ein Stillleben. Keine erkennbaren Menschen. Je höchstens 300 KB, lange Seite höchstens 1600 px. Quelle, Urheber und Lizenz stehen in einer Datei neben den Bildern.
- Aus dem Test vom 25.12.2026: Bei sehr fetter, sehr schmaler Schrift zerfällt das Wort in Bildstreifen. Eine mittlere Stärke und Breite trägt besser. Die Standbilder dazu hat Thorsten.

**Beleg:** je Behandlung ein Bild im Ruhepunkt und eines aus der Bewegung, mit einem kurzen und einem langen Wort in zwei Bahnen, bei 390 × 664 und 390 × 844. Dazu die Bildrate.

---

## Bericht

In jeder Beschreibung eines Pull Requests, in dieser Reihenfolge:

1. **Stand:** fertig, oder Entwurf mit der Liste dessen, was fehlt.
2. **Abnahme:** die Punkte aus dem Briefing, je Punkt bestanden, nicht bestanden oder nicht geprüft, mit dem Bild dazu.
3. **Ohne Rückfrage entschieden:** die Liste aus „Entscheiden statt fragen“.
4. **Für Thorsten:** was er selbst prüfen muss (iPhone, echte Daten, Vercel), was er einrichten muss (Umgebungsvariablen, Felder) und was er entscheiden muss.

Dazu ganz am Ende eine kurze Gesamtmeldung: welche Blöcke stehen, welche Pull Requests es gibt, in welcher Reihenfolge sie zusammengeführt werden.

## Dein erster Schritt

Hol den Stand von `main`. Lies diesen Auftrag, `AGENTS.md`, die drei Briefings, `docs/konzept-bilder.md` und die vier Textdateien. Dann fang mit Block 0 an.
