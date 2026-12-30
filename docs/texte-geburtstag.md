# Texte für den Geburtstagsgruß: Deutsch, Englisch, Spanisch

**Status: Entwurf von Claude vom 26.12.2026, mit dem Skill `transkreation-en-es` geschrieben. Thorsten hat ihn noch nicht gegengelesen, kein Muttersprachler hat ihn geprüft.** Auch die deutschen Texte sind neu. p0 übernimmt wortgetreu. Was Thorsten später ändert, ändert nur Text.

Gehört zu `docs/briefing-p0-geburtstag.md`.

## So ist die Datei zu lesen

- Es gelten die Regeln aus `docs/texte-v2.md`: wortgetreu übernehmen, Platzhalter in geschweiften Klammern, Englisch britisch, Spanisch aus Spanien mit „tú“ und „vosotros“.
- **Kein Text nennt das Alter oder spielt darauf an,** außer den Zeilen in Abschnitt 6, die nur mit „Alter zeigen“ erscheinen. Die Sprüche der vier Plakate zum Alter sprechen von den Jahren, ohne eine Zahl zu nennen.
- Rückfrage, Dank, Knöpfe und Störungsmeldungen sind dieselben wie bei Weihnachten, siehe `docs/texte-v2.md` und `docs/texte-ich-form.md`.

## 1 Gruß

Steht im Kreis, im Textbaum, in Zusammenfinden und im Bild der Linkvorschau.

| Schlüssel | Deutsch | English | Español |
|---|---|---|---|
| `gruss.ganz` | Alles Gute | Happy Birthday | Feliz cumpleaños |
| `gruss.zeile1` | Alles | Happy | Feliz |
| `gruss.zeile2` | Gute | Birthday | Cumpleaños |
| `gruss.jahr` | Auf das neue Lebensjahr | Here’s to the year ahead | Por otro año estupendo |

- `gruss.jahr` ist die Zeile im Kreis, wenn eine Karte keine Stichworte hat. Sie ersetzt „{jahr} kann kommen“.
- Im Spanischen steht „cumpleaños“ im Satz klein. Als eigene Zeile in Versalien spielt das keine Rolle.

## 2 Titel und Linkvorschau

| Schlüssel | Absender | Deutsch | English | Español |
|---|---|---|---|---|
| `titel.seite` | alle | Alles Gute zum Geburtstag | Happy Birthday | Feliz cumpleaños |
| `link.bildtext` | alle | Alles Gute · {absender} | Happy Birthday · {absender} | Feliz cumpleaños · {absender} |
| `link.beschreibung` | `alle` | Alles Gute von den Jankowskis | Happy Birthday from the Jankowskis | Feliz cumpleaños de parte de los Jankowski |
| `link.beschreibung` | jeder andere | Alles Gute von {absender} | Happy Birthday from {absender} | Feliz cumpleaños de parte de {absender} |

Das ist das Muster aus F2 der Grundlage mit dem Gruß dieses Anlasses.

## 3 Anschreiben

| Schlüssel | Absender | Ansprache | Deutsch | English | Español |
|---|---|---|---|---|---|
| `anschreiben` | mehrere | eine Person | Alles Gute zum Geburtstag! Wir wünschen dir einen Tag ganz nach deinem Geschmack und ein Jahr, das hält, was es verspricht. | Happy birthday! Here’s to a day that’s exactly your kind of day, and a year that lives up to it. | ¡Feliz cumpleaños! Que tengas un día a tu gusto y un año que esté a la altura. |
| `anschreiben` | mehrere | mehrere | Alles Gute zum Geburtstag! Wir wünschen euch einen Tag ganz nach eurem Geschmack und ein Jahr, das hält, was es verspricht. | Happy birthday! Here’s to a day that’s exactly your kind of day, and a year that lives up to it. | ¡Feliz cumpleaños! Que tengáis un día a vuestro gusto y un año que esté a la altura. |
| `anschreiben` | eine Person | eine Person | Alles Gute zum Geburtstag! Ich wünsche dir einen Tag ganz nach deinem Geschmack und ein Jahr, das hält, was es verspricht. | Happy birthday! Here’s to a day that’s exactly your kind of day, and a year that lives up to it. | ¡Feliz cumpleaños! Que tengas un día a tu gusto y un año que esté a la altura. |
| `anschreiben` | eine Person | mehrere | Alles Gute zum Geburtstag! Ich wünsche euch einen Tag ganz nach eurem Geschmack und ein Jahr, das hält, was es verspricht. | Happy birthday! Here’s to a day that’s exactly your kind of day, and a year that lives up to it. | ¡Feliz cumpleaños! Que tengáis un día a vuestro gusto y un año que esté a la altura. |

