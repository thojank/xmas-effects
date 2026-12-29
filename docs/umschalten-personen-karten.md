# Umschalten auf Personen, Aussendungen und Karten

Diese Anleitung ist für Thorsten. Sie führt vom alten Datenmodell (eine Tabelle) zum neuen (drei Tabellen: Personen, Aussendungen, Karten). Jeder Schritt ist eine Handlung. Danach steht, was du sehen solltest und was du tust, wenn es anders aussieht.

**Was geprüft ist:** Entwickelt und geprüft wurde mit Beispieldaten und einem nachgebildeten Baserow. Mit dem echten Baserow lief der Umzug noch nie. Geh deshalb der Reihe nach vor und überspringe keine Prüfung.

**Gut zu wissen:**

- Bis Teil 6 ändert sich für niemanden etwas. Die App läuft weiter mit der alten Tabelle.
- Das Umzugsskript liest die alte Tabelle nur. Es kann dort nichts ändern.
- Den Umzug darfst du bis zum Umschalten so oft wiederholen, wie du willst.
- Verschickte Links gehen nach dem Umschalten weiter.

| Teil | Was passiert | Wirkt auf die App im Netz? |
|---|---|---|
| 1 | Den Rückweg kennen | nein |
| 2 | Tabellen und Token anlegen | nein |
| 3 | Prüfen | nein |
| 4 | Üben und Trockenlauf | nein |
| 5 | Umziehen und Stichproben | nein |
| 6 | Umschalten | **ja** |
| 7 | Nachprüfen, Adress-Skill anpassen | |
| 8 | Aufräumen, erst viel später | |

## Teil 1: Der Rückweg und seine Grenze

Lies das vor allem anderen. Geht nach dem Umschalten etwas schief, kommst du so zurück:

1. In Vercel die Variable `DATENMODELL` auf `alt` stellen.
2. Das neueste Deployment mit „Redeploy“ neu veröffentlichen und warten, bis es fertig ist.
3. `/versand` neu laden. Die Zeile „Datenmodell: neu, mit Personen, Aussendungen und Karten“ ist weg.
4. In `.env.local` auf deinem Rechner `DATENMODELL` ebenfalls auf `alt` stellen.
5. Den Adress-Skill nicht mit den neuen Regeln nutzen. Er schriebe in Tabellen, die die App nicht mehr liest.

**Die Grenze:** Gefahrlos ist der Rückweg nur, bis die **erste neu angelegte Karte verschickt** ist. Die alte Tabelle kennt ihren Link nicht. Nach dem Rückweg zeigt er „Nicht gefunden“. Verschicke neue Karten also erst, wenn Teil 7 erledigt ist und du beim neuen Modell bleiben willst.

**Was nach einem Rückweg fehlt:** In der alten Tabelle fehlt alles, was seit dem Umschalten passiert ist: Aufrufe, „Danke“, Antworten, geänderte Angaben, neue Personen. Gelöscht ist es nicht. Es steht weiter in den drei neuen Tabellen, und du kannst es dort nachlesen.

**Danach nicht einfach wieder umschalten.** Die neuen Tabellen sind dann veraltet, und der Umzug schreibt nicht mehr hinein, weil sich dort etwas geändert hat. Nötig ist dann „Von vorn beginnen“, siehe unten. Dabei geht verloren, was nur in den neuen Tabellen steht. Besprich das vorher mit p0.

## Teil 2: Tabellen und Token anlegen

### Bevor du anfängst

1. Prüfe, ob der neue Code veröffentlicht ist: Der Pull Request ist zusammengeführt, das Deployment in Vercel ist fertig.
   - Du siehst: `/versand` sieht aus wie immer.
   - Sonst: Hier aufhören und p0 fragen. An den Daten liegt es nicht, sie sind unverändert.
2. Hol den neuen Stand auf deinen Rechner, in den Projektordner, in dem auch `.env.local` liegt.
   - Nimm für alles, was folgt, **immer denselben Ordner**. Das Skript merkt sich dort deine Antworten. Ein Arbeitsordner von p0, der später verschwindet, taugt nicht.
3. Öffne die App „Terminal“, geh in diesen Ordner und tippe `node --version`.
   - Du siehst: `v22.18` oder höher.
   - Sonst: Node aktualisieren.

Baserow nennt manches auf Deutsch anders als diese Anleitung und die Meldungen der App:

| Hier | In Baserow zum Beispiel |
|---|---|
| Einzeiliger Text | Einzeiliger Text |
| Langer Text | Mehrzeiliger Text |
| Link zu Tabelle | Link zu einer Tabelle |
| Rechte Lesen, Anlegen, Ändern, Löschen | lesen, erstellen, aktualisieren, löschen |

