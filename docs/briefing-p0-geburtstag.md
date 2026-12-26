# Briefing für p0: Geburtstagsgruß – der Tag als Stoff

**Status: Entwurf vom 25.12.2026, noch kein Auftrag.** Die Entscheidungen hat Thorsten am 25.12.2026 getroffen, sie stehen am Ende. Am 26.12.2026 hat er B3 geändert: Die Geburtstage laufen zuerst auf Baserow.

**Voraussetzungen:** `docs/briefing-p0-anlaesse-grundlage.md` ist ganz zusammengeführt. Von dort kommen der Anlass je Karte, „Empfänger übernehmen“, die Vorschlagsliste mit Häkchen, der Gruß aus der Vorgabe, der Baustein „Zahlen“, die freien Seiten und der Absender je Karte. Dieses Briefing baut davon nichts neu. Die Daten bleiben in Baserow: eine Tabelle, eine Zeile je Karte. Auf den Umzug zu Supabase wartet dieses Briefing nicht.

Es löst aus `docs/backlog.md` Punkt 2 ein, soweit er die Karte betrifft. Kalender und Erinnerung baut nicht p0, siehe „Was Claude übernimmt“.

## Worum es geht

Ein neuer Anlass: der Geburtstagsgruß. Sein Stoff ist der Tag. Die Karte zeigt, was den Tag besonders macht: wer ihn teilt, was an ihm Schönes geschah, was sich aus dem Datum rechnen lässt. Thorsten bekommt Vorschläge und wählt aus.

Aus dem Test vom 25.12.2026 mit drei Geburtstagen:

- Der Tag gibt genug her. Stark ist ein einzelner Aufhänger je Tag („Das Kino hat mit dir Geburtstag“), nicht die Liste.
- Die Namen bekannter Menschen mit demselben Geburtstag taugen als typografisches Material.
- Auswählen muss ein Mensch. Die rohen Listen enthielten auch Namen, mit denen niemand den Tag teilen will.
- „Selber Tag, selbes Jahr“ trägt selten.

Zwei Teile, je ein Pull Request:

1. **Tag und Zahlen:** Geburtstag erfassen, Anlass `geburtstag`, alles, was der Code selbst rechnet.
2. **Bezüge zum Tag:** Vorschläge aus einer Quelle, Auswahl, Übersicht nach nächstem Geburtstag.

## Was gilt

Alles aus „Was für alle Teile gilt“ in der Grundlage. Dazu:

- **Das Alter steht nie ungefragt auf einer Karte.**
- **Das Geburtsjahr steht nur dann im Quelltext der Kartenseite, wenn die Karte das Alter zeigt.** Alles in `KartenDaten` ist öffentlich lesbar.
- **Du erfindest keine Texte.** Gruß, Sprüche und Standardtexte liefert Thorsten in `docs/texte-geburtstag.md`.

---

## Teil 1: Tag und Zahlen

### T1 Der Geburtstag steht in der Zeile

- Der Geburtstag ist eine Angabe zur Person: Tag, Monat und, wenn bekannt, das Jahr. Das Jahr darf fehlen. Solange es in Baserow keine eigene Tabelle für Personen gibt, steht er in der Zeile der Karte.
- Neues Feld in Baserow: `Geburtstag`, einzeiliger Text, in der Form `TT.MM.` oder `TT.MM.JJJJ`, etwa `28.12.` oder `28.12.1970`. Leer heißt: nicht bekannt. Fehlt das Feld, meldet die Versandseite es wie andere fehlende Felder, und Geburtstagskarten lassen sich nicht anlegen. Siehe Entscheidung B5.
- „Empfänger übernehmen“ aus der Grundlage nimmt den Geburtstag mit.
- Steht dieselbe Person in mehreren Zeilen, etwa mit einer Weihnachtskarte und einer Geburtstagskarte, kann der Geburtstag dort verschieden gepflegt sein. Maßgeblich ist für jede Karte ihre eigene Zeile. Ein Abgleich zwischen Zeilen gehört nicht in dieses Briefing.
- Das Formular der Gestaltung zeigt und ändert den Wert. Ungültiges wird nicht gespeichert, der 30.2. etwa.
- Der 29.2.: Auf der Karte steht der 29.2. Für „nächster Geburtstag“ zählt in Jahren ohne Schalttag der 28.2. Sag im Plan, wenn du es anders lösen willst.

