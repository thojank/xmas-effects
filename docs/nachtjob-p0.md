# Nachtjob für p0: Version 2.0 zu Ende bauen

Stand: 26.12.2026. Ausgangspunkt ist `main` bei `5d3c77a` (Stufe 1 ist zusammengeführt).

Dieser Auftrag läuft über Nacht, ohne Thorsten. Er ersetzt für diese Nacht alle Stellen in `docs/briefing-p0-v2.md`, an denen du einen Plan schreibst und auf eine Freigabe wartest. Der Inhalt des Briefings gilt unverändert: Was gebaut wird und woran es gemessen wird, steht dort.

## Was am Morgen da sein soll

Vier Blöcke, in dieser Reihenfolge, jeder mit eigenem Branch und eigenem Pull Request:

| Block | Inhalt | Quelle |
|---|---|---|
| 1 | Nachbesserung der Versandübersicht | dieser Auftrag, Abschnitt „Block 1“ |
| 2 | Vorarbeit N1 bis N3 | Briefing, „Vorarbeit“ |
| 3 | Stufe 2: Schriften (Teil B) und Sprachen (Teil A) | Briefing, „Stufe 2“ |
| 4 | Stufe 3: Typo-Labor | Briefing, „Stufe 3“ |

Lieber drei Blöcke ganz als vier halb. Reicht die Nacht nicht, schließ den laufenden Block sauber ab und hör auf.

## Regeln für diese Nacht

### Nichts geht nach `main`

- Du führst keinen Pull Request zusammen, auch nicht mit `gh pr merge` und nicht über die Oberfläche von GitHub.
- Du schiebst nichts direkt nach `main`.
- Jeder Block bleibt ein offener Pull Request, bis Thorsten ihn freigibt.

### Nur Beispieldaten

- Die `.env.local` zeigt auf die echte Tabelle mit 50 verschickten Karten. In dieser Nacht arbeitest du gar nicht mit ihr.
- Starte jeden Server so, dass `BASEROW_TOKEN` leer ist. Prüfe es an der Versandseite: Dort muss stehen „Baserow ist nicht eingerichtet. Du siehst Beispieldaten“. Steht der Satz nicht da, beende den Server und starte ihn richtig, bevor du irgendetwas anklickst.
- Brauchst du mehr Beispiele, ergänze `daten/beispiel.ts` mit erfundenen Namen. Die drei vorhandenen Beispielkarten bleiben, wie sie sind: Sie sind der Maßstab für „sieht aus wie vorher“.
- Öffne keine Vorschau auf Vercel. Dort hängt die echte Tabelle.
- Einzige Ausnahme für die `.env.local` ist `npm run ki:check` für die Abnahme von Teil A, ohne Empfängerdaten.

### Entscheiden statt fragen

Wo das Briefing sagt „sag im Plan“, „klär im Plan“ oder „danach entscheidet Thorsten“, entscheidest du selbst und baust weiter. Dafür gilt:

- Nimm die Lösung, die an verschickten Karten am wenigsten ändert und sich am leichtesten zurücknehmen lässt.
- Schreib jede solche Entscheidung in die Beschreibung des Pull Requests, unter „Ohne Rückfrage entschieden“: die Frage, deine Wahl, ein Satz Begründung, was die andere Wahl gekostet hätte.
- Die Entscheidungen E1 bis E10 im Briefing stehen fest. Du änderst sie nicht.

Du hältst an und lässt einen Schritt aus, wenn er etwas davon verlangt:

- Schreiben in die echte Tabelle
- ein neues Geheimnis oder eine neue Umgebungsvariable mit geheimem Wert
- Löschen von Dateien außerhalb des Repos
- eine neue Bibliothek, die das Briefing nicht nennt

Erlaubt sind die Pakete, die das Briefing nennt: die sechs Schriftpakete, die Kursive von Playfair und three.js im Labor.

### Branches und Pull Requests

- Die Blöcke bauen aufeinander auf. Block 1 zweigt von `main` ab, jeder weitere vom Branch davor.
- Alle Pull Requests zeigen auf `main`. In der Beschreibung steht oben: „Baut auf #n auf, erst danach zusammenführen.“
- Kleine Commits je Punkt (N1, N2, F1, T4 …), damit sich jeder Punkt einzeln ansehen lässt.
- Besteht ein Block seine Abnahme nicht, wird sein Pull Request ein Entwurf, mit der Liste dessen, was fehlt. Der nächste Block zweigt dann vom letzten Stand ab, der `tsc` und `next build` besteht.
- `package.json` bleibt bei der alten Version. Die `2.0.0` setzt Thorsten mit dem letzten Zusammenführen.

### Belege

- Was du als erledigt meldest, hast du gerendert und angesehen. Bilder kommen nach `docs/bilder/v2-vorarbeit/`, `docs/bilder/v2-stufe-2/` und `docs/bilder/v2-stufe-3/`, als JPEG, nur mit erfundenen Namen.
- Je Block der Bildvergleich der drei Beispielkarten vorher und nachher, samt Linkvorschau. In Block 2 sind N1 bis N3 die einzige erlaubte Abweichung, in den anderen Blöcken gibt es keine.
- Was nur am iPhone prüfbar ist, heißt „nicht geprüft“.
- `tsc` und `next build` laufen am Ende jedes Blocks sauber.

### Standards

Halte in den Standards fest, eng gefasst:

- AG Grid: nur die Community-Fassung, nur auf `/versand`, nur einzeln eingebundene Module, nie auf der Karte.
- three.js: nur unter `/versand/labor`, erst nachgeladen, wenn ein Experiment es braucht, nie auf der Karte und nie in der Versandübersicht.

