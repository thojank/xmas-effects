# Briefing für p0, Runde 2: Gestaltung, Schrift, Farbe, Effekte

Stand: 24.12.2026 · Auftraggeber: Thorsten Jankowski · Repo: `thojank/xmas-effects` (Branch `main`)
Grundlage: `docs/briefing-p0.md`. **Wo sich beide widersprechen, gilt dieses Dokument.**

## 1. Warum es diese Runde gibt

Runde 1 hat Ablauf und Daten geliefert, und das funktioniert: Übersicht, „Karte gestalten“, Kurzlink, Wischen, „Danke“, Baserow und KI laufen mit echten Daten.

Die Karte selbst sieht aber noch aus wie vorher. Thorstens Urteil: zu brav, zu viel Beiwerk, kein klares Konzept. Genau dafür war das erste Briefing gedacht. Runde 2 dreht sich deshalb nur um das, was der Empfänger sieht.

Thorsten im Wortlaut: „Typografie-Stil mehr wie auf der Vorbildseite. State of the art Design, purer. Wenn Weihnachten, dann abstrakt. Farben selbst aussuchen. Klarer, kein optisches Beiwerk. Puristischer, der Absender (Die Jankowskis) größer, klareres Konzept.“

Vorbildseite ist oddmentslab.com. Sie ist Maßstab für Stil und Qualität. Übernommen wird von dort nichts: kein Code, keine Grafik, keine Schrift.

## 2. Das Konzept

**Die Karte ist eine Folge typografischer Plakate in Bewegung. Zwei Farben, eine Schrift, ein Gedanke pro Bild.**

Daraus folgt alles Weitere:

1. **Schrift ist das Bild.** Es gibt keine Illustration, kein Symbol, keinen Schmuck. Was man sieht, sind Buchstaben und ihre Bewegung.
2. **Zwei Farben je Karte:** Grund und Schrift. Eine dritte Farbe nur, wenn Thorsten sie bewusst wählt.
3. **Eine Schrift je Karte** für alle Effekte, dazu eine ruhige Textschrift für Lesetext.
4. **Bewegung ist der Schmuck.** Verformung, Rhythmus und nahtlose Schleifen ersetzen jedes Dekor.
5. **Weihnachten nur abstrakt:** über Worte, Farbe und Bewegung. Fallen steht für Schnee, Kreisen für den Kranz, Verdichten für Zusammenkommen. Kein Stern, kein Baum mit Stamm, keine Kugel mit Sockel.
6. **Ein festes Raster.** Kleine Texte und Bedienelemente stehen auf jeder Seite an derselben Stelle.

Jedes Bild der Karte muss für sich als Plakat bestehen. Wenn ein Standbild daraus nicht gut aussieht, ist der Effekt nicht fertig.

## 3. Aufbau der Karte

| Bild | Inhalt | Gestaltung |
|---|---|---|
| Auftakt | Name der Person | Format füllend, angeschnitten erlaubt, Zeichen verformt und in Bewegung |
| Anschreiben | Intro-Text der Familie | Ruhige Leseseite, gesetzt wie eine gute Buchseite, kein Effekt |
| Szenen | je ein Effekt und ein Spruch | Effekt als Plakat, Spruch klein am festen Platz |
| Schluss | Absender | **„Die Jankowskis“ groß als letztes Plakat**, darunter klein „Claudia, Thorsten, Arthur, Richard“, dazu die Gruß-Zeile, falls vorhanden |

Zum Absender: Heute steht er als kleine kursive Zeile am Ende. Künftig ist „Die Jankowskis“ so präsent wie der Name im Auftakt. Auch unter dem Anschreiben steht die Absenderzeile deutlich größer als der Fließtext.

Das Schlussbild aus Punkten („Frohe Weihnachten“) entfällt als fester Bestandteil. Es bleibt als wählbarer Effekt „Zusammenfinden“ erhalten.

**Bedienung so leise wie möglich:** „Weiter“, „Nochmal“ und „Danke“ als schlichte Textknöpfe ohne Fläche oder mit feiner Linie, Fortschritt als dünne Punkte oder Striche. Nichts davon darf mit dem Plakat konkurrieren. Wischen, Zurückwischen und die Zählung aus Runde 1 bleiben unverändert.

## 4. Was wegfällt

- Sterne, Lichterkette, Beeren (stehen noch in `components/szenen.ts`).
- Sockel und Glanzbogen der Schneekugel, Stamm des Textbaums.
- Verläufe, Schatten, Leuchten, abgerundete Flächen als Schmuck.
- Die sechs festen Farbstimmungen als einzige Wahl (siehe Abschnitt 5).
- Schnee als Dauerzustand: Er ist künftig je Karte schaltbar und **standardmäßig aus**.
- Die Kopplung von „gediegen“ und „festlich“ an die Serifenschrift. Die Schrift wählt Thorsten selbst.

