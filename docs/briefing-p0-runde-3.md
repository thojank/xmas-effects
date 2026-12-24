# Briefing für p0, Runde 3: Korrekturen nach der Abnahme von Stufe 1

Stand: 24.12.2026 · Auftraggeber: Thorsten Jankowski · Repo: `thojank/xmas-effects`, Branch `main` bei `4f1dbcb`
Grundlagen: `docs/briefing-p0.md`, `docs/briefing-p0-runde-2.md`, `docs/typo-befund.md`. **Wo sich etwas widerspricht, gilt dieses Dokument.**

## 1. Ausgangslage

Stufe 1 aus Runde 2 ist gebaut, zusammengeführt und live. Die Karte ist jetzt eine Folge typografischer Plakate, das Konzept trägt. Diese Runde behebt, was bei der Abnahme aufgefallen ist: sechs Punkte aus Claudes Prüfung am gerenderten Bild und sechs Punkte von Thorsten nach dem Test auf dem iPhone 14.

Die 16 neuen Effekte (Stufen 2 und 3 aus Runde 2) kommen **nach** dieser Runde.

Angenommen wie gebaut, bitte nicht ändern:

- ß wird in Versalien zu ẞ.
- Jeder Effekt hat einen Ruhepunkt mit lesbarem Namen.
- Umlaute in engen Versalien mit eingezogenen Punkten.
- Unbounded erreicht bei langen Namen nur das 5,1- bis 5,5-Fache des Kleintexts.
- Kein Knopf zum Anhalten der Bewegung.
- Geneigte Buchstaben im Textbaum.

## 2. Aufträge

Reihenfolge ist Priorität. Jeder Auftrag nennt den Ist-Stand, das Soll und woran die Abnahme es erkennt.

### A. Was der Empfänger zuerst sieht

**K1 · Linkvorschau im Messenger**

- **Ist:** `app/[code]/opengraph-image.tsx` zeigt für alle dasselbe Bild: dunkler Grund, goldenes kursives „Für“, vier bunte Punkte, Name in normaler Grotesk. Thorsten: „sieht langweilig aus“.
- **Soll:** Das Bild ist das erste Plakat der Karte.
  - Grund- und Schriftfarbe der Karte dieser Person.
  - Schrift der Karte dieser Person.
  - Der Name als Plakat: an Leerzeichen und Bindestrich in Zeilen geteilt, jede Zeile auf die Breite eingepasst, Stärke und Breite wechseln wie im Auftakt. Anschnitt links und rechts ist erlaubt.
  - Kein „Für“ in Gold, keine Punkte, kein weiterer Schmuck.
  - Eine kleine Zeile am festen Platz: „Frohe Weihnachten · Die Jankowskis“.
  - Titel und Beschreibung des Links bleiben schlicht: „Für {Name}“ und „Frohe Weihnachten von den Jankowskis“.
  - Dasselbe für die allgemeine Karte unter `/`.
- **Hinweise:** `next/og` liest nach Claudes Stand keine variablen WOFF2-Schriften, bitte prüfen. Die Umrissdaten liegen vor und lassen sich als SVG-Pfade zeichnen. Das Bild klein halten, möglichst unter 300 KB. WhatsApp merkt sich Vorschauen: Schon geteilte Links können das alte Bild behalten.
- **Abnahme:** Vorschaubilder für „Mara“, „Familie Müller“ und „Annemarie Schönefeld“ in drei Farbpaaren und drei Schriften. Sie unterscheiden sich in Farbe und Schrift und bestehen als Plakat.

### B. Die Karte

**K2 · Anschreiben in der Schrift der Karte, Größe folgt dem Platz**

