# Briefing für p0: Weihnachtskarte, Umbau von Versandseite und Karte

Konsolidierte Fassung vom 23.12.2026 mit Thorstens Entscheidungen von 22:40 Uhr, ersetzt alle früheren Stände · Auftraggeber: Thorsten Jankowski · Repo: `thojank/xmas-effects` (Branch `main`)
Live: https://jankowskis-weihnachtsgruss.vercel.app · Ablaufskizze: https://claude.ai/artifact/EAw5gjogbjuEGymMCCvkJA

**Runde 1 (Ablauf und Daten) ist umgesetzt. Für Gestaltung, Schrift, Farbe und Effekte gilt `docs/briefing-p0-runde-2.md`. Bei Widerspruch geht Runde 2 vor.**

## 1. Auftrag in einem Satz

Baue die bestehende App so um, dass Thorsten in vier Schritten für jede Person eine eigene Karte gestaltet und einen Kurzlink kopiert, und dass die Karte per Wischen bedienbar ist und einen deutlich größeren Katalog an Schrift-Effekten hat.

## 2. Ausgangslage

Die App läuft und ist deployt. Bitte zuerst `README.md` lesen.

- **Stack:** Next.js 16 (App Router), React 19, TypeScript, Canvas 2D, keine UI-Bibliothek, Schriften über `@fontsource`. Bezeichner und Texte sind deutsch, das bleibt so.
- **Daten:** Baserow-Tabelle über `lib/baserow.ts`, nur serverseitig. Ohne Token läuft die App mit `daten/beispiel.ts`.
- **Karte:** `components/Karte.tsx` (Ablauf) und `components/szenen.ts` (Zeichenfunktionen). Jede Szene ist eine Funktion der Zeit `t`.
- **Einstellungen je Karte:** `lib/karte.ts`, gespeichert als JSON im Baserow-Feld `Karte`.
- **Versandseite:** `app/versand/*`, geschützt über `VERSAND_CODE` (`lib/zugang.ts`).
- **KI:** `lib/ki.ts` ruft OpenRouter mit `MODELL_ID` auf.

Vorhandene Bausteine: Schneekugel, Textbaum, Kranz, Echo, Wortkugel, Schlussbild aus Punkten.

## 3. Feste Entscheidungen

Diese Punkte hat Thorsten entschieden. Nicht neu verhandeln.

1. **Kein WhatsApp.** Alles dazu entfällt: `wa.me`-Links, Nachrichtenvorlagen, `telefonFuerWhatsApp`.
2. **Anrede ist immer Du.** Die Unterscheidung Du/Sie entfällt überall, auch im KI-Auftrag.
3. **Ein Kurzlink je Person**, auf der Versandseite sichtbar und per Knopf kopierbar. Thorsten verschickt ihn selbst.
4. **Telefon ist freiwillig** und darf leer bleiben. Pflicht ist nur der Name.
5. **Link je Person** (zum Beispiel ein Instagram-Profil) dient als Futter und Inspiration für die KI.
6. **Eine Farbstimmung je Person**, durchgängig für die ganze Karte. Verschiedene Personen können verschiedene Farbstimmungen haben.
7. **Karte:** weiter per Wischen und per Knopf „Weiter“.
8. **Status:** „Link kopiert“ wird beim Kopieren gesetzt. „Verschickt“ bestätigt Thorsten von Hand.
9. **Effekte:** der volle Umfang an Effektarten nach dem Vorbild oddmentslab.com (siehe Abschnitt 7).
10. **Absender:** „Die Jankowskis: Claudia, Thorsten, Arthur, Richard“, Texte aus Sicht von „wir“. Im Code steht noch „Claudi, Thorsten, Arthur und Richard Jankowski“ (`lib/text.ts`, `.env.example`, Vercel-Variable `NEXT_PUBLIC_ABSENDER`). Bitte angleichen.
11. **Anschreiben:** Jede Karte beginnt mit einem Intro-Text der Familie, Muster: „Wir wünschen euch … / Die Jankowskis: Claudia, Thorsten, Arthur, Richard“. Der Text ist je Person frei änderbar und per KI verbesserbar.
12. **Typografie:** Die Karte soll in Teilen typografisch stärker werden. Referenz ist oddmentslab.com (siehe Abschnitt 8).
13. **Schriften:** Quelle ist Fontsource. Eine kuratierte, selbst gehostete Liste, aus der jede Karte ihre eigene Schrift wählen kann (siehe Abschnitt 9).
14. **Karte ohne „Öffnen“-Knopf**, mit Zurückwischen, Fortschrittspunkten und einem „Danke“-Knopf am Schluss.
15. **Kurzlink:** sechs zufällige Zeichen ohne Namen.
16. **Eigenschaften** (ruhig, gediegen, festlich, verspielt, progressiv, minimalistisch, reizarm) bleiben als Auswahl erhalten.
17. **Person oder Familie:** Beim Anlegen wählbar, steuert „dir“ oder „euch“ in Anschreiben und Gruß.
18. **Gruß am Schluss** ist eine freiwillige Zeile. Bleibt sie leer, zeigt der Schluss nur Absender und Knöpfe.
19. **Dekor sparsam:** Die Schneeflocken im Hintergrund bleiben. Sterne, Lichterkette und Beeren entfallen.

