# Briefing für p0: Eigene Bilder in der Karte

Stand: 26.12.2026. Grundlage ist `docs/konzept-bilder.md`, Stufen 2 bis 4. Stufe 1, die Probe „Fenster“ im Labor, ist seit dem 26.12.2026 in `main`.

Thorsten lädt Fotos hoch, legt sie in einen Vorrat und wählt je Karte eines aus. Auf der Karte steht es in der Schrift, als neue Seite „Fenster“. Das Foto ist nie bunt und nie die Hauptsache: Die Karte bleibt typografisch.

Dieses Briefing läuft im Rahmen von `docs/sammelauftrag-2-p0.md`. Dort stehen die Regeln für den Lauf.

## Was es schon gibt

- **Das Experiment „Fenster“** in `components/labor/experimente/fenster.ts` mit `components/labor/foto.ts`: Duoton, Raster, Schwelle, in den Farben der Karte, gerechnet beim Zeichnen.
- **Den Blob-Store** bei Vercel: `card-blob`, privat, Region FRA1, mit dem Projekt verbunden für Production und Preview. Die App meldet sich dort ohne Token an, über `BLOB_STORE_ID`. Ein `BLOB_READ_WRITE_TOKEN` gibt es mit Absicht nicht.
- **Drei gemeinfreie Testbilder** unter `public/labor/fenster/`.

## Was für beide Teile gilt

- **Du kommst nicht an den echten Store.** Lokal fehlt die Anmeldung, und das ist gewollt. Du baust gegen eine Schnittstelle mit zwei Umsetzungen: Vercel Blob auf Vercel, ein Ordner auf der Platte in der Entwicklung. Der Weg über Vercel Blob gilt bis zu Thorstens Test als „nicht geprüft“.
- **Neues Paket:** `@vercel/blob`, in der Fassung, die private Stores kann. Lies die Doku der installierten Fassung, bevor du sie aufrufst. Sonst kein neues Paket.
- **Ohne Store keine Bildfunktion.** Fehlt `BLOB_STORE_ID` und ist es keine Entwicklung, zeigt die Versandseite alle Bildfunktionen nicht an, und alle Karten laufen wie heute.
- **Verschickte Karten ändern sich nicht.** Eine Karte ohne Bild sieht nach deiner Arbeit aus wie vorher, samt Linkvorschau.
- **Beispieldaten:** Für die Entwicklung liegen die drei Testbilder im Ordner-Speicher. Zwei Beispielkarten bekommen ein Bild.

---

## Teil 1: Speicher und Vorrat

### B1 Die Schnittstelle

- Vier Dinge: ablegen, auflisten, holen, löschen. Mehr braucht die App nicht.
- **Vercel Blob:** privat, alle Aufrufe mit `access: 'private'`.
- **Ordner:** `.bilder/` im Projekt, in `.gitignore`. Nur wenn `NODE_ENV` nicht `production` ist.
- Ein Bild heißt im Speicher nach seinem Inhalt, etwa mit den ersten 16 Zeichen seiner Prüfsumme, und liegt unter `vorrat/`. Derselbe Upload zweimal ergibt ein Bild.
- Zu jedem Bild gehören: Breite, Höhe, Größe in Bytes, der Tag des Hochladens und ein Name, den Thorsten vergibt. Wo diese Angaben stehen, entscheidest du: in den Metadaten des Stores oder in einer kleinen Datei daneben. Eine zweite Tabelle in Baserow gibt es nicht.

### B2 Hochladen

- Ort: eine neue Seite `/versand/bilder`, verlinkt von der Versandübersicht. Nur für Angemeldete.
- **Der Browser verkleinert vor dem Hochladen:** lange Seite höchstens 1600 px, als JPEG, Ziel höchstens 400 KB. Das Zeichnen auf eine Fläche entfernt dabei alle Fotodaten, auch den Ort.
- **Der Server prüft und lehnt sonst ab:** angemeldet, wirklich ein JPEG, höchstens 600 KB, höchstens 1600 px, keine Fotodaten mehr in der Datei. Er vertraut dem Browser nicht.
- Das Original verlässt Thorstens Gerät nie.
- HEIC und andere Formate: Kann der Browser sie nicht lesen, sagt die Seite das in einem Satz. Kein Umwandeln auf dem Server.
- Mehrere Dateien auf einmal sind erlaubt, sie laufen nacheinander.