### Tabellen aus den CSV-Vorlagen

Die drei Dateien liegen im Projektordner: `baserow-felder-personen.csv`, `baserow-felder-aussendungen.csv` und `baserow-felder-karten.csv`. Die Reihenfolge zählt, weil Karten auf die beiden anderen zeigt.

1. Lege in Baserow in **derselben Datenbank**, in der die alte Tabelle liegt, eine neue Tabelle an. Wähle den Import einer CSV-Datei und nimm `baserow-felder-personen.csv`.
2. Stell als Trennzeichen das Komma ein, und dass die erste Zeile die Kopfzeile ist. Nenne die Tabelle `Personen`.
   - Du siehst: dreizehn Felder, das erste heißt `Name`, dahinter kommen `Vorname` und `Nachname`, dazu eine Zeile „Mara Muster“.
   - Sonst: Tabelle löschen und noch einmal importieren. Meist stimmte das Trennzeichen nicht.
3. Lösche die Zeile „Mara Muster“ und alle anderen Zeilen.
   - Wichtig: Bleibt sie stehen, verweigert der Umzug den Dienst.
4. Stell die langen Felder um. Eine CSV-Datei kann keine Feldtypen mitbringen, nach dem Import sind alle Felder einzeilig. In `Personen` werden `Wohnort` und `Notiz` zu „Langer Text“. Schalte dabei keine Formatierung (Rich Text) ein.
5. Mach dasselbe mit `baserow-felder-aussendungen.csv`, Name `Aussendungen`. Lösche die Beispielzeile. Zu „Langer Text“ werden `Anschreiben`, `Gruss` und `Gestaltung`.
6. Mach dasselbe mit `baserow-felder-karten.csv`, Name `Karten`. Lösche die Beispielzeile. Zu „Langer Text“ werden `Anschreiben`, `Gruss`, `Abweichung`, `Fest` und `Antwort`.
7. **Der Schritt für die Verknüpfungen:** Ändere in `Karten` das Feld `Person` auf „Link zu Tabelle“ und wähle als Ziel `Personen`.
8. Ändere in `Karten` das Feld `Aussendung` auf „Link zu Tabelle“ und wähle als Ziel `Aussendungen`.
   - Lass die übrigen Einstellungen der Verknüpfung, wie sie sind. Baserow legt dabei vielleicht in den Zieltabellen ein Feld `Karten` an. Das stört nicht und ist zum Nachsehen praktisch.

### Oder die Tabellen von Hand anlegen

Das geht auch, wenn der Import Ärger macht. Eine neue Tabelle bringt in Baserow meist schon Felder und zwei leere Zeilen mit.

1. Benenne das erste Feld um: in `Personen` heißt es `Name`, in `Aussendungen` `Titel`, in `Karten` `Kuerzel`.
2. Lösche die übrigen mitgebrachten Felder, etwa „Notes“ und „Active“. Bleiben sie stehen, stört das nicht.
3. Lösche die leeren Zeilen. Bleiben sie stehen, zählen sie nicht mit, der Bericht nennt nur ihre Zahl.
4. Lege alle Felder aus der Liste an. Schreibweise genau so, ohne Umlaute und ohne Leerzeichen.

| Tabelle | Einzeiliger Text | Langer Text | Link zu Tabelle |
|---|---|---|---|
| Personen | `Name`, `Vorname`, `Nachname`, `Typ`, `Sprache`, `Telefon`, `Link`, `Geburtstag`, `Archiviert`, `AlteZeilen`, `Pruefsumme` | `Wohnort`, `Notiz` | |
| Aussendungen | `Titel`, `Anlass`, `Jahr`, `Textsprache`, `Schluessel`, `Pruefsumme` | `Anschreiben`, `Gruss`, `Gestaltung` | |
| Karten | `Kuerzel`, `KuerzelAlt`, `Sprache`, `Status`, `Angeschrieben`, `Geoeffnet`, `Aufrufe`, `Danke`, `AlteZeile`, `Pruefsumme` | `Anschreiben`, `Gruss`, `Abweichung`, `Fest`, `Antwort` | `Person` zeigt auf Personen, `Aussendung` zeigt auf Aussendungen |

Auch `Jahr`, `Aufrufe`, `Geburtstag` und `Archiviert` sind Text, nicht Zahl, Datum oder Häkchen.

### Zwei Token

In Baserow stehen die Token in den Einstellungen deines Kontos unter „Datenbank-Token“. Die Rechte lassen sich dort je Tabelle setzen.