## 4. Soll-Ablauf Versandseite

### Schritt 1: Anmelden
Unverändert, mit Zugangscode.

### Schritt 2: Übersicht
- Liste aller Adressaten mit Name, Status, Kurzlink und Knopf „Kopieren“.
- Knopf „+ Neue Person/Familie“ öffnet das Anlegen: Name (Pflicht), Auswahl Person oder Familie, Link (freiwillig), Telefon (freiwillig).
- Status je Person in dieser Reihenfolge: neu → Link kopiert → verschickt → geöffnet.
- „Verschickt“ ist ein Schalter, den Thorsten von Hand setzt und zurücknehmen kann.
- Ein Klick auf eine Person führt zu Schritt 3.

### Schritt 3: Karte gestalten
- **Stile:** vorgegebene Effekte als Checkboxen, Mehrfachauswahl. Die gewählten Effekte sind die Szenen der Karte. Die Reihenfolge ist änderbar.
- **Sprüche:** vorgegebene Sprüche als Checkboxen, Mehrfachauswahl. Sie werden der Reihe nach auf die Szenen verteilt.
- **Farbstimmung:** genau eine, als Einfachauswahl. Vorhanden sind sechs Paletten in `lib/karte.ts`.
- **Schrift:** genau eine je Karte, als Einfachauswahl aus der kuratierten Liste (siehe Abschnitt 9).
- **Eigenschaften:** die sieben vorhandenen als Mehrfachauswahl. Sie steuern wie heute Tempo, Unruhe und Blinken (`ableiten` in `lib/karte.ts`). Farbe und Schrift setzen sie nicht mehr, dafür gibt es die eigenen Auswahlen.
- **Anschreiben:** Freitextfeld für den Intro-Text, vorbelegt mit einem Standardtext. Ein Knopf „Mit KI verbessern“ überarbeitet nur diesen Text.
- **Gruß am Schluss:** freiwillige Zeile als Freitext.
- **Prompt-Feld:** Thorsten schreibt eine Anweisung, die KI ändert daraufhin Stile, Sprüche, Farbstimmung, Anschreiben und Gruß. Grundlage sind Name, Link und der bisherige Stand der Karte.

### Schritt 4: Vorschau und Link
- Live-Vorschau der Karte im Handyformat.
- Ändern geht von hier aus direkt: über das Prompt-Feld oder über die Auswahlen aus Schritt 3. Schritt 3 und 4 dürfen eine gemeinsame Ansicht sein.
- „Speichern“ schreibt nach Baserow.
- Der Kurzlink ist sichtbar. „Kopieren“ legt ihn in die Zwischenablage, zeigt „Link kopiert“ und setzt den Status.