- **Ist:** Der Grußtext steht in Instrument Serif mit rund 25 px oben, der Absender unten, dazwischen bleibt bei kurzen Texten mehr als die halbe Seite leer.
- **Soll:**
  - Nur der Grußtext steht in der Schrift der Karte. Alles unten bleibt in Instrument Serif: „Die Jankowskis“, die vier Namen, Kleintext und Knöpfe.
  - Der Grußtext passt sich dem Platz an. Er füllt die Fläche zwischen oberem Rand und Absender so weit wie möglich: kurze Texte groß, lange Texte klein. Rahmen: nicht unter 19 px, nicht über etwa 44 px.
  - Der Zeilenabstand folgt der Größe: etwa 1,15 bei großer Schrift, bis 1,45 bei kleiner.
  - Linksbündig, mit Silbentrennung, als echter Text im DOM. Dafür lädt die Karte die Webschrift der gewählten Familie und nur diese.
  - Sehr lange Texte bleiben vollständig lesbar wie bisher.
  - Der Musterbogen bekommt eine Kachel „Anschreiben“ mit drei Textlängen zur Wahl.
- **Abnahme:** Kachel „Anschreiben“ in allen acht Schriften mit kurzem, mittlerem und langem Text. Bei kurzem Text bleibt weniger als ein Viertel der Seite leer.

**K3 · Schluss: Der Name dominiert, nicht der Artikel**

- **Ist:** Jede Zeile wird einzeln eingepasst, das kurze „Die“ wird riesig, „Jankowskis“ steht klein daneben.
- **Soll:** „Jankowskis“ füllt das Format. „Die“ steht klein dabei. Die Zeile mit dem Namen ist nie kleiner als der Artikel.
- **Abnahme:** Schluss in allen acht Schriften, „Jankowskis“ ist jeweils das größte Element.

**K4 · Kreis: kein harter Schnitt an der Fußkante**

- **Ist:** Auf Thorstens iPhone 14 ist der äußere Ring unten abgeschnitten, „das sieht komisch aus“. Ursache ist die Regel in `components/effekte/vertrag.ts:24–26`: Unter dem Plakatfeld schneidet `szenen.ts` gerade ab.
- **Soll:** Diese Regel gilt künftig für alle Effekte:
  - Anschnitt gibt es nur an echten Bildschirmkanten: oben, links, rechts.
  - An der Kante zum Fuß wird nichts hart abgeschnitten. Was unten sichtbar ist, ist vollständig.
  - Für den Kreis heißt das: Der unterste sichtbare Ring liegt ganz über dem Fuß. Mitte und Radien werden so gewählt, dass das auf jeder Höhe gilt.
- **Abnahme:** Alle sechs Effekte auf 390 × 664, 390 × 750 und 390 × 844 Pixel (iPhone 14 in Safari mit Leisten, im Browser von WhatsApp, ohne Leisten) und auf 360 × 640. Kein Buchstabe ist an der Fußkante durchgeschnitten.

**K5 · Zusammenfinden lesbar machen**

- **Ist:** „WEIHNACHTEN“ wird auf 390 px Breite gestaucht. In Fraunces und Playfair bleibt ein Strichmuster.
- **Soll:** „FROHE“ und „WEIHNACHTEN“ stehen quer wie im Auftakt und nutzen die lange Seite. In Fraunces und Playfair sind die kleinen Buchstaben kräftiger.
- **Abnahme:** Das Wort ist in allen acht Schriften auf 390 px Breite auf einen Blick lesbar.

**K6 · Schwerkraft nutzt das Format**

- **Ist:** Der Kreis sitzt unten, das obere Drittel ist leer. Es ist der kleinste Effekt.
- **Soll:** Der Kreis entfällt. Das Plakatfeld ist das Gefäß: Der Name steht groß im oberen Teil, die Buchstaben fallen an den unteren Rand des Felds. Schütteln und Rühren wirbeln sie durch das ganze Feld.
- **Abnahme:** Der Name ist so groß wie in Echo oder Textbaum. Das Stocken beim Betreten der Szene liegt auf einem gebremsten Gerät unter 100 ms.

**K7 · Schmale Schriften füllen das Format**