1. Öffne das Token, das die App heute nutzt (`BASEROW_TOKEN`). Gib ihm für `Personen`, `Aussendungen` und `Karten` alle vier Rechte: Lesen, Anlegen, Ändern, Löschen. Für die alte Tabelle bleibt alles, wie es ist: Lesen, Anlegen, Ändern.
   - Erzeuge das Token **nicht neu**. Die App im Netz verlöre sonst sofort den Zugang.
   - Steht in Vercel ein anderes Token als in deiner `.env.local`, brauchen beide diese Rechte. Der Prüflauf in Teil 3 sieht nur das aus `.env.local`.
2. Lege ein zweites Token an, etwa mit dem Namen „Umzug“. Gib ihm nur das Recht Lesen, und nur für die alte Tabelle. Schalte alles andere aus.

| Token | Alte Tabelle | Die drei neuen |
|---|---|---|
| `BASEROW_TOKEN` | Lesen, Anlegen, Ändern | Lesen, Anlegen, Ändern, Löschen |
| `BASEROW_TOKEN_UMZUG` | nur Lesen | nichts |

### Eintragen

1. Öffne in Baserow jede der drei neuen Tabellen und notiere ihre Nummer. Sie steht in der Adresse hinter `table`.
2. Trag in `.env.local` ein. Die Namen stehen auch in `.env.example`:

   ```
   DATENMODELL=alt
   BASEROW_TABLE_PERSONEN=<Nummer>
   BASEROW_TABLE_AUSSENDUNGEN=<Nummer>
   BASEROW_TABLE_KARTEN=<Nummer>
   BASEROW_TOKEN_UMZUG=<das zweite Token>
   ```

   `BASEROW_TOKEN` und `BASEROW_TABLE_GRUESSE` stehen dort schon und bleiben.
3. Trag die drei Tabellennummern auch in Vercel ein, unter Settings → Environment Variables, für Production und Preview. Solange `DATENMODELL` nicht auf `neu` steht, bewirken sie nichts.
   - **`BASEROW_TOKEN_UMZUG` gehört nie zu Vercel.** Es steht nur in `.env.local`.
   - `DATENMODELL` legst du in Vercel jetzt noch nicht an.

## Teil 3: Prüfen

1. Tippe im Terminal `npm run baserow:check`. Das Skript prüft alle vier Tabellen. In jeder legt es eine Probezeile „Schreibprobe“ an und versucht, sie wieder zu löschen.
   - Du siehst zur alten Tabelle „Lesen und Schreiben funktionieren.“ oder „Schreiben funktioniert. Die Probezeile … bitte von Hand löschen.“ Beides ist gut.
   - Du siehst zuletzt: „Lesen, Anlegen, Ändern und Löschen funktionieren in allen drei neuen Tabellen.“
   - Steht dort `fehlt` oder `falsch`: Das Feld in Baserow anlegen oder umstellen, wie die Zeile es sagt, und erneut prüfen.
   - Steht dort, dass ein Recht fehlt: Das Token wie oben ergänzen und erneut prüfen.
2. Suche in der **alten** Tabelle nach „Schreibprobe“ und lösche die Zeile. Das Token darf dort nicht löschen, deshalb bleibt sie meist stehen.
   - Bleibt sie, zieht sie als Person mit um. Das gilt nach jedem weiteren `npm run baserow:check` wieder.
3. Suche auch in den drei neuen Tabellen nach „Schreibprobe“. Dort sollte nichts sein. Findest du eine, lösche sie.

## Teil 4: Üben und Trockenlauf

### Üben mit erfundenen Daten

**Die zwei Striche gehören dazu.** In `npm run umzug -- --beispiel` stehen vor `--beispiel` noch einmal zwei Striche, mit Leerzeichen davor und dahinter. Fehlen sie, kommt die Angabe nicht beim Skript an. Es startet dann nicht und zeigt dir den richtigen Aufruf.

1. Tippe im Terminal `npm run umzug -- --beispiel`. Das Skript stellt dieselben Fragen wie später, aber zu erfundenen Personen. Es berührt Baserow nicht und schreibt keine Datei. Du kannst also alles ausprobieren.
   - Du siehst vier Gruppen mit gleichem Namen. Fragen zu einzelnen Angaben kommen gleich nach der Gruppe, zu der sie gehören. Die Zahl der offenen Entscheidungen steigt dann, das Skript sagt es dazu.
   - Vor dem Schreiben siehst du, was du entschieden hast, wie später beim echten Umzug.
   - Die Übung merkt sich nichts. Jeder Lauf fragt wieder alles, auch was du schon beantwortet hast.
   - Entscheidest du alles und wählst „jetzt schreiben“, steht am Ende „Alles stimmt überein.“
   - Kommen keine Fragen, sondern „Ohne Terminal gelten vorbereitete Antworten.“: Du bist nicht in einem eigenen Terminalfenster.