### B3 Der Vorrat

- `/versand/bilder` zeigt alle Bilder als Raster: klein, in Graustufen, mit Name, Maßen, Größe, Tag.
- Je Bild: umbenennen, löschen, und die Liste der Karten, die es nutzen.
- **Löschen fragt nach,** wenn eine Karte das Bild nutzt, und nennt die Namen. Nach dem Löschen zeigt eine solche Karte ihre Seite „Fenster“ mit vollen Buchstaben, ohne Fehler.
- Oben steht, wie viel vom Speicher belegt ist: Anzahl und Megabyte. Die Grenze im Hobby-Tarif ist 1 GB.
- „Aufräumen“ listet Bilder, die keine Karte nutzt, und löscht sie erst nach einem zweiten Klick.
- Kein Ordner, kein Schlagwort, keine Suche. Der Vorrat ist klein.

### Abnahme Teil 1

1. Ein Foto mit Ortsdaten hochgeladen: Die Datei im Speicher enthält keine Fotodaten. Prüfe es an den Bytes.
2. Ein Foto mit 4000 px und 5 MB kommt mit höchstens 1600 px und höchstens 400 KB an.
3. Der Server lehnt ab: nicht angemeldet, kein JPEG, zu groß, mit Fotodaten. Je Fall eine Anfrage an der Schnittstelle, am Browser vorbei.
4. Zweimal dasselbe Bild ergibt einen Eintrag.
5. Umbenennen, Löschen mit Nachfrage und Aufräumen durchgespielt.
6. Ohne Store und außerhalb der Entwicklung: keine Bildseite, kein Link, keine Fehlermeldung.
7. Beispielkarten und Linkvorschauen wie vorher. `tsc` und `next build` sauber.

---

## Teil 2: Das Bild in der Karte

### B4 Auswahl in der Gestaltung

- Neuer Abschnitt „Bild“ in der Gestaltung jeder Karte, bei jedem Anlass.
- Thorsten wählt **ein** Bild aus dem Vorrat oder lädt dort eines hoch. Eine Karte hat höchstens ein Bild.
- **Ausschnitt:** Er verschiebt das Bild hinter dem Wort, bis der Ausschnitt stimmt. Gespeichert wird ein Punkt, kein zweites Bild.
- **Behandlung:** Raster, Duoton oder Schwelle. Vorgabe ist Raster.
- Die Vorschau in der Gestaltung zeigt die Seite „Fenster“ so, wie sie die Karte zeigt.
- In der Einstellung der Karte stehen: der Name des Bilds im Speicher, der Punkt, die Behandlung. Sonst nichts.

### B5 Der Baustein „Fenster“

- Neuer Baustein `fenster`, gebaut aus dem Experiment. Er hält den Vertrag der Effekte: Ruhepunkt, Schleife ohne Sprung, Fußkante, reduzierte Bewegung.
- **Was im Fenster steht:** dasselbe wie im Auftakt, also bei Weihnachten und Geburtstag der Name, beim Urlaub der Ort. In zwei Bahnen, wo der Auftakt zwei Bahnen setzt.
- **Wählbar, in keiner Vorgabe.** Der Baustein erscheint in der Gestaltung nur, wenn die Karte ein Bild hat, und ist dann an. Ohne Bild gibt es ihn nicht, wie „Zahlen“ ohne Zahlen.
- Die Regler aus dem Labor bekommen feste Werte: die Vorgaben des Experiments. Stell sie so ein, dass ein kurzes und ein langes Wort lesbar bleiben, und nenn die Werte im Pull Request.
- **Spruch darunter** wie bei jedem Baustein. Vorgaben: Weihnachten `zwischen-den-jahren`, Urlaub `u-postkarte`, Geburtstag `g-geschenk`.
- **Die Form des Buchstabens bleibt lesbar.** Das Bild im Buchstaben reicht nie bis zur Grundfarbe. Das gilt für jede Farbwahl, auch für helle Karten.

### B6 Ausliefern

