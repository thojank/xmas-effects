# Briefing für p0: Version 2.0

Stand: 25.12.2026. Ausgangspunkt ist `main` bei `8b67e0e` (Runde 3 ist zusammengeführt, 50 Karten sind verschickt).

Dieses Briefing löst die Punkte 1, 3 und 5 aus `docs/backlog.md` ein, dazu die drei Nacharbeiten aus Runde 3. Die früheren Briefings (`briefing-p0.md`, `-runde-2.md`, `-runde-3.md`) gelten weiter, wo dieses nichts anderes sagt.

## Worum es geht

Version 2.0 hat drei Teile, in dieser Reihenfolge:

1. **Versandübersicht:** Die Seite mit allen Namen wird eine Tabelle mit AG Grid, mit Zahlen im Kopf und Miniaturen der Karten.
2. **Sprachen und Schriften:** Die Karte gibt es auf Deutsch, Englisch und Spanisch, je Empfänger wählbar. Dazu ändert sich die Schriftliste: eine Schrift geht, sechs kommen.
3. **Typo-Labor:** Ein eigener Bereich für Schriftexperimente mit mehr Masse, Tiefe, Rhythmus und Unschärfe. Die verschickte Karte bleibt davon unberührt.

Jeder Teil ist eine Stufe mit eigenem Pull Request und eigener Abnahme.

Davor steht eine kleine Vorarbeit: drei Nacharbeiten aus Runde 3, ebenfalls mit eigenem Pull Request.

## Was für alle Stufen gilt

- **Verschickte Karten ändern sich nicht.** Die Links sind unterwegs. Jede Karte sieht nach Version 2.0 genauso aus wie vorher, samt Linkvorschau. Belege das je Stufe mit drei Karten aus `daten/beispiel.ts` als Bildvergleich vorher und nachher. Einzige Ausnahme sind die drei Punkte der Vorarbeit. Verglichen wird ab Stufe 1 mit dem Stand nach der Vorarbeit.
- **Nichts nach `main` ohne Thorstens Freigabe.**
- **Die `.env.local` im Workspace zeigt auf die echte Tabelle.** Nur ansehen. Keine Testpersonen anlegen, keine Zeile ändern, keine Empfängerdaten in Berichten oder Bildern. Zum Probieren dienen die Beispieldaten ohne Baserow.
- **Keine Geheimnisse ins Repo.**
- **`AGENTS.md` beachten:** Vor Code zu Next.js die Doku der installierten Version unter `node_modules/next/dist/docs/` lesen. Dasselbe gilt für AG Grid: die Doku der installierten Version, nicht das Gedächtnis.
- **Deutsch im Code,** wie bisher: Bezeichner, Kommentare, Commit-Texte.
- **Am Bild prüfen.** Was du als erledigt meldest, hast du gerendert und angesehen. Was nur am iPhone prüfbar ist, meldest du als „nicht geprüft“.
- `package.json` bekommt die Version `2.0.0`, wenn die letzte Stufe zusammengeführt ist.

---

## Vorarbeit: drei Nacharbeiten aus Runde 3

Diese drei Punkte sind bei der Abnahme von Runde 3 offen geblieben. Sie kommen vor Stufe 1, in einem eigenen Pull Request. Es sind die einzigen Änderungen in Version 2.0, die an verschickten Karten zu sehen sind. Thorsten will sie so.

### N1 Anschreiben: kein Wort allein

- **Heute:** Im Grußtext des Anschreibens kann ein einzelnes Wort allein in der ersten oder in der letzten Zeile eines Absatzes stehen. Der Text kommt aus `components/Brief.tsx`, die Regeln stehen unter `.anschreiben` in `app/globals.css`. Dort steht schon `text-wrap: pretty`. Das reicht nicht.
- **Soll:** In der ersten und in der letzten Zeile jedes Absatzes stehen mindestens zwei Wörter. Ausnahme ist ein Absatz aus einem einzigen Wort.
- **Achtung:** `Brief.tsx` sucht die Schriftgröße über die Höhe des umbrochenen Texts. Ein anderer Umbruch ändert diese Höhe. Die Größe muss danach weiter stimmen, und der Text darf nicht springen, wenn die Schrift der Karte nachlädt.
- **Prüfen:** Musterbogen, Anschreiben mit kurzem, üblichem und langem Text, bei 390 px und 1280 px Breite, in drei Schriften.

### N2 Zusammenfinden: beide Bahnen gleich breit