So antwortest du:

- Jede Antwort ist eine Zahl, danach die Eingabetaste. Die Eingabetaste allein wählt nichts.
- **dieselbe Person**: Die Zeilen werden eine Person mit mehreren Karten. Widersprechen sich ihre Angaben, fragt das Skript danach, was gilt. Notizen lassen sich auch aneinanderhängen.
- **verschiedene Personen**: Jede Zeile wird eine eigene Person.
- **einzeln zuordnen**: Du gehst die Zeilen einzeln durch und sagst, zu wem jede gehört. Das hilft ab drei Zeilen, wenn nur einige zusammengehören. Bei zwei Zeilen steht es auch da, dann genügen die ersten beiden Antworten.
- **später entscheiden**: Die Frage kommt beim nächsten Lauf wieder, die anderen Antworten merkt sich der echte Umzug. Solange etwas offen ist, schreibt das Skript nichts.
- Strg+C bricht ab. Mitten in den Fragen sind die Antworten dieses Laufs dann vergessen.

Im Zweifel nimm „später entscheiden“ und sieh in der alten Tabelle nach. Die App kann zwei Personen später nicht zusammenlegen.

### Trockenlauf mit den echten Daten

1. Tippe `npm run umzug -- --trocken`. Er liest und zählt nur. Er schreibt nichts und fragt nichts.
   - Du siehst Zahlen in zwei Spalten, „alt“ und „neu“. Am Ende steht „Nichts geschrieben, nichts gefragt.“
2. Vergleiche die Zeile „Zeilen“ mit der Zahl der Zeilen in der alten Tabelle.
   - Sonst: Vielleicht stimmt die Nummer in `BASEROW_TABLE_GRUESSE` nicht.
3. Lies „Feste Karten, die anders aussähen“. Dort muss `0` stehen.
   - Sonst: Hier aufhören und p0 die Zeilennummern geben.
4. Lies „Offene Entscheidungen“. So viele Fragen kommen mindestens. Die Zeilennummern stehen dabei, du kannst sie in Baserow schon ansehen.
   - Gemeint ist die feste Nummer einer Zeile. Links in Baserow steht oft nur eine laufende Zählung, und die weicht ab, sobald Zeilen gelöscht sind. Die feste Nummer steht in der Adresszeile des Browsers hinter `row`, wenn du die Zeile aufklappst. Prüf sie, bevor du etwas löschst.
5. Lies „Hinweise“. Steht dort „Schreibprobe“, lösche die genannte Zeile in der alten Tabelle.
   - Steht am Ende „So kann der Umzug nicht laufen.“: Der Grund steht darunter. Was dann hilft, steht unter „Wenn das Skript etwas anderes sagt“.

Der Bericht nennt nur Zahlen und Zeilennummern. Du kannst ihn weitergeben.

## Teil 5: Umziehen und Stichproben

1. Öffne ein eigenes Terminalfenster und tippe `npm run umzug`. Leite die Ausgabe nicht um.
   - Du siehst zuerst „Das ist der echte Umzug.“ und die Nummern der drei Tabellen, in die er schreibt.
   - Mach das selbst und nicht über p0 oder Claude: In den Fragen stehen echte Namen und Telefonnummern. In einem Lauf ohne eigenes Fenster fragt das Skript nicht.
2. Beantworte die Fragen. Danach steht dort „Bitte ansehen, bevor geschrieben wird.“, mit den Zeilennummern, die du zusammengelegt hast, und wie viel angelegt, geändert und gelöscht wird.
   - Stimmt alles, wähle „jetzt schreiben“.
   - Stimmt etwas nicht, wähle „beenden, nichts schreiben“ und antworte neu mit `npm run umzug -- --neu-fragen`. Deine Antworten sind an dieser Stelle schon gemerkt. Ein einfaches `npm run umzug` stellt die Fragen nicht noch einmal, zeigt aber diese Übersicht wieder. Geschrieben wird erst nach „jetzt schreiben“.
3. Lies den Bericht.
   - Hinter jeder Zahl, auf die es ankommt, steht „gleich“. Zuletzt steht „Alles stimmt überein.“
   - Weniger Personen als Zeilen sind richtig, wenn du welche zusammengelegt hast.
   - „Offene Karten, die anders aussehen“ darf über 0 liegen. Das sind noch nicht verschickte Karten, für die jetzt die gewählten Angaben gelten.
   - Steht „WEICHT AB“ oder „Der Umzug stimmt nicht.“: Noch einmal starten. Bleibt es dabei, nicht umschalten und p0 fragen.