- Die Karte holt ihr Bild über eine eigene Route unter dem Kurzlink, etwa `/<kürzel>/bild`. Die Route liefert nur das Bild, das in dieser Karte eingetragen ist. Ein Name aus dem Speicher steht in keiner Adresse und nicht im Quelltext der Karte.
- Unbekannter Kurzlink oder Karte ohne Bild: 404.
- Kopfzeilen: `Cache-Control: private`, `X-Robots-Tag: noindex`, der richtige Bildtyp, `X-Content-Type-Options: nosniff`.
- Das Laden des Bilds zählt nicht als Aufruf der Karte.
- **Das Bild lädt erst, wenn es gebraucht wird,** nicht mit dem Auftakt. Bis es da ist, stehen die Buchstaben voll. Kommt es nicht, bleiben sie voll. Nichts springt.

### B7 Wo kein Foto erscheint

- **Linkvorschau:** bleibt typografisch, ohne Foto. Wer den Link in einer Gruppe teilt, zeigt kein Familienbild.
- **Miniatur in der Übersicht:** bleibt der Auftakt, ohne Foto.
- **KI:** bekommt kein Bild und keine Beschreibung davon.
- **Berichte und Bilder im Repo:** nur die drei Testbilder. Das Repo ist öffentlich.

### Abnahme Teil 2

1. Eine Beispielkarte je Anlass mit Bild: Seite „Fenster“ im Ruhepunkt und in der Bewegung, bei 390 × 664 und 390 × 844, je Behandlung ein Bild.
2. Ein kurzes Wort und ein langes in zwei Bahnen bleiben lesbar. Zeig beide.
3. Dunkle Karte und helle Karte: Die Buchstaben heben sich in beiden vom Grund ab.
4. Ausschnitt verschoben, gespeichert, neu geladen: Er steht, wo er stand.
5. Im Quelltext der Karte steht kein Name aus dem Speicher. Die Route liefert für einen fremden Kurzlink 404.
6. Bild gelöscht: Die Karte zeigt volle Buchstaben, keine Fehlermeldung, keinen leeren Kasten.
7. Linkvorschau und Miniatur einer Karte mit Bild sind bildgleich zu derselben Karte ohne Bild.
8. Bildrate der Seite „Fenster“ in voller Kartengröße, je Behandlung. Ziel sind 50 Bilder je Sekunde am Rechner. Das iPhone ist „nicht geprüft“.
9. Größe der Kartenseite vorher und nachher. Eine Karte ohne Bild lädt keinen Code des Fensters.
10. Beispielkarten ohne Bild und ihre Linkvorschauen wie vorher. `tsc` und `next build` sauber.

---

## Was nicht dazugehört

- Mehr als ein Bild je Karte, Bildfolgen, Überblendungen zwischen Bildern
- Bilder von Unsplash oder anderen Diensten
- Gesichter erkennen, automatischer Ausschnitt
- Bilder, die der Empfänger hochlädt
- Die Experimente „Walze“, „Schärfe“ und „Schmelzen“ mit Bild

## Entscheidungen

Aus `docs/konzept-bilder.md`, von Claude nach den Empfehlungen dort festgelegt. Thorsten kann widersprechen.

| Nr. | Frage | Entscheidung |
|---|---|---|
| B1 | Speicher | Vercel Blob, privat. Von Thorsten am 25.12.2026 entschieden, Store am 26.12.2026 angelegt. |
| B2 | Beschreibung des Bilds durch die KI | Nein. |
| B3 | Behandlung als Vorgabe | Raster. So auch p0s Urteil nach der Probe. |
| B4 | Bilder von selbst löschen | Nein. Es gibt „Aufräumen“ von Hand. |
| B5 | Testbilder | Die drei gemeinfreien aus der Probe. |
| B6 | Bilder je Karte | Eines. |
| B7 | Zugang zum Store in der Entwicklung | Keiner. p0 baut gegen einen Ordner, Thorsten prüft den echten Weg auf der veröffentlichten Seite. |

## Was Thorsten danach prüft

- Auf der veröffentlichten Seite ein Bild hochladen, einer Karte geben und die Karte am iPhone öffnen. Erst das prüft den Weg über Vercel Blob.
- Die Bildrate der Seite „Fenster“ am iPhone.
