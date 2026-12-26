# Sammelauftrag 2 für p0: Kleinigkeiten, Entfernung zum Empfänger, eigene Bilder

Stand: 26.12.2026. Ausgangspunkt ist `main` bei `72a7a13` (Sammelauftrag 1 ist ganz zusammengeführt, #11 bis #18).

Dieser Auftrag läuft ohne Thorsten, wie die beiden Läufe davor. Was gebaut wird, steht hier und in `docs/briefing-p0-bilder.md`.

## Was am Ende da sein soll

Vier Blöcke, in dieser Reihenfolge, jeder mit eigenem Branch und eigenem Pull Request:

| Block | Inhalt | Quelle |
|---|---|---|
| 0 | Zwei Kleinigkeiten: „1 Jahr“ und kaputte Adressen | dieser Auftrag |
| 1 | Entfernung zum Empfänger | dieser Auftrag |
| 2 | Bilder Teil 1: Speicher und Vorrat | `docs/briefing-p0-bilder.md` |
| 3 | Bilder Teil 2: das Bild in der Karte | ebenda |

Lieber drei Blöcke ganz als vier halb.

## Regeln für diesen Lauf

Es gelten die Regeln aus `docs/sammelauftrag-p0.md`, Abschnitt „Regeln für diesen Lauf“, unverändert:

- nichts nach `main`, kein Zusammenführen
- nur Beispieldaten, `BASEROW_TOKEN` leer, keine Vorschau auf Vercel
- entscheiden statt fragen, jede Entscheidung im Pull Request
- Texte wortgetreu aus den Textdateien, sonst ein sichtbarer Platzhalter
- Blöcke bauen aufeinander auf, alle Pull Requests zeigen auf `main`
- Belege gerendert und angesehen, Beispielkarten und Linkvorschauen je Block wie vorher
- die zwei Regeln aus dem Labor

Dazu für diesen Lauf:

- **Erlaubtes neues Paket:** `@vercel/blob`. Sonst keines.
- **Der echte Blob-Store ist für dich nicht erreichbar,** und du versuchst es nicht. Siehe Briefing.
- **Neue Geheimnisse gibt es nicht.** Brauchst du eines, lässt du den Schritt aus und meldest ihn.

---

## Block 0: Zwei Kleinigkeiten

### „1 Jahr“

- `docs/texte-geburtstag.md` hat jetzt `zahl.alter.eins`: „1 Jahr“, „1 year“, „1 año“.
- Bau die Einzahl ein. Danach bietet die Auswahl auch beim ersten Geburtstag das Alter an.

### Kaputte Adressen

- Adressen wie `/%FF` oder `/fuer/%FF` ergeben heute den Fehler 500, auf allen Seiten.
- **Soll:** 404, mit der vorhandenen Seite für unbekannte Links.
- Das ist die einzige Änderung in diesem Lauf, die jeden Kartenlink berührt. Deshalb: so klein wie möglich, und mit Beleg, dass gültige Links sich nicht ändern.
- **Beleg:** Statuscode vorher und nachher für fünf kaputte Adressen und für jeden Kurzlink der Beispieldaten, auch für alte Kürzel aus `KuerzelAlt` und für `/fuer/<kürzel>`. Dazu der Bildvergleich der Beispielkarten.
- Findest du keinen Weg, der gültige Links sicher unberührt lässt, lass es und schreib, warum.

## Block 1: Entfernung zum Empfänger

Heute zeigt eine Urlaubskarte „{n} km von zu Hause“, gerechnet zum Heimatort der Jankowskis aus `HEIMATORT`. Thorsten will die Entfernung zum Empfänger: wie weit die Karte von ihm weg ist.

- **Neues Feld „Wohnort des Empfängers“** in der Gestaltung einer Urlaubskarte. Thorsten tippt einen Ortsnamen.
- **Der Ortsdienst sucht den Ort.** Das ist die umgekehrte Richtung zu heute: vom Namen zur Lage. Bau sie in `lib/ortsdienst.ts` hinter dieselbe Schnittstelle, mit derselben Sparsamkeit: eine Anfrage, wenn Thorsten „suchen“ drückt, nie beim Tippen. Mehrere Treffer stehen als kurze Liste zur Wahl, mit Region und Land.
- **Gespeichert wird in der Einstellung der Karte:** Name des Orts und seine Lage, auf zwei Nachkommastellen gerundet. Keine Straße, keine Hausnummer. Tippt Thorsten eine Adresse, nimmst du nur den Ort daraus.
- **Auf der Karte steht nur die Entfernung,** auf 10 km gerundet. Der Wohnort und seine Lage stehen nie im Quelltext der Karte, in keiner Adresse und in keiner Anfrage an die KI.
- **Die Zeile der Seite „Zahlen“:**
  - Mit Wohnort: `zahl.entfernung.empfaenger` aus `docs/texte-urlaub.md`, also „{n} km von dir“ oder „von euch“.
  - Ohne Wohnort, mit `HEIMATORT`: wie heute `zahl.entfernung`.
  - Ohne beides: keine Zeile.
- „Empfänger übernehmen“ nimmt den Wohnort mit, wenn der neue Anlass der Urlaub ist.
- Unter 10 km gibt es keine Zeile. „0 km von dir“ sagt niemand.

**Abnahme:**

1. Wohnort gesucht, gewählt, gespeichert, neu geladen: Er steht noch da, mit gerundeter Lage.
2. Karte mit Wohnort: „{n} km von dir“ in allen drei Sprachen, „von euch“ bei mehreren. Karte ohne Wohnort: wie vorher.
3. Im Quelltext der Karte stehen weder der Name des Wohnorts noch seine Lage.
4. Ortsdienst abgeschaltet oder gestört: Das Feld sagt es in einem Satz, die Karte läuft ohne die Zeile.
5. Der Auftrag an die KI enthält den Wohnort nicht. Zeig den Auftrag.

## Blöcke 2 und 3: Eigene Bilder

Wie in `docs/briefing-p0-bilder.md`, je Teil ein Pull Request.

---

## Bericht

Wie im ersten Sammelauftrag: je Pull Request Stand, Abnahme, „Ohne Rückfrage entschieden“, „Für Thorsten“. Am Ende eine kurze Gesamtmeldung mit den Pull Requests und ihrer Reihenfolge.

## Dein erster Schritt

Hol den Stand von `main`. Lies diesen Auftrag, die Regeln in `docs/sammelauftrag-p0.md`, `docs/briefing-p0-bilder.md`, `docs/konzept-bilder.md`, `AGENTS.md` und die Textdateien für Urlaub und Geburtstag. Dann fang mit Block 0 an.