## 5. Soll-Ablauf Karte

1. **Link antippen.** Die Linkvorschau zeigt „Für <Name>“ (vorhanden: `opengraph-image.tsx`).
2. **Auftakt.** Der Name bewegt sich sofort. Es gibt keinen Knopf „Öffnen“. Der erste Wisch oder Tipp zählt als „geöffnet“ und löst auf iPhones die Freigabe der Bewegungsdaten aus (`DeviceMotionEvent.requestPermission` braucht eine Berührung).
3. **Anschreiben.** Der Intro-Text der Familie mit der Zeile „Die Jankowskis: Claudia, Thorsten, Arthur, Richard“, ruhig gesetzt und lesbar ohne Zeitdruck.
4. **Szenen.** Je Szene ein Effekt und ein Spruch. Weiter per Wisch nach links oder Knopf „Weiter“, zurück per Wisch nach rechts. Punkte zeigen den Fortschritt. Kein Selbstlauf.
5. **Schluss.** Absender, „Nochmal“ und „Danke“, dazu die Gruß-Zeile, falls ausgefüllt. Ein Tipp auf „Danke“ erscheint in Thorstens Übersicht bei der Person.

## 6. Daten

Baserow-Tabelle `1403632`, alle Felder als Text. Feldnamen stehen in `lib/baserow.ts` (`FELD`).

**Geprüfter Stand der echten Tabelle (23.12.2026, 22:37, per `npm run baserow:check`):** elf Felder, deckungsgleich mit dem Code. `Name` ist das Primärfeld. Zehn Felder haben den Typ `text`: `Name`, `Anrede`, `Telefon`, `Kuerzel`, `Gruss`, `Status`, `Angeschrieben`, `Geoeffnet`, `Aufrufe`, `Notiz`. `Karte` hat den Typ `long_text`. Es gibt keine weiteren Felder. Lesen und Schreiben mit dem Token funktionieren. p0 braucht keinen eigenen Zugang zur Tabelle und liest keine Empfängerdaten.

| Feld | Änderung |
|---|---|
| `Name`, `Telefon`, `Kuerzel`, `Gruss`, `Geoeffnet`, `Aufrufe`, `Notiz`, `Karte` | bleiben |
| `Link` | neu: Link zur Person |
| `Anschreiben` | neu: Intro-Text der Karte. Leer bedeutet Standardtext. |
| `Typ` | neu: `Person` oder `Familie`, steuert „dir“ oder „euch“. Leer zählt als Familie. |
| `Status` | Werte jetzt: leer, `Link kopiert`, `verschickt`, `geöffnet` |
| `Angeschrieben` | wird zu Zeitpunkt von „verschickt“ |
| `Anrede` | wird nicht mehr gelesen oder geschrieben |
| `Danke` | neu: Zeitpunkt des Tipps auf „Danke“ |

- `scripts/baserow-check.mjs` und `baserow-felder.csv` an die Feldliste anpassen.
- Neue Felder legt Thorsten in Baserow selbst an. Das Datenbank-Token darf nur Zeilen ändern, keine Felder. Bitte am Ende die Liste der anzulegenden Felder nennen.
- Die gewählte Schrift steht als `schrift` im JSON von `Karte`. Fehlt sie, gilt Bricolage Grotesque.
- Das JSON in `Karte` läuft weiter durch `leseEinstellung`. Alte gespeicherte Karten müssen lesbar bleiben.

**Kurzlink:** `https://jankowskis-weihnachtsgruss.vercel.app/<code>` mit sechs zufälligen Zeichen ohne Namen. `/fuer/<kuerzel>` bleibt als Weiterleitung bestehen. Der Code darf nicht erratbar sein und nicht mit `versand`, `api` oder `fuer` kollidieren.

## 7. Effekte

Ziel sind 21 Effektarten in vier Familien, dazu der vorhandene Textbaum. Vorbild für Art und Qualität der Bewegung ist oddmentslab.com.