Englisch und Spanisch kommen ohne „wir“ und „ich“ aus. Englisch ist in allen vier Fällen gleich, Spanisch hängt nur an der Ansprache.

## 4 Stichworte

Die zehn Vorgaben für den Geburtstag. Sie gelten, solange die Karte keine eigenen Stichworte und keine Namen aus dem Tag hat.

| Nr. | Deutsch | English | Español |
|---|---|---|---|
| 1 | Kuchen | Cake | Tarta |
| 2 | Kerzen | Candles | Velas |
| 3 | Konfetti | Confetti | Confeti |
| 4 | Glück | Luck | Suerte |
| 5 | Freunde | Friends | Amigos |
| 6 | Musik | Music | Música |
| 7 | Zeit | Time | Tiempo |
| 8 | Tanzen | Dancing | Baile |
| 9 | Wünsche | Wishes | Deseos |
| 10 | Lachen | Laughter | Risas |

## 5 Sprüche

Sechzehn Sprüche für den Geburtstag, mit eigenen IDs. Die letzten vier kamen am 29.12.2026 mit den Plakaten zum Alter dazu, auch sie hat kein Muttersprachler geprüft. Kein Spruch spricht den Empfänger an, und keiner sagt „wir“ oder „ich“.

| ID | Deutsch | English | Español |
|---|---|---|---|
| `g-runde` | Wieder eine Runde um die Sonne. Gut gemacht. | Another lap round the sun. Nicely done. | Otra vuelta al sol. Bien hecho. |
| `g-zaehlt` | Alles, was heute zählt. | All that matters today. | Todo lo que importa hoy. |
| `g-nachhall` | Ein Hoch mit Nachhall. | Three cheers, with an echo. | Un brindis con eco. |
| `g-konfetti` | Bitte schütteln. Heute ist Konfetti erlaubt. | Shake well. Confetti’s allowed today. | Agítese bien. Hoy se permite confeti. |
| `g-findet-sich` | Alles findet sich. Heute sogar von selbst. | Everything falls into place. Today, all by itself. | Todo encaja. Hoy, hasta solo. |
| `g-dazu` | Jedes Jahr kommt etwas dazu. | A little more every year. | Cada año, un poco más. |
| `g-kerzen` | Kerzen zählen ist freiwillig. | Counting the candles is optional. | Contar las velas es opcional. |
| `g-kuchen` | Erst der Kuchen. Dann alles andere. | Cake first. Everything else after. | Primero la tarta. Luego, lo demás. |
| `g-geschenk` | Ein ganzer Tag als Geschenk. Mindestens. | A whole day as a present. At the very least. | Un día entero de regalo. Como mínimo. |
| `g-laut-leise` | Laut gratuliert, leise gewünscht. | Loud cheers. Quiet wishes. | Felicitado en voz alta, deseado en voz baja. |
| `g-datum` | Ein gutes Datum. Schon immer. | A good date. Always was. | Una buena fecha. Desde siempre. |
| `g-gesellschaft` | In bester Gesellschaft. | In excellent company. | En muy buena compañía. |
| `g-ringe` | Für jedes Jahr ein Ring. Schön gewachsen. | A ring for every year. Beautifully grown. | Un anillo por cada año. Buena madera. |
| `g-spirale` | Jedes Jahr zählt. Und weiter geht’s. | Every year counts. And on it goes. | Cada año cuenta. Y esto sigue. |
| `g-linie` | Eine klare Linie. Von Anfang an. | A clear line. Right from the start. | Una línea clara. Desde el principio. |
| `g-charakter` | Jahr für Jahr mehr Charakter. | More character, year after year. | Cada año, con más carácter. |

### Vorgabe je Baustein

| Baustein | Spruch |
|---|---|
| `kranz` | `g-runde` |
| `worte` | `g-zaehlt` |
| `echo` | `g-nachhall` |
| `kugel` | `g-konfetti` |
| `finden` | `g-findet-sich` |
| `baum` | `g-dazu` |
| `fenster` | `g-geschenk` |
| `kerzen` | `g-kerzen` |
| `ringe` | `g-ringe` |
| `spirale` | `g-spirale` |
| `linien` | `g-linie` |
| `zaehlwerk` | `g-charakter` |

`ringe`, `spirale`, `linien` und `zaehlwerk` gibt es nur mit „Alter zeigen“.