- **Heute:** In `components/effekte/zusammenfinden.ts` bekommt jede Zeile des Grußes eine eigene Höhe (`hoehen` in `entwirfGruss`). Im Hochformat sind die Bahnen „FROHE“ und „WEIHNACHTEN“ deshalb verschieden breit.
- **Soll:** Beide Bahnen sind gleich breit. Die Bahn des Namens bleibt, wie sie ist.
- **Grenze:** Die Wörter bleiben lesbar. `STRECKUNG` gilt weiter. Sag im Plan, wie du das bei Schriften ohne Breitenachse löst.
- **Prüfen:** Musterbogen bei 390 × 844 mit Anybody, Unbounded und Fraunces, Standbild im Ruhepunkt.

### N3 Danke: Das Schlussplakat rückt nach oben

- **Heute:** Nach „Danke“ wachsen Frage, Textfeld und „Senden“ über das Schlussplakat. Das Plakat bleibt stehen und wird verdeckt. Die Stellen: `.rueckkanal` in `app/globals.css` und der Fuß in `components/Karte.tsx`.
- **Soll:** Das Plakat rückt um die Höhe des Rückkanals nach oben und bleibt ganz sichtbar. Der Übergang ist ruhig, bei reduzierter Bewegung entfällt er.
- **Offen für deinen Plan:** Was geschieht, wenn über dem Plakat nicht genug Platz ist?
- Die Kommentare an beiden Stellen beschreiben das alte Verhalten. Passe sie an.
- Das Verhalten mit der Tastatur am iPhone kannst du nicht prüfen. Melde es als „nicht geprüft“.

### Abnahme Vorarbeit

1. Je Punkt ein Bildpaar vorher und nachher.
2. Sonst ändert sich an den drei Beispielkarten nichts: Auftakt, die übrigen Szenen und die Linkvorschau sind bildgleich.
3. `tsc` und `next build` laufen sauber.

---

## Stufe 1: Versandübersicht

### Heute

`app/versand/VersandListe.tsx` zeigt je Empfänger einen Block untereinander: Name, Status, Zeiten, Antwort, Kurzlink. Bei 53 Einträgen fehlt der Überblick, und man sieht nicht, welche Karte wer bekommen hat.

### Ziel

Eine Tabelle, die auf einen Blick zeigt, wer welche Karte in welchem Stand hat. Alles, was die Liste heute kann, bleibt.

### V1 Zahlen im Kopf

Über der Tabelle stehen die sechs Zahlen als Schaltflächen: Alle, neu, Link kopiert, verschickt, geöffnet, geantwortet. Ein Tipp filtert die Tabelle, wie heute. Die Reihenfolge der Stände bleibt die aus `ZUSTAENDE`.

### V2 Tabelle mit AG Grid

Spalten von links nach rechts:

| Spalte | Inhalt | Sortierbar |
|---|---|---|
| Karte | Miniatur, siehe V3 | nein |
| Name | Name als Link zur Gestaltung `/versand/[id]`, darunter klein Person oder Familie | ja |
| Sprache | `de`, `en`, `es` als Wort. Kommt mit Stufe 2, vorher fehlt die Spalte. | ja |
| Status | Marke in den heutigen Farben | ja, in der Reihenfolge der Stände |
| Verschickt | Zeitpunkt, kurz: „24.12. 14:03“ | ja |
| Geöffnet | erster Aufruf, gleiche Form | ja |
| Aufrufe | Zahl, rechtsbündig | ja |
| Antwort | Text auf zwei Zeilen gekürzt, Zeitpunkt klein darunter | ja, nach Zeit |
| Kurzlink | die heutige Komponente `KurzLink`: Code, Kopieren, Schalter „verschickt“ | nein |
| Notiz | ausgeblendet, einblendbar | ja |
| Telefon | ausgeblendet, einblendbar | nein |

- **Suche:** ein Feld über der Tabelle, sucht in Name, Notiz und Antwort.
- **Startordnung:** wie heute. Neue Antworten oben, die jüngste zuerst, danach die Reihenfolge der Tabelle.
- **Zeilenhöhe:** fest, passend zur Miniatur. Eine lange Antwort öffnet sich per Klick vollständig in einem Dialog. Der Text kommt von außen und wird nur als Text ausgegeben.
- **Halten beim Kopieren:** Wer unter „neu“ einen Link kopiert, sieht die Zeile weiter, bis er neu filtert. Das Verhalten aus `VersandListe.tsx` bleibt.
- **Spaltenbreiten und eingeblendete Spalten** merkt sich der Browser.
- **Anlegen** bleibt als Knopf über der Tabelle. Eine neue Zeile erscheint sofort und ist kurz hervorgehoben.
- **Aussehen:** Die Tabelle nimmt Schrift, Farben und Abstände aus `versand.css`. Das Standardthema von AG Grid ist nicht zu sehen.
- **Bedienung mit Tastatur:** Jede Schaltfläche in einer Zelle ist erreichbar, der Fokus ist sichtbar.

### V3 Miniaturen