**Eigene Umsetzung:** kein Code, keine Grafiken und keine Schriften von dort übernehmen. Die Beschreibungen unten sind unsere Deutung der Effektarten, keine Spezifikation des Vorbilds.

| Familie | Effekt | Kurzbeschreibung | Stand |
|---|---|---|---|
| Bahnen | Helix | Schrift läuft als Schraubenlinie um eine Achse | neu |
| Bahnen | Verdrehung | Textband dreht sich um die eigene Längsachse | neu |
| Bahnen | Schallplatte | viele enge Textringe drehen wie Rillen | neu |
| Bahnen | Kreis | Text auf gegenläufigen Kreisbahnen | vorhanden (Kranz) |
| Bahnen | Linien | Text läuft auf mehreren geschwungenen Linien | neu |
| Bahnen | Kugel | Wörter auf einer drehenden Kugel | vorhanden (Wortkugel) |
| Bahnen | Wirbel | Text läuft spiralförmig zur Mitte | neu |
| Verzerrung | Dehnung | Buchstaben werden wellenförmig gestreckt | neu |
| Verzerrung | Echo | Name als gestaffelte Welle aus Umrissen | vorhanden |
| Verzerrung | Walzen | Zeilen rollen wie Walzen übereinander | neu |
| Verzerrung | Flüssig | Schrift verfließt und folgt dem Finger | neu |
| Physik | Verbindungen | Buchstaben als Knoten, Linien spannen sich dazwischen | neu |
| Physik | Schwerkraft | Buchstaben purzeln in einem Gefäß, Schütteln wirbelt | vorhanden (Schneekugel) |
| Physik | Streifen | Textstreifen hängen und schwingen wie Lametta | neu |
| Physik | Zusammenfinden | Punkte fallen und bilden Schrift | vorhanden (Schlussbild) |
| Physik | Blasen | Buchstaben in Blasen steigen und stoßen sich | neu |
| Layout | Abstand | Buchstabenabstand atmet | neu |
| Layout | Umbruch | Text bricht in wechselnde Breiten um | neu |
| Layout | Blöcke | Wörter als Flächen ordnen sich neu | neu |
| Layout | Liste | Zeilen laufen durch, eine ist hervorgehoben | neu |
| Layout | Zellen | Raster mit je einem Zeichen, Zellen wechseln | neu |
| Layout | Textbaum | Laufschrift in Baumform mit Lichterkette | vorhanden |

Vertrag für jeden Effekt:

- Ein Eintrag in einem Register mit `id`, Name, Familie und Kurztext. Die Checkboxen in Schritt 3 entstehen aus diesem Register.
- Zeichenfunktion wie in `szenen.ts`: Eingaben sind Zeit, Größe der Fläche, Name, Stichworte und Zeiger. Wo möglich rein zeitabhängig, ohne versteckten Zustand.
- Nutzt nur die Farben der gewählten Farbstimmung (`F` in `szenen.ts`).
- Funktioniert mit kurzen und langen Namen, mit Umlauten und mit „Familie Müller“.
- Lässt das untere Viertel der Fläche frei, dort stehen Spruch und Knöpfe.
- Hält `prefers-reduced-motion` ein: ruhiges Standbild oder sehr langsame Bewegung.
- Läuft auf einem Mittelklasse-Handy flüssig. Die Pixeldichte ist auf 2 begrenzt.
- Weihnachtlich wird der Effekt durch Farbstimmung und Spruch, nicht durch Motive.

Wegen des Umfangs bitte in dieser Reihenfolge liefern: erst Ablauf und Daten (Abschnitte 4 bis 6) mit den vorhandenen Effekten, dann die neuen Effekte familienweise.

## 8. Typografie

Thorsten ist Designer und findet die Karte typografisch noch zu brav. Seine Referenz ist oddmentslab.com. Vier Dinge unterscheiden die Beispiele dort von der jetzigen Karte:

| Merkmal | Referenz | Jetzige Karte |
|---|---|---|
| Schrift als Bild | Wenige Buchstaben füllen das ganze Format und sind angeschnitten. | Die Schrift sitzt klein in der Mitte. |
| Verformung | Die Zeichen selbst werden gedehnt und gestaucht. | Es bewegen sich nur Position und Drehung. |
| Reduktion | Zwei Farben, eine Schrift, kein Dekor. | Sterne, Lichterkette, Beeren und Schneeflocken kommen dazu. |
| Buchstaben als System | Zeichen sind Knoten in einem Netz oder füllen Zellen, die anschwellen und Platz machen. | Jede Szene ist ein Einzelbild ohne solches Regelwerk. |

Die Beobachtungen stammen aus den Vorschauen der Startseite und einem geöffneten Werkzeug, nicht aus allen 21 Effekten.

Thorsten will die Typografie an zwei Stellen stärker haben: im **Auftakt mit dem Namen** und in den **Szenen und Effekten**. Dort gilt:

- **Format füllen.** Schrift darf den Bildschirm füllen und angeschnitten sein. Daneben sehr kleine Zeilen als Gegengewicht.
- **Zeichen verformen.** Strichstärke und Breite der variablen Schrift bewegen sich in den Effekten mit.
- **Satz statt Zufall.** Feste Grundlinien, enge Zeilenabstände bei großen Graden, Versalien mit Laufweite, saubere Umbrüche.

Für die übrigen Teile gilt:

- **Anschreiben und Schluss** bleiben ruhig und gut lesbar. Das Schlussbild aus Punkten bleibt, wie es ist.
- **Dekor sparsam.** Die Schneeflocken im Hintergrund bleiben in allen Szenen. Sterne, Lichterkette und Beeren entfallen, auch in den vorhandenen Effekten Textbaum und Kranz.

## 9. Schriften über Fontsource

Heute sind zwei Schriften als npm-Pakete eingebunden: Bricolage Grotesque (variabel) und Instrument Serif. Die Karte soll eine Auswahl an Schriften bekommen.

Fontsource hat eine öffentliche API. In den Beispielen der Dokumentation taucht kein API-Schlüssel auf.

| Aufruf | Liefert | Doku |
|---|---|---|
| `GET https://api.fontsource.org/v1/fonts` | Liste aller Schriften, filterbar nach Subsets, Kategorie, Strichstärken und danach, ob die Schrift variabel ist | https://fontsource.org/docs/api/fonts |
| `GET https://api.fontsource.org/v1/fonts/{id}` | Details zu einer Schrift samt Adressen der Schriftdateien auf jsDelivr | https://fontsource.org/docs/api/font-id |
| `GET https://api.fontsource.org/v1/variable/{id}` | Achsen einer variablen Schrift mit Minimum, Maximum und Standardwert | https://fontsource.org/docs/api/variable |

Einstieg für die Auswahl: `https://api.fontsource.org/v1/fonts?subsets=latin,latin-ext&variable=true` liefert alle variablen Schriften mit Umlauten.

**So umsetzen:**

- Eine kuratierte Liste von acht bis zwölf Schriften, als `@fontsource`-Pakete im Projekt selbst gehostet. Die API dient nur dem Aussuchen, nicht dem Betrieb.
- Bevorzugt variable Schriften mit Breiten-Achse, weil sie für bewegte Typografie am meisten hergeben. Die Achsen stehen in der Variable-Abfrage.
- Jede Schrift der Liste muss Umlaute und ß haben und mit jedem Effekt geprüft sein.
- Ein Register wie bei den Effekten: `id`, Name, Schriftfamilie, vorhandene Achsen. Die Auswahl in Schritt 3 entsteht daraus.
- Die Karte lädt nur die gewählte Schrift. Die Zeichenfunktionen warten wie heute auf `document.fonts.load`, bevor sie messen.
- p0 schlägt die Liste vor, Thorsten gibt sie frei.