4. Sichere die Datei `umzug/entscheidungen.json`, etwa als Kopie an einem anderen Ort. Darin stehen deine Antworten und welche alte Zeile zu welcher neuen gehört, nur mit Nummern, ohne Namen.
   - Ohne diese Datei läuft kein weiterer Umzug. Sie liegt nicht im Repo. Sichere sie nach jedem Lauf neu.
5. Tippe noch einmal `npm run umzug`.
   - Du siehst keine Fragen, auch nicht die vor dem Schreiben, dafür „Es war nichts zu tun, die neuen Tabellen waren schon auf diesem Stand.“ Hat inzwischen jemand eine Karte geöffnet, steht dort stattdessen eine geänderte Karte. Auch das ist richtig.

### Stichproben in Baserow

Nur ansehen, nichts ändern. Schon eine kleine Änderung von Hand sperrt den nächsten Umzug.

1. Such in `Personen` jemanden, den du zusammengelegt hast. Es gibt ihn einmal, `AlteZeilen` nennt die alten Zeilennummern, etwa `22,23`.
   - `Vorname` und `Nachname` sind bei allen leer. Das ist richtig, die alte Tabelle kennt sie nicht. Trag sie erst nach dem Umschalten ein, in der App.
2. Such in `Karten` eine verschickte Karte über ihr `Kuerzel`. `Person` und `Aussendung` sind verknüpft, `Fest` ist gefüllt, `Status` und `Aufrufe` stehen wie in der alten Tabelle.
3. Such eine Karte mit Antwort. Der Text steht unverändert in `Antwort`.
4. Such eine Karte, die du noch nicht verschickt hast. `Fest` ist leer.
5. Sieh dir `Aussendungen` an. Dort steht „Weihnachten 2026“, je Jahr „Geburtstage …“ und „Neujahr …“, dazu je Ort und Jahr eine Urlaubsaussendung. „Neujahr“ trägt das begrüßte Jahr: Karten vom Dezember 2026 stehen in „Neujahr 2027“.

### Die neue Versandseite vorher ansehen

Freiwillig, aber zu empfehlen. Mit erfundenen Daten kannst du alles anklicken:

1. Tippe `DATENMODELL=neu BASEROW_TOKEN= VERSAND_CODE= OPENROUTER_API_KEY= npm run dev` und öffne `http://localhost:3000/versand`.
   - Du siehst „Du siehst Beispieldaten“ und „Datenmodell: neu, mit Personen, Aussendungen und Karten“.
   - Fehlt „Du siehst Beispieldaten“, klick nichts an und beende den Lauf mit Strg+C.
   - Unter manchen Namen steht etwas wie „merktext-vorname-mara“. Das ist Absicht: So fällt auf, falls ein Vor- oder Nachname auf eine Karte geriete.
2. Beende den Lauf mit Strg+C, wenn du fertig bist.

## Teil 6: Umschalten

Zwischen dem letzten Lauf und dem fertigen Deployment schreibt die App im Netz noch in die alte Tabelle. Wer genau dann eine Karte öffnet oder antwortet, fehlt in den neuen Tabellen. Diese Lücke hältst du klein:

- Nimm eine ruhige Zeit, nicht kurz nachdem du Links verschickt hast.
- Leg alles vorher bereit: Terminal im Projektordner, Vercel auf der Seite der Deployments.
- Mach die Schritte 4 bis 7 ohne Pause.
- Kommt etwas dazwischen, starte vor „Redeploy“ einfach noch einen Lauf. Er holt nach, was seit dem vorigen dazugekommen ist.

Lies noch einmal Teil 1, dann:

1. **Den Adress-Skill ruhen lassen.** Leg ab jetzt nichts mehr über Claude an und ändere dort nichts, bis Teil 7 erledigt ist. Was der Skill nach dem letzten Lauf in die alte Tabelle schreibt, sieht die App nicht.
2. Prüfe, dass p0 gerade nichts veröffentlicht. Ein Deployment zwischen Schritt 4 und 6 würde zu früh umschalten.
3. Öffne `/versand` im Netz und warte, bis die Liste da ist. Schließ danach alle Fenster mit der Versandseite.
   - Damit hat jede Karte ihren Kurzlink. Entstünde er erst nach dem Umschalten, kennte ihn die alte Tabelle nicht, und der Rückweg träfe auch diese Karten.
   - Steht oben „Baserow antwortet nicht wie erwartet“: nicht umschalten, später noch einmal.