- **Ist:** In Big Shoulders bleiben bei Auftakt und Schluss mit kurzen Namen die oberen 45 Prozent leer.
- **Soll:** Bei Schriften ohne Breitenachse laufen die Zeilen über die ganze verfügbare Fläche, notfalls mit ungleich breiten Spalten oder waagerecht statt quer.
- **Abnahme:** Auftakt und Schluss mit „Mara“ und „Ägidius Ölçük“ in Big Shoulders und Unbounded: höchstens ein Fünftel des Plakatfelds bleibt leer.

**K8 · Kleinigkeiten**

- Die Hinweiszeile unter dem Spruch („Schütteln oder mit dem Finger rühren“) steht mit 60 Prozent Deckkraft, damit sie nicht wie eine dritte Spruchzeile wirkt.
- Im Textbaum ist keine Zeile dünner als Stärke 300, wenn sie niedriger als 30 px ist. In Fraunces brechen die feinen Zeilen sonst weg.
- Der Kleintext im Fuß bleibt auf allen Seiten in Instrument Serif. Das hat Thorsten entschieden, daran wird nichts geändert.

**K9 · „Danke“ bekommt einen Sinn**

- **Ist:** Der Knopf speichert einen Zeitpunkt und zeigt „Danke zurück! Wir freuen uns.“ Thorsten: „hat keine sinnvolle Funktion“.
- **Soll (Vorschlag von Claude, siehe E1):** Aus „Danke“ wird ein Rückkanal.
  1. Ein Tipp auf „Danke“ zählt wie bisher.
  2. Danach erscheint eine leise Zeile: „Magst du uns etwas zurückschreiben?“ mit einem Textfeld für höchstens 280 Zeichen und „Senden“.
  3. Nach dem Senden bestätigt die Karte in ihrer Schrift: „Angekommen. Danke, {Name}!“
  4. Die Versandseite zeigt die Antwort beim Empfänger und kennt den Status „geantwortet“. Neue Antworten stehen oben.
- **Schutz:** Schreiben nur mit gültigem Kürzel. Reiner Text, Länge begrenzt, bei der Ausgabe maskiert. Eine Antwort je Karte, überschreibbar. Höchstens fünf Schreibvorgänge je Karte und Stunde. In der Vorschau wird nichts gesendet.
- **Abnahme:** Antwort von der Karte landet in der Übersicht. Fehlt das neue Feld in Baserow, bleibt „Danke“ wie heute und das Textfeld erscheint nicht.

### C. Die Versandseite

**K10 · Spruch direkt je Szene wählen**

- **Ist:** Eine gemeinsame Liste mit Häkchen (`spruchwahl`). Der erste gewählte Spruch geht an die erste Szene, der zweite an die zweite. Daneben gibt es eigene Sprüche je Effekt aus älteren Karten. Thorsten findet das umständlich und indirekt.
- **Soll:**
  - Im Reiter jeder Szene steht ein Feld „Spruch für diese Szene“.
  - Zur Wahl stehen alle 25 Sprüche, „Eigener Spruch“ mit Freitext bis 90 Zeichen und „Kein Spruch“.
  - Die Vorschau folgt sofort.
  - Vorbelegt ist der Standardspruch des Effekts.
  - Ein Spruch, der schon bei einer anderen Szene steht, ist in der Liste markiert, bleibt aber wählbar.
  - Die gemeinsame Liste entfällt.
  - „KI ändern lassen“ und der Zufallsvorschlag schreiben je Szene.
- **Daten:** Alles bleibt im JSON von `Karte`. Karten mit `spruchwahl` werden beim Lesen umgerechnet und zeigen dieselben Sprüche wie vorher.
- **Abnahme:** Für eine Karte mit sechs Szenen sechs verschiedene Sprüche setzen, einen davon selbst geschrieben, einen leer. Speichern, neu laden, alles steht richtig.

**K11 · Alle Stile aktiv, abwählen möglich**