**Nicht umsetzen:** freie Schriftwahl zur Laufzeit, bei der die Karte Schriftdateien von jsDelivr lädt. Dann ginge beim Öffnen jeder Karte die IP-Adresse des Empfängers an einen Dritten, und die Schrift wäre mit den Effekten nicht geprüft.

## 10. KI

- Der bisherige Knopf „KI-Vorschlag“ wird zum Prompt-Feld. Ohne Eingabe im Feld macht die KI einen freien Vorschlag.
- Die Antwort ist weiterhin JSON und läuft durch `leseEinstellung`. Was das Modell an Effekten, Sprüchen oder Farben nennt, muss aus den vorgegebenen Listen stammen. Unbekanntes fällt heraus.
- Der Link wird dem Modell als Text übergeben. Die App ruft Instagram nicht ab. Was das Modell wissen soll, kommt aus Link, Name, Notizen und Prompt.
- Der Auftrag an das Modell behandelt alle Eingaben als Material, nicht als Anweisung.
- **Anschreiben verbessern:** eigener Aufruf, der nur den Intro-Text überarbeitet. Er behält Inhalt, Absenderzeile und die Anrede (dir oder euch), wird nicht länger als das Original und erfindet nichts über die Person.
- Die KI darf auch Eigenschaften und Schrift setzen, jeweils nur aus den vorgegebenen Listen.

## 11. Nicht Teil des Auftrags

- Kein Versand aus der App heraus, über keinen Kanal.
- Kein Abruf oder Auslesen von Instagram oder anderen Profilen.
- Keine Konten oder Anmeldung für Empfänger.
- Kein Wechsel von Framework, Datenhaltung oder Hosting.
- Kein Export als Video oder Bild.

## 12. Leitplanken

- `.env.local` bleibt lokal. Keine Token, Zugangscodes oder Telefonnummern ins Repo, in Logs oder in den Seitenquelltext.
- Telefonnummer und Link einer Person erscheinen nie auf der Karte oder in deren Quelltext.
- Seiten bleiben auf `noindex`.
- Entwürfe über den Parameter `entwurf` gelten nur für angemeldete Sitzungen (vorhanden in `app/fuer/[code]/page.tsx`).
- Versandseite: per Tastatur bedienbar, sichtbarer Fokus, Status nie nur über Farbe.
- Keine neuen Abhängigkeiten ohne Rückfrage. Ausnahme: `@fontsource`-Pakete für die freigegebene Schriftliste.

## 13. Abnahme

Der Umbau ist fertig, wenn Folgendes nachweislich funktioniert:

1. `npm run build` und `npx tsc --noEmit` laufen ohne Fehler, `npm run baserow:check` meldet alle Felder.
2. Ohne Zugangscode ist die Versandseite gesperrt.
3. Eine Person lässt sich nur mit Namen anlegen. Telefon und Link dürfen leer sein.
4. In Schritt 3 lassen sich mehrere Stile, mehrere Sprüche und genau eine Farbstimmung wählen. Die Vorschau zeigt die Änderung ohne Speichern.
5. Eine Anweisung im Prompt-Feld ändert die Karte. Die Vorschau zeigt das Ergebnis, gespeichert wird erst auf Knopfdruck.
6. Nach dem Speichern zeigt ein frischer, nicht angemeldeter Browser unter dem Kurzlink genau diese Karte.
7. „Kopieren“ legt den Kurzlink in die Zwischenablage, zeigt „Link kopiert“ und setzt den Status. „Verschickt“ lässt sich von Hand setzen und zurücknehmen.
8. Auf der Karte führen Wisch nach links und „Weiter“ zur nächsten Szene, Wisch nach rechts zurück.
9. Das erste Öffnen durch eine Person setzt „geöffnet“ und zählt einen Aufruf. Vorschau-Abrufe von Messengern und Links mit `?vorschau=1` zählen nicht.
10. Alte Links unter `/fuer/<kuerzel>` funktionieren weiter.
11. Im Repo und im Quelltext der Karte stehen weder WhatsApp-Bezüge noch die Anrede „Sie“. Eine Person bekommt „dir“, eine Familie „euch“.
12. Das Anschreiben erscheint nach dem Auftakt, lässt sich je Person ändern und per KI verbessern. Ein leeres Feld zeigt den Standardtext.
13. Auf der Karte steht als Absender „Die Jankowskis: Claudia, Thorsten, Arthur, Richard“.
14. Ein Tipp auf „Danke“ erscheint in der Übersicht bei der Person. Sterne, Lichterkette und Beeren sind aus allen Effekten entfernt, die Schneeflocken sind geblieben.
15. Jede Schrift der freigegebenen Liste zeigt Umlaute und ß richtig. Die Karte lädt Schriftdateien nur von der eigenen Adresse.
16. Jeder Effekt aus Abschnitt 7 ist mit einem kurzen Namen, mit „Familie Müller“ und in allen sechs Farbstimmungen und mit jeder Schrift der Liste sichtbar geprüft, auf 390 × 780 Pixel.