4. Leg in Vercel unter Settings → Environment Variables `DATENMODELL` mit dem Wert `neu` an, für Production und Preview. Klick noch **nicht** auf „Redeploy“, auch wenn Vercel es anbietet.
   - Die Variable wirkt erst mit dem nächsten Deployment.
5. Mach den **letzten Lauf**: `npm run umzug`. Schreib dir die Uhrzeit auf.
   - Er schreibt ohne Rückfrage, solange nichts Neues zu entscheiden ist und du die Übersicht zuletzt mit „jetzt schreiben“ bestätigt hast.
   - Du siehst „Alles stimmt überein.“
   - Sonst: nicht umschalten. Lösche `DATENMODELL` in Vercel wieder und klär erst, was das Skript sagt.
6. Klick in Vercel beim neuesten Deployment von Production auf „Redeploy“.
7. Warte, bis Vercel es als fertig meldet. Bis dahin läuft im Netz noch das alte Modell.
8. Lade `/versand` neu.
   - Du siehst „Datenmodell: neu, mit Personen, Aussendungen und Karten“ und oben die Wege „Übersicht“, „Personen“ und „Aussendungen“.
   - Fehlt die Zeile: Das neue Deployment ist noch nicht da, oder die Variable gilt nicht für Production.
   - Steht dort „DATENMODELL hat einen unbekannten Wert“: Der Wert ist vertippt. Erlaubt sind nur `alt` und `neu`.
   - Steht dort ein Fehler zu einer Tabellennummer oder einem Recht: Nummern und Token in Vercel prüfen, dann noch einmal „Redeploy“. Dauert das länger, nimm den Rückweg aus Teil 1.
9. **Sperr den Umzug.** Lösche in `.env.local` die Zeile `BASEROW_TOKEN_UMZUG` und stell `DATENMODELL` dort auf `neu`.

### Ab jetzt nicht mehr

- **Kein `npm run umzug` mehr.** Sobald sich in den neuen Tabellen etwas geändert hat, bricht das Skript von selbst ab und schreibt nichts. In den ersten Minuten, bevor das passiert, liefe es aber noch durch. Verlass dich deshalb nicht darauf, sondern mach Schritt 9.
- **Nichts mehr in der alten Tabelle ändern.** Die App liest sie nicht mehr. Sie bleibt als Rückweg stehen.
- **Den Adress-Skill nicht mit den alten Regeln nutzen.**
- **Kein „Instant Rollback“ in Vercel.** Ein älterer Stand kann noch mit dem alten Modell laufen und schriebe dann wieder in die alte Tabelle. Zurück geht es nur wie in Teil 1.
- **Im Bildvorrat nichts löschen und nicht „Aufräumen“,** solange du dir den Rückweg offenhältst. Gezählt werden nur noch die neuen Karten. Ein Bild, das dort niemand mehr nutzt, kann in der alten Tabelle noch gebraucht werden.

## Teil 7: Nachprüfen und Adress-Skill anpassen

### Gleich nach dem Umschalten

1. Stell in der Übersicht „Anlass“ und „Aussendung“ auf „Alle“. Vergleiche die Zahl hinter „Alle“ mit der Zeile „Karten“ im letzten Bericht. Beide sind gleich.
2. Öffne einen Link, den du wirklich verschickt hast, und häng `?vorschau=1` an. So zählt dein Besuch nicht.
   - Du siehst die Karte wie vorher.
3. Öffne einen alten Link mit `/fuer/…`, falls du einen verschickt hast, ebenfalls mit `?vorschau=1`. Er führt auf die Karte.
4. Öffne eine Karte mit Foto und sieh dir die Seite „Fenster“ an.
5. Öffne „Personen“. Die Zahl hinter „Aktiv“ stimmt mit „Personen“ in der Spalte „neu“ des Berichts überein.
   - „Vorname fehlt“ zählt alle mit der Ansprache „Person“, denn der Umzug füllt keine Vornamen. Du kannst sie nach und nach eintragen. An den Karten ändert das nichts.
6. Öffne „Aussendungen“. „Weihnachten 2026“ steht da, mit der Zahl der Karten.

Zeigt eine verschickte Karte „Nicht gefunden“ oder sieht sie anders aus: Rückweg nehmen, dann p0 fragen.

### Einmal alles durchspielen

1. Leg über „+ Neue Person/Familie“ eine Person mit dem Vornamen „Probe“ an und wähle eine Aussendung zu Weihnachten. Der Nachname darf leer bleiben.
   - Du siehst beim Tippen, wie sich „Name auf der Karte“ mit „Probe“ füllt.
