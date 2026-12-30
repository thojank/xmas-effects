# xmas-effects

Persönliche Weihnachtskarte im Browser: Plakate aus bewegter Schrift, ein Kurzlink pro Person oder Familie, Gestaltung und Übersicht auf einer geschützten Versandseite. Die Daten liegen in Baserow.

## Seiten

| Adresse | Zweck |
|---|---|
| `/` | Allgemeine Karte ohne Namen, in der Sprache des Browsers: Englisch, Spanisch, sonst Deutsch. Kein „Danke“, zählt nicht. |
| `/gruss/<marke>` | Weitergeleitete Karte ohne Name, eigene Texte und Bild, siehe „Weiterleiten“. Kein „Danke“, zählt nicht. |
| `/<code>` | Karte einer Person oder Familie, mit eigenem Vorschaubild für Messenger |
| `/<code>/bild` | Das eigene Bild dieser Karte, für jeden mit ihrem Link. Ohne Bild, ohne die Seite „Fenster“ oder ohne Bildspeicher kommt 404. Zählt nie als Aufruf. |
| `/fuer/<kuerzel>` | Alte Links. Leitet auf `/<code>` weiter. |
| `/versand` | Übersicht: anlegen, suchen, Link kopieren, Status sehen. Geschützt mit `VERSAND_CODE`. |
| `/versand/<id>` | Karte gestalten, mit Live-Vorschau. Ebenfalls geschützt. |
| `/versand/personen`, `/versand/personen/<id>` | Personen suchen, pflegen, archivieren und endgültig löschen. Geschützt, nur im neuen Datenmodell. |
| `/versand/aussendungen`, `/versand/aussendungen/<id>` | Aussendungen anlegen und ihre Empfänger auswählen. Geschützt, nur im neuen Datenmodell. |
| `/versand/aussendungen/<id>/grundgestaltung` | Womit jede Karte dieser Aussendung beginnt. Geschützt, nur im neuen Datenmodell. |
| `/versand/miniatur/<id>` | Miniatur der Karte für die Übersicht, als SVG. Liest nur und zählt nie als Aufruf. Ohne Anmeldung kommt 404. |
| `/versand/bilder` | Vorrat eigener Bilder: hochladen, umbenennen, löschen, aufräumen. Geschützt. Ohne Bildspeicher gibt es die Seite nicht. |
| `/versand/muster` | Musterbogen: Auftakt, Schluss und alle Effekte nebeneinander, zum Prüfen von Name, Schrift und Farben. Ebenfalls geschützt, ohne Zugriff auf Baserow. |
| `/versand/labor` | Typo-Labor: Schriftexperimente neben der Karte, als Standbilder. `/versand/labor/<id>` zeigt eines davon mit Bewegung und Reglern. Dazu `/versand/labor/unschaerfe`, die Prüfseite für Unschärfe: je ein Weg in Bewegung, die anderen als Standbild. Geschützt, ohne Zugriff auf Baserow. |

Unbekannte Codes zeigen „Nicht gefunden“, ebenfalls in der Sprache des Browsers. Keine Seite soll in Suchmaschinen auftauchen, alle stehen auf `noindex`.

## Zwei Datenmodelle

Die App kennt zwei Arten, ihre Daten abzulegen. Welche gilt, entscheidet die Umgebungsvariable `DATENMODELL`. Der Empfänger merkt davon nichts, Kurzlinks und Karten bleiben gleich.

| | `alt` (gilt, wenn die Variable fehlt) | `neu` |
|---|---|---|
| Tabellen in Baserow | eine: die Tabelle der Grüße | drei: Personen, Aussendungen, Karten |
| Eine Zeile ist | Person und Karte zugleich | eines von dreien |
| Zweite Karte für dieselbe Person | neue Zeile, die Angaben werden kopiert | neue Karte, die Person bleibt eine |
| Person ändert sich | wirkt nur auf diese Zeile, auch wenn die Karte verschickt ist | wirkt auf alle offenen Karten, nie auf verschickte |
| Löschen | in Baserow | in der App |

Im neuen Modell heißt:

- **Person**: wem geschrieben wird. Name, Vorname, Nachname, Ansprache, Sprache, Telefon, Link, Geburtstag, Wohnort und Notiz stehen nur hier. Der Name ist der auf der Karte. Vor- und Nachname sind nur für die Versandseite und erscheinen nie auf der Karte.
- **Aussendung**: wofür geschrieben wird, etwa „Weihnachten 2027“. Ihre **Grundgestaltung** gibt jeder Karte Farben, Schrift, Seiten und Texte vor. Eigene Texte gelten nur für Karten in derselben Sprache.
- **Karte**: eine Person in einer Aussendung, mit eigenem Kurzlink, Status und Antwort. Was an ihr anders ist als in der Grundgestaltung, ist eine **Abweichung** und lässt sich in „Karte gestalten“ zurücksetzen.
- **Offene Karte**: weder verschickt noch geöffnet. Sie folgt der Person und der Grundgestaltung.
- **Feste Karte**: verschickt oder geöffnet. Sie trägt alles, was sie zeigt, selbst und ändert sich nur noch bewusst über „Karte gestalten“. Nimmst du „Verschickt“ zurück und hat sie niemand geöffnet, ist sie wieder offen. Öffnet sie der Empfänger im selben Moment, bleibt sie fest, so wie er sie gesehen hat.

Diese README beschreibt den Alltag im alten Modell. Was im neuen anders ist, steht jeweils dabei. Den Wechsel führt `docs/umschalten-personen-karten.md` Schritt für Schritt, die Regeln für den Adress-Skill stehen in `docs/regeln-adress-skill.md`. Beide Modelle bleiben im Code, bis die alte Tabelle ausgedient hat.

## Ablauf

Auf der Versandseite:

1. „+ Neue Person/Familie“: Pflicht ist nur der Name.
2. Name oder Miniatur anklicken, Karte gestalten, „Speichern“.
3. „Kopieren“ legt den Kurzlink in die Zwischenablage. Verschickt wird er von Hand, die App sendet nichts.
4. Schalter „Verschickt“ setzen.

Im neuen Datenmodell beginnt es eine Stufe früher:

1. Unter „Aussendungen“ mit „+ Neue Aussendung“ eine anlegen und ihre Grundgestaltung festlegen.
2. In der Aussendung unter „Empfänger auswählen“ Personen anhaken, etwa alle aus einer früheren Aussendung. „Karten anlegen …“ fragt nach und vergibt die Kurzlinks, höchstens 100 auf einmal.
3. In der Übersicht nach der Aussendung filtern, einzelne Karten gestalten, „Kopieren“, „Verschickt“.

„+ Neue Person/Familie“ fragt dort zusätzlich nach der Aussendung. „Noch keine Karte“ ist möglich. Auch die Namen fragt es anders ab:

- **Ansprache** steht oben, „Person“ ist vorgewählt.
- **Vorname** ist bei einer Person Pflicht, **Nachname** ist freiwillig. Bei „Familie“ gibt es beide nicht.
- **Name auf der Karte** ist immer Pflicht. Beim Tippen des Vornamens füllt er sich mit, bis du ihn selbst änderst oder einen Vorschlag wählst.
- **Vorschläge**: „Vorname“ und „Vor- und Nachname“ setzen den Namen auf der Karte mit einem Klick. Fehlt ein Teil oder wären es mehr als 80 Zeichen, ist der Vorschlag gesperrt und nennt den Grund.

Auf der Karte:

1. **Auftakt**: Der Name füllt das ganze Bild und bewegt sich sofort. Im Hochformat läuft er gedreht, im Querformat waagerecht. Ein Tipp, ein Wisch oder „Weiter“ führt weiter.
2. **Anschreiben**: unser Text, darunter groß „Die Jankowskis“ und klein die Zeile mit unseren Namen.
3. **Szenen**: je ein Effekt und ein Spruch.
4. **Schluss**: der Absender als Plakat, darunter der Gruß, falls ausgefüllt, „Weiterleiten“, „Danke“ und „Nochmal“. Nach „Danke“ fragt die Karte „Magst du uns etwas zurückschreiben?“ und zeigt ein Textfeld, siehe „Antworten von der Karte“.

Wischen geht in beide Richtungen, am Rechner auch mit den Pfeiltasten. Nichts läuft von selbst weiter. Wer am Gerät reduzierte Bewegung eingestellt hat, sieht jedes Plakat als Standbild.

## Sprachen

Jede Karte gibt es auf Deutsch, Englisch und Spanisch. Die Sprache gehört zum Empfänger, der Kurzlink bleibt `/<code>`.

- Gewählt wird beim Anlegen, danach im Kopf der Gestaltung, an jeder Station sichtbar, oder direkt in der Übersicht.
- In der Gestaltung folgt die Vorschau sofort, der Link erst nach „Speichern“. In der Übersicht gilt die Wahl sofort. Hat die Karte eigene Texte, führt sie stattdessen in die Gestaltung, und gespeichert ist noch nichts.
- Ist die Karte schon verschickt oder geöffnet, fragt die Seite vorher nach: Der Link zeigt danach die neue Sprache.
- Übersetzt ist alles, was der Empfänger sieht oder hört: Gruß, Standard-Anschreiben, Sprüche, Standard-Stichworte, Hinweise, Knöpfe, Antwortformular, Absenderzeile, Titel und Beschreibung des Links, die Zeile im Vorschaubild und `lang`.
- Eigene Texte wechseln nicht von selbst, siehe „Eigene Texte nach einem Wechsel“.
- Spanisch spricht mit „tú“ und „vosotros“ an, nie mit „usted“. Das große ẞ gibt es nur auf deutschen Karten.
- Die Texte stehen je Sprache mit denselben Schlüsseln: was zu jedem Anlass gleich ist in `lib/woerterbuch.ts`, der Rest in `lib/anlaesse/`. Vorlage ist `docs/texte-v2.md`.
- Voraussetzung ist das Feld `Sprache` in Baserow. Ohne das Feld bleiben alle Karten deutsch, die Wahl ist überall gesperrt, und die Versandseite nennt das fehlende Feld.
- `NEXT_PUBLIC_ABSENDER` gilt nur für deutsche Karten. Englisch und Spanisch nehmen die Namenszeile aus dem Wörterbuch.
- Die Versandseite selbst bleibt deutsch.

### Eigene Texte nach einem Wechsel

Eigener Text ist alles, was du getippt, angehakt oder von der KI übernommen hast: Anschreiben, Gruß am Schluss, eigene Sprüche, Sätze, Stichworte, Grußwort, getippte Zeilen unter „Zahlen“ und freie Seiten. Auch der Spruch einer abgewählten Szene zählt. Nach dem Wechsel nennt die Gestaltung jeden einzeln:

- **Mit KI übersetzen** schickt alle offenen Texte in einer Anfrage los, siehe „KI“. Das Ergebnis steht zuerst nur in der Vorschau. „Rückgängig“ holt die alten Texte zurück, „Speichern“ macht es fest.
- **Selbst ändern** führt zum Feld.
- **Standardtext nehmen** gibt es beim Anschreiben. Auch das nimmt „Rückgängig“ zurück.
- **So lassen** ist für Texte, die in beiden Sprachen stimmen, etwa ein Ortsname als Stichwort.

Solange ein Text offen ist, wird nicht gespeichert. So entsteht keine gemischte Karte aus Versehen. Wechselst du zurück zur ersten Sprache, ist nichts mehr offen. Bei Listen und freien Seiten gilt ein Text als offen, bis jeder Eintrag geändert ist.

