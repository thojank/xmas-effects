# xmas-effects

Persönliche Weihnachtskarte im Browser: vier Szenen aus bewegter Schrift, ein Link pro Empfänger, Versand und Nachhalten über Baserow.

## Seiten

| Adresse | Zweck |
|---|---|
| `/` | Allgemeine Karte ohne Namen |
| `/fuer/<kuerzel>` | Karte für einen Empfänger, mit eigenem Vorschaubild für Messenger |
| `/versand` | Geschützte Liste: WhatsApp öffnen, Text kopieren, Status sehen, Empfänger anlegen |

## Einrichten

1. `npm install`
2. `.env.example` nach `.env.local` kopieren und ausfüllen.
3. `npm run baserow:check` prüft Token, Felder und Schreibrechte.
4. `npm run dev`, dann `http://localhost:3000/versand`.

Ohne `BASEROW_TOKEN` läuft alles mit zwei Beispielen aus `daten/beispiel.ts`.

## Baserow-Tabelle

Elf Felder, alle als Text (Gruss, Notiz und Karte als langer Text):

`Name`, `Anrede`, `Telefon`, `Kuerzel`, `Gruss`, `Status`, `Angeschrieben`, `Geoeffnet`, `Aufrufe`, `Notiz`, `Karte`

- `Name` steht groß auf der Karte, also „Claudia“ oder „Hendrik Zell“.
- `Anrede` ist `Du` oder `Sie`. Leer zählt als Du.
- `Kuerzel` bleibt leer, die Versandseite vergibt es beim nächsten Laden.
- `Gruss` ist der Satz am Ende. Leer ergibt den Standardgruß.
- `Status`, `Angeschrieben`, `Geoeffnet`, `Aufrufe` schreibt die App.
- `Karte` enthält die Einstellungen aus „Karte anpassen“ als JSON. Nicht von Hand pflegen.

`baserow-felder.csv` enthält die Kopfzeile zum Importieren. Das Token braucht Lesen, Anlegen und Ändern für diese Tabelle.

## Karte anpassen

Auf der Versandseite hat jeder Empfänger „Karte anpassen“ mit Live-Vorschau:

- **Eigenschaften** steuern Tempo, Unruhe, Schrift und Farbwelt: ruhig, gediegen, festlich, verspielt, progressiv, minimalistisch, reizarm.
- **Farbwelt** lässt sich auch unabhängig davon festlegen.
- **Bausteine**: Schneekugel, Textbaum, Kranz, Echo, Wortkugel. Auswahl, Reihenfolge und Spruch je Baustein.
- **Stichworte** laufen im Baum, im Kranz und in der Wortkugel mit. Der **Instagram-Name** läuft im Kranz.
- **Zufallsvorschlag** würfelt Eigenschaften, Farbwelt, Bausteine und Sprüche neu.
- **KI-Vorschlag** schickt Name, Anrede, Stichworte, Instagram-Name und Notizen an ein Modell über OpenRouter und bekommt Eigenschaften, Bausteine, Sprüche, Stichworte und Schlusstext zurück. Braucht `OPENROUTER_API_KEY` und `MODELL_ID`. Das Instagram-Profil selbst liest die App nicht; was das Modell wissen soll, steht in den Notizen.

Neue Eigenschaften, Farbwelten und Sprüche: `lib/karte.ts`. Neue Bausteine: dort eintragen und in `components/szenen.ts` zeichnen.

## Nachhalten

- Ein Klick auf „WhatsApp öffnen“ setzt Status und Zeitpunkt. Ob du wirklich gesendet hast, weiß die App nicht; „Zurücksetzen“ nimmt es zurück.
- „Geöffnet“ zählt beim Tipp auf „Öffnen“ in der Karte. Vorschau-Abrufe der Messenger zählen dadurch nicht mit.
- Links mit `?vorschau=1` zählen nicht.

## Vercel

Repo importieren und dieselben Variablen wie in `.env.local` setzen. `NEXT_PUBLIC_BASIS_URL` muss die endgültige Adresse sein, sonst zeigen die Links in den Nachrichten auf die falsche Seite.

## Anpassen

- Sprüche und Ablauf: `components/Karte.tsx`
- Effekte und Farben: `components/szenen.ts` und `app/globals.css`
- Nachrichtentexte: auf der Versandseite oder als Standard in `lib/text.ts`