### T2 Der Anlass `geburtstag`

- Neuer Eintrag in der Liste der Anlässe.
- Im Auftakt steht groß der Name des Empfängers, wie bei Weihnachten.
- Schnee gibt es nicht.
- Die Karte gilt für einen bestimmten Geburtstag: neues Feld `fuerJahr` in der Einstellung. Beim Anlegen ist es das Jahr des nächsten Geburtstags.
- Gruß, Sprüche, Standard-Anschreiben, Titel und Linkvorschau kommen aus `docs/texte-geburtstag.md`.

### T3 Was der Code rechnet

Alles hier kommt aus dem Datum, nichts von der KI. Es erscheint in der Vorschlagsliste aus S2 der Grundlage ohne den Hinweis „nicht geprüft“.

| Inhalt | Braucht das Jahr | Beispiel |
|---|---|---|
| Datum | nein | „28.12.“ |
| Sternzeichen | nein | „Steinbock“ |
| Alter am Geburtstag | ja | „56“ |
| Wochentag der Geburt | ja | „an einem Montag geboren“ |
| gelebte Tage am Geburtstag | ja | eine Zahl mit Tausenderpunkt |

- Das Sternzeichen kommt aus einer festen Tabelle. Die Grenzen verschieben sich je nach Jahr um einen Tag. Liegt der Geburtstag auf einem Grenztag oder direkt daneben, sagt das Formular das, und Thorsten wählt.
- Die Namen der Sternzeichen und die Sätze um die Zahlen stehen je Sprache im Wörterbuch.
- Gerechnet wird mit Kalendertagen, ohne Zeitzonen.

### T4 Das Alter

- Schalter „Alter zeigen“ in der Gestaltung, Vorgabe aus. Ohne Jahr ist er gesperrt.
- Ohne den Schalter erscheinen Alter, Wochentag der Geburt und gelebte Tage nirgends, auch nicht in Vorschlägen der KI. Aus allen dreien lässt sich das Alter ablesen.
- Der Auftrag an die KI nennt das Alter nur mit dem Schalter.
- Siehe Entscheidung B2.

### T5 Die Seite „Zahlen“

- Groß steht das Datum. Mit „Alter zeigen“ kann Thorsten stattdessen das Alter groß setzen.
- Darunter laufen die Zeilen aus T3, die er angehakt hat.

### Abnahme Teil 1

1. Drei Geburtstagskarten durchgespielt: ohne Jahr, mit Jahr und Alter aus, mit Jahr und Alter an. Bei 390 × 664 und 390 × 844: Format gefüllt, Fußkante gehalten.
2. Bei „Alter aus“ steht im Quelltext der Kartenseite kein Geburtsjahr, kein Alter, kein Wochentag der Geburt und keine Zahl gelebter Tage.
3. Wochentag und gelebte Tage stimmen für fünf Daten, die du von Hand nachgerechnet hast, darunter ein 29.2. und ein Datum vor 1970.
4. Ein Geburtstag auf einem Grenztag der Sternzeichen ergibt den Hinweis.
5. Eine Geburtstagskarte zeigt an keiner Stelle „Weihnachten“.
6. Weihnachtskarten und Beispielkarten sind bildgleich mit vorher.
7. Ohne die Felder `Geburtstag` und `Vorgaenger` in Baserow meldet die Versandseite, was fehlt. Weihnachtskarten laufen dabei wie bisher.
8. `tsc` und `next build` laufen sauber.

---

## Teil 2: Bezüge zum Tag

### T6 Was der Tag liefert

Der Tag füllt die Arten von Inhalten aus S1 der Grundlage:

| Inhalt | Was | Wohin |
|---|---|---|
| **Stichworte** | Namen bekannter Menschen, die am selben Tag in einem anderen Jahr geboren sind | Kugel, Kreis, Textbaum |
| **Sätze** | ein Aufhänger aus einem Ereignis des Tages, etwa „Das Kino hat mit dir Geburtstag.“ | als Spruch einer Szene wählbar |
| **Stichworte, eigene Gruppe** | Menschen, die am selben Tag im selben Jahr geboren sind. Nur mit Jahr und nur mit „Alter zeigen“. | wie oben |