Ort, Region und Land einer Urlaubskarte zählen als Namen: Sie bleiben, wie sie getippt sind, auch „Spanien“ auf einer englischen Karte. Ändern lassen sie sich im Reiter „Auftakt“. Welche Texte es gibt, steht in `lib/eigentexte.ts`.

## Anlässe

Jede Karte hat einen Anlass. Er bestimmt Gruß, Sprüche, Standard-Stichworte, Standard-Anschreiben, Seitentitel, Vorschaubild und Beschreibung des Links, den Auftrag an die KI, die Szenen neuer Karten und ob es Schnee gibt.

- Gespeichert ist er als `anlass` in der Gestaltung, also im Feld `Karte`. Fehlt er, ist es eine Weihnachtskarte. Karten von vor den Anlässen ändern sich nicht.
- Er steht beim Anlegen fest. Für einen anderen Anlass bekommt dieselbe Person eine eigene Zeile mit eigenem Kurzlink.
- Alles zu einem Anlass steht in einer Datei in `lib/anlaesse/`. `lib/anlass.ts` ist die eine Stelle, die der Code danach fragt.
- Im neuen Datenmodell gehört der Anlass zur Aussendung. Er steht fest, sobald sie eine Karte hat.
- „Probe“ gibt es nur im Musterbogen (`anlass=probe`). Statt Texten stehen dort die Schlüssel, dazu erfundene Vorschläge und Zahlen. So fällt auf, wo noch ein Weihnachtstext fest im Code steht.

Wählbar sind Weihnachten, Neujahr, Geburtstag und Urlaub.

- **Jahr bei Neujahr**: Das Jahr der Aussendung ist das begrüßte. „Neujahr 2027“ zeigt „Hallo 2027“, „Weihnachten 2026“ zeigt „2027 kann kommen“. Vorgeschlagen wird ab Juli das kommende Jahr, bis Juni das laufende.
- **Eigene Plakate**: Umspringer, Sternchen, Zwischen den Jahren, Zwölf Monate, Goldregen, Funkenflug, Feuerwerk und Countdown gibt es nur bei Neujahr, Kerzen, Jahresringe, Lebensspirale, Linienstich und Zählwerk nur zum Geburtstag, Horizont und Brandung nur im Urlaub. Andere Anlässe kennen sie nicht, weder in der Auswahl noch bei der KI, bei „Zufällig“ oder im Musterbogen. Wechselt eine Aussendung den Anlass, fallen sie weg. Bleibt keine Szene übrig, gelten die des neuen Anlasses.
- **Spruch im Kreis**: Neue Neujahrskarten und Aussendungen beginnen dort mit „Der Januar darf langsam machen.“ Der Spruch steht als ausdrückliche Wahl in der Karte. Ältere behalten „Zwölf Monate. Alles wieder offen.“, denn das bleibt die Vorgabe des Kreises.
- **Kerzen und Horizont**: Neue Geburtstagskarten und Aussendungen beginnen mit „Kerzen“, neue im Urlaub mit „Horizont“. Ältere bleiben, wie sie sind.
- **Feste in Texten der KI**: Weihnachtskarten dürfen Weihnachten und den Jahreswechsel nennen, Neujahrskarten nur den Jahreswechsel, Geburtstags- und Urlaubskarten keines von beiden.

In der Übersicht gibt es dafür:

- **Anlass** beim Anlegen, vorbelegt mit dem zuletzt gewählten (Browser-Schlüssel `versand-anlass`), dazu eine Spalte und ein Filter. Die sechs Zahlen zählen dann, was der Filter zeigt.
- **Empfänger übernehmen** legt für vorhandene Empfänger neue Zeilen zu einem anderen Anlass an. Mit kommen Name, Ansprache, Telefon, Sprache, Geburtstag, Link und Notiz, zum Urlaub auch der Wohnort. Er stammt aus den Urlaubskarten mit genau demselben Namen. Nennt eine davon keinen oder einen anderen, bleibt er leer. Alles andere beginnt leer. Vor dem Anlegen steht die Zahl der neuen Zeilen da. Vorhandene Zeilen ändert das nie. Im neuen Datenmodell steht dort stattdessen „Empfänger auswählen“ und führt zu den Aussendungen.

Der Filter „Geburtstag“ ordnet nach dem nächsten Geburtstag und zeigt dazu die Spalten „Geburtstag“ und „in … Tagen“:

- Liegt ein Geburtstag höchstens 14 Tage hin und ist dafür noch nichts verschickt, trägt die Zeile einen goldenen Balken und „● in … Tagen“.
- Haben mehrere am selben Tag Geburtstag, steht dort „teilt den Tag mit …“. Das ist nur für dich, auf eine Karte kommt es nicht.
- **Karte für 2027** (oder das passende Jahr) erscheint, wenn die Karte zu einem vergangenen Geburtstag gehört. Der Knopf legt für dieselbe Person eine neue Zeile an. Mit kommen Name, Ansprache, Sprache, Telefon, Link, Notiz, Geburtstag und die Gestaltung mit Absender, Schrift, Farben, Seiten und Sprüchen aus der Liste. Texte, Gruß, Stichworte, Sätze, Zahlen und freie Seiten beginnen leer, „Alter zeigen“ ist aus. Die alte Zeile bleibt unverändert, auch ihr Link. Im neuen Datenmodell entsteht die Karte in der Aussendung des passenden Jahrs, etwa „Geburtstage 2027“, und beginnt mit deren Grundgestaltung. Fehlt die Aussendung, legt der Knopf sie an.
- Von mehreren Karten einer Person steht nur die jüngste da, die früheren sind dort als „früher: 2026“ verlinkt. Unter „Alle Anlässe“ stehen alle.

## Übersicht

Ab 720 px Fensterbreite zeigt `/versand` eine Tabelle, darunter eine kompakte Liste. Kopf, Filter, Suche und Kurzlinks sind in beiden gleich. Die Sprache lässt sich in beiden direkt ändern, die Rückmeldung steht beim Feld.

- **Filter**: Die sechs Zahlen im Kopf filtern nach Status. Sie zählen immer alle Empfänger des gewählten Anlasses, auch während einer Suche.
- **Suche**: findet Teile von Name, Notiz und Antwort, dazu die Sprache ab drei Buchstaben vom Wortanfang, also „eng“ oder „Spanisch“. Groß- und Kleinschreibung zählt nicht. Suche und Filter wirken zusammen. Im neuen Datenmodell findet sie auch Vorname, Nachname und beide zusammen.
- **Startordnung**: Karten mit Antwort stehen oben, die jüngste zuerst, danach gilt die Reihenfolge aus Baserow.
- **Halten**: Nach „Kopieren“ oder „Verschickt“ bleibt die Zeile an ihrem Platz, auch wenn sie nicht mehr zum Filter passt. Erst ein neuer Filter, eine neue Suche oder eine neue Sortierung ordnet neu. Ein erneuter Klick auf denselben Filter genügt.
- **Antworten**: Passt eine Antwort nicht in zwei Zeilen, öffnet ein Klick den ganzen Text.

Nur im neuen Datenmodell:

- **Aussendung** als Filter und Spalte. `/versand?aussendung=<id>` öffnet die Übersicht gleich gefiltert.
- **Voller Name**: steht klein unter dem Namen der Karte, wenn er davon abweicht. Trägt eine verschickte Karte einen früheren Namen, steht der oben und darunter der heutige volle Name der Person.
- **Löschen …** je Karte, mit Rückfrage. Die Person bleibt. Wurde die Karte seit dem Laden verschickt, geöffnet oder beantwortet, löscht die App nichts und fragt mit dem neuen Stand noch einmal.
- **Hinweise** an der Karte: „Karte steht fest“, „archiviert“, „ohne Person“, „ohne Aussendung“ und „nicht lesbar“. Die letzten drei heißen, dass in Baserow etwas fehlt oder beschädigt ist.
- Unter der Überschrift steht klein, dass das neue Modell läuft.

Nur in der Tabelle:

- **Festgehaltener Name**: „Name“ steht ganz links und bleibt beim seitlichen Rollen stehen. Mit den Standardbreiten sind Name, Karte, Status und Kurzlink ab 720 px ohne Rollen zu sehen.
- **Sortieren**: Ein Klick auf den Spaltenkopf sortiert aufsteigend, der zweite absteigend, der dritte stellt die Startordnung wieder her. Leere Werte stehen immer am Ende. „Karte“, „Kurzlink“ und „Telefon“ lassen sich nicht sortieren. „Sprache“ steht gleich nach dem Kurzlink.
- **Spalten**: Der Knopf neben der Suche blendet Spalten ein und aus, nur „Name“ bleibt immer stehen. „Notiz“ und „Telefon“ sind anfangs ausgeblendet. Auswahl und Breiten merkt sich der Browser unter dem Schlüssel `versand-spalten`. Filter, Suche und Sortierung beginnen bei jedem Laden neu.

**Miniaturen** zeigen den Auftakt als Standbild, in Schrift und Farben der Karte. Der Browser behält sie, bis sich Name, Schrift oder Farben ändern. Gleichzeitig geladene Miniaturen teilen sich einen Lesevorgang in Baserow. Lädt ein Bild nicht, steht dort eine Fläche in der Grundfarbe der Karte, und der Link zur Gestaltung geht weiter.

## Personen und Aussendungen

Nur im neuen Datenmodell.

- **Angaben ändern**: auf der Seite der Person. Vor dem Speichern steht dort, auf wie viele offene Karten es wirkt und wie viele verschickte bleiben, wie sie sind.
- **Vor- und Nachname**: Auf der Seite der Person stehen sie über dem Namen auf der Karte, mit denselben Vorschlägen wie beim Anlegen. Der Name ändert sich dort nie von selbst. Fehlt der Vorname, steht ein Hinweis am Feld, speichern geht trotzdem. Beim Wechsel zu „Familie“ verschwinden beide Felder. Was gespeichert ist, bleibt und ist nach dem Rückwechsel wieder da.
- **Voller Name**: Personenliste, Empfängerauswahl und Übersicht zeigen ihn klein unter dem Namen auf der Karte, wenn er davon abweicht. Die Suche findet an allen drei Stellen Vorname, Nachname und beide zusammen. Bei Familien zählen beide Felder nicht.
- **„Vorname fehlt“** ist ein Filter der Personenliste, mit Anzahl. Er zählt nur Einträge mit der Ansprache „Person“ und gilt innerhalb von „Aktiv“ oder „Archiviert“. Trägst du bei gewähltem Filter einen Vornamen nach, fällt die Person aus der Liste, ihre Seite bleibt offen.
- **Gleiche Namen** sind erlaubt. Beim Anlegen vergleicht die App nur den Namen auf der Karte, nennt vorhandene Personen mit vollem Namen und fragt nach. Hilft der volle Name nicht, stehen in Personenliste, Empfängerauswahl und Übersicht Geburtstag, Wohnort, Telefon oder die Nummer dabei. Zwei Personen nachträglich zusammenlegen kann die App nicht.
- **Archivieren** nimmt eine Person aus jeder Auswahl und aus den Geburtstagen. Ihre Links gehen weiter, Antworten kommen weiter an. „Zurückholen“ macht es rückgängig.
- **Endgültig löschen …** gibt es nur bei archivierten Personen. Es löscht die Person, ihre Karten und ihre Antworten. Der Dialog nennt vorher die Zahlen. Kommt währenddessen eine Karte, ein verschickter Link oder eine Antwort dazu, löscht die App nichts und fragt neu. Ist inzwischen weniger da, gilt die Zustimmung weiter.
- **Gelöschtes** liegt in Baserow noch drei Tage im Papierkorb. Die App holt nichts zurück. Bilder bleiben im Vorrat.
- **Zweite Karte in derselben Aussendung**: geht nach Rückfrage. „Alle wählen“ lässt Personen aus, die schon eine haben.
- **Feste Karte und geänderte Person**: „Karte gestalten“ zeigt die Unterschiede und bietet „Angaben der Person übernehmen“ an. Beim Empfänger ändert sich erst mit „Speichern“ etwas.
- **Aussendung löschen** geht nur, solange sie keine Karte hat.