`g-gesellschaft` passt zur Kugel aus Namen bekannter Menschen, `g-datum` zur Seite „Zahlen“.

## 6 Zahlen

Die Zeilen der Seite „Zahlen“. Alles rechnet der Code.

| Schlüssel | Nur mit „Alter zeigen“ | Deutsch | English | Español |
|---|---|---|---|---|
| `zahl.datum` | nein | 28.12. | 28 December | 28 de diciembre |
| `zahl.sternzeichen` | nein | {zeichen} | {zeichen} | {zeichen} |
| `zahl.alter` | ja | {n} Jahre | {n} years | {n} años |
| `zahl.alter.eins` | ja | 1 Jahr | 1 year | 1 año |
| `zahl.wochentag` | ja | an einem {wochentag} geboren | born on a {wochentag} | naciste un {wochentag} |
| `zahl.tage` | ja | {n} Tage auf der Welt | {n} days on the planet | {n} días en el mundo |

- Steht das Alter groß, dann als Zahl allein. „{n} Jahre“ gehört in die Zeile darunter.
- `zahl.alter.eins` ist die Einzahl für den ersten Geburtstag. Ergänzt am 26.12.2026.
- `zahl.wochentag` gilt nur für eine Person. Eine Geburtstagskarte an mehrere zeigt die Zeile nicht.
- Wochentage und Monatsnamen in der Sprache der Karte. Im Spanischen stehen beide klein: „naciste un lunes“.
- Tausender: Deutsch und Spanisch Punkt, Englisch Komma: „20.454 Tage“, „20,454 days“, „20.454 días“.

## 7 Sternzeichen

| Nr. | Deutsch | English | Español |
|---|---|---|---|
| 1 | Widder | Aries | Aries |
| 2 | Stier | Taurus | Tauro |
| 3 | Zwillinge | Gemini | Géminis |
| 4 | Krebs | Cancer | Cáncer |
| 5 | Löwe | Leo | Leo |
| 6 | Jungfrau | Virgo | Virgo |
| 7 | Waage | Libra | Libra |
| 8 | Skorpion | Scorpio | Escorpio |
| 9 | Schütze | Sagittarius | Sagitario |
| 10 | Steinbock | Capricorn | Capricornio |
| 11 | Wassermann | Aquarius | Acuario |
| 12 | Fische | Pisces | Piscis |

## 8 Zum Gegenlesen

| Schlüssel | Sprache | Sinn auf Deutsch | Urteil |
|---|---|---|---|
| `gruss.ganz` | Deutsch | „Alles Gute“ statt „Happy Birthday“: zwei kurze Wörter, füllen das Format gut. | prüfen: Thorsten entscheidet den Gruß |
| `gruss.jahr` | alle | Ein Trinkspruch auf das kommende Jahr, ohne das Alter zu nennen. | prüfen: Länge im Kreis am Bild ansehen |
| `anschreiben` | English | Alles Gute! Auf einen Tag, der genau deine Art von Tag ist, und ein Jahr, das mithält. | prüfen: freier als das Deutsche |
| `anschreiben` | Español | Alles Gute! Hab einen Tag nach deinem Geschmack und ein Jahr, das mithält. | sicher |
| `g-runde` | alle | Ein Jahr ist eine Runde um die Sonne. Passt zum Kreis. | sicher |
| `g-nachhall` | English | Ein dreifaches Hoch, mit Echo. | prüfen: „Three cheers“ ist britisch und leicht altmodisch |
| `g-nachhall` | Español | Ein Trinkspruch mit Echo. | sicher |
| `g-konfetti` | English | Gut schütteln. Heute ist Konfetti erlaubt. | sicher |
| `g-konfetti` | Español | Gut schütteln, im Ton einer Gebrauchsanweisung. Heute ist Konfetti erlaubt. | prüfen: Humor |
| `g-findet-sich` | Español | Alles passt zusammen. Heute sogar von allein. | prüfen |
| `g-dazu` | alle | Mit jedem Jahr wird es mehr, ohne zu sagen, was. | prüfen: kann als Anspielung auf das Alter gelesen werden |
| `g-kerzen` | alle | Niemand muss die Kerzen zählen. Der einzige Spruch, der mit dem Alter spielt. | prüfen: Thorsten entscheidet, ob er bleibt |
| `g-laut-leise` | English | Laut gejubelt, leise gewünscht. | sicher |
| `zahl.wochentag` | Español | Du bist an einem Montag geboren. Die Du-Form vermeidet „nacido“ oder „nacida“. | sicher |
| `zahl.tage` | English | {n} Tage auf dem Planeten. | sicher |