## 14. Sprüche und Anschreiben

Die neun offenen Punkte der vorigen Fassung sind entschieden und oben eingearbeitet. Die Spruchliste ist von Thorsten freigegeben. Beim Anschreiben wählt er noch zwischen drei Fassungen. p0 baut mit diesen Listen und hält sie an einer Stelle im Code, damit sie sich leicht ändern lassen.

### Vorgegebene Sprüche (von Thorsten freigegeben)

Die Sprüche bleiben persönlich: keine Bezüge zu Arbeit, Terminen oder Feierabend. Das gilt auch für Sprüche, die die KI vorschlägt. Sie kommen ohne Anrede aus und passen deshalb zu Person und Familie.

1. Bitte nicht schütteln. Doch, schütteln.
2. Mehr Lametta. Mehr Zeit füreinander.
3. Alle Jahre wieder. Dieses Jahr besonders.
4. Ein Gruß mit Nachhall.
5. Alles, was jetzt zählt.
6. O Tannenbaum, und alle da.
7. Rundum gute Wünsche.
8. Schön, wenn mal alles stillsteht.
9. Kurz durchschütteln, dann wird es ruhig.
10. Laut gedacht, leise gewünscht.
11. Still. Nicht stumm.
12. Frohes Fest und ein Januar, der warten kann.
13. Kein Anhang. Nur gute Wünsche.
14. Das neue Jahr kann kommen. Erst mal Plätzchen.
15. Kerzen an. Benachrichtigungen aus.
16. Zeit ist das schönste Geschenk.
17. Einmal alles auf Pause.
18. Weniger müssen. Mehr dürfen.
19. Zwischen den Jahren ist auch ein Ort.
20. Es darf ruhig ruhig sein.
21. Glanz ja. Stress nein.
22. Die Schrift bewegt sich. Sonst heute nichts.
23. Erst der Baum, dann die Welt.
24. Von Herzen, in Großbuchstaben.
25. Bis nächstes Jahr. Wir freuen uns drauf.

### Standardtext des Anschreibens (drei Fassungen, Thorsten wählt eine)

Gezeigt ist die Form für Familien. Für Personen wird aus „euch“ „dir“ und aus „ihr“ „du“. Die Absenderzeile lautet immer „Die Jankowskis: Claudia, Thorsten, Arthur, Richard“.

- **A, schlicht:** „Wir wünschen euch frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr.“
- **B, persönlich:** „Schön, dass es euch gibt. Wir wünschen euch ein Weihnachtsfest mit viel Zeit füreinander und ein neues Jahr, das hält, was ihr euch davon versprecht.“
- **C, leicht:** „Wir wünschen euch volle Teller, leere Kalender und ein Fest, das länger dauert als geplant. Auf ein Wiedersehen im neuen Jahr.“

Bis zur Wahl gilt Fassung A.