2. Öffne ihren Kurzlink ohne `?vorschau=1`, blättere durch, tippe „Danke“ und schick eine kurze Antwort.
   - Du siehst nach dem Neuladen der Übersicht „geantwortet“, den Text und „Karte steht fest“.
3. Öffne „Personen“, wähle „Probe“, dann „Archivieren“ und danach „Endgültig löschen …“. Lies den Dialog und bestätige.
   - Du siehst, dass die Person gelöscht ist, dazu eine Karte und eine Antwort. Der Link zeigt „Nicht gefunden“.
   - Meldet die App ein fehlendes Recht: Dem Token fehlt „Löschen“. Gelöscht ist dann nichts.

### Die Lücke nachsehen

1. Öffne in Baserow die alte Tabelle und sortiere nach `Antwort`, `Danke` und `Geoeffnet`, jeweils absteigend. Such nach Zeitpunkten **nach** der Uhrzeit deines letzten Laufs. Bei `Antwort` steht der Zeitpunkt in der ersten Zeile.
   - Meist ist dort nichts, dann bist du fertig.
2. Steht dort eine Antwort: Such in der neuen Tabelle `Karten` dieselbe Karte über ihr `Kuerzel`. Ist `Antwort` dort leer, kopiere den ganzen Inhalt des Felds hinüber, samt der ersten Zeile in eckigen Klammern.
3. Steht dort eine Karte als geöffnet, die in der neuen Übersicht noch „neu“ oder „Link kopiert“ ist: Setz in der Übersicht „Verschickt“. Dann ist sie fest.
4. Einzelne fehlende Aufrufe kannst du lassen. Sie zählen beim nächsten Öffnen weiter.

### Den Adress-Skill anpassen

1. Öffne den Skill `weihnachtskarte-adressen` mit Claude und gib ihm `docs/regeln-adress-skill.md` als neue Regeln. Setz dabei die drei Tabellennummern ein.
2. Prüfe im Skill, dass die Nummer der alten Tabelle nirgends mehr steht.
3. Frag ihn als Probe nur etwas zum Lesen, etwa „Wer hat geantwortet?“. Vergleiche mit der Übersicht.
4. Lass ihn danach eine Person anlegen, die du wirklich brauchst. Nennst du keinen Vornamen, fragt er danach. Sie steht nach dem Neuladen unter „Personen“ und hat noch keine Karte.

Erst jetzt den Skill wieder nutzen. Vor dem Umschalten darf er die neuen Tabellen nicht beschreiben, sonst verweigert der Umzug den Dienst.

## Teil 8: Aufräumen, erst viel später

Warte, bis du eine Weile zufrieden bist und neue Karten verschickt sind. Danach gibt es keinen gefahrlosen Rückweg mehr, und die alte Tabelle hat ausgedient. In ihr stehen auch die Angaben von Personen, die du in der App endgültig gelöscht hast. Lass sie deshalb nicht für immer stehen.

1. Lösche in Baserow das Token „Umzug“.
2. Beauftrage p0, das alte Modell aus dem Code zu nehmen, samt Schalter, Umzugsskript und Prüfung der alten Tabelle. Warte, bis das veröffentlicht ist.
   - **`DATENMODELL` vorher nie löschen.** Ohne die Variable gilt das alte Modell, und die App arbeitete wieder mit der alten Tabelle.
   - `npm run baserow:check` verlangt die alte Tabelle bis dahin noch.
3. Lösche die alte Tabelle in Baserow.
4. Lösche `BASEROW_TABLE_GRUESSE` und `DATENMODELL` in Vercel und in `.env.local`.
5. Lösche `umzug/entscheidungen.json` samt Kopien.
6. Lösche die Felder `AlteZeilen`, `Schluessel`, `AlteZeile` und `Pruefsumme` erst, wenn p0 sie aus dem Code genommen hat. Vorher meldete die Versandseite sie als fehlend.

## Von vorn beginnen

Nur **vor** dem Umschalten, etwa wenn du Personen falsch zusammengelegt oder in den neuen Tabellen etwas geändert hast.

Willst du nur Antworten ändern und hat niemand die neuen Tabellen angefasst, genügt `npm run umzug -- --neu-fragen`. Das ist ein echter Umzug: Er vergisst deine Antworten, fragt alles neu und schreibt nach deinem „jetzt schreiben“. Werden dabei Zeilen überflüssig, fragt er vorher auch nach dem Löschen.

Sonst:

1. Lösche in `Karten`, dann in `Personen`, dann in `Aussendungen` alle Zeilen. Die Tabellen selbst und ihre Felder bleiben.
   - Sieh zweimal hin, dass es nicht die alte Tabelle ist.
