# Briefing für p0: Umzug der Daten von Baserow zu Supabase

**Status: geparkt seit dem 25.12.2026, kein Auftrag.** Thorsten bleibt bei Baserow, bis es an Grenzen stößt. Dieses Briefing und das Schema liegen bereit für den Tag, an dem das geschieht. Vorher baut niemand etwas davon.

**Woran man die Grenze erkennt:** Dieselbe Person bekommt regelmäßig mehrere Karten und ihre Angaben stehen mehrfach in der Tabelle. Die Geburtstage laufen seit dem 26.12.2026 auf Baserow, mit einer Zeile je Person und Jahr, und vergrößern diese Doppelung. Aufrufe werden bei gleichzeitigem Öffnen falsch gezählt. Baserow begrenzt Zeilen oder Zugriffe.

**Reihenfolge, wenn es so weit ist:** vor dem nächsten größeren Briefing, damit alles Spätere auf der neuen Datenschicht aufbaut.

Es löst aus `docs/backlog.md` Punkt 8 ein.

## Worum es geht

Die Daten der Grußkarten ziehen von einer Baserow-Tabelle in eine Postgres-Datenbank bei Supabase. Aus einer Tabelle mit 17 Textfeldern werden zwei Tabellen mit echten Datentypen: Personen und Karten. Eine Person kann dann mehrere Karten haben, das brauchen die kommenden Anlässe.

50 Karten sind seit dem 24.12.2026 verschickt, Aufrufe und Antworten laufen noch ein. Deshalb gilt:

- **Jetzt wird vorbereitet, umgeschaltet wird später.** Die Live-Seite läuft auf Baserow weiter, bis Thorsten umschaltet, voraussichtlich Anfang Januar.
- **Kein verschickter Link darf brechen.** Jedes Kürzel und jedes alte Kürzel zeigt nach dem Umzug dieselbe Karte.
- **Der Rückweg bleibt offen.** Baserow wird beim Umzug nicht verändert.

Vier Teile, je ein Pull Request:

1. **Datenschicht:** eine Schnittstelle, zwei Quellen, ein Schalter.
2. **Kopie:** ein Skript, das Baserow nach Supabase kopiert, beliebig oft.
3. **Wachhalten und Sicherung.**
4. **Umschalten:** eine Anleitung für Thorsten, kein Code.

Das Schema liegt schon im Repo: `supabase/migrations/20261225230000_grundschema.sql`. Thorsten führt es aus.

## Was gilt

- **Verschickte Karten ändern sich nicht.** Beleg je Teil: drei Karten aus `daten/beispiel.ts` als Bildvergleich, mit beiden Datenquellen.
- **Nichts nach `main` ohne Thorstens Freigabe.**
- **Du bekommst keinen Schlüssel des echten Supabase-Projekts.** Du entwickelst gegen eine lokale Supabase aus der CLI. Die echten Daten kopiert nur Thorsten.
- **Die `.env.local` im Workspace zeigt auf die echte Baserow-Tabelle.** Nur lesen. Keine Zeile ändern, keine Empfängerdaten in Berichten, Bildern oder Protokollen. Das Kopierskript gibt nur Zahlen aus.
- **Keine Geheimnisse ins Repo.** Der geheime Schlüssel von Supabase steht nur in Umgebungsvariablen des Servers, nie in einer Variable mit `NEXT_PUBLIC_`, nie im Browser.
- **`AGENTS.md` beachten.** Lies die Doku der installierten Versionen von Next.js und Supabase, nicht das Gedächtnis. Deutsch im Code.
- **Am Bild und an Zahlen prüfen.** Was du als erledigt meldest, hast du laufen sehen.

## Das Projekt

- Supabase-Organisation „holahallohey“, Projekt „greeting cards“, Kennung `uworuunwaasztsmrubmr`, Region West EU (Irland).
- Free-Tarif. Das Projekt ist mit dem Repo `thojank/xmas-effects` verknüpft.
- Bisher leer: keine Tabellen, keine Migrationen.

---

## Das Schema

Datei: `supabase/migrations/20261225230000_grundschema.sql`. Es ist gegen Postgres 16 gelaufen und geprüft: Tabellen, Regeln, Zähler und Sperren arbeiten wie beschrieben.