- **Ist:** Neue Karten starten mit drei Effekten (`STANDARD.szenen` in `lib/karte.ts:103`).
- **Soll:**
  - Neue Karten starten mit allen sechs Effekten.
  - Jeder Effekt lässt sich abwählen, mindestens einer bleibt.
  - Reihenfolge (Vorschlag von Claude): Textbaum, Kreis, Echo, Kugel, Schwerkraft, Zusammenfinden. So endet die Karte bei „Frohe Weihnachten“ direkt vor dem Schluss.
  - Gespeicherte Karten behalten ihre Auswahl.
- **Folge:** Karten, die nie gespeichert wurden, zeigen danach sechs statt drei Szenen. Das gilt auch für schon verschickte.
- **Später:** Die Regel gilt für die sechs heutigen Effekte. Ob sie auch für 22 gilt, entscheidet Thorsten vor Stufe 2.

## 3. Daten

- **Neu in Baserow:** Feld `Antwort`, Typ „Langer Text“. Thorsten legt es an, der Zugang kann keine Felder erzeugen. `npm run baserow:check` kennt das Feld danach.
- **Im JSON von `Karte`:** Sprüche je Szene (K10), neue Vorgabe für Szenen (K11). Alte Karten bleiben lesbar.
- **Sonst nichts:** keine neuen Umgebungsvariablen, keine neuen Dienste.

## 4. Entscheidungen bei Thorsten

Bitte im Plan vorlegen und vor dem Bau klären.

| Nr. | Frage | Vorschlag |
|---|---|---|
| E1 | Was wird aus „Danke“? | Rückkanal wie in K9. Alternative: Knopf streichen. |
| E2 | In welcher Schrift steht der Kleintext im Fuß? | **Entschieden am 24.12.: Instrument Serif bleibt.** Keine Rückfrage nötig. |
| E3 | Reihenfolge der sechs Effekte | wie in K11 |

## 5. Vorgehen

- Von aktuellem `main` starten, eigener Branch, ein Pull Request.
- Erst einen Plan mit Tickets vorlegen und auf Freigabe warten.
- **Nichts nach `main` zusammenführen.** Das macht Thorsten nach der Abnahme. Die Karte ist live, und heute werden Karten verschickt.
- Für alles, was Schrift betrifft, den Skill `/typografie` nutzen.
- Zum Pull Request: Bildschirmfotos des Musterbogens, die Vorschaubilder aus K1 und die Höhenprüfung aus K4.
- `.env.local` liegt in `.purple-code/workspaces/xmas-effects/repos/xmas-effects/` und zeigt auf die echte Tabelle. Damit nur ansehen: keine Testpersonen anlegen, keine Empfängerdaten in Berichte übernehmen. Tests und QA laufen mit den Beispieldaten.

## 6. Abnahme

Die Runde ist fertig, wenn Folgendes gilt:

1. `npm run build` und `npx tsc --noEmit` laufen ohne Fehler.
2. Die Linkvorschau zeigt Farben und Schrift der jeweiligen Karte (K1).
3. Das Anschreiben steht in der Schrift der Karte und füllt den Platz (K2).
4. Im Schluss ist „Jankowskis“ das größte Element (K3).
5. Auf den vier Größen aus K4 ist in keinem Effekt etwas an der Fußkante durchgeschnitten.
6. Zusammenfinden ist in allen acht Schriften lesbar, Schwerkraft so groß wie die anderen Effekte, schmale Schriften füllen das Format (K5 bis K7).
7. Sprüche lassen sich je Szene wählen oder selbst schreiben, alte Karten zeigen dieselben Sprüche wie vorher (K10).
8. Neue Karten starten mit allen sechs Effekten, Abwählen funktioniert (K11).
9. „Danke“ ist nach E1 umgesetzt.
10. Alles Bisherige funktioniert weiter: Kurzlink, alte Links, Zählen, Wischen, KI, Speichern, freie Farben, Schriftwahl, Schneeschalter, Musterbogen.
11. Nicht geprüft bleibt, was p0 nicht prüfen kann: echtes iPhone, Safari, WhatsApp. Das steht im Bericht und geht an Thorsten.
