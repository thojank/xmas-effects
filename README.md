# xmas-effects

Persönliche Weihnachtskarte im Browser: Szenen aus bewegter Schrift, ein Kurzlink pro Person oder Familie, Gestaltung und Übersicht auf einer geschützten Versandseite. Die Daten liegen in Baserow.

## Seiten

| Adresse | Zweck |
|---|---|
| `/` | Allgemeine Karte ohne Namen. Kein „Danke“, zählt nicht. |
| `/<code>` | Karte einer Person oder Familie, mit eigenem Vorschaubild für Messenger |
| `/fuer/<kuerzel>` | Alte Links. Leitet auf `/<code>` weiter. |
| `/versand` | Übersicht: anlegen, Link kopieren, Status sehen. Geschützt mit `VERSAND_CODE`. |
| `/versand/<id>` | Karte gestalten, mit Live-Vorschau. Ebenfalls geschützt. |

Unbekannte Codes zeigen „Nicht gefunden“. Keine Seite soll in Suchmaschinen auftauchen, alle stehen auf `noindex`.

## Ablauf

Auf der Versandseite:

1. „+ Neue Person/Familie“: Pflicht ist nur der Name.
2. Name anklicken, Karte gestalten, „Speichern“.
3. „Kopieren“ legt den Kurzlink in die Zwischenablage. Verschickt wird er von Hand, die App sendet nichts.
4. Schalter „Verschickt“ setzen.

Auf der Karte:

1. **Auftakt**: Der Name bewegt sich sofort. Ein Tipp, ein Wisch oder „Weiter“ führt weiter.
2. **Anschreiben**: unser Text, darunter fest die Zeile mit unseren Namen.
3. **Szenen**: je ein Effekt und ein Spruch.
4. **Schluss**: Gruß, falls ausgefüllt, Absender, „Nochmal“ und „Danke“.

Wischen geht in beide Richtungen, am Rechner auch mit den Pfeiltasten. Nichts läuft von selbst weiter.

## Einrichten

1. `npm install`
2. `.env.example` nach `.env.local` kopieren und ausfüllen.
3. `npm run baserow:check` prüft Token, Felder und Schreibrechte. Dabei entsteht eine Probezeile. Darf das Token nicht löschen, nennt das Skript die Zeile zum Löschen von Hand.
4. `npm run dev`, dann `http://localhost:3000/versand`.

Mit ausgefülltem `BASEROW_TOKEN` arbeitet auch der lokale Start mit der echten Tabelle, ebenso eine Vercel-Vorschau.

## Umgebungsvariablen

| Variable | Zweck |
|---|---|
| `BASEROW_API_URL` | Adresse von Baserow. Fehlt die Zeile, gilt `https://api.baserow.io`. |
| `BASEROW_TOKEN` | Datenbank-Token mit Lesen, Anlegen und Ändern für die Tabelle |
| `BASEROW_TABLE_GRUESSE` | Nummer der Tabelle |
| `VERSAND_CODE` | Zugangscode für `/versand`. Fehlt er, ist die Seite lokal offen und im Betrieb gesperrt. |
| `NEXT_PUBLIC_BASIS_URL` | Öffentliche Adresse, Anfang aller Kurzlinks |
| `NEXT_PUBLIC_ABSENDER` | Namenszeile auf der Karte. Fehlt sie, gilt „Die Jankowskis: Claudia, Thorsten, Arthur, Richard“. |
| `OPENROUTER_API_KEY` | Schlüssel für die KI, freiwillig. Fehlt er, sind nur die KI-Knöpfe gesperrt. |
| `MODELL_ID` | Modell bei OpenRouter, freiwillig. Fehlt sie, gilt `openrouter/auto`. |

Auf Vercel stehen dieselben Variablen. Die beiden mit `NEXT_PUBLIC_` wirken erst nach einem neuen Deployment.

## Baserow-Tabelle

Fünfzehn Felder, alle als Text:

| Feld | Typ | Inhalt |
|---|---|---|
| `Name` | Einzeiliger Text | Steht groß auf der Karte, also „Claudia“ oder „Familie Müller“ |
| `Typ` | Einzeiliger Text | `Person` ergibt „dir“, `Familie` ergibt „euch“. Leer zählt als Familie. |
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
| `Notiz` | Langer Text | Freie Notiz. Die App zeigt sie nirgends an, auch die KI bekommt sie nicht. |
| `Karte` | Langer Text | Gestaltung als JSON. Nicht von Hand pflegen. |

Das Feld `Anrede` aus der ersten Fassung wird nicht mehr genutzt und kann stehen bleiben.

`baserow-felder.csv` enthält die Kopfzeile zum Importieren. Fehlt ein Feld, nennt die Versandseite es mit seinem Typ.

Telefon, Link und Notizen erscheinen nie auf der Karte und nie in ihrem Quelltext.

## Status

| Status | Wann |
|---|---|
| neu | Das Feld `Status` ist leer |
| Link kopiert | Beim ersten „Kopieren“. Ein späterer Status wird nicht zurückgestuft. |
| verschickt | Wenn du den Schalter setzt. Zurücknehmen führt auf „Link kopiert“. |
| geöffnet | Beim ersten Weiterblättern auf der Karte. Bleibt danach immer stehen. |

- Bloßes Laden zählt nicht. Vorschau-Abrufe der Messenger zählen dadurch nicht mit.
- Links mit `?vorschau=1` zählen weder Öffnen noch „Danke“.
- Ein Tipp auf „Danke“ erscheint in der Übersicht mit Zeitpunkt. Der erste bleibt stehen.

## Kurzlinks und alte Links

Ein Kurzlink besteht aus der Adresse und sechs zufälligen Zeichen ohne Namen.