| Tabelle | Inhalt |
|---|---|
| `personen` | Name, Typ, Sprache, Telefon, Link, Notiz |
| `karten` | Verweis auf die Person, Anlass, Kürzel, altes Kürzel, Anschreiben, Gruß, Gestaltung als `jsonb`, Status, Zeitpunkte, Aufrufe, Antwort |
| `herzschlag` | eine Zeile für das Wachhalten |

Zwei Funktionen:

- `zaehle_aufruf(kuerzel)` erhöht die Aufrufe in einem Schritt und setzt `geoeffnet` beim ersten Mal. Sie liefert die Zahl der getroffenen Karten.
- `bleib_wach()` schreibt den Herzschlag fort.

Zugriff: Row Level Security ist auf allen Tabellen an, es gibt keine Regeln, und die öffentlichen Rollen haben keine Rechte. Nur der Server kommt mit dem geheimen Schlüssel an die Daten.

Lies das Schema, bevor du planst. Siehst du einen Fehler oder eine Lücke, nenne sie im Plan. Ist das Schema einmal ausgeführt, wird es nicht mehr geändert: Jede Änderung ist eine neue Migrationsdatei.

---

## Teil 1: Datenschicht

### Heute

Aller Zugriff steckt in `lib/baserow.ts` (259 Zeilen). Elf Dateien nutzen sie: die Versandseiten, die Kartenseiten, die Linkvorschau und die drei Routen unter `app/api/`.

### D1 Eine Schnittstelle, zwei Quellen

- Neue Datei `lib/daten.ts` mit denselben Funktionen wie heute: `ladeTabelle`, `vergibCodes`, `umzugGesperrt`, `empfaengerPerId`, `empfaengerPerKuerzel`, `aendereEmpfaenger`, `legeEmpfaengerAn`.
- Dahinter zwei Quellen: `lib/baserow.ts` wie bisher und neu `lib/supabase.ts`.
- Die elf Dateien binden nur noch `lib/daten.ts` ein.
- Der Typ `Empfaenger` in `lib/typen.ts` bleibt in diesem Briefing, wie er ist. So ändert sich außerhalb der Datenschicht nichts.

### D2 Der Schalter

- Neue Umgebungsvariable `DATENQUELLE` mit den Werten `baserow` und `supabase`. Fehlt sie, gilt `baserow`.
- Ohne Zugangsdaten läuft die App weiter mit den Beispieldaten im Arbeitsspeicher.
- Steht `DATENQUELLE` auf `supabase` und fehlen dessen Zugangsdaten, startet die App nicht mit Beispieldaten, sondern meldet den Fehler. Eine Live-Seite darf nie stumm auf Beispiele fallen.
- Die Versandseite zeigt klein an, aus welcher Quelle sie liest.

### D3 Zuordnung

| `Empfaenger` | Supabase | Hinweis |
|---|---|---|
| `id` | `karten.id` | Die Nummer in `/versand/[id]` ist danach eine andere. Öffentliche Links hängen am Kürzel. |
| `name`, `typ`, `telefon`, `link`, `notiz` | `personen` | Eine Änderung trifft die Person, also alle ihre Karten. |
| `kuerzel`, `kuerzelAlt` | `karten.kuerzel`, `karten.kuerzel_alt` | Leer ist in der Datenbank `null`. |
| `anschreiben`, `gruss`, `status` | `karten` | |
| `karte` | `karten.einstellung` | `jsonb` statt Text. `leseEinstellung` bleibt die Prüfung. |
| `angeschrieben`, `geoeffnet`, `danke` | Zeitpunkte | Die App erwartet heute Text in der Form `JJJJ-MM-TT HH:MM`, Berliner Zeit. Die Datenschicht übersetzt in beide Richtungen. |
| `aufrufe` | `karten.aufrufe` | Erhöht wird nur über `zaehle_aufruf`, nie durch Lesen und Zurückschreiben. |
| `antwort` | `antwort`, `antwort_zeit`, `antwort_vorgaenge` | Siehe D5. |

Die Spalte `personen.sprache` gibt es schon, sie wird erst in Version 2.0 genutzt.