- Jede Zeile zeigt ein kleines Bild der Karte: Name in Schrift und Farben dieser Karte, im Hochformat der Karte. Die quere Linkvorschau ist dafür nicht gemeint.
- Das Bild kommt von einer eigenen Route nur für Angemeldete, etwa `/versand/miniatur/[id]`. Sie nutzt denselben Weg wie `lib/vorschaubild.tsx` (Umrisse als SVG-Pfade), nur in anderem Format.
- **Die Route schreibt nie nach Baserow.** Eine Miniatur zählt nicht als Aufruf. „Geöffnet“ entsteht weiter nur über `/api/geoeffnet`.
- Die Adresse trägt einen Schlüssel aus dem Stand der Karte. Ändert sich die Karte, lädt der Browser ein neues Bild, sonst nimmt er das gespeicherte.
- Bilder laden erst, wenn die Zeile in Sicht kommt, und haben feste Maße.
- Ein Klick auf die Miniatur führt zur Gestaltung mit Vorschau, nicht zum öffentlichen Link. Sonst zählte Thorsten sich selbst als Aufruf.

### V4 Schmale Bildschirme

Unter 720 px Breite steht statt der Tabelle eine kompakte Liste: Miniatur, Name, Status und Kurzlink je Zeile, Zeiten und Antwort darunter. Zahlen, Suche und Anlegen bleiben gleich.

### V5 Technik

- Paket `ag-grid-react`, es bringt `ag-grid-community` mit. Nur die Community-Fassung unter MIT. Kein `ag-grid-enterprise`, kein Lizenzschlüssel.
- Nichts benutzen, was Enterprise ist: Zeilengruppen, Master/Detail, Set-Filter, Excel-Export, Seitenleiste.
- Nur die Module registrieren, die die Tabelle braucht.
- Die Tabelle lädt nur auf `/versand`. Der Code der öffentlichen Karte wird dadurch nicht größer. Belege das mit den Größen aus `next build` vorher und nachher.
- Texte der Tabelle auf Deutsch über `localeText`.
- Zellen mit eigener Darstellung sind React-Komponenten. `KurzLink` und die Server-Aktionen aus `aktionen.ts` bleiben, wie sie sind.

### Abnahme Stufe 1

1. Alles, was die Liste heute kann, geht weiter: anlegen, filtern, Link kopieren, „verschickt“ setzen, Antwort lesen, zur Gestaltung springen.
2. Die sechs Zahlen stimmen mit der Liste von vorher überein.
3. Sortieren und Suchen arbeiten mit den Beispieldaten und mit 200 erzeugten Zeilen flüssig.
4. Miniaturen zeigen Schrift, Farben und Namen der jeweiligen Karte. Geprüft an fünf Karten mit verschiedenen Schriften.
5. Das Laden der Übersicht schreibt nichts nach Baserow außer dem, was `vergibCodes` schon heute tut.
6. Ansicht bei 390 px Breite ist bedienbar.
7. `tsc` und `next build` laufen sauber. Die Größe der Kartenseite ist unverändert.

---

## Stufe 2: Sprachen und Schriften

Diese Stufe hat zwei Teile. Beide brauchen neue Umrisse, deshalb gehören sie zusammen: `npm run umrisse` läuft einmal für beides.

## Teil A: Deutsch, Englisch, Spanisch

### Grundsatz

Die Sprache gehört zum Empfänger, nicht zur Adresse. Der Kurzlink bleibt `/abc123`. Es gibt keine Pfade wie `/en/`.

### S1 Sprache je Empfänger

- Neues Feld in Baserow: `Sprache`, Typ Text, Werte `de`, `en`, `es`. Thorsten legt es an.
- Leer heißt Deutsch. Fehlt das Feld, meldet die Versandseite es wie andere fehlende Felder, und alle Karten bleiben deutsch.
- Wählbar beim Anlegen und in der Gestaltung. Die Vorschau zeigt die gewählte Sprache sofort.
- Die allgemeine Karte ohne Code nimmt die Sprache des Browsers, wenn sie Englisch oder Spanisch ist, sonst Deutsch.
- Die Versandseite selbst bleibt deutsch.

### S2 Was übersetzt wird

Alles, was der Empfänger sieht oder hört:

- der Gruß „Frohe Weihnachten“ in Auftakt, Schluss und in den Effekten, die ihn setzen
- das Standard-Anschreiben, je Sprache für eine Person und für mehrere
- die Rückfrage nach dem „Danke“ und das ganze Antwortformular samt Bestätigung
- die Sprüche aus `lib/sprueche.ts`
- die Standard-Stichworte aus `STANDARD_WORTE`
- Hinweise wie „Schütteln oder mit dem Finger rühren“, Knöpfe, Fortschritt, alle `aria-label`
- die Absenderzeile
- Linkvorschau: Bildtext, Titel „Für {Name}“ und Beschreibung
- die Seite für unbekannte Links
- das Attribut `lang` der Kartenseite