## Einrichten

1. `npm install`
2. `.env.example` nach `.env.local` kopieren und ausfüllen.
3. `npm run baserow:check` prüft Token, Felder und Schreibrechte. Dabei entsteht eine Probezeile. Darf das Token nicht löschen, nennt das Skript die Zeile zum Löschen von Hand. Stehen die Nummern der drei neuen Tabellen in `.env.local`, prüft es auch diese, samt Feldtypen, Verknüpfungen und Löschrecht.
4. `npm run dev`, dann `http://localhost:3000/versand`.

Mit ausgefülltem `BASEROW_TOKEN` arbeitet auch der lokale Start mit den echten Tabellen, ebenso eine Vercel-Vorschau. Beide sollten dasselbe `DATENMODELL` haben wie die veröffentlichte Fassung.

## Umgebungsvariablen

| Variable | Zweck |
|---|---|
| `BASEROW_API_URL` | Adresse von Baserow. Fehlt die Zeile, gilt `https://api.baserow.io`. |
| `BASEROW_TOKEN` | Datenbank-Token der App. Es braucht Lesen, Anlegen und Ändern für die Tabelle der Grüße, für die drei neuen Tabellen dazu Löschen. Aus ihm entsteht auch die Marke (ETag), an der Browser ein schon geladenes Kartenbild erkennen. Nach einem neuen Token lädt jeder Browser jedes Kartenbild einmal neu. |
| `BASEROW_TABLE_GRUESSE` | Nummer der Tabelle der Grüße, also des alten Datenmodells |
| `DATENMODELL` | `alt` oder `neu`. Fehlt sie, gilt `alt`. Bei jedem anderen Wert ebenfalls, dann mit einem Hinweis auf `/versand`. |
| `BASEROW_TABLE_PERSONEN`, `BASEROW_TABLE_AUSSENDUNGEN`, `BASEROW_TABLE_KARTEN` | Nummern der drei neuen Tabellen, bei `neu` mit Token Pflicht. Fehlt eine, zeigt die App einen Fehler und nie Beispieldaten. |
| `BASEROW_TOKEN_UMZUG` | Zweites Token, nur für `npm run umzug`: nur Lesen, nur für die Tabelle der Grüße. Steht allein in `.env.local`, **nie in Vercel**. |
| `VERSAND_CODE` | Zugangscode für `/versand`. Fehlt er, ist die Seite lokal offen und im Betrieb gesperrt. |
| `WEITERLEITEN_SCHLUESSEL` | Schlüssel für die Links zum Weiterleiten, ein langer Zufallswert, etwa aus `openssl rand -hex 32`. In Vercel für Production **und** Preview, mit demselben Wert. Sicher aufbewahren: Ändert er sich, zeigen alle bis dahin geteilten Links „Nicht gefunden“. Fehlt er bei echten Daten, erscheint der Knopf nicht. |
| `NEXT_PUBLIC_BASIS_URL` | Öffentliche Adresse, Anfang aller Kurzlinks |
| `NEXT_PUBLIC_ABSENDER` | Namenszeile auf deutschen Karten. Fehlt sie, gilt „Die Jankowskis: Claudia, Thorsten, Arthur, Richard“. |
| `OPENROUTER_API_KEY` | Schlüssel für die KI, freiwillig. Fehlt er, sind nur die KI-Knöpfe gesperrt. |
| `MODELL_ID` | Modell bei OpenRouter, freiwillig. Fehlt sie, gilt `openrouter/auto`. |
| `HEIMATORT` | Breite und Länge von zu Hause, etwa `50.00,10.00`, freiwillig. Nur für die Entfernung nach Hause auf Urlaubskarten. Fehlt er, entfällt sie. |
| `ORTSDIENST_URL` | Adresse des Diensts für Orte, freiwillig. Er nennt den Ortsnamen zu einem Foto und sucht Orte nach Namen, für den Wohnort des Empfängers und für die Lage des Urlaubsorts. Fehlt sie, gilt `https://photon.komoot.io`. Leer schaltet beides ab. |
| `BLOB_STORE_ID` | Nummer des privaten Blob-Stores bei Vercel, für eigene Bilder, freiwillig. Vercel setzt sie, sobald der Store mit dem Projekt verbunden ist. Ein Schlüssel ist nicht nötig. Fehlt sie im Betrieb, gibt es keine Bildfunktionen. |
| `BILDER_ORDNER` | Ordner statt Store, nur zum Prüfen eines gebauten Stands auf dem eigenen Rechner. Gehört nie zu Vercel. |
| `WIKIPEDIA_KONTAKT` | Kontakt für Anfragen an die Wikipedia, etwa eine Mailadresse, freiwillig. Er geht bei jedem Abruf einer Tagesseite mit. Die Wikimedia bittet darum und kann Anfragen ohne Kontakt sperren. |

Auf Vercel stehen dieselben Variablen, außer wo „nie“ dabeisteht. Änderungen wirken dort erst nach einem neuen Deployment.

## Baserow: die alte Tabelle

Gilt bei `DATENMODELL=alt`. Neunzehn Felder, alle als Text:

| Feld | Typ | Inhalt |
|---|---|---|
| `Name` | Einzeiliger Text | Steht groß auf der Karte, also „Claudia“ oder „Familie Müller“ |
| `Typ` | Einzeiliger Text | `Person` ergibt „dir“, `Familie` ergibt „euch“. Leer zählt als Familie. |
| `Sprache` | Einzeiliger Text | `de`, `en` oder `es`. Leer zählt als Deutsch. Fehlt das Feld, bleiben alle Karten deutsch. |
| `Geburtstag` | Einzeiliger Text | `TT.MM.` oder `TT.MM.JJJJ`, etwa `28.12.` oder `28.12.1970`. Leer heißt unbekannt. Fehlt das Feld, lassen sich keine Geburtstagskarten anlegen. |
| `Vorgaenger` | Einzeiliger Text | Füllt die App. Nummer der Zeile, aus der eine Geburtstagskarte entstanden ist. |
| `Telefon` | Einzeiliger Text | Freiwillig, nur für dich |
| `Link` | Einzeiliger Text | Link zur Person, freiwillig. Material für die KI. |
| `Kuerzel` | Einzeiliger Text | Code des Kurzlinks. Leer lassen, die Versandseite vergibt ihn. |
| `KuerzelAlt` | Einzeiliger Text | Kürzel aus alten Links. Nicht löschen, sonst gehen diese Links nicht mehr. |
| `Anschreiben` | Langer Text | Eigener Text der Karte. Leer ergibt den Standardtext. |
| `Gruss` | Langer Text | Zeile am Schluss. Leer ergibt keine Zeile. |
| `Status` | Einzeiliger Text | Schreibt die App, siehe unten |
| `Angeschrieben` | Einzeiliger Text | Zeitpunkt von „verschickt“ |
| `Geoeffnet` | Einzeiliger Text | Zeitpunkt des ersten Öffnens |
| `Aufrufe` | Einzeiliger Text | Zahl der Aufrufe |
| `Danke` | Einzeiliger Text | Zeitpunkt des ersten Tipps auf „Danke“ |
| `Antwort` | Langer Text | Nachricht von der Karte. Die erste Zeile schreibt die App, darunter steht der Text. Fehlt das Feld, bleibt „Danke“ ein Zähler ohne Textfeld. |
| `Notiz` | Langer Text | Freie Notiz, nur für dich. In der Tabelle der Versandseite einblendbar und über die Suche zu finden. Die KI bekommt sie nicht. |
| `Karte` | Langer Text | Gestaltung als JSON. Nicht von Hand pflegen. |

Das Feld `Anrede` aus der ersten Fassung wird nicht mehr genutzt und kann stehen bleiben.

`baserow-felder.csv` enthält die Kopfzeile zum Importieren. Fehlt ein Feld, nennt die Versandseite es mit seinem Typ.

Telefon, Link und Notizen erscheinen nie auf der Karte und nie in ihrem Quelltext.

## Baserow: die drei neuen Tabellen

Gilt bei `DATENMODELL=neu`. Alle Felder sind Text, nur `Person` und `Aussendung` sind Verknüpfungen. Was in Klammern „lang“ heißt, ist „Langer Text“, alles andere „Einzeiliger Text“. Maßgeblich ist `FELDER` in `lib/modell.ts`.

| Tabelle | Pflegst du | Schreibt die App |
|---|---|---|
| **Personen** | `Name`, `Vorname`, `Nachname`, `Typ`, `Sprache`, `Telefon`, `Link`, `Geburtstag`, `Notiz` (lang) | `Wohnort` (lang, JSON), `Archiviert` (Zeitpunkt, leer heißt aktiv) |
| **Aussendungen** | `Titel`, `Jahr`, `Anschreiben` (lang), `Gruss` (lang) | `Anlass`, `Textsprache`, `Gestaltung` (lang, JSON) |
| **Karten** | bei offenen Karten `Anschreiben` und `Gruss` (beide lang) | `Kuerzel`, `KuerzelAlt`, `Person` und `Aussendung` (Link zu Tabelle), `Sprache`, `Abweichung` (lang, JSON), `Fest` (lang, JSON), `Status`, `Angeschrieben`, `Geoeffnet`, `Aufrufe`, `Danke`, `Antwort` (lang) |

- Felder gleichen Namens bedeuten dasselbe wie in der alten Tabelle. Am einfachsten pflegst du alles in der App.
- **`Name`** steht groß auf der Karte. **`Vorname`** (höchstens 40 Zeichen) und **`Nachname`** (höchstens 60) gelten nur bei `Typ` `Person`. Beide Felder erscheinen nie auf der Karte, nie in ihrem Quelltext, nie in der Linkvorschau und nie in einem Auftrag an die KI. Wählst du „Vor- und Nachname“ als Namen auf der Karte, steht der volle Name dort, weil er dann in `Name` steht.
- Fehlt `Vorname` oder `Nachname` in Baserow, ist die Eingabe gesperrt und nennt den Grund. Ohne das Feld `Vorname` entfallen auch die Pflicht, der Hinweis und der Filter „Vorname fehlt“.
- **Leer heißt „wie darüber“**: Leere `Sprache` einer Karte folgt der Person, leeres `Anschreiben` und leerer `Gruss` folgen der Aussendung.
- **`Fest`** trägt den Inhalt einer verschickten Karte. Nie von Hand ändern: Ist es nicht lesbar, zeigt der Link einen Fehler, und die Übersicht nennt die Karte.
- `AlteZeilen` (Personen), `Schluessel` (Aussendungen), `AlteZeile` (Karten) und `Pruefsumme` (alle drei) gehören dem Umzug. Sie sind einzeiliger Text und werden nur von ihm gelesen und geschrieben. Anlegen muss man sie trotzdem.
- `Vorgaenger` gibt es nicht mehr. Frühere Geburtstagskarten ergeben sich aus Person, Anlass und Jahr.

`baserow-felder-personen.csv`, `baserow-felder-aussendungen.csv` und `baserow-felder-karten.csv` enthalten je Tabelle die Kopfzeile zum Importieren und eine erfundene Beispielzeile. Eine CSV-Datei bringt keine Feldtypen mit: Lange Felder und die beiden Verknüpfungen stellt man danach um, die Beispielzeilen löscht man. Wie das geht, steht in `docs/umschalten-personen-karten.md`, Teil 2.