## 5. Farben selbst wählen

- In „Karte gestalten“ zwei Farbfelder: **Grund** und **Schrift**, jeweils mit Farbwähler und Hex-Eingabe. Ein drittes Feld **Akzent** ist freiwillig und anfangs leer.
- Dazu eine kleine Reihe Vorlagen als Startpunkt. Ein Klick füllt die Felder, danach ist alles frei änderbar.
- Ein Knopf „Farben tauschen“ dreht Grund und Schrift.
- Die Seite zeigt das Kontrastverhältnis und warnt unter 4,5 zu 1. Speichern bleibt möglich.
- Effekte nutzen ausschließlich diese Farben. Abstufungen entstehen nur über Deckkraft derselben Farbe.
- Die KI darf Farben vorschlagen. Angenommen werden nur gültige Hex-Werte.
- Gespeichert als `farben: { grund, schrift, akzent }` im JSON von `Karte`. Alte Karten mit `palette` werden beim Lesen auf diese Werte umgerechnet.

Vorlagen (Vorschlag von Claude, Thorsten gibt frei):

| Name | Grund | Schrift |
|---|---|---|
| Nacht | `#0A0A0A` | `#F2F2F0` |
| Papier | `#F2F2F0` | `#0A0A0A` |
| Tanne | `#0F2A1F` | `#F1EAD9` |
| Glut | `#D9381E` | `#F7ECDC` |
| Tiefblau | `#0B1E4B` | `#F3E7C3` |
| Orange | `#FF5B1F` | `#0A0A0A` |
| Rosé | `#F6C9D4` | `#7A0F1E` |
| Messing | `#C9A227` | `#101010` |

## 6. Schrift

Es gilt Abschnitt 9 des ersten Briefings: kuratierte, selbst gehostete Liste von acht bis zwölf Schriften über `@fontsource`, je Karte eine Schrift wählbar. Ergänzend:

- Auswahl in „Karte gestalten“ als Liste mit Schriftmuster: der Name der Person, gesetzt in der jeweiligen Schrift.
- Bevorzugt variable Schriften mit Breiten- und Stärke-Achse. Mindestens je eine schmale fette Grotesk, eine breite Grotesk, eine Serife mit Charakter und eine Monospace.
- Jede Schrift hat Umlaute und ß.
- p0 legt die Liste mit Mustern vor, Thorsten gibt sie frei, bevor die Effekte gebaut werden.

## 7. Technik für die Typografie

Neu erlaubte Abhängigkeiten, beide unter MIT-Lizenz:

| Bibliothek | Wofür |
|---|---|
| `opentype.js` | Buchstaben als Pfade: echte Verformung, Zeichen als Punkte und Knoten, Format füllende Schrift |
| `@chenglou/pretext` | Zeilenumbruch und Layout ohne DOM für die Layout-Effekte |

Weitere Bibliotheken, auch Three.js, nur nach Rückfrage.

**Als Erstes ein kurzer Machbarkeitstest, vor allem anderen:**

1. Wertet `opentype.js` die Achsen variabler Schriften aus (Stärke, Breite)? Falls nein: Welcher Weg liefert bewegte Achsen trotzdem, zum Beispiel feste Schnitte, zwischen denen überblendet wird?
2. Welches Dateiformat der Fontsource-Pakete liest `opentype.js` direkt? Die Doku nennt einen Umweg für WOFF2.
3. Läuft ein Pfad-Effekt mit dem Namen „Familie Müller“ auf einem Mittelklasse-Handy flüssig?

Ergebnis in drei Sätzen an Thorsten, dann weiter.

## 8. Effekte: alle 16 neuen, die 6 vorhandenen überarbeitet

Es gilt die Tabelle in Abschnitt 7 des ersten Briefings mit 22 Effekten in vier Familien. In dieser Runde werden **alle 16 neuen** gebaut und die **6 vorhandenen** auf das Konzept gebracht.

Zusätzlich zum Vertrag aus dem ersten Briefing gilt für jeden Effekt:

- Er ist ein Plakat: Die Schrift füllt das Format, der Rand ist bewusst gesetzt, Anschnitt ist erlaubt.
- Er verformt oder ordnet die Zeichen selbst. Reines Verschieben und Drehen ganzer Wörter reicht nicht.
- Er läuft als nahtlose Schleife ohne sichtbaren Sprung.
- Er nutzt nur die Farben der Karte und die gewählte Schrift.
- Er enthält kein Element, das kein Buchstabe ist. Ausnahme sind einfache Linien oder Kreise, wenn sie das Regelwerk des Effekts zeigen, etwa die Verbindungen zwischen Knoten.
- Er funktioniert mit „Mara“, mit „Familie Müller“ und mit einem Namen aus 20 Zeichen.

Überarbeitung der vorhandenen Effekte:

| Effekt | Änderung |
|---|---|
| Schwerkraft (Schneekugel) | Nur Kreis und Buchstaben. Sockel und Glanz weg. |
| Textbaum | Reines Dreieck aus Laufschrift. Stern, Lichter und Stamm weg. |
| Kreis (Kranz) | Nur die Textringe. Beeren und Stern weg. |
| Echo, Kugel, Zusammenfinden | Größer und Format füllend, sonst prüfen gegen die Punkte oben. |

## 9. Musterbogen

Neue Seite `/versand/muster`, nur nach Anmeldung: alle Effekte als Kacheln, mit wählbarem Testnamen, wählbarer Schrift und wählbaren Farben. So beurteilt Thorsten Effekte, Schriften und Farben nebeneinander, ohne eine Karte anzulegen. Die Seite ist Grundlage jeder Abnahme in dieser Runde.

## 10. Reihenfolge und Freigaben

| Stufe | Inhalt | Freigabe durch Thorsten |
|---|---|---|
| 0 | Machbarkeitstest aus Abschnitt 7 | kurze Rückmeldung |
| 1 | Konzept umgesetzt mit den 6 vorhandenen Effekten: Aufbau, Absender groß, leise Bedienung, freie Farben, Schriftliste, Schnee schaltbar, Musterbogen | **ja, vor Stufe 2** |
| 2 | Familie Verzerrung und Familie Bahnen | ja |
| 3 | Familie Physik und Familie Layout | ja |

- Eigener Branch, je Stufe ein Pull Request. **Nichts nach `main` zusammenführen, bevor Thorsten die Stufe freigegeben hat.** Die Live-Karte bleibt bis dahin, wie sie ist.
- Vor Stufe 1 einen Plan vorlegen und auf Freigabe warten.
- Zu jeder Stufe Bildschirmfotos des Musterbogens in den Pull Request.

## 11. Arbeitsumgebung

- In `.purple-code/workspaces/xmas-effects/repos/xmas-effects/` liegt eine `.env.local` mit Baserow- und OpenRouter-Zugang. Sie fehlt in jeder neuen Arbeitskopie, weil Git sie ignoriert. Bitte beim Anlegen der Arbeitskopie dorthin kopieren und nie einchecken.
- Diese Datei zeigt auf die **echte** Tabelle. Mit ihr nur ansehen: keine Testpersonen anlegen, keine Empfängerdaten in Berichte oder Protokolle übernehmen. Automatische Tests und QA laufen ohne Baserow-Zugang, also mit den Beispieldaten aus `daten/beispiel.ts`.
- `npm run baserow:check` und `npm run ki:check` prüfen die Zugänge.
- Die Arbeitskopie im Workspace steht drei Commits hinter `main`. Bitte von aktuellem `main` starten.

## 12. Abnahme

Runde 2 ist fertig, wenn Folgendes gilt:

1. `npm run build` und `npx tsc --noEmit` laufen ohne Fehler.
2. In keinem Bild der Karte steht ein Element, das kein Buchstabe ist, außer den Regelwerk-Linien aus Abschnitt 8 und der Bedienung.
3. Jede Karte kommt mit zwei Farben aus. Grund und Schrift lassen sich frei wählen, die Vorschau folgt sofort, alte Karten sehen aus wie vorher.
4. Je Karte ist eine Schrift aus der freigegebenen Liste wählbar. Schriftdateien kommen nur von der eigenen Adresse.
5. „Die Jankowskis“ steht im Schluss groß als eigenes Plakat.
6. Schnee ist je Karte schaltbar und bei neuen Karten aus.
7. Der Musterbogen zeigt alle 22 Effekte. Jeder ist mit „Mara“, „Familie Müller“ und einem 20-Zeichen-Namen, in drei Farbpaaren und mit jeder Schrift der Liste geprüft, auf 390 × 780 Pixel.
8. Jeder Effekt läuft als nahtlose Schleife und hält `prefers-reduced-motion` ein.
9. Alles aus Runde 1 funktioniert weiter: Kurzlink, alte Links, Zählen, „Danke“, Wischen, KI, Speichern.
10. Thorsten hat jede Stufe am Musterbogen freigegeben.