### S3 Texte

- **Du übersetzt nichts selbst und erfindest keine Sprüche.** Die Texte liefert Thorsten in `docs/texte-v2.md`, bevor diese Stufe beginnt. Du übernimmst sie wortgetreu, wie in Runde 1.
- Die IDs der Sprüche bleiben. Ein Spruch darf in einer Sprache fehlen, weil sich Wortspiele nicht übertragen lassen. Er wird dann für Karten in dieser Sprache nicht angeboten. Eine gespeicherte Karte, die auf einen fehlenden Spruch zeigt, bekommt den Standardspruch des Bausteins.
- Anschreiben und Rückfrage sind je Sprache und Ansprache ausgeschrieben. Kein Ersetzen von Wörtern, wie schon in `lib/text.ts`.

### S4 Ansprache

- Deutsch bleibt: „dir“ für eine Person, „euch“ für mehrere.
- Englisch hat für beide „you“. Die Unterscheidung bleibt im Datenmodell, die Texte sind trotzdem je Ansprache ausgeschrieben.
- Spanisch in der Form Spaniens: „tú“ für eine Person, „vosotros“ für mehrere. Kein „usted“, kein „ustedes“.
- Immer Du, nie die Höflichkeitsform. Das gilt in jeder Sprache.

### S5 Schrift und Zeichen

- Im `GRUNDSATZ` von `scripts/umrisse.mjs` fehlen `¡` und `¿`. Nimm sie auf, rechne die Umrisse neu und prüfe die Grenze von 150 KB je Datei. `ñ` und die Akzente liegen schon im Bereich.
- Anführungszeichen je Sprache: deutsch „ “, englisch “ ”, spanisch “ ”. Brauchen die gelieferten Texte « », kommen sie ebenfalls in den Vorrat.
- `versalien()` bekommt die Sprache. Das große ẞ gilt nur im Deutschen.
- Der Gruß ist je Sprache verschieden lang: WEIHNACHTEN hat elf Zeichen, CHRISTMAS neun, NAVIDAD sieben. Jeder Effekt, der den Gruß setzt, muss mit allen drei Längen das Format füllen und die Fußkante halten.

### S6 Musterbogen

`/versand/muster` bekommt die Sprache als weitere Wahl, auch in der Adresse. Die Prüfung unter `/versand/muster/fusskante` läuft je Sprache.

### S7 KI

- Die Aufträge in `lib/ki.ts` nennen die Sprache der Karte. Anschreiben, Gruß und Stichworte kommen in dieser Sprache zurück.
- Die Regeln zum Ton gelten in jeder Sprache: wir, Du, nichts über Arbeit, kein Kitsch.
- Das Modell bekommt nur die Sprüche, die es in dieser Sprache gibt.

### S8 Technik

- Ein Wörterbuch je Sprache mit denselben Schlüsseln, getypt. Ein fehlender Schlüssel ist ein Fehler beim Übersetzen des Codes, nicht erst im Browser.
- Danach steht in `components/Karte.tsx`, `components/Brief.tsx`, `lib/vorschaubild.tsx` und den Effekten kein fest eingebauter Satz mehr, der zum Empfänger geht.
- Keine neue Bibliothek, solange das Wörterbuch reicht. Siehst du einen klaren Vorteil, schlag sie im Plan vor.
- `NEXT_PUBLIC_ABSENDER` bleibt die deutsche Vorgabe. Die anderen Sprachen kommen aus dem Wörterbuch.

### Abnahme Teil A

1. Eine Karte je Sprache und Ansprache, also sechs, vollständig durchgespielt: kein deutsches Wort auf einer englischen oder spanischen Karte, auch nicht im Antwortformular und in der Linkvorschau.
2. Alle sechs Effekte, Auftakt und Schluss in jeder Sprache bei 390 × 664 und 390 × 844 gerendert: Format gefüllt, Fußkante gehalten, `¡` und `¿` vorhanden.
3. Karten ohne Feld `Sprache` und alle Beispielkarten sehen aus wie vorher.
4. Die Umrissdateien bleiben unter 150 KB.
5. KI-Vorschlag und Überarbeiten liefern Text in der Sprache der Karte. Geprüft mit `npm run ki:check` oder einem eigenen Lauf ohne Empfängerdaten.
6. Die Übersicht aus Stufe 1 zeigt die Spalte Sprache.

## Teil B: Schriftliste

### Stand

Die Karte hat acht Schriften in `lib/schriften.ts`. Am 25.12.2026 nutzt keine gespeicherte Karte Martian Mono. Zwei verschickte Karten nutzen Playfair, die übrigen sechs Schriften sind alle in Gebrauch.