### D4 Was sich an den Funktionen ändert

- **`legeEmpfaengerAn`** legt eine Person und ihre erste Karte in einem Schritt an. Scheitert das zweite, bleibt vom ersten nichts stehen.
- **`empfaengerPerKuerzel`** sucht in einem Zugriff über Kürzel und altes Kürzel.
- **`app/api/geoeffnet/route.ts`** ruft `zaehle_aufruf` auf. Mit Baserow bleibt es beim heutigen Weg.
- **`fehlendeFelder`** ist mit Supabase immer leer, `umzugGesperrt` hängt nur noch an der Fassung.
- **`vergibCodes`:** Die Datenbank lässt ein Kürzel nur einmal zu. Ein neuer Code darf auch kein altes Kürzel einer anderen Karte sein. Das prüft heute die App über `vergeben`, das bleibt so.

### D5 Die Antwort

Heute steht alles in einem Textfeld: eine Kopfzeile mit Zeitpunkt und Schreibvorgängen, darunter die Nachricht (`lib/antwort.ts`). In Supabase sind das drei Spalten.

- Die Datenschicht für Supabase liest und schreibt die drei Spalten.
- `lib/antwort.ts` behält seine Regeln: 280 Zeichen, fünf Nachrichten je Stunde, Säubern der Eingabe.
- Der Fall „Feld `Antwort` fehlt in der Tabelle“ entfällt mit Supabase.
- Schlag im Plan vor, wie du das löst, ohne dass die Baserow-Quelle ihr Verhalten ändert.

### D6 Zugang

- Variablen: `SUPABASE_URL` und ein geheimer Schlüssel für den Server. Nimm den Namen und die Art von Schlüssel, die Supabase heute dafür vorsieht, und nenne sie im Plan.
- Die Datei beginnt mit `import 'server-only'` wie `lib/baserow.ts`.
- Ob du die Bibliothek von Supabase nimmst oder die Schnittstelle direkt ansprichst: Schlag es im Plan vor, mit Größe. Für diesen Umzug ist eine neue Bibliothek erlaubt.
- `.env.example` bekommt die neuen Namen ohne Werte.

### Abnahme Teil 1

1. Mit `DATENQUELLE=baserow` und ohne die Variable verhält sich alles wie vorher. Drei Beispielkarten bildgleich.
2. Mit `DATENQUELLE=supabase` gegen die lokale Supabase: anlegen, gestalten, Link kopieren, „verschickt“ setzen, Karte öffnen, „Danke“, Antwort schreiben, Antwort in der Übersicht lesen. Alles geht.
3. Zwanzig gleichzeitige Aufrufe von `/api/geoeffnet` für eine Karte ergeben zwanzig gezählte Aufrufe.
4. Ein Link mit altem Kürzel zeigt die richtige Karte.
5. Im ausgelieferten Code für den Browser steht kein Schlüssel und keine Adresse der Datenbank. Beleg: Suche im Build.
6. `tsc` und `next build` laufen sauber.

---

## Teil 2: Kopie

### K1 Das Skript

- `scripts/umzug-supabase.mjs`, Aufruf über `npm run umzug`.
- Es liest alle Zeilen aus Baserow und schreibt sie nach Supabase: je Zeile eine Person und eine Karte.
- **Wiederholbar:** `karten.baserow_id` trägt die Zeilennummer aus Baserow. Ein zweiter Lauf legt nichts doppelt an, sondern bringt jede Karte und ihre Person auf den Stand von Baserow. So lässt sich kurz vor dem Umschalten noch einmal abgleichen.
- **Baserow wird nur gelesen.**
- Schalter `--trocken`: liest, prüft und zählt, schreibt aber nichts.

### K2 Umrechnen

- Zeitpunkte stehen in Baserow als Text in Berliner Zeit und werden zu echten Zeitpunkten. Achte auf Sommer- und Winterzeit.
- `Aufrufe` wird zur Zahl, leer ist 0.
- `Karte` wird als JSON gelesen. Lässt sich ein Wert nicht lesen, bricht das Skript für diese Zeile ab und meldet die Zeilennummer, nicht den Inhalt.
- `Antwort` wird in Text, Zeitpunkt und Schreibvorgänge zerlegt.
- `Typ` wird zu `person`, `familie` oder leer, wie in `leseTyp`.
- Das alte Feld `Anrede` zieht nicht mit um.
- Zeilen ohne Namen ziehen nicht mit um. Ihre Kürzel meldet das Skript als Zahl.