## Umzug

`npm run umzug` überträgt die alte Tabelle in die drei neuen. Die alte liest er nur. Vorher `docs/umschalten-personen-karten.md` lesen.

| Aufruf | Wirkung |
|---|---|
| `npm run umzug -- --beispiel` | übt mit Beispieldaten im Arbeitsspeicher, ohne `.env.local` und ohne Netz |
| `npm run umzug -- --trocken` | liest und zählt, fragt nichts, schreibt nichts. Geht auch mit `--beispiel` |
| `npm run umzug` | fragt im Terminal, schreibt dann und berichtet |
| `npm run umzug -- --neu-fragen` | dasselbe, vergisst aber vorher die gemerkten Antworten |

- Zeilen mit gleichem Namen legt er nie ohne Bestätigung zusammen. Namen stehen nur in diesen Fragen, der Bericht nennt Zahlen und Zeilennummern.
- `Vorname` und `Nachname` lässt er leer. Die alte Tabelle kennt sie nicht, und er teilt keinen Namen auf.
- Antworten und Bezug merkt er sich in `umzug/entscheidungen.json`, nur mit Nummern. Die Datei liegt nicht im Repo. Fehlt sie, obwohl die neuen Tabellen gefüllt sind, schreibt er nichts.
- Ein weiterer Lauf holt nach, was in der alten Tabelle dazugekommen ist. Hat in den neuen Tabellen jemand etwas geändert, angelegt oder gelöscht, bricht er ab, ohne zu schreiben.
- **Nach dem Umschalten nicht mehr starten.** Der Schutz greift erst, wenn sich in den neuen Tabellen etwas geändert hat. Deshalb danach `BASEROW_TOKEN_UMZUG` aus `.env.local` löschen.
- Er endet mit 0, wenn alles stimmt oder der Trockenlauf kein Hindernis fand, sonst mit 1, nach Strg+C mit 130.

## Status

| Status | Wann |
|---|---|
| neu | Das Feld `Status` ist leer |
| Link kopiert | Beim ersten „Kopieren“. Ein späterer Status wird nicht zurückgestuft. |
| verschickt | Wenn du den Schalter setzt. Zurücknehmen führt auf „Link kopiert“. |
| geöffnet | Beim ersten Weiterblättern auf der Karte. Bleibt danach immer stehen. |
| geantwortet | Sobald von der Karte eine Nachricht gekommen ist. Bleibt danach stehen. |

- Bloßes Laden zählt nicht. Vorschau-Abrufe der Messenger zählen dadurch nicht mit.
- Links mit `?vorschau=1` zählen weder Öffnen noch „Danke“ und senden keine Antwort.
- Ein Tipp auf „Danke“ erscheint in der Übersicht mit Zeitpunkt. Der erste bleibt stehen.
- Im neuen Datenmodell wird die Karte fest, sobald sie „verschickt“ ist, geöffnet, bedankt oder beantwortet wird. „Link kopiert“ reicht nicht: Bis zum ersten Öffnen folgt sie noch der Person und der Grundgestaltung.

## Antworten von der Karte

Wer am Schluss „Danke“ tippt, kann bis zu 280 Zeichen zurückschreiben. Die Übersicht zeigt die Nachricht beim Empfänger, Karten mit Antwort stehen oben, die jüngste zuerst.

- Voraussetzung ist das Feld `Antwort` in Baserow. Ohne das Feld zeigt die Karte nach „Danke“ wie bisher „Danke zurück! Wir freuen uns.“, und die Versandseite nennt das fehlende Feld.
- Je Karte gibt es eine Antwort. Wer noch einmal schreibt, ersetzt die alte.
- Schreiben kann nur, wer den Link der Karte hat. Je Karte gehen höchstens fünf Nachrichten in einer Stunde durch, danach bittet die Karte um Geduld.
- Die Nachricht ist reiner Text. Steuerzeichen fallen weg, die Übersicht gibt sie maskiert aus.
- Die Karte zeigt eine gespeicherte Antwort nie wieder an, auch nicht im Quelltext.
- In der Vorschau (`?vorschau=1` und auf der Gestaltungsseite) erscheint das Textfeld, es wird aber nichts gesendet.
- Die erste Zeile im Feld gehört der App: Zeitpunkt und die Schreibvorgänge der letzten Stunde. Bitte nicht ändern, der Text darunter lässt sich in Baserow bearbeiten oder löschen.

## Weiterleiten

Am Schluss von Weihnachts-, Neujahrs- und Urlaubskarten steht „Weiterleiten“. Ein Tipp öffnet das Teilen-Menü des Geräts, ohne ein solches Menü wird der Link kopiert.

- Geteilt wird `/gruss/<marke>`, eine neutrale Fassung mit demselben Anlass, Absender und Aussehen und in derselben Sprache. Name, eigene Texte, Stichworte, freie Seiten und Bild fehlen, auch im Quelltext und in der Linkvorschau. Was hinein darf, steht in `neutralerStand()` in `lib/karte.ts`.
- Auf Urlaubskarten bleiben Ort, Region, Land und Höhe. Datum, Koordinaten und Entfernungen fehlen.
- Geburtstagskarten und Urlaubskarten ohne Ort haben den Knopf nicht.
- Die neutrale Fassung zählt nichts, hat kein „Danke“ und kein Textfeld. Die Übersicht erfährt vom Weiterleiten nichts.
- Sie zeigt immer den Stand der persönlichen Karte. Ist die gelöscht, führt auch der geteilte Link zu „Nicht gefunden“.
- `<marke>` ist das verschlüsselte Kürzel (`lib/weitergabe.ts`). Der Link gilt deshalb in beiden Datenmodellen, solange `WEITERLEITEN_SCHLUESSEL` gleich bleibt.
- In der Vorschau der Versandseite ist der Knopf zu sehen, teilt und kopiert aber nichts.

## Kurzlinks und alte Links

Ein Kurzlink besteht aus der Adresse und sechs zufälligen Zeichen ohne Namen.

Alte Kürzel wie `mueller-h4tz` ziehen um, sobald jemand `/versand` öffnet: Das alte Kürzel wandert nach `KuerzelAlt`, in `Kuerzel` steht ein neuer Code. Beide Links funktionieren danach. Drei Sperren schützen verschickte Links:

- Ohne das Feld `KuerzelAlt` zieht nichts um.
- In der echten Tabelle ziehen Kürzel nur aus der veröffentlichten Fassung um (`VERCEL_ENV` ist `production`). Lokal und in einer Vercel-Vorschau bleiben sie, wie sie sind.
- Ein gefülltes `KuerzelAlt` wird nie überschrieben.

Greift eine der ersten beiden Sperren, nennt die Versandseite den Grund.

Im neuen Datenmodell gilt dasselbe für die Tabelle Karten. Neue Karten bekommen ihren Code schon beim Anlegen, und beide Links sind mit umgezogen.

**Zurück zur alten Fassung:** Die alte Fassung kennt `KuerzelAlt` nicht und findet umgezogene Links nicht mehr. Dann die Werte aus `KuerzelAlt` von Hand nach `Kuerzel` zurückkopieren, und zwar nur dort, wo `KuerzelAlt` gefüllt ist. Neue Kurzlinks funktionieren in der alten Fassung nicht. Die neuen Codes vorher notieren, wenn sie schon verschickt sind.

## Karte gestalten

Oben stehen die Stationen der Karte als Reiter, daneben läuft die Vorschau. Beide wandern zusammen. Jede Änderung erscheint sofort in der Vorschau, der Link zeigt sie erst nach „Speichern“. Die Sprache steht im Kopf neben Name und Status.

- **Auftakt**: Farben, Schrift, Schnee und sieben Eigenschaften, dazu Name, Ansprache, Absender, Link, Telefon, Stichworte und Notizen.
  - Stichworte laufen auf der Karte in Textbaum, Kreis und Kugel mit.
  - Notizen sind nur für die KI. Sie stehen im Feld `Karte`, nicht im Feld `Notiz`.
- **Anschreiben**: höchstens 400 Zeichen. Der Standardtext wechselt mit Ansprache und Sprache.
- **Szenen**: die Effekte stehen unten. Neue Karten beginnen mit allen sechs in der Reihenfolge Textbaum, Kreis, Echo, Kugel, Schwerkraft, Zusammenfinden. Jeder gewählte Effekt wird eine Szene, die Reihenfolge ist änderbar.
- **Spruch**: Jede Szene hat in ihrem Reiter das Feld „Spruch für diese Szene“ mit allen 25 Sprüchen, „Eigener Spruch“ bis 90 Zeichen und „Kein Spruch“. Die Liste steht in der Sprache der Karte. Fehlt ein gewählter Spruch in einer Sprache, zeigt die Karte den Spruch, der zum Effekt gehört. Vorbelegt ist der Spruch, der zum Effekt gehört. Steht ein Spruch schon in einer anderen Szene, ist er markiert und bleibt wählbar. Ältere Karten zeigen dieselben Sprüche wie vorher.
- **Im neuen Datenmodell** stehen Name, Ansprache, Link, Telefon und Geburtstag nur zum Lesen da, mit einem Link zur Person. Dazu nennt die Seite, was von der Grundgestaltung abweicht. Bei einer festen Karte steht oben „Diese Karte ist verschickt. Speichern ändert sie auch beim Empfänger.“ Wird sie fest, während das Speichern läuft, sagt die Seite das: Die Änderung ist dann gespeichert, der Link zeigt sie aber erst nach einem zweiten „Speichern“.
- **Foto**: ein eigenes Foto in den Buchstaben, auf der Seite „Fenster“. Gewählt wird es im Reiter „Auftakt“, siehe „Foto auf der Karte“.
- **Schluss**: Gruß, freiwillig, höchstens 120 Zeichen.
- **Zufallsvorschlag** würfelt die Reihenfolge der Szenen, je Szene einen Spruch, Farben, Schrift und Eigenschaften. Die gewählten Stile, Schnee, Stichworte, Notizen und Texte bleiben. „Rückgängig“ nimmt den letzten Vorschlag zurück, egal ob vom Zufall oder von der KI, auch eine Übersetzung. Das Foto der Karte bleibt dabei. Änderungen von Hand nimmt es nicht zurück.

### Farben

- **Grund** und **Schrift** sind frei wählbar, als Hex-Wert oder über das Farbfeld. „Farben tauschen“ dreht beide um.
- Der **Akzent** ist freiwillig. Er färbt nur den Namen in Kreis, Kugel, Echo und Textbaum. Bleibt er leer, zeigt die Karte genau zwei Farben.
- Acht **Vorlagen** füllen die Felder mit einem Klick: Nacht, Papier, Tanne, Glut, Tiefblau, Orange, Rosé und Messing.
- Die Seite nennt den Kontrast und warnt unter 4,5 zu 1. Speichern geht trotzdem.

### Schrift

Jede Karte hat eine Schrift für alle Plakate. Zur Wahl stehen 13: Bricolage Grotesque (Standard), Anybody, Archivo, Schibsted Grotesk, Big Shoulders Display, Unbounded, Fraunces, Playfair, Newsreader, Cinzel, Roboto Slab, Hepta Slab und Pixelify Sans. Breite und Stärke bewegen Bricolage Grotesque, Anybody, Archivo und Playfair, die übrigen nur die Stärke. Cinzel kennt nur Versalien und kein großes ẞ, aus „Weiß“ wird dort „WEISS“. Die Liste zeigt jede am Namen der Karte. Auch der Text des Anschreibens steht in dieser Schrift und füllt seinen Platz: kurze Texte groß, lange klein, was auch klein nicht passt, rollt. Sprüche, Absender, Gruß und Bedienung stehen immer in Instrument Serif. Das Vorschaubild im Messenger zeigt den Namen in der Schrift und den Farben der Karte.