### F1 Martian Mono geht

Ganz entfernen: Eintrag im Register, Paket in `package.json`, Import in `app/versand/Schriftwahl.tsx` samt Eintrag in `GROESSEN`, die Schriftarten in `components/kartenschriften.css`, der Eintrag in `scripts/umrisse.mjs`, die beiden Dateien unter `public/umrisse/` und der Eintrag in `lib/umrissdateien.ts`.

Eine Karte mit unbekannter Schrift bekommt weiter die Standardschrift, das leistet `schriftZu` schon.

### F2 Sechs Schriften kommen

Alle als Paket unter `@fontsource-variable`, Version 5.3. Achsen, Stile und Zeichen sind am Paket geprüft:

| id | Stärke | weitere Achsen | Achsendatei | Lizenz | Besonderheit |
|---|---|---|---|---|---|
| `newsreader` | 200–800 | optische Größe 6–72 | `opsz` | OFL-1.1 | Serife für Zeitungen. Für Plakate die größte optische Größe. Prüfen, ob `kontrast` gilt. |
| `schibsted-grotesk` | 400–900 | keine | `wght` | OFL-1.1 | Keine leichten Schnitte. |
| `cinzel` | 400–900 | keine | `wght` | OFL-1.1 | Nur Versalien, die Kleinbuchstaben sind Kapitälchen. Kein ẞ, also `grossesEszett: false`. |
| `roboto-slab` | 100–900 | keine | `wght` | Apache-2.0 | Serifenbetonte mit vollem Stärkebereich. |
| `hepta-slab` | 1–900 | keine | `wght` | OFL-1.1 | Von haarfein bis sehr fett. Das ẞ liegt in `latin-ext`. |
| `pixelify-sans` | 400–700 | keine | `wght` | OFL-1.1 | Pixelschrift. Kanten bleiben hart, keine Glättung über Zwischengrößen. |

- Keine der sechs hat eine Breitenachse. Breite bewegen danach nur Bricolage Grotesque, Anybody, Archivo und Playfair.
- `ñ`, `¡`, `¿` und `ß` sind in allen sechs vorhanden.
- Je Schrift: Paket, Eintrag im Register mit den Achsen aus `metadata.json`, Schriftarten in `kartenschriften.css`, Vorschau in der Schriftwahl, Umrisse.
- Umrisse: Stützstellen wie bisher über die Abweichung finden, höchstens 150 KB je Datei. Bricht das Skript ab, weil ein Zeichen nicht an allen Achsenpunkten denselben Aufbau hat, melde es. Bau keinen Umweg.
- Reihenfolge in der Auswahl: Bricolage Grotesque, Anybody, Archivo, Schibsted Grotesk, Big Shoulders Display, Unbounded, Fraunces, Playfair, Newsreader, Cinzel, Roboto Slab, Hepta Slab, Pixelify Sans.

### F3 Playfair bleibt, die Kursive kommt dazu

- Das vorhandene `playfair` bleibt, wie es ist. Playfair Display kommt nicht dazu: Es ist dieselbe Familie mit weniger Achsen.
- Neu ist die Kursive von Playfair, aber nur als Auszeichnung einzelner Zeilen: für den Spruch einer Szene und für die Grußzeile am Schluss.
- In der Gestaltung gibt es dafür einen Schalter, nur sichtbar bei Playfair, Standard aus.
- Aufrecht bleiben immer: der Name, „Frohe Weihnachten“, alles in den Effekten, der Absender, das Anschreiben.
- Die KI schaltet die Kursive nie ein.
- Klär im Plan, wo Spruch und Grußzeile heute gezeichnet werden. Stehen sie als Text in der Seite, reicht die kursive Schriftdatei. Umrisse der Kursive entstehen nur, wenn sie auf der Zeichenfläche stehen.

### F4 Grußtext im Anschreiben

Seit Runde 3 steht der Grußtext auf der Anschreiben-Seite in der Schrift der Karte. Cinzel und Pixelify Sans taugen dafür nicht. Das Register bekommt ein Merkmal dafür. Bei diesen beiden steht der Grußtext in Instrument Serif. Die Plakate der Karte nutzen weiter die Kartenschrift.

### F5 Effekte mit den neuen Schriften

- Schibsted Grotesk und Cinzel beginnen bei Stärke 400, Pixelify Sans endet bei 700. Effekte, die Stärken staffeln, brauchen dafür sinnvolle Stufen. Zeig „Echo“ und „Textbaum“ mit allen dreien.
- Hepta Slab beginnt bei Stärke 1. Die Regel „unter 24 px mindestens die normale Stärke“ gilt hier besonders.
- Cinzel in Versalien mit „Jörg Weiß“ prüfen: Es muss WEISS stehen.