Alte Kürzel wie `mueller-h4tz` ziehen um, sobald jemand `/versand` öffnet: Das alte Kürzel wandert nach `KuerzelAlt`, in `Kuerzel` steht ein neuer Code. Beide Links funktionieren danach. Drei Sperren schützen verschickte Links:

- Ohne das Feld `KuerzelAlt` zieht nichts um.
- In der echten Tabelle ziehen Kürzel nur aus der veröffentlichten Fassung um (`VERCEL_ENV` ist `production`). Lokal und in einer Vercel-Vorschau bleiben sie, wie sie sind.
- Ein gefülltes `KuerzelAlt` wird nie überschrieben.

Greift eine der ersten beiden Sperren, nennt die Versandseite den Grund.

**Zurück zur alten Fassung:** Die alte Fassung kennt `KuerzelAlt` nicht und findet umgezogene Links nicht mehr. Dann die Werte aus `KuerzelAlt` von Hand nach `Kuerzel` zurückkopieren, und zwar nur dort, wo `KuerzelAlt` gefüllt ist. Neue Kurzlinks funktionieren in der alten Fassung nicht. Die neuen Codes vorher notieren, wenn sie schon verschickt sind.

## Karte gestalten

Oben stehen die Stationen der Karte als Reiter, daneben läuft die Vorschau. Beide wandern zusammen. Jede Änderung erscheint sofort in der Vorschau, der Link zeigt sie erst nach „Speichern“.

- **Auftakt**: eine von sechs Farbstimmungen, sieben Eigenschaften, dazu Name, Ansprache, Link, Telefon, Stichworte und Notizen.
  - Eigenschaften steuern Tempo, Unruhe und Blinken. „gediegen“ und „festlich“ wählen außerdem die Serifenschrift.
  - Stichworte laufen auf der Karte in Textbaum, Kreis und Kugel mit.
  - Notizen sind nur für die KI. Sie stehen im Feld `Karte`, nicht im Feld `Notiz`.
- **Anschreiben**: höchstens 400 Zeichen. Der Standardtext wechselt mit der Ansprache.
- **Szenen**: Kreis, Kugel, Echo, Schwerkraft und Textbaum. Jeder gewählte Stil wird eine Szene, die Reihenfolge ist änderbar.
- **Sprüche**: 25 zur Auswahl, verteilt in der Reihenfolge des Anhakens. Fehlen welche, ergänzt die App passende. Eigene Sprüche alter Karten gelten, bis du einen aus der Liste wählst.
- **Schluss**: Gruß, freiwillig, höchstens 120 Zeichen.
- **Zufallsvorschlag** würfelt Szenen, Sprüche, Farbe und Eigenschaften. „Rückgängig“ nimmt den letzten Vorschlag zurück, egal ob vom Zufall oder von der KI.

## KI

Beide Knöpfe rufen ein Modell über OpenRouter auf. Es geht nur etwas hinaus, wenn du einen davon drückst.

| Knopf | Was er ändert | Was hinausgeht |
|---|---|---|
| „KI ändern lassen“ | Szenen, Sprüche, Farbe, Eigenschaften, Stichworte, Anschreiben, Gruß | Name, „dir“ oder „euch“, Link als Text, Notizen der Gestaltungsseite, der aktuelle Stand dieser Felder und deine Anweisung |
| „Mit KI verbessern“ | nur das Anschreiben | das Anschreiben und „dir“ oder „euch“ |

- Telefon, Kurzcode und das Baserow-Feld `Notiz` gehen nie hinaus.
- Den Link ruft die App nicht ab. Was das Modell über die Person wissen soll, gehört in die Notizen.
- Ohne Anweisung macht die KI einen freien Vorschlag.
- Das Ergebnis ist erst nach „Speichern“ fest. Unbrauchbare Antworten werden verworfen, dann bleibt alles, wie es war.

## Mit Beispieldaten prüfen

```
BASEROW_TOKEN= VERSAND_CODE= OPENROUTER_API_KEY= npm run dev
```

Die leeren Werte schlagen `.env.local`. Die App läuft dann mit drei Beispielen aus `daten/beispiel.ts` und berührt die echte Tabelle nicht. Änderungen gelten bis zum Neustart.

- `/k7m3xq`: Mara, Person, Standardkarte. Diese Seite zuerst öffnen. Kommt „Nicht gefunden“, läuft die App mit echten Daten.
- `/versand`: Übersicht, oben steht „Du siehst Beispieldaten“
- `/fuer/mueller-h4tz`: Familie Müller, alter Link
- `/fuer/jonas-p7wd`: Jonas Beispiel, alte Karte mit eigenen Sprüchen

Ist `NEXT_PUBLIC_BASIS_URL` gesetzt, beginnen die Kurzlinks in der Übersicht damit. Für die Beispiele nur den Code übernehmen und an `http://localhost:3000/` hängen.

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

## Anpassen

- Sprüche: `lib/sprueche.ts`. Texte lassen sich ändern, die IDs nicht, weil gespeicherte Karten darauf verweisen.
- Standardanschreiben: `lib/text.ts`
- Farbstimmungen, Eigenschaften und Liste der Effekte: `lib/karte.ts`
- Neuer Effekt: in `BAUSTEINE` eintragen, in `components/szenen.ts` zeichnen, in `components/Karte.tsx` aufrufen. Die IDs tragen noch die alten Namen: `kugel` ist die Schwerkraft, `worte` die Kugel, `kranz` der Kreis.
- Ablauf der Karte: `components/Karte.tsx`
- Aussehen: `app/globals.css` für die Karte, `app/versand/versand.css` für die Versandseite

`docs/briefing-p0.md` beschreibt den ganzen Umbau. Schriftauswahl und weitere Effekte daraus sind noch nicht gebaut.