### Schnee und Eigenschaften

- **Schnee** ist bei neuen Karten aus. Eingeschaltet fällt er über alle Bilder außer dem Anschreiben.
- **Eigenschaften** steuern nur Tempo und Unruhe. „festlich“ und „minimalistisch“ ändern die Bewegung nicht, sie sind Hinweise für die KI.

### Absender

Je Karte steht der Absender zur Wahl: Die Jankowskis (Vorgabe), Claudia und Thorsten, Arthur und Richard oder eine einzelne Person. Er steht unter dem Anschreiben, am Schluss, im Bild und in der Beschreibung des Links. Karten ohne Angabe kommen von der ganzen Familie.

Schreibt eine Person, stehen Standard-Anschreiben, Rückfrage und Dank in der Ich-Form, und der Auftrag an die KI verlangt sie. Sprüche mit „wir“ stehen dann nicht zur Wahl. Eigene Texte ändern sich nicht. Die Liste steht in `lib/absender.ts`, ein weiterer Absender ist dort ein neuer Eintrag.

### Freie Seiten

Bis zu drei Seiten mit eigenem Text, je Seite bis zu vier Zeilen mit je 18 Zeichen. Jede Zeile füllt die Breite. Eine freie Seite lässt sich erst einschalten, wenn etwas darin steht, und kann wie jede Szene einen Spruch tragen. Unter „Ablauf“ wandert sie an ihren Platz. Der Zufallsvorschlag mischt sie mit, lässt aber ihren Spruch stehen.

### Inhalte auswählen

Ein Anlass kann eigene Inhalte je Karte haben (`stoff` in `lib/anlaesse/`). Dann steht im Reiter „Auftakt“ eine Auswahl aus vier Gruppen:

- **Gruß**: ein oder zwei Wörter, je höchstens zwölf Zeichen
- **Stichworte**: dieselben wie im Textfeld, höchstens acht
- **Sätze**: höchstens zwölf, sie stehen danach bei jeder Szene als Spruch zur Wahl
- **Zahlen**: höchstens fünf, eine davon steht groß

Nichts ist vorab angehakt, und gespeichert wird nur, was angehakt ist. Über Vorschlägen aus der KI oder einer fremden Quelle steht „Vorschläge, nicht geprüft.“, dazu gegebenenfalls ein Link zum Nachsehen. Zahlen, die der Code rechnet, tragen den Hinweis nicht. In jeder Gruppe lässt sich auch selbst schreiben, die Karte braucht also weder die KI noch eine Quelle.

Weihnachten nutzt diese Auswahl nicht.

### Geburtstag: der Tag

Eine Geburtstagskarte braucht einen Geburtstag. Er steht im Feld `Geburtstag` der eigenen Zeile und lässt sich im Reiter „Auftakt“ ändern, das Jahr darf fehlen. Bei anderen Anlässen steht er unter „Angaben“ und erscheint nicht auf der Karte.

- **Karte für das Jahr** sagt, welcher Geburtstag gemeint ist. Beim Anlegen ist es der nächste. Der 29.2. zählt in Jahren ohne Schalttag als 28.2., auf der Karte steht der 29.2.
- **Zahlen**: Datum und Sternzeichen rechnet der Code immer, dazu mit Geburtsjahr und „Alter zeigen“ das Alter, den Wochentag der Geburt und die gelebten Tage. Groß steht das Datum oder das Alter. Liegt der Tag an der Grenze zweier Sternzeichen, wählst du eines aus.
- **Alter zeigen** ist aus und ohne Geburtsjahr gesperrt. Solange es aus ist, steht nichts davon im Quelltext der Karte, und die KI erfährt weder Alter noch Geburtsjahr. Notizen bekommt sie unverändert. Nennt ein Vorschlag trotzdem eine Zahl, fällt er weg.
- **Plakate zum Alter**: Jahresringe, Lebensspirale, Linienstich und Zählwerk stehen erst mit „Alter zeigen“ unter „Stile“ zur Wahl, von allein kommt keines auf eine Karte. Schaltest du es aus, fallen sie weg und kommen beim Wiedereinschalten nicht von selbst zurück. Stehen sie in einer Grundgestaltung, fehlen sie auf allen Karten, die das Alter nicht zeigen. Die Folgekarte im nächsten Jahr beginnt ohne sie.

- **Vorschläge zum Tag holen**: Der Server liest die Tagesseite der Wikipedia in der Sprache der Karte, etwa „28. Dezember“, und die KI wählt daraus Namen und Ereignisse. Sie muss zu jedem Vorschlag die Zeile der Quelle wörtlich nennen. Der Code vergleicht sie mit der Seite und verwirft, was dort nicht steht. In der Liste stehen Jahr und Beruf, auf die Karte kommt nur der Name.
- **Selber Tag, selbes Jahr** ist eine eigene Gruppe. Es gibt sie nur mit Geburtsjahr und „Alter zeigen“. Schaltest du es aus, sind ihre Namen abgewählt. Nach einem Neuladen weiß die Seite nicht mehr, woher ein Stichwort kam, dann wählst du sie selbst ab.

Dass ein Vorschlag auf der Tagesseite steht, heißt nicht, dass er stimmt. Darum steht „nicht geprüft“ darüber, mit einem Link zur Seite. Ohne KI oder ohne Netz bleibt die Karte baubar: Zahlen rechnet der Code, alles andere lässt sich tippen.

Gelesen wird die Seite in `lib/tagesseite.ts` über die Schnittstelle der Wikipedia, nur auf Knopfdruck, und danach eine Woche zwischengespeichert. Die Texte stehen unter CC BY-SA 4.0. Gerechnet wird in `lib/geburtstag.ts`, mit Kalendertagen und ohne Zeitzonen.

### Urlaub: der Ort

Eine Urlaubskarte braucht einen Ort. Ohne ihn lässt sie sich nicht speichern, und statt des Kurzlinks steht in der Übersicht ein Hinweis. Groß im Auftakt steht der Ort oder die Region, darunter „Für …“ und eine Zeile mit Region, Land und Datum. Auch Seitentitel und Vorschaubild zeigen den Ort.