### Abnahme Teil B

1. Die Auswahl zeigt 13 Schriften in der genannten Reihenfolge, Martian Mono ist nirgends mehr im Code.
2. Musterbogen: alle sechs Effekte, Auftakt und Schluss mit jeder der sechs neuen Schriften bei 390 × 664 und 390 × 844 gerendert und angesehen. Fußkante gehalten.
3. Linkvorschau und Miniatur mit jeder neuen Schrift erzeugt.
4. Alle Umrissdateien unter 150 KB.
5. Kursive: je eine Karte mit Schalter aus und an. Nur Spruch und Grußzeile ändern sich.
6. Anschreiben mit Cinzel und Pixelify Sans steht in Instrument Serif, mit den anderen elf in der Kartenschrift.
7. Eine Karte mit Playfair und alle Beispielkarten sehen aus wie vorher, belegt als Bildvergleich.

---

## Stufe 3: Typo-Labor

### Warum

Die sechs Effekte der Karte sind sauber, aber zahm. Thorstens Vorbilder haben fünf Dinge, die der Karte fehlen:

1. **Masse:** Hunderte Zeichen bilden ein Bild.
2. **Extreme:** Die Achsen der Schrift werden bis an die Enden gefahren.
3. **Rhythmus:** kurze Runden, Schnappen, Überschwingen, Versatz von Zeichen zu Zeichen, harte Schnitte.
4. **Tiefe:** Perspektive, Nähe und Ferne.
5. **Material:** Schrift ist nicht nur eine Fläche in einer Farbe. Sie wird weich, unscharf, zerfließt und findet zurück.

Fotos in der Schrift kommen später. In dieser Stufe gibt es keine Bilder und keine Anbindung an Unsplash.

### T1 Das Labor

- Ein neuer Bereich `/versand/labor`, nur für Angemeldete, verlinkt von der Versandseite.
- Die Karte bleibt unberührt: `BAUSTEINE`, `STANDARD` und die sechs Effekte ändern sich nicht. Kein Experiment ist in einer Karte wählbar, bevor Thorsten es einzeln freigibt.
- Jedes Experiment ist eine Datei und hält den Vertrag aus `components/effekte/vertrag.ts` ein. So kann es später in die Karte wandern.
- Die Laborseite zeigt je Experiment eine Kachel im Hochformat der Karte. Einstellbar sind Name, Schrift, Farben und Sprache, wie im Musterbogen.
- **Regler:** Jedes Experiment legt drei bis fünf Stellschrauben offen, etwa Hub, Dichte, Tempo, Unschärfe. Thorsten stellt sie auf der Seite ein. Die Werte stehen als kopierbarer Text daneben, damit er sie zurückmelden kann.
- **Feste Bilder:** Zeit über die Adresse setzbar, dazu ein Knopf „Ruhepunkt“.
- **Bildrate:** Jede Kachel zeigt die gemessenen Bilder pro Sekunde. Das braucht Thorsten für die Prüfung am iPhone.

### T2 Was im Labor anders ist als in der Karte

Erlaubt, abweichend vom Vertrag:

- Unschärfe, ganz und in Teilen
- weiche Übergänge zwischen Grund, Schrift und Akzent, auch als Verlauf
- Überblendungen zwischen zwei Zuständen
- eine eigene `periode` je Experiment, kürzer als neun
- WebGL, auch mit three.js, siehe T2a

Weiter verboten:

- Fotos, Illustrationen, Symbole, Schnee
- Schriften außerhalb von `lib/schriften.ts`. Die Kursive von Playfair darf ein Experiment für einzelne Zeilen nutzen.
- Farben außerhalb der drei Kartenfarben und ihrer Mischungen

Weiter Pflicht:

- **Ruhepunkt:** Der Name steht in jeder Runde mindestens 2,1 Sekunden ganz, aufrecht, scharf und unverdeckt.
- **Schleife:** Das Bild am Ende der Runde gleicht dem am Anfang.
- **Reduzierte Bewegung** zeigt das Standbild.
- **Fußkante:** Unter dem Feld ist nichts angeschnitten.
- **Bewegung nicht nur als Sinus.** Mindestens eine Bewegung je Experiment hat einen Anschlag: Schnappen, Überschwingen, Stufen oder Versatz.

### T2a WebGL und three.js

- WebGL ist im Labor erlaubt, auch mit three.js.
- three.js lädt nur im Labor, und dort erst, wenn ein Experiment es braucht. Die öffentliche Karte und die Versandübersicht werden dadurch nicht größer. Belege das mit den Größen aus `next build`.
- Fehlt WebGL oder geht der Kontext verloren, zeigt die Kachel das Standbild des Ruhepunkts.
- Nenne im Bericht je Experiment, was es an Code nachlädt. Wandert ein Experiment später in die Karte, entscheidet Thorsten dann mit dieser Zahl.
- Schrift kommt auch in WebGL aus den Umrissen oder aus einer Zeichenfläche mit den Kartenschriften, nie aus einer Ersatzschrift.