- In der Kugel steht der Name des Empfängers schon heute in der Akzentfarbe. Zwischen den Namen der anderen ist das genau das gewünschte Bild. Prüfe, dass er auch mit acht fremden Namen der einzige in Akzent bleibt.
- In der Liste steht zu jedem Namen Jahr und Beruf, damit Thorsten weiß, wen er anhakt. Auf die Karte kommt nur der Name.
- Der Gruß kommt nicht vom Tag, sondern aus Thorstens Texten.

### T7 Woher die Vorschläge kommen

Die KI darf Geburtstage und Ereignisse nicht aus dem Gedächtnis nennen. Das ist die Art Fakt, die sie erfindet.

- Quelle ist die Tagesseite der Wikipedia in der Sprache der Karte, etwa „28. Dezember“. Der Server holt ihren Text und hält ihn im Zwischenspeicher.
- Die KI bekommt diesen Text als Material und wählt nur daraus. Sie ergänzt nichts. Zu jedem Vorschlag gibt sie die Zeile der Quelle wörtlich zurück, und der Code prüft, dass diese Zeile im Text steht. Was dort nicht steht, fällt weg.
- Die Aufhänger formuliert die KI aus einem Ereignis der Seite. Thorsten kann jeden Satz ändern.
- Auswahlregel für die KI: Kunst, Musik, Film, Literatur, Wissenschaft, Sport, Erfindungen, Uraufführungen, Entdeckungen. Keine Kriege, Anschläge, Unglücke und Todesfälle. Keine Menschen, die vor allem für Verbrechen oder Gewaltherrschaft bekannt sind. Das ist ein Filter, keine Gewähr.
- Alle Vorschläge tragen den Hinweis „nicht geprüft“ und den Link zur Tagesseite.
- Prüfe im Plan, über welchen Zugang die Tagesseite zuverlässig zu holen ist, und halte dich an die Nutzungsregeln der Wikimedia-Schnittstellen. Ein Abruf aus Claude heraus am 25.12.2026 fand die Tagesseite selbst, aber nicht den Feed „On this day“ für Deutsch.
- Siehe Entscheidung B1.

### T8 Übersicht

Für den Filter „Geburtstag“ in der Versandübersicht:

- Neue Spalten „Geburtstag“ und „in … Tagen“.
- Vorgabe der Sortierung: der nächste Geburtstag zuerst.
- Zeilen, deren Geburtstag in den nächsten 14 Tagen liegt und die noch nicht verschickt sind, sind hervorgehoben. Nicht nur über Farbe.
- Haben mehrere Zeilen denselben Tag, steht das als Hinweis in der Zeile: „teilt den Tag mit …“. Der Hinweis ist nur für Thorsten. Auf eine Karte kommt ein Name aus dem eigenen Kreis nie von selbst. Siehe Entscheidung B6.

### T9 Jedes Jahr eine Karte

- Ein Geburtstagsgruß gilt für ein Jahr. Im nächsten Jahr entsteht für dieselbe Person eine neue Zeile mit eigenem Link. Die alte bleibt, wie sie verschickt wurde.
- Die neue Zeile entsteht aus der alten: Name, Typ, Sprache, Telefon, Link, Notiz und Geburtstag wandern mit, dazu die Gestaltung als Ausgangspunkt, also Schrift, Farben und Seiten. Nicht den Stoff und nicht `fuerJahr`. Kürzel, Status, Zeitpunkte, Aufrufe und Antwort bleiben leer.
- Neues Feld in Baserow: `Vorgaenger`, einzeiliger Text. Es trägt die Nummer der Zeile, aus der die Karte entstanden ist. Daran erkennt die App, welche Karten zur selben Person gehören. Siehe Entscheidung B7.
- Die Übersicht zeigt im Filter „Geburtstag“ je Kette nur die jüngste Karte, also die für den nächsten Geburtstag. Frühere Karten sind von dort erreichbar.
- Die alte Zeile wird dabei nie geändert.
- Siehe Entscheidungen B4 und B7.

### Abnahme Teil 2