### K3 Bericht

Am Ende gibt das Skript nur Zahlen aus, für beide Seiten nebeneinander:

- Zeilen mit Namen
- vergebene Kürzel und alte Kürzel
- Summe der Aufrufe
- Karten mit Status „verschickt“, mit Aufruf, mit „Danke“, mit Antwort
- übersprungene Zeilen mit Grund

Weicht eine Zahl ab, endet das Skript mit einem Fehler.

### Abnahme Teil 2

1. Ein Lauf mit den Beispieldaten gegen die lokale Supabase, danach ein zweiter: Die Zahlen sind gleich, nichts ist doppelt.
2. Eine geänderte Beispielzeile kommt beim zweiten Lauf an.
3. `--trocken` schreibt nichts. Beleg: Zeilenzahl vorher und nachher.
4. Im Bericht und in Fehlermeldungen steht kein Name, keine Telefonnummer, kein Text einer Antwort.

---

## Teil 3: Wachhalten und Sicherung

### W1 Warum

Supabase hält Projekte im Free-Tarif an, wenn sie eine Woche lang zu wenig Datenbankaktivität zeigen. Dann wäre jeder Kartenlink tot, bis Thorsten das Projekt von Hand startet. Eine Grußkarte liegt den größten Teil des Jahres still.

Nach Angabe von Supabase reichen in der Regel einige Anfragen am Tag, eine Zusage ist das nicht. Deshalb gehören zum Wachhalten ein Auslöser und ein Alarm.

### W2 Die Route

- `app/api/wach/route.ts` ruft `bleib_wach()` auf, also ein echter Schreibvorgang.
- Sie antwortet nur mit einem Geheimnis im Kopf der Anfrage, Variable `WACH_GEHEIMNIS`. Ohne Geheimnis kommt 404.
- Erfolg ist 200 mit dem Zeitpunkt. Ist die Datenbank nicht erreichbar, kommt 503.
- Mit `DATENQUELLE=baserow` antwortet sie 200 und tut nichts.

### W3 Auslöser und Alarm

- Die Route wird mehrmals am Tag aufgerufen, nicht nur einmal.
- Schlag im Plan vor, womit: ein Cron bei Vercel, ein geplanter Ablauf bei GitHub oder beides. Prüfe in der aktuellen Doku, was der Tarif des Vercel-Projekts erlaubt.
- **Der Alarm:** Scheitert der Aufruf, erfährt Thorsten es am selben Tag, etwa durch einen fehlgeschlagenen Ablauf bei GitHub, der ihm eine Mail schickt.
- In die `README.md` kommt ein Abschnitt „Das Projekt ist angehalten“: woran man es erkennt und wie man es wieder startet.

### W4 Sicherung

Der Free-Tarif hat keine automatischen Sicherungen.

- `npm run sicherung` schreibt beide Tabellen als JSON in einen Ordner, der in `.gitignore` steht.
- Thorsten ruft es vor dem Umschalten und danach gelegentlich auf.
- Die Baserow-Tabelle bleibt nach dem Umzug als Stand vom Umschalttag liegen.

### Abnahme Teil 3

1. Die Route ohne Geheimnis: 404. Mit Geheimnis: 200, und der Zähler in `herzschlag` steigt.
2. Mit gestoppter lokaler Datenbank: 503, und der Alarmweg schlägt an. Beleg: der fehlgeschlagene Lauf.
3. `npm run sicherung` und danach ein Zurückspielen in eine leere lokale Datenbank ergeben dieselben Zahlen wie in K3.

---

## Teil 4: Umschalten

Kein Code. Eine Anleitung als `docs/umschalten-supabase.md`, die Thorsten Schritt für Schritt abarbeitet. Jeder Schritt nennt, woran man sieht, dass er geklappt hat.

Inhalt:

1. **Vorher:** Schema ausgeführt, Teile 1 bis 3 auf `main`, die Live-Seite läuft weiter auf Baserow.
2. **Probe:** `npm run umzug`, Zahlen vergleichen. Eine Vorschau bei Vercel mit `DATENQUELLE=supabase`. Thorsten öffnet drei echte Karten und die Übersicht.
3. **Umschalten:** `npm run umzug` noch einmal, direkt danach `DATENQUELLE=supabase` in der Produktion setzen und neu ausliefern. Zwischen letztem Abgleich und Umschalten liegen Minuten.
4. **Prüfen:** drei Karten über ihre Kurzlinks, eine über ein altes Kürzel, ein Aufruf wird gezählt, die Übersicht zeigt 50 Karten.
5. **Rückweg:** `DATENQUELLE=baserow` setzen und neu ausliefern. Was seit dem Umschalten in Supabase geschrieben wurde, fehlt dann in Baserow. Die Anleitung sagt, wie man das sieht.
6. **Zwei Wochen später:** Baserow-Zugang aus Vercel entfernen, `karten.baserow_id` mit einer neuen Migration entfernen, `lib/baserow.ts` und den Schalter in einem eigenen Pull Request löschen.

Der Adress-Skill in Claude schreibt heute nach Baserow. Ab dem Umschalten darf er nicht mehr benutzt werden. Claude baut ihn danach für Supabase neu.

---

## Was sich für die anderen Briefings ändert

- **Version 2.0, S1:** Das Feld `Sprache` muss Thorsten nicht mehr in Baserow anlegen. Die Spalte `personen.sprache` ist da.
- **Grundlage für Anlässe, A3 und G1:** Ein zweiter Gruß an dieselbe Person ist eine zweite Zeile in `karten` zur selben Person. Name und Telefon stehen nicht doppelt. „Empfänger übernehmen“ legt nur Karten an.
- **Geburtstag:** Die Geburtstage laufen seit der Entscheidung vom 26.12.2026 zuerst auf Baserow, mit den Feldern `Geburtstag` und `Vorgaenger` in der Zeile der Karte. Der Umzug nimmt beide mit: Der Geburtstag wandert zur Person, und aus den Ketten über `Vorgaenger` werden die Karten einer Person. Das Schema braucht dafür eine eigene Migration.
- **Bilder:** Es bleibt bei Vercel Blob. Der Speicher von Supabase ist eine spätere Möglichkeit.

## Nicht in diesem Briefing

- Anmeldung über Supabase, Zugriff aus dem Browser, Regeln für Row Level Security
- Speicher für Bilder
- neue Anlässe, neue Felder, neue Oberfläche
- der Adress-Skill in Claude

## Entscheidungen

Von Thorsten am 25.12.2026 entschieden.

| Nr. | Frage | Entschieden |
|---|---|---|
| D0 | Wann beginnen? | Noch nicht. Am Abend des 25.12.2026 zurückgestellt: Baserow bleibt, bis es an Grenzen stößt. |
| D1 | Wann umschalten? | Erst vorbereiten, umschalten in einer ruhigen Zeit ohne frisch verschickte Karten. |
| D2 | Wer baut den Code? | p0, nach diesem Briefing. |
| D3 | Tarif | Free, mit regelmäßigem Aufruf, der das Projekt wach hält, und mit Alarm. |
| D4 | Wie kommt das Schema in die Datenbank? | Als SQL-Datei im Repo. Thorsten führt sie aus. |

## Was Thorsten tut

- das Schema ausführen: im SQL-Editor des Projekts oder über die CLI
- die Zugangsdaten von Supabase in die eigene `.env.local` und zu Vercel eintragen, nie ins Repo
- `npm run umzug` mit den echten Daten laufen lassen
- nach `docs/umschalten-supabase.md` umschalten

## Dein erster Schritt

Lies dieses Briefing, das Schema, `lib/baserow.ts`, `lib/typen.ts`, `lib/antwort.ts`, die drei Routen unter `app/api/` und `AGENTS.md`. Richte die lokale Supabase ein. Schreib für Teil 1 einen Plan mit deinen offenen Fragen und warte auf die Freigabe. Die weiteren Teile planst du jeweils erst, wenn der Teil davor abgenommen ist.