### T3 Zuerst: Geht Unschärfe auf dem iPhone?

Bevor ein Experiment mit Unschärfe entsteht, baust du eine Prüfseite `/versand/labor/unschaerfe`. Sie zeigt dieselbe Szene auf vier Wegen nebeneinander: eine Zeile scharf, zwei Zeilen darüber und darunter zunehmend unscharf, die Schärfe wandert.

| Weg | Was zu erwarten ist |
|---|---|
| `ctx.filter = 'blur()'` auf Canvas | In Safari auf dem iPhone laut caniuse bis mindestens Version 26.3 abgeschaltet. Nur als Vergleich, mit Erkennung. |
| Vorgerechnete Stufen | Jede Zeile einmal in vier bis sechs Unschärfestufen in Zwischenbilder zeichnen, je Bild nur kopieren und zwei Stufen überblenden. Läuft überall. |
| CSS `filter: blur()` auf gestapelten Ebenen | Teilweise Unschärfe über eine Maske mit Verlauf. Läuft auf der Grafikkarte, auch in Safari. |
| WebGL, mit three.js | Unschärfe als Shader, Stärke je Bildpunkt aus einer Maske. Der beweglichste Weg und die Grundlage für spätere Fotos. |

- Jeder Weg zeigt seine Bildrate.
- Du prüfst in Chrome und, soweit du es kannst, in Safari. Das iPhone prüft Thorsten über die Vorschau von Vercel.
- **„Funktioniert“ heißt:** auf dem iPhone 14 in voller Kartengröße mindestens 50 Bilder pro Sekunde, kein Flackern, kein Rand um unscharfe Flächen.
- Danach entscheidet Thorsten den Weg. Besteht keiner, entfallen T6, T7 und T8.

### T4 Experiment „Feld“ (Masse)

Der Name füllt das Format als Raster, mindestens 150 Wiederholungen bei einem Namen mit fünf Zeichen. Durch das Feld wandert ein Fleck: Wo er ist, wird die Schrift fett, am Rand des Flecks nimmt die Stärke weich ab. Die Stärkeachse läuft über mindestens 80 Prozent ihres Bereichs.

- Der Fleck bewegt sich in Schüben, nicht gleichmäßig.
- Ruhepunkt: Der Fleck sitzt auf einer Zeile in der Mitte. Dort steht der Name einmal fett oder in der Akzentfarbe, der Rest ist leicht.
- Regler: Dichte, Größe des Flecks, Tempo, Härte der Kante.

### T5 Experiment „Stapel“ (Extreme)

Der Name steht zwölf- bis sechzehnmal untereinander. Jede Zeile füllt die Breite: hohe Zeilen über eine schmale Schrift, flache über eine breite. Eine Welle läuft in drei Sekunden durch den Stapel.

- Zweite Fassung auf derselben Kachel, umschaltbar: Die Breite ändert sich innerhalb der Zeile, links breit, rechts schmal, und der Verlauf wandert.
- Schriften ohne Breitenachse (alle außer Bricolage Grotesque, Anybody, Archivo und Playfair) nehmen Stärke und Laufweite. Sag im Plan, wie.
- Ruhepunkt: alle Zeilen gleich.
- Regler: Zeilenzahl, Hub, Dauer der Runde.

### T6 Experiment „Walze“ (Tiefe, mit Unschärfe)

Name, Gruß und die Stichworte der Karte liegen als Zeilen auf einer liegenden Walze. Die Zeile vorn ist groß und scharf. Nach hinten werden die Zeilen kleiner, gestaucht, blasser und unscharf.

- Die Walze dreht in Schritten. Jede Zeile rastet vorn ein, mit leichtem Überschwingen, und bleibt kurz stehen.
- Ruhepunkt: Der Name steht vorn.
- Regler: Zahl der Zeilen, Krümmung, Stärke der Unschärfe, Dauer je Schritt.

### T7 Experiment „Schärfe“ (teilweise Unschärfe)

Ein Plakat aus Gruß und Name, jede Zeile füllt die Breite. Die Schärfe wandert wie beim Scharfstellen einer Kamera von Zeile zu Zeile. Was nicht scharf ist, wird weich und etwas größer.

- Ruhepunkt: Der Name ist scharf, der Gruß bleibt leicht weich oder wird ebenfalls scharf. Zeig beide Fassungen.
- Regler: größte Unschärfe, Tempo, Breite der scharfen Zone.