1. Für drei Tage je Sprache: Jeder angezeigte Vorschlag steht wörtlich auf der Tagesseite. Beleg: Vorschlag und Quellzeile nebeneinander.
2. Ein Lauf, in dem die KI etwas zurückgibt, das nicht im Text steht: Der Vorschlag fällt weg. Geprüft mit einer gestellten Antwort.
3. Kein Vorschlag erscheint auf einer Karte, ohne angehakt zu sein.
4. Die Kugel mit dem Namen des Empfängers und acht fremden Namen, bei 390 × 664 und 390 × 844: nur sein Name in Akzent, Format gefüllt.
5. Bei „Alter aus“ gibt es die Gruppe „selber Tag, selbes Jahr“ nicht.
6. Die Übersicht sortiert über den Jahreswechsel richtig: Am 28.12. steht der 2.1. vor dem 30.6. Von einer Person mit Karten aus zwei Jahren zeigt sie nur die jüngste, und das Anlegen der zweiten hat die erste Zeile nicht geändert. Geprüft mit den Beispieldaten.
7. Ohne `OPENROUTER_API_KEY` und ohne Netz zur Quelle bleibt die Karte baubar: Zahlen aus T3 und getippte Inhalte.
8. Weihnachtskarten und Beispielkarten sind bildgleich mit vorher. `tsc` und `next build` laufen sauber.

---

## Was Claude übernimmt, nicht p0

Der Kalender bleibt außerhalb der App. Die App bekommt keine Anmeldung bei Google.

- Thorstens Geburtstage liegen in einem eigenen Kalender, 94 Termine mit Name und oft dem Jahr im Titel.
- Ein Skill in Claude liest diesen Kalender, schlägt Geburtstage für die Zeilen vor und trägt sie nach Thorstens Ja über den Baserow-Connector in das Feld `Geburtstag` ein.
- Derselbe Skill trägt verschickte Grüße in die Beschreibung des Kalendertermins ein und erinnert vor einem Geburtstag.

Für p0 folgt daraus nur eines: Das Feld `Geburtstag` und seine Form aus T1 sind die Schnittstelle zu diesem Skill. Ändere sie nach der Freigabe des Plans nicht ohne Rückfrage.

## Nicht in diesem Briefing

- Kalender, Erinnerung, Zurückschreiben in den Kalender
- Fotos in der Schrift (`docs/konzept-bilder.md`)
- alles, was in der Grundlage steht

## Entscheidungen

Von Thorsten am 25.12.2026 entschieden. B3 hat er am 26.12.2026 geändert, B5 und B7 folgen daraus.

| Nr. | Frage | Entschieden |
|---|---|---|
| B1 | Quelle der Bezüge zum Tag | Die Tagesseite der Wikipedia. Die KI wählt nur daraus. |
| B2 | Alter auf der Karte | Nur mit Schalter, Vorgabe aus. |
| B3 | Zeitpunkt | Zuerst auf Baserow, ohne auf den Umzug zu Supabase zu warten. Geändert am 26.12.2026. |
| B4 | Jedes Jahr eine neue Karte je Person | Ja, mit der Gestaltung des Vorjahrs als Ausgangspunkt. |
| B5 | Wo der Geburtstag steht | Folgt aus B3: als Textfeld `Geburtstag` in der Zeile der Karte, in der Form `TT.MM.` oder `TT.MM.JJJJ`. |
| B6 | Namen aus dem eigenen Kreis, die den Tag teilen | Nur als Hinweis für Thorsten in der Übersicht, nie von selbst auf einer Karte. |
| B7 | Woran die App Karten derselben Person erkennt | Folgt aus B3: am Textfeld `Vorgaenger` mit der Nummer der Zeile, aus der die Karte entstanden ist. Vorschlag von Claude, Thorsten kann widersprechen. |

## Was Thorsten noch liefert

- die Felder `Geburtstag` und `Vorgaenger` in Baserow, beide einzeiliger Text (vor Teil 1)
- `docs/texte-geburtstag.md`: Gruß, Sprüche, Standard-Anschreiben, Titel und Text der Linkvorschau, die zwölf Sternzeichen, die Sätze um die Zahlen, je Sprache
- Prüfung am iPhone

## Dein erster Schritt

Lies dieses Briefing, die Grundlage und `docs/backlog.md` Punkt 2. Schreib für Teil 1 einen Plan mit deinen offenen Fragen und warte auf die Freigabe. Teil 2 planst du erst, wenn Teil 1 abgenommen ist.