2. Lösche `umzug/entscheidungen.json`. Beides gehört zusammen. Machst du nur eines davon, bricht der Umzug ab.
3. Mach bei Teil 4 mit dem Trockenlauf weiter. Alle Fragen kommen noch einmal.

## Wenn das Skript etwas anderes sagt

| Meldung | Was du tust |
|---|---|
| „Vor --trocken fehlen zwei einzelne Striche …“, auch mit `--beispiel` oder `--neu-fragen` | Den Aufruf abtippen, der darunter steht. Gelesen und geschrieben wurde nichts. |
| „In .env.local fehlt …“ | Den genannten Namen in `.env.local` ergänzen. |
| „… neue Tabellen stimmen noch nicht“ | Die genannten Felder in Baserow richtigstellen, dann `npm run baserow:check`. |
| „Baserow lehnt das … ab: HTTP 401“ | Dem Token fehlt das genannte Recht. Bei „Grüße (alt)“ ist es `BASEROW_TOKEN_UMZUG`, sonst `BASEROW_TOKEN`. |
| „Baserow antwortet beim … nicht“ | Eine Minute warten und noch einmal starten. |
| „Der Umzug ist unterbrochen …“ | Eine Minute warten und noch einmal starten. Er macht weiter und legt nichts doppelt an. |
| „Die neuen Tabellen sind nicht leer …, aber umzug/entscheidungen.json fehlt.“ | Die Datei aus deiner Kopie zurückholen, oder du bist im falschen Ordner. |
| „umzug/entscheidungen.json ist beschädigt …“ | Die Datei aus deiner Kopie zurückholen. |
| „In den neuen Tabellen hat sich etwas geändert, das nicht vom Umzug stammt“ | Beim **ersten** Lauf: Eine Beispielzeile oder „Schreibprobe“ steht noch in einer neuen Tabelle, lösche sie. Ist schon umgeschaltet: Nichts tun, der Schutz hat gegriffen. Sonst die genannten Zeilen ansehen und die Änderung rückgängig machen, oder von vorn beginnen. |
| „Code oder altes Kürzel steht in mehr als einer Zeile.“ | In der alten Tabelle die genannten Zeilen ansehen. Der verschickte Link muss bleiben, wie er ist. Im Zweifel p0 fragen. |
| „Zeile ohne Namen, ihr Link ist aber schon verschickt.“ | In der alten Tabelle den Namen wieder eintragen. |
| „Verschickte Karte sähe nach dem Umzug anders aus.“ | Hier aufhören und p0 die Zeilennummer geben. |
| „… umgezogene Zeile fehlt inzwischen in der alten Tabelle …“ | Hast du sie dort absichtlich gelöscht, wähle „ja, in den neuen Tabellen löschen und weiter“. Sonst „nicht löschen und beenden“ und die Zeile in Baserow aus dem Papierkorb holen. |
| „Deine Antworten sind andere als beim letzten Schreiben …“ | Du hast Zeilen inzwischen anders zusammengelegt, deshalb werden neue Zeilen überflüssig. Stimmt die Liste darunter, wähle „ja, in den neuen Tabellen löschen und weiter“. Sonst „nicht löschen und beenden“, dann `npm run umzug -- --neu-fragen`. |
| „… die gemerkten Antworten sind noch nicht mit „jetzt schreiben“ bestätigt …“ | In einem eigenen Terminalfenster `npm run umzug` starten, die Übersicht ansehen und dort antworten. |
| „Ohne Terminal stellt der Umzug keine Fragen.“ | In einem eigenen Terminalfenster starten, ohne `>` oder `|` dahinter. |
| „Unerwarteter Fehler im Skript …“ | Die Meldung p0 geben. Sie enthält keine Namen. |

## Alle Aufrufe

| Aufruf | Was er tut |
|---|---|
| `npm run baserow:check` | prüft Token, Felder und Rechte aller Tabellen, legt Probezeilen an |
| `npm run umzug -- --beispiel` | übt mit erfundenen Daten, ohne Baserow |
| `npm run umzug -- --beispiel --trocken` | dasselbe als Trockenlauf |
| `npm run umzug -- --trocken` | liest und zählt die echten Daten, schreibt nichts |
| `npm run umzug` | fragt, zeigt vor dem Schreiben, was es tun wird, schreibt und berichtet |
| `npm run umzug -- --neu-fragen` | wie `npm run umzug`, vergisst aber vorher deine Antworten |

Die zwei Striche in der Mitte gehören dazu. Ohne sie startet der Umzug nicht.