- **Tippen** geht immer. Nur der Name muss sein.
- **Aus dem Foto der Karte**: Wählst du oben unter „Foto“ ein neues Foto, liest der Browser Koordinaten, Höhe und Tag aus dem Original (`lib/fotodaten.ts`) und trägt sie als Vorschlag ein. Leere Felder füllt er gleich. Steht irgendwo schon etwas anderes, fragt das Formular vorher. Fehlen die Ortsdaten, sagt es das. Fotos aus dem Vorrat haben nie welche.
- **Ohne Bildspeicher** heißt der Knopf „Ort aus einem Foto lesen“. Die Seite sagt dann, dass sie das Foto selbst nicht zeigen kann.
- **Ortsname**: Mit den genauen Koordinaten fragt der Server einmal je Foto [Photon](https://photon.komoot.io) von komoot (`lib/ortsdienst.ts`). Der Dienst braucht keinen Schlüssel und erlaubt gelegentliche Anfragen. Die Daten stammen von OpenStreetMap (ODbL), das steht im Formular. Antwortet er nicht, wird getippt.
- **Lage suchen**: Fehlen Breite und Länge, sucht der Knopf sie zum getippten Ort mit Region und Land. Übernommen wird nur die Lage. Name, Region und Land bleiben, wie sie getippt sind.
- **Wohnort des Empfängers**, freiwillig: Ort tippen, „Suchen“ drücken, einen Treffer wählen. Auf der Karte steht davon nur die Entfernung, siehe unten.
- **Vorschläge zum Ort holen**: Die KI schlägt Grüße, Stichworte und Sätze vor. Sie erfährt nur Ort, Region und Land.
- **Zahlen** rechnet der Code: Höhe, Koordinaten, Datum und die Entfernung.

Gespeichert werden Koordinaten mit zwei Nachkommastellen, das ist etwa ein Kilometer, und vom Datum nur der Tag. Ohne gewählten Gruß steht in den Effekten der Ortsname.

Die Zeile „Entfernung“ wird angehakt wie jede Zahl. Was sie sagt, hängt vom Wohnort ab:

| Lage | Zeile auf der Karte |
|---|---|
| Mit Wohnort, ab 10 km | „180 km von dir“ oder „von euch“, auf zehn Kilometer gerundet |
| Mit Wohnort, unter 10 km | keine |
| Mit Wohnort, Urlaubsort ohne Koordinaten | keine |
| Ohne Wohnort, mit `HEIMATORT` | „200 km von zu Hause“ |
| Ohne beides | keine |

Der Wohnort ist privat. Er steht nur im Feld `Karte`, im neuen Datenmodell bei der Person im Feld `Wohnort`, und auf der angemeldeten Versandseite, nie im Quelltext der Karte, in einer Adresse oder in einem Auftrag an die KI. Gespeichert werden Name und Lage mit zwei Nachkommastellen.

Beide Suchen fragen Photon je Klick einmal und immer auf Deutsch, beim Tippen geht nichts hinaus. Aus einer Adresse mit Kommas fallen Postleitzahl und Teile mit Hausnummer weg, aus „Musterstraße 5, 38100 Braunschweig“ wird „Braunschweig“. Eine Straße ohne Hausnummer oder einen Personennamen erkennt die App nicht, beides ginge mit hinaus. Am besten also nur den Ort tippen.

Kennt die Schrift ein Zeichen des Orts nicht, sagt das Formular, welches.

### Eigene Bilder

`/versand/bilder` ist der Vorrat eigener Fotos. Auf eine Karte kommt eines davon in ihrer Gestaltung, siehe „Foto auf der Karte“. Hier vorab hochladen musst du nicht. Unter jedem Bild stehen die Karten, die es nutzen, ein Klick auf den Namen öffnet die Gestaltung. Der Link steht in der Übersicht, sobald es einen Bildspeicher gibt.

- **Hochladen**: eine oder mehrere Dateien, sie laufen nacheinander. Der Browser verkleinert jedes Foto auf höchstens 1600 px und zielt auf höchstens 400 KB. Ort, Kamera und alle anderen Fotodaten fallen dabei weg. Das Original verlässt das Gerät nicht.
- **Prüfung**: Der Server nimmt nur Angemeldete und nur JPEG bis 600 KB und 1600 px. Trägt eine Datei noch Fotodaten, auch ein Farbprofil, lehnt er sie ab.
- **HEIC** und andere Formate gehen nur, wenn der Browser sie lesen kann. Sonst steht das bei der Datei, und die übrigen laufen weiter.
- **Doppelte**: Dasselbe Foto aus demselben Browser ergibt einen Eintrag, Name und Tag des ersten bleiben. Verschiedene Browser verkleinern verschieden, dann entstehen zwei.
- **Löschen** fragt nach, wenn eine Karte das Bild nutzt, und nennt die Namen. **Aufräumen** zeigt erst alle Bilder ohne Karte und löscht sie nach einem zweiten Klick. Ist die Tabelle nicht lesbar, wird nichts gelöscht. Zurückholen lässt sich kein Bild.
- **Im neuen Datenmodell** zählen auch die Bilder in Grundgestaltungen und in festen Karten als benutzt. Die alte Tabelle prüft die App nicht: Ein Bild, das nur sie noch nutzt, würde nach einem Rückweg fehlen. Darauf weisen „Aufräumen“ und jedes Löschen hin, deshalb fragt Löschen hier auch bei ungenutzten Bildern nach.
- **Frisch hochgeladen**, nur im neuen Datenmodell: „Aufräumen“ lässt Bilder von gestern und heute stehen. Ein neues Foto steht erst nach „Speichern“ auf einer Karte und kann in einem anderen Fenster noch darauf warten. Der Vorrat kennt nur den Tag, so sind es immer mindestens 24 Stunden. Nicht geschützt ist ein älteres Bild, das gerade jemand aus dem Vorrat gewählt, aber noch nicht gespeichert hat. Einzeln löschen lässt sich auch ein frisches.
- **Leerer Name**, nur im alten Datenmodell: Eine Zeile ohne `Name` zählt nicht als Karte. Leert jemand in Baserow den Namen, gilt ihr Bild als ungenutzt.
- „Karte für 2027“ und „Empfänger übernehmen“ nehmen das Bild nicht mit.

Wer den Link einer Karte hat, kann ihr Bild sehen, auch einzeln unter `/<code>/bild`. Lade also nichts hoch, was der Empfänger nicht sehen darf.

**Speicher**: Auf Vercel liegen die Bilder in einem privaten Blob-Store, unter `vorrat/`. Ein Bild heißt nach der Prüfsumme seines Inhalts. Namen, Maße und Tage aller Bilder stehen zusammen in `vorrat/verzeichnis.json`. Diese Datei bitte nicht löschen: Die App baut sie zwar aus der Dateiliste neu auf, aber ohne Namen und Maße. Mit `npm run dev` liegt alles im Ordner `.bilder/` im Projekt, auch wenn `BLOB_STORE_ID` gesetzt ist. Er beginnt mit den drei gemeinfreien Testbildern aus dem Labor.

**Kontingent**: Im Hobby-Tarif sind je Monat 2.000 teure Zugriffe (Schreiben, Auflisten) und 10.000 einfache (Lesen) frei, dazu 1 GB. Darüber sperrt Vercel den Store für 30 Tage. Ein neues Bild kostet zwei teure Zugriffe, Umbenennen, Löschen und Aufräumen je einen, die Seite zu öffnen ein Lesen. Aufräumen liest im neuen Datenmodell einmal mehr, wegen der Tage der Bilder. Übersicht, Linkvorschau und Karten ohne Bild fragen den Store nicht. Eine Karte mit Bild kostet je Browser ein Lesen, sobald jemand bis kurz vor die Seite „Fenster“ blättert, jeder weitere Besuch keines. Die Gestaltung einer Karte mit Foto zu öffnen kostet je Browser ein Lesen, wegen des Vorschaubilds, ein gerade hochgeladenes dabei keines. „Aus meinen Bildern“ kostet ein Lesen dazu und eines je Bild, das dieser Browser noch nicht kennt. Vor dem Klick liest niemand den Vorrat. Der Ordner-Speicher schreibt jeden Zugriff nach `zugriffe.log`, dort lässt sich nachzählen.

### Foto auf der Karte

Eine Karte kann ein Foto tragen. Es füllt die Buchstaben auf einer eigenen Seite, „Fenster“. Dafür gibt es einen Abschnitt, „Foto“ im Reiter „Auftakt“, bei Urlaubskarten ganz oben:

- **Neues Foto**: Der Browser verkleinert es, legt es ohne Fotodaten im Vorrat ab und setzt es gleich auf die Karte. Blättern kannst du dabei weiter, nur „Speichern“ wartet, bis es angekommen oder abgebrochen ist.
- **Aus meinen Bildern** zeigt den Vorrat. Diese Fotos haben keine Ortsdaten mehr, im Urlaub tippst du den Ort dann selbst.
- **Seite „Fenster“**: Sie kommt mit dem Foto, im Urlaub gleich nach dem Anschreiben, sonst vor dem Schluss. Gibt es sie schon, bleibt sie, wo sie ist. Unter „Ablauf“ lässt sie sich verschieben oder abwählen.
- **Das gewählte Foto** steht an jeder Station: Vorschaubild, Name, „Auf der Karte ansehen“, „Anderes Foto“ und „Foto entfernen“. Solange es nicht gespeichert ist, steht das dabei. Der Name wird mit der Karte gespeichert, bei älteren Karten steht dort „Foto aus deinen Bildern“.
- **Ausschnitt**, an der Seite „Fenster“: das Bild ziehen oder die beiden Regler nehmen. Ein Regler ist gesperrt, wenn das Bild in dieser Richtung ganz zu sehen ist. Der Ausschnitt gilt für den Ruhepunkt, dazwischen fährt das Bild langsam umher.
- **Behandlung**, ebenfalls dort: Raster (Punkte wie im Druck), Duoton (weiche Töne) oder Schwelle (zwei klare Flächen). Aus dem Foto kommt nur Helligkeit, die Farben sind die der Karte. Den schwächsten Ton hält die App auf Abstand zum Grund, er liegt aber unter 3 zu 1. Lesbar bleibt der Name, weil die Buchstaben groß sind.
- **Foto entfernen** nimmt auch die Seite „Fenster“ von der Karte. Im Vorrat bleibt das Foto.
- Der Link zeigt alles erst nach „Speichern“, die Vorschau sofort.

**Datenschutz**: Das Original und seine Fotodaten bleiben im Browser. Gespeichert wird die verkleinerte Fassung, und wer den Link der Karte hat, kann sie sehen. Genaue Koordinaten gehen nur bei Urlaubskarten hinaus, einmal je Foto an Photon, für den Ortsnamen.

Ohne Bildspeicher lässt sich kein Foto auf eine Karte setzen, und Karten mit Foto zeigen die Seite „Fenster“ dann nicht. Bei Urlaubskarten bleibt das Lesen des Orts.

**Beim Empfänger**: Den Zeichenkern und das Bild lädt nur eine Karte mit Bild, und erst an der Station vor dem Fenster. Kommt das Bild später, stehen zuerst volle Buchstaben da, und es blendet ein. Kommt es gar nicht, bleiben sie stehen, ohne Meldung. In der Konsole des Browsers steht dann trotzdem der Fehler der Anfrage. Linkvorschau und Miniatur zeigen nie ein Bild. ID und Name des Bilds stehen weder im Quelltext noch in einer Antwort an den Empfänger.

**Bild zurücknehmen**: Entfernst du es von der Karte und speicherst, antwortet `/<code>/bild` sofort mit 404. Auch wer es schon gesehen hat, bekommt es bei einem neuen Besuch nicht mehr. Löschst du es nur im Vorrat, sehen es Browser weiter, die es schon geladen haben. Auch die Gestaltung bemerkt das Fehlen in einem solchen Browser erst, wenn du die Auswahl öffnest.

### Die Effekte

| Effekt | Familie | Was passiert |
|---|---|---|
| Kreis | Bahnen | Ringe aus Name, Weihnachtsgruß und Stichworten drehen sich gegeneinander |
| Kugel | Bahnen | Der Name läuft als Gürtel um eine Kugel aus Stichworten |
| Echo | Verzerrung | Der Name steht mehrfach übereinander, zur Mitte hin fetter und höher |
| Schwerkraft | Physik | Die Buchstaben des Namens purzeln in einen Kreis. Schütteln oder ein Finger wirbelt sie auf. |
| Zusammenfinden | Physik | Kleine Buchstaben des Namens finden sich zu „Frohe Weihnachten“ |
| Textbaum | Layout | Name, Gruß und Stichworte laufen als Zeilen durch einen Baum |
| Zahlen | Layout | Eine große Zahl und bis zu vier Zeilen. Jede Ziffer zählt einmal weiter, bis sie wieder steht. |
| Freitext | Layout | Die eigenen Zeilen einer freien Seite. Eine Welle aus Stärke und Breite läuft hindurch. |
| Fenster | Bahnen | Das Bild der Karte in den Buchstaben, langsam bewegt. Der Text ist der des Auftakts, im Urlaub also der Ort. Ein einzelnes Wort steht mehrfach da, wenn daneben Platz bleibt. |
| Umspringer | Bahnen | Nur bei Neujahr. Vier große Ziffern: Die neue schiebt die alte hinaus. Danach wechselt das Jahr Ziffer für Ziffer zurück. |
| Umspringer, haarfein | Bahnen | Dasselbe in ganz feinen Ziffern |
| Umspringer, Gegensatz | Bahnen | Dasselbe, feine und fette Ziffern gemischt |
| Sternchen | Layout | Nur bei Neujahr. Fünf Sternchen steigen auf und platzen, darunter steht groß der Gruß. |
| Zwischen den Jahren | Bahnen | Nur bei Neujahr. Altes und neues Jahr stehen zweistellig übereinander und überlappen sich, dann zieht das alte weiter. |
| Zwölf Monate | Layout | Nur bei Neujahr. Alle Monate untereinander, reihum wird einer groß und fett. |
| Goldregen | Bahnen | Nur bei Neujahr. Der Name rieselt als Leuchtspur herab, oben haarfein, unten fett. |
| Funkenflug | Layout | Nur bei Neujahr. Ein Raster aus Sternchen, in dem Explosionen den Namen schreiben. |
| Feuerwerk | Bahnen | Nur bei Neujahr. Der Name platzt in Strahlen auseinander. |
| Countdown | Layout | Nur bei Neujahr. Fünf Ziffern in fünf Schriften zählen herunter, danach stehen Gruß und Name. |
| Kerzen | Layout | Nur zum Geburtstag. Der Name brennt ab, indem seine Buchstaben dünner werden, und wächst nach. Darunter steht der Gruß. |
| Jahresringe | Bahnen | Nur zum Geburtstag mit „Alter zeigen“. Um das Alter liegt je Jahr ein Ring, höchstens 130. |
| Lebensspirale | Bahnen | Nur zum Geburtstag mit „Alter zeigen“. Alle Jahre von der Geburt bis zum gefeierten Jahr, von fein bis fett. |
| Linienstich | Layout | Nur zum Geburtstag mit „Alter zeigen“. Feine Linien, nur ihre Stärke formt das Alter. |
| Zählwerk | Layout | Nur zum Geburtstag mit „Alter zeigen“. Zählt von eins bis zum Alter, jeder Schritt in einer anderen Schrift. |
| Horizont | Layout | Nur im Urlaub. Der Ort geht über dem Wasser auf und spiegelt sich darin, nach oben wird jede Wiederholung feiner. |
| Brandung | Bahnen | Nur im Urlaub. Der Ort läuft in Zeilen, hinten klein, vorn groß, und eine Welle geht durch die Stärke der Buchstaben. |

Eine Karte zeigt höchstens einen Umspringer. Wählst du einen zweiten, nimmt er im Ablauf den Platz des ersten ein.

„Zahlen“ steht nur zur Wahl, wenn unter „Inhalte auswählen“ eine Zahl angehakt ist. In neuen Karten ist der Effekt aus. „Fenster“ gibt es nur auf Karten mit Foto.

### Musterbogen

`/versand/muster` zeigt alle Plakate gleichzeitig mit einem frei wählbaren Namen, ohne eine Karte anzulegen. Die Einstellungen stehen in der Adresse und lassen sich so weitergeben, zum Beispiel `/versand/muster?name=Familie+Weiß&schrift=fraunces`. Ein Klick auf ein Plakat öffnet es groß. „Fenster“ zeigt dort je Anlass ein gemeinfreies Testbild: Weihnachten und Neujahr die Landschaft im Raster, Geburtstag das Stillleben in Duoton, Urlaub das Bauwerk mit Schwelle. Unter „Format“ lässt sich die Höhe des Handys wählen (390 × 664, 750, 844 und 360 × 640), beim Anschreiben die Länge des Texts. Die Sprache steht mit in der Adresse (`sprache=en`), die Probetexte des Anschreibens bleiben deutsch. Auch Absender (`absender=thorsten`) und freie Seiten (`text1=Erste Zeile|zweite`, bis `text3`) lassen sich dort ausprobieren. Mit `anlass=probe` lässt sich ein anderer Anlass ansehen. Dort steht auch die Auswahl der Inhalte. Sie wandert mit in die Adresse, mehrere Werte trennt `|`: `gruss=Moin`, `worte=Ebbe|Flut`, `saetze=…`, `zahlen=hoehe|=42 Möwen`. Ein `=` steht vor einer getippten Zahl. Den Ort einer Urlaubskarte nennen `ort`, `region`, `land`, `ebene=region`, `lage=36.75|-3.88`, `hoehe`, `datum` und `entfernung`, den Tag einer Geburtstagskarte `geburtstag=28.12.1970`, `fuerjahr=2026` und `alter=1`. Nur mit `alter=1` erscheinen die vier Plakate zum Alter. Das begrüßte Jahr einer Neujahrskarte nennt `jahr=2030`, ohne Angabe ist es das nächste Neujahr.

`/versand/muster/fusskante` prüft für einen Namen und eine Schrift, ob ein Plakat in den vier Formaten unter den Fuß der Karte ragt, und nennt die Zahl der betroffenen Pixel je Station. Aufruf zum Beispiel mit `?name=Familie+Weiß&schrift=playfair`. Geprüft wird je Sprache (`&sprache=es`), weil der Gruß verschieden lang ist. Die Umspringer und „Zwischen den Jahren“ dürfen in der Bewegung unter die Kante, dort steht „erlaubt“ mit der Zahl der Pixel. Im Ruhefenster gilt auch für sie 0. Ringe und Linien der Plakate „Jahresringe“ und „Linienstich“ dürfen dort immer enden. Dasselbe gilt für das Wasser in „Horizont“. Ob Zahl und Ort darüber bleiben, zeigt nur das Bild.


### Typo-Labor

`/versand/labor` zeigt Schriftexperimente neben der Karte. Nur „Fenster“ gibt es auch auf Karten. `BAUSTEINE`, `components/szenen.ts` und die Effekte kennen das Labor nicht.

- Jedes Experiment ist eine Datei unter `components/labor/experimente/` und hält den Vertrag der Effekte ein, damit es später in die Karte wandern kann. Die Anleitung steht am Kopf von `components/labor/vertrag.ts`, das Register in `components/labor/experimente.ts`.
- Die Übersicht zeigt je Experiment ein Standbild am Ruhepunkt, einmal gezeichnet. Dort läuft keine Schleife: Alle Experimente in Bewegung auf einer Seite lasten den Browser aus.
- Ein Tipp öffnet die Seite des Experiments, etwa `/versand/labor/walze`: volle Kartengröße, Bewegung, drei bis fünf Regler, die Werte als Zeile zum Kopieren (`feld: dichte=24 fleck=0.3 tempo=1 kante=0.35`), der Weg der Unschärfe, die gemessene Bildrate und die Rechenzeit je Bild.
- Alles steht in der Adresse und bleibt beim Wechsel zwischen Übersicht und Einzelseiten erhalten: `name`, `schrift`, Farben und `format` wie im Musterbogen, dazu `feld.dichte=28`. Auf der Einzelseite kommt `t=<Sekunden>` oder `t=ruhe` dazu. Dieselbe Adresse zeigt dasselbe Bild. Alte Adressen mit `gross=feld` führen auf die Einzelseite.
- Unschärfe läuft über eine Schnittstelle mit vier Wegen (`components/labor/unschaerfe/vertrag.ts`): `stufen` (Standard, lädt nichts nach), `filter`, `css` und `webgl`. Der Weg steht je Experiment in der Adresse, etwa `walze.weg=webgl`. `/versand/labor/unschaerfe` lässt je Szene (`szene=schaerfe` oder `szene=schmelze`) einen Weg in voller Kartengröße laufen, mit seiner Bildrate. Die anderen Wege stehen als Standbild daneben, ein Tipp schaltet um. Es läuft nie mehr als ein Weg, sonst bremsen sie sich gegenseitig und die Messung gilt für keinen.
- three.js lädt nur hier: auf einer Einzelseite erst, wenn sie den Weg `webgl` wählt, auf der Prüfseite gleich, weil dort das Standbild dieses Wegs steht. Die Übersicht zeichnet immer auf dem Weg `stufen`. Fehlt WebGL oder geht der Kontext verloren, steht das Standbild des Ruhepunkts.
- **Fenster** (`/versand/labor/fenster`) war die Probe für eigene Bilder, Stufe 1 aus `docs/konzept-bilder.md`. Labor und Karte nutzen denselben Zeichenkern, `components/effekte/fenster.ts`. Der Name steht quer, seine Buchstaben sind das Fenster zu einem Foto, das dahinter langsam vorbeifährt. Aus dem Foto kommt nur Helligkeit, die Farben sind immer die der Karte. Zur Wahl stehen Duoton, Raster und Schwelle, dazu drei gemeinfreie Testbilder. Quelle und Lizenz stehen in `public/labor/fenster/QUELLEN.md`. Lädt ein Foto nicht, steht der Name ohne Bild da. Hochladen lässt sich hier nichts.
- Gruß und Stichworte der Experimente kommen aus `components/labor/texte.ts`, der einen Stelle für weitere Sprachen.

## KI

Diese Knöpfe rufen ein Modell über OpenRouter auf. Es geht nur etwas hinaus, wenn du einen davon drückst.

| Knopf | Was er ändert | Was hinausgeht |
|---|---|---|
| „KI ändern lassen“ | Szenen, Sprüche, Farben, Schrift, Eigenschaften, Stichworte, Anschreiben, Gruß | Name, Sprache, „dir“ oder „euch“, Link als Text, Notizen der Gestaltungsseite, der aktuelle Stand dieser Felder und deine Anweisung |
| „Vorschläge zum Ort holen“ | nichts, füllt nur die Auswahl | Ort, Region und Land einer Urlaubskarte |
| „Vorschläge zum Tag holen“ | nichts, füllt nur die Auswahl | Tag und Monat, Ansprache und der Text der Tagesseite, mit „Alter zeigen“ auch das Geburtsjahr |
| „Mit KI übersetzen“ | nur die eigenen Texte, die nach einem Wechsel der Sprache noch offen sind | diese Texte, die Sprache, die Ansprache und die Wörter aus Name und Ort, die in den Texten vorkommen |
| „Mit KI verbessern“ | nur das Anschreiben | das Anschreiben, die Sprache und „dir“ oder „euch“ |

- Telefon, Kurzcode, der Wohnort des Empfängers und das Baserow-Feld `Notiz` gehen nie hinaus.
- Den Link ruft die App nicht ab. Was das Modell über die Person wissen soll, gehört in die Notizen.
- Ohne Anweisung macht die KI einen freien Vorschlag.
- Das Ergebnis ist erst nach „Speichern“ fest. Unbrauchbare Antworten werden verworfen, dann bleibt alles, wie es war. Ist nur eine einzelne Farbe oder die Schrift ungültig, bleibt dort der bisherige Wert.
- Eine Übersetzung prüft der Server je Text: Länge, Ansprache, Ich-Form, Alter und ob Namen stehen geblieben sind. Was nicht taugt, bleibt alt und offen.
- Bei Anlässen mit Auswahl der Inhalte lässt „KI ändern lassen“ die Stichworte in Ruhe. Dort gilt nur, was angehakt ist.
- Den Schalter für Schnee ändert die KI nicht.
- Vom Bild und von der Seite „Fenster“ erfährt die KI nichts. Die Seite bleibt an ihrem Platz und behält ihren Spruch. Nur beim Übersetzen geht ein eigener Spruch dieser Seite mit, ohne Hinweis auf das Bild.
- Texte kommen in der Sprache der Karte zurück. Zur Wahl stehen der KI nur Sprüche, die es in dieser Sprache gibt.
- `npm run ki:check -- --sprache=es` (auch `de`, `en`, `alle`) schickt die echten Aufträge mit erfundenen Namen los und gibt die Antworten zum Lesen aus. `--anlass=<id>` wählt den Anlass.

## Mit Beispieldaten prüfen

```
BASEROW_TOKEN= VERSAND_CODE= OPENROUTER_API_KEY= npm run dev
```

Die leeren Werte schlagen `.env.local`. Die App läuft dann mit siebenundzwanzig Beispielen aus `daten/beispiel.ts` und berührt die echten Tabellen nicht. Änderungen gelten bis zum Neustart.

Das neue Datenmodell läuft mit denselben Beispielen, wenn `DATENMODELL=neu` davorsteht:

```
DATENMODELL=neu BASEROW_TOKEN= VERSAND_CODE= OPENROUTER_API_KEY= npm run dev
```

Seine Zeilen rechnet `daten/beispielbestand.ts` mit demselben Code um wie der echte Umzug. Es sind 24 Personen, 6 Aussendungen und 27 Karten. Alle Adressen unten gelten in beiden Modellen.

- `/k7m3xq`: Mara, Person, Standardkarte. Diese Seite zuerst öffnen. Kommt „Nicht gefunden“, läuft die App mit echten Daten.
- `/versand`: Übersicht, oben steht „Du siehst Beispieldaten“
- `/versand/muster`: Musterbogen, arbeitet immer ohne echte Daten
- `/fuer/mueller-h4tz`: Familie Müller, alter Link
- `/fuer/jonas-p7wd`: Jonas Beispiel, alte Karte mit eigenen Sprüchen
- `/emc4rt` und `/hrt7fy`: Emily Carter und The Hartley Family, englisch
- `/ucm8ra` und `/rtg9fa`: Lucía Romero und Familia Ortega, spanisch
- `/tmk8pr`, `/ab9rsk` und `/nr7ksn`: Urlaubskarten aus Nerja, Clausthal-Zellerfeld und dem Harz
- `/jt4smf`, `/hn5vkw` und `/ab6sra`: Geburtstagskarten ohne Jahr, mit Jahr und Alter aus, mit Jahr und Alter an
- `/bj4hmn` und `/gr5tad`: eine verschickte Geburtstagskarte von 2026 und eine zum selben Tag wie `/hn5vkw`
- `/wb6tng` und `/qn7tfa`: Urlaubskarten mit Wohnort des Empfängers, eine Person und mehrere. `/wb8xms` ist die Weihnachtskarte derselben Person wie `/wb6tng`, zum Ausprobieren von „Empfänger übernehmen“
- `/wnt4fd`, `/yv5gbt` und `/jh8urb`: Karten mit Bild. Familie Winterfeld zu Weihnachten im Raster, Ylvi zum Geburtstag in Duoton auf hellem Grund, Schierke im Urlaub mit Schwelle. Im Vorrat stehen die Karten beim Bild, und Löschen fragt nach
- `/rf7dxm` und `/rf8ukb`: zwei Karten von Ronja Feddersen, eine beantwortet, eine englisch und offen. Im neuen Modell ist sie eine Person
- `/jp5wkt` und `/jp6nhd`: zwei verschiedene Menschen namens Jan Petersen. Der erste ist im neuen Modell archiviert, `/fuer/jan-r4wk` ist sein alter Link
- `/er2vgz` und `/er3wha`: Enno Rickmers, Geburtstagskarten für 2026 und 2027

Vor- und Nachnamen gibt es nur im neuen Modell. `daten/beispielbestand.ts` trägt sie nach dem Umrechnen ein, denn die alte Tabelle kennt sie nicht. Es sind meist auffällige Merktexte wie `merktext-vorname-mara` und `merktext-nachname-mara`. Auf der Versandseite sind sie zu sehen. Tauchen `merktext-vorname` oder `merktext-nachname` im Quelltext einer Karte, in ihrer Linkvorschau oder in einem Auftrag an die KI auf, ist das ein Fehler.

- Emily Carter hat nur einen Nachnamen.
- Bei Henrik Vosswinkel weicht der volle Name nur in Groß- und Kleinschreibung ab, deshalb steht er nicht darunter.
- Bei Familie Albers sind Merktexte gespeichert, zu sehen sind sie erst nach dem Wechsel zu „Person“.
- „Vorname fehlt“ zählt 11 unter „Aktiv“ und 0 unter „Archiviert“, etwa Jette, Ylvi und den zweiten Jan Petersen.

Ist `NEXT_PUBLIC_BASIS_URL` gesetzt, beginnen die Kurzlinks in der Übersicht damit. Für die Beispiele nur den Code übernehmen und an `http://localhost:3000/` hängen.

Den Umzug prüft `npm run umzug -- --beispiel`, ohne Terminal mit vorbereiteten Antworten.

Vor jeder Übergabe laufen `npm run build` und `npx tsc --noEmit` ohne Fehler.

## Umstellung auf diese Fassung

Einmalig, in dieser Reihenfolge:

1. **Felder** in Tabelle `1403632` anlegen, genau so geschrieben: `Link`, `Typ`, `Danke` und `KuerzelAlt` als einzeiliger Text, `Anschreiben` als langer Text.
2. **Variablen** in Vercel setzen: `NEXT_PUBLIC_ABSENDER` auf „Die Jankowskis: Claudia, Thorsten, Arthur, Richard“, `NEXT_PUBLIC_BASIS_URL` auf `https://jankowskis-weihnachtsgruss.vercel.app`.
3. **Zusammenführen** und das Deployment abwarten. Vorher keine Links aus einer Vercel-Vorschau verschicken, die alte Fassung kennt sie nicht.

Danach:

1. `npm run baserow:check` ausführen.
2. `/versand` in einem einzigen Fenster öffnen. Dabei ziehen die alten Kürzel um. Vor dem ersten Kopieren die Seite neu laden.
3. Bei Einzelpersonen „Person“ wählen und speichern. Sonst sagt die Karte „euch“.
4. Alte Grüße durchsehen, die noch siezen. Die App ändert gespeicherte Texte nicht.
5. Einen alten Link öffnen.
6. Eine Karte auf einem iPhone und einem Android-Handy durchwischen und schütteln.
7. Mit KI-Schlüssel beide KI-Knöpfe einmal ausprobieren.

**Schon verschickte Links sehen nach dem Zusammenführen neu aus.** Alte Karten rechnet die App beim Lesen um: Aus der Farbstimmung oder den Eigenschaften werden Grund und Schriftfarbe, dazu kommt die Standardschrift, ohne Akzent und ohne Schnee. In Baserow ändert sich dabei nichts, erst „Speichern“ schreibt die neue Form.

## Umstellung auf Runde 3

1. In Baserow das Feld `Antwort` als „Langer Text“ anlegen, genau so geschrieben. Die Reihenfolge ist frei: Solange das Feld fehlt, bleibt „Danke“ wie bisher und die Versandseite nennt das fehlende Feld.
2. Zusammenführen und das Deployment abwarten.
3. Eine Karte im Messenger verschicken und das Vorschaubild ansehen. WhatsApp merkt sich Vorschaubilder, bei schon verschickten Links bleibt oft das alte stehen.
4. Auf einem iPhone am Schluss „Danke“ tippen, etwas schreiben und senden. Die Nachricht muss in der Übersicht oben erscheinen.

Karten, bei denen nie Szenen gespeichert wurden, zeigen danach sechs statt drei Szenen. Gespeicherte Karten behalten ihre Szenen und Sprüche.

## Anpassen

- Zugriff auf Daten: Seiten, Aktionen und Routen fragen nur `lib/daten.ts`. Dahinter liegen `lib/baserow.ts` für das alte Modell und `lib/ablage/` für das neue.
- Felder und Typen des neuen Modells: `lib/modell.ts`. Voller Name, Vorschläge und Unterscheidung gleicher Namen: `lib/personenname.ts`. Was eine Karte erbt und wann sie fest wird: `lib/erbe.ts`. Wie der Umzug rechnet: `lib/umzug.ts`, seine Fragen und sein Bericht: `scripts/umzug/`.
- Gruß, Sprüche, Standard-Anschreiben und Linktexte: je Anlass in `lib/anlaesse/`. Texte lassen sich ändern, die IDs nicht, weil gespeicherte Karten darauf verweisen.
- Alle anderen festen Texte: `lib/woerterbuch.ts`
- Farbvorlagen und Kontrastgrenze: `lib/farben.ts`
- Liste der Schriften: `lib/schriften.ts`
- Eigenschaften, Liste der Effekte und Umrechnung alter Karten: `lib/karte.ts`
- Ablauf der Karte: `components/Karte.tsx`
- Aussehen: `app/globals.css` für die Karte, `app/versand/versand.css` für die Versandseite, `app/versand/tabelle.css` für die Tabelle der Übersicht
- Spalten und Thema der Tabelle: `app/versand/Tabelle.tsx`. Nur diese Datei bindet AG Grid ein, und zwar die freie Fassung `ag-grid-community`. `VersandListe.tsx` lädt sie erst ab 720 px nach. Die Grenze steht dort und in beiden Stylesheets der Übersicht.
- Eigene Bilder: Grenzen in `lib/bild.ts`, Verkleinern in `lib/verkleinern.ts`, Prüfung der Datei in `lib/jpeg.ts`, Speicher in `lib/bildspeicher.ts`. Auf der Karte: Route `app/[code]/bild/route.ts` mit der Marke aus `lib/etag.ts`, spätes Laden in `components/fensterplatz.ts`, Zeichenkern in `components/effekte/fenster.ts`, Testbilder des Musterbogens in `app/versand/muster/stand.ts`
- Ziffern des Zählwerks: Umrisse in `components/effekte/zaehlwerkziffern.ts`, spätes Laden in `components/ziffernplatz.ts`
- Miniaturen: `lib/miniatur.ts`. Wer den Auftakt oder die Zeichnung ändert, erhöht dort die Zahl `FASSUNG`. Sonst zeigen Browser weiter die alten Bilder.

### Neue Schrift

Die Plakate zeichnen keine Schriftdateien, sondern vorab berechnete Umrisse. Die Schrift muss variabel sein, mindestens in der Stärke.

1. Paket installieren: `npm install @fontsource-variable/<id>`
2. In `scripts/umrisse.mjs` unter `SCHRIFTEN` eintragen: `id`, `paketdatei` mit allen nötigen Achsen und `stuetzen`, die Achsenpunkte in Sechzehnteln.
3. `npm run umrisse` starten. Das Werkzeug schreibt `public/umrisse/` und `lib/umrissdateien.ts`. Es bricht ab, wenn Zwischenformen zu stark abweichen oder die Datei über 150 KB liegt. Dann andere `stuetzen` wählen.
4. In `lib/schriften.ts` unter `SCHRIFTEN` eintragen, mit den Achsen aus `metadata.json` des Pakets und einer Beschreibung. `kontrast` bekommt eine Schrift mit feinen Haarstrichen, `feinste` eine, deren Achse unter die Stärke 100 reicht. `anschreiben: false` bekommt eine Schrift, die für Fließtext nicht taugt: Der Grußtext des Anschreibens steht dann in Instrument Serif.
5. In `app/versand/Schriftwahl.tsx` die CSS-Datei des Pakets einbinden, damit die Liste die Schrift zeigt. Passt das Muster nicht in die Zeile, dort in `GROESSEN` eine kleinere Größe setzen.
6. In `components/kartenschriften.css` die beiden Schriftarten für `latin` und `latin-ext` eintragen. In dieser Schrift steht der Text des Anschreibens.
7. Im Musterbogen mit kurzem und langem Namen, Umlauten und ß ansehen. Die Ergebnisse aus Schritt 3 mit einchecken, der Build rechnet sie nicht neu.

### Neuer Anlass

1. In `lib/anlass.ts` die ID in den Typ `Anlass` aufnehmen.
2. Eine Datei in `lib/anlaesse/` anlegen, am besten als Kopie von `probe.ts`: Texte je Sprache, Sprüche mit eigenen IDs, der vorbelegte Spruch je Effekt, Schnee ja oder nein. Mit `stoff` bekommt der Anlass die Auswahl der Inhalte, einen eigenen Text im Auftakt und gerechnete Zahlen. `begruesst` und `ki.fest` regeln das Jahr im Gruß und welche Feste die KI nennen darf. `eigene` nennt Bausteine, die es nur bei diesem Anlass gibt. `startSpruch` gibt neuen Karten einen Spruch als ausdrückliche Wahl mit. Änderst du später `szenen` oder `startSpruch`, kommt der alte Stand unter `fruehere`.
3. In `ANLAESSE` und mit einem Testbild in `MUSTERBILDER` (`app/versand/muster/stand.ts`) eintragen. Mit `nurMuster: true` ist der Anlass nur im Musterbogen zu sehen, ohne steht er auch beim Anlegen zur Wahl.
4. Im Musterbogen und in der Fußkantenprüfung ansehen, in allen drei Sprachen.

### Neuer Effekt

1. In `lib/karte.ts` unter `BAUSTEINE` eintragen: `id`, `name`, `familie` und `text`. Dazu je Anlass in `lib/anlaesse/` unter `standardSpruch` die ID des vorbelegten Spruchs und in `HINWEISE` der Schlüssel eines Satzes unter dem Plakat, falls man etwas tun kann. Der Satz selbst steht je Sprache im Wörterbuch. Soll es den Effekt nur bei einem Anlass geben, kommt die `id` dort unter `eigene`.
2. Eine Datei in `components/effekte/` anlegen, nach dem Vertrag in `components/effekte/vertrag.ts`. `baue` rechnet einmal vor, `zeichne` malt nur. Die Schleife dauert neun Sekunden und endet, wie sie beginnt. Was davon abweicht, steht im Vertrag unter „Ausnahmen“. In der Ruhezeit steht der Name lesbar, bei „Zahlen“ die große Zahl.
3. In `components/szenen.ts` im `REGISTER` eintragen. Fehlt der Eintrag, schlägt der Build fehl. „Fenster“ steht als einziger Effekt nicht dort: Sein Zeichenkern lädt über `components/fensterplatz.ts`, damit Karten ohne Bild ihn nicht laden. Braucht ein Effekt mehr als 20 KB eigene Daten, laden sie genauso erst bei Bedarf, Vorbild ist `components/ziffernplatz.ts` für das Zählwerk.
4. Im Musterbogen in mehreren Schriften, hoch und quer, ansehen.

Die IDs tragen noch alte Namen, weil gespeicherte Karten darauf verweisen: `kugel` ist die Schwerkraft, `worte` die Kugel, `kranz` der Kreis.

## Hintergrund

`docs/briefing-p0.md` beschreibt den ersten Umbau, `docs/briefing-p0-runde-2.md` die Plakate aus Schrift. Gebaut ist davon Stufe 1. Die 16 weiteren Effekte folgen in den Stufen 2 und 3.