---

## Block 1: Nachbesserung der Versandübersicht

Gemessen am gebauten Stand von `main`: Die Spalte Kurzlink beginnt bei 1028 px und endet bei 1316 px. Bei 1280 px Fensterbreite ist sie rechts abgeschnitten, bei 1024 und 720 px liegt sie ganz außerhalb. Kopieren ist die Hauptsache dieser Seite.

- **Soll:** Ab 720 px Fensterbreite sind Karte, Name, Status und Kurzlink ohne seitliches Rollen sichtbar und bedienbar, also Adresse, „Kopieren“ und der Schalter „Verschickt“ samt Beschriftung.
- Rollt man die übrigen Spalten seitlich, bleibt der Name stehen.
- Wie du das löst, ist deine Sache: Spalten festhalten, andere Reihenfolge, schmalere Standardbreiten. Lies in der Doku der installierten AG-Grid-Version nach, was Festhalten braucht und ob es zur Community-Fassung gehört.
- Gespeicherte Spaltenbreiten aus dem Browser dürfen die neue Anordnung nicht kaputt machen. Im Zweifel gilt ein neuer Speicherschlüssel.
- **Beleg:** Bilder bei 720, 1024, 1280 und 1440 px, dazu die Liste bei 390 px unverändert.

Nicht in diesem Block: der Fehler 500 bei kaputten Adressen wie `/%FF`. Er steht im Backlog.

## Block 2: Vorarbeit N1 bis N3

Wie im Briefing. Für diese Nacht:

- **N2, Schriften ohne Breitenachse:** Du wählst den Weg und zeigst das Ergebnis mit Anybody, Unbounded und Fraunces.
- **N3, zu wenig Platz über dem Plakat:** Du wählst den Weg und zeigst den engen Fall bei 390 × 664 als Bild.
- Diese drei Punkte ändern verschickte Karten sichtbar. Deshalb je Punkt ein Bildpaar vorher und nachher, groß genug, dass Thorsten es am Morgen beurteilen kann.

## Block 3: Stufe 2, Schriften und Sprachen

Ein Pull Request, zwei Teile, **Teil B zuerst**. `npm run umrisse` läuft am Ende einmal für beides.

**Teil B, Schriften:**

- Bricht das Skript für eine Schrift ab oder bleibt eine Datei über 150 KB, lass diese Schrift aus der Auswahl, melde es und bau mit den übrigen weiter. Kein Umweg.
- **F3, Kursive:** Finde heraus, wo Spruch und Grußzeile gezeichnet werden, und nimm den Weg, der daraus folgt.

**Teil A, Sprachen:**

- Die Texte stehen in `docs/texte-v2.md`. Du übernimmst sie wortgetreu, auch die Zeilen mit dem Urteil „prüfen“. Thorsten lässt sie später gegenlesen, das ändert dann nur Text.
- Das Feld `Sprache` gibt es in Baserow noch nicht. Du baust nach S1: Fehlt das Feld, bleibt alles deutsch und die Versandseite meldet es. Geprüft wird mit Beispieldaten, die eine Sprache tragen.
- Ein Spruch braucht « ». Die Zeichen kommen in den Vorrat, und du prüfst, ob die Schrift des Kleintexts sie hat.
- Stößt du auf einen Text, der zum Empfänger geht und in `docs/texte-v2.md` fehlt, bleibt er deutsch. Du listest die Schlüssel im Pull Request auf und übersetzt nichts selbst.

## Block 4: Stufe 3, Typo-Labor

Reihenfolge innerhalb des Blocks:

1. Das Labor selbst (T1) mit Reglern, festen Bildern und Bildrate.
2. Die Prüfseite für Unschärfe (T3) mit allen vier Wegen.
3. Die Experimente ohne Unschärfe: „Feld“ (T4), „Stapel“ (T5), „Takt“ (T9).
4. Die Experimente mit Unschärfe: „Walze“ (T6), „Schärfe“ (T7), „Schmelzen“ (T8).

Zu T3 gilt für diese Nacht:

- Thorsten kann den Weg erst nach der Prüfung am iPhone entscheiden. Du baust T6 bis T8 trotzdem.
- Nimm dafür einen Weg, der nicht an `ctx.filter` hängt, denn der ist in Safari auf dem iPhone abgeschaltet.
- Bau die Unschärfe hinter einer Schnittstelle, sodass sich der Weg später je Experiment tauschen lässt, ohne das Experiment neu zu schreiben.
- Nenne im Bericht je Experiment den gewählten Weg und die Bildrate am Rechner.

Kein Experiment wird in einer Karte wählbar. `BAUSTEINE`, `STANDARD` und die sechs Effekte bleiben unberührt (E7).

---

## Bericht am Morgen

In jeder Beschreibung eines Pull Requests, in dieser Reihenfolge:

1. **Stand:** fertig, oder Entwurf mit der Liste dessen, was fehlt.
2. **Abnahme:** die Punkte aus dem Briefing, je Punkt bestanden, nicht bestanden oder nicht geprüft, mit dem Bild dazu.
3. **Ohne Rückfrage entschieden:** die Liste aus „Entscheiden statt fragen“.
4. **Für Thorsten:** was er selbst prüfen muss (iPhone, echte Daten, Vercel) und was er entscheiden muss.

Dazu ganz am Ende eine kurze Gesamtmeldung: welche Blöcke stehen, welche Pull Requests es gibt, in welcher Reihenfolge sie zusammengeführt werden.