### T8 Experiment „Schmelzen“ (Überblendung)

Der Gruß zerfließt und zieht sich zum Namen zusammen. Dazwischen gibt es keinen Schnitt und kein Durchblenden zweier Bilder: Die Formen verlaufen, verbinden sich und trennen sich neu. Der übliche Weg ist Unschärfe plus harte Schwelle.

- Ruhepunkt: der Name, scharf, mit sauberen Kanten.
- Regler: Zähigkeit, Dauer des Übergangs, Haltezeit.
- Dieses Experiment ist auch der Kandidat für die Übergänge zwischen den Szenen der Karte. Bau es so, dass Anfangs- und Endbild von außen kommen können.

### T9 Experiment „Takt“ (Rhythmus)

Die Stichworte der Karte kommen einzeln im Takt, ein Wort je Schlag. Jedes Wort füllt das Format. Es kommt breit herein, schnappt über die Breitenachse zusammen und schwingt kurz über. Der Name ist der letzte Schlag und bleibt stehen.

- Zwischen den Wörtern ist ein harter Schnitt.
- Kür: Für drei Stichworte spielt die Bewegung das Wort, etwa „Ruhe“ bremst ab, „Schnee“ rieselt, „Pause“ hält an. Die Zuordnung hängt am Begriff, nicht am deutschen Wort.
- Ruhepunkt: der Name.
- Regler: Schläge pro Minute, Stärke des Überschwingens, Zahl der Wörter.

### Nicht in dieser Stufe

Eigene Bilder zum Hochladen, Fotos von Unsplash, Schrift aus Punktwolken, räumlich verdrehte Flächen, Ton. Die Bilder sind für das nächste Release vorgesehen, siehe `docs/backlog.md`, Punkt 7. Bau den Weg für Unschärfe so, dass später ein Bild an die Stelle der Fläche treten kann.

### Abnahme Stufe 3

1. Die Prüfseite für Unschärfe steht, mit Bildraten, und Thorsten hat den Weg entschieden.
2. Je Experiment gerendert und angesehen: Ruhepunkt, zwei Bilder aus der Bewegung, Schleifenübergang, bei 390 × 664 und 390 × 844.
3. Je Experiment drei Namen: „Ida“, ein üblicher, „Anna-Lena Müller-Lüdenscheidt“. Dazu „Jörg Weiß“ für Umlaut und ẞ.
4. Je Experiment alle 13 Schriften, oder eine begründete Liste der Schriften, die es nicht tragen.
5. Bildrate am Rechner je Experiment gemessen und genannt. iPhone: „nicht geprüft“, bis Thorsten es getan hat.
6. Reduzierte Bewegung zeigt überall das Standbild.
7. Die sechs Effekte der Karte und alle Beispielkarten sind unverändert.
8. Bericht je Experiment in einem Satz: was es zeigt, was noch schwach ist.

---

## Entscheidungen

Von Thorsten am 25.12.2026 entschieden. Sie stehen auch an den jeweiligen Stellen oben.

| Nr. | Frage | Entschieden |
|---|---|---|
| E1 | Miniatur in der Übersicht | Eigenes Hochformat, nicht die Linkvorschau. |
| E2 | Übersicht unter 720 px Breite | Kompakte Liste statt Tabelle. |
| E3 | Spanisch für mehrere Personen | „vosotros“, die Form Spaniens. |
| E4 | Sprache der Versandseite | Bleibt deutsch. |
| E5 | Allgemeine Karte ohne Code | Sprache des Browsers, sonst Deutsch. |
| E6 | WebGL im Labor | Ja, auch mit three.js. Bedingungen in T2a. |
| E7 | Neue Experimente in Karten | Erst nach Freigabe je Experiment. |
| E8 | Playfair Display | Kommt nicht dazu. Das vorhandene Playfair bleibt und bekommt die Kursive. |
| E9 | Kursive | Nur für einzelne Zeilen: Spruch und Grußzeile. Der Name bleibt aufrecht. |
| E10 | Grußtext im Anschreiben bei Cinzel und Pixelify Sans | Instrument Serif. |

## Was Thorsten noch liefert

- Feld `Sprache` in Baserow (vor Stufe 2)
- `docs/texte-v2.md` mit allen Texten auf Englisch und Spanisch (vor Stufe 2)
- Prüfung der Unschärfe-Seite am iPhone (in Stufe 3)

## Dein erster Schritt

Lies dieses Briefing, den Vertrag und die genannten Dateien. Schreib dann einen Plan für die Vorarbeit und für Stufe 1, mit deinen offenen Fragen, und warte auf die Freigabe. Es werden zwei Pull Requests, die Vorarbeit zuerst. Die Stufen 2 und 3 planst du jeweils erst, wenn die Stufe davor abgenommen ist.
