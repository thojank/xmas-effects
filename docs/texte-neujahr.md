# Texte für den Neujahrsgruß: Deutsch, Englisch, Spanisch

**Status: Entwurf, kein Muttersprachler hat ihn geprüft.** Geschrieben von Claude am 29.12.2026, auch die deutschen Texte sind neu. p0 übernimmt wortgetreu. Was Thorsten später ändert, ändert nur Text.

## So ist die Datei zu lesen

- Es gelten die Regeln aus `docs/texte-v2.md`: wortgetreu übernehmen, Platzhalter in geschweiften Klammern, Englisch britisch, Spanisch aus Spanien mit „tú“ und „vosotros“.
- `{jahr}` ist das begrüßte Jahr. Bei Neujahr ist das das Jahr der Aussendung: „Neujahr 2027“ zeigt „Hallo 2027“.
- `{absender}` ist der Name des Absenders in der Sprache der Karte.
- Rückfrage, Dank, Knöpfe und Störungsmeldungen sind dieselben wie bei Weihnachten, siehe `docs/texte-v2.md` und `docs/texte-ich-form.md`.

## 1 Gruß

Steht im Kreis, im Textbaum, in Zusammenfinden und im Bild der Linkvorschau.

| Schlüssel | Deutsch | English | Español |
|---|---|---|---|
| `gruss.ganz` | Frohes Neues | Happy New Year | Feliz año nuevo |
| `gruss.zeile1` | Frohes | Happy | Feliz |
| `gruss.zeile2` | Neues | New Year | Año nuevo |
| `gruss.jahr` | Hallo {jahr} | Hello {jahr} | Hola, {jahr} |

- `gruss.jahr` ist die Zeile im Kreis, wenn eine Karte keine Stichworte hat. Sie ersetzt „{jahr} kann kommen“.
- Der spanische Gruß hat drei Wörter in zwei Zeilen, „Año nuevo“ bleibt zusammen.

## 2 Titel und Linkvorschau

| Schlüssel | Absender | Deutsch | English | Español |
|---|---|---|---|---|
| `titel.seite` | alle | Für {name} | For {name} | Para {name} |
| `link.bildtext` | alle | {gruss} · {absender} | {gruss} · {absender} | {gruss} · {absender} |
| `link.beschreibung` | `alle` | Frohes neues Jahr von den Jankowskis | Happy New Year from the Jankowskis | Feliz año nuevo de parte de los Jankowski |
| `link.beschreibung` | jeder andere | Frohes neues Jahr von {absender} | Happy New Year from {absender} | Feliz año nuevo de parte de {absender} |

## 3 Anschreiben

| Schlüssel | Absender | Ansprache | Deutsch | English | Español |
|---|---|---|---|---|---|
| `anschreiben` | mehrere | eine Person | Frohes neues Jahr! Wir wünschen dir zwölf gute Monate, Zeit für alles, was dir Freude macht, und immer jemanden, der mitlacht. | Happy New Year! Here’s to twelve good months, time for the things you love and someone to laugh with along the way. | ¡Feliz año nuevo! Que tengas doce meses buenos, tiempo para lo que te gusta y siempre alguien con quien reírte. |
| `anschreiben` | mehrere | mehrere | Frohes neues Jahr! Wir wünschen euch zwölf gute Monate, Zeit für alles, was euch Freude macht, und immer jemanden, der mitlacht. | Happy New Year to you all! Here’s to twelve good months, time for the things you love and plenty to laugh about along the way. | ¡Feliz año nuevo! Que tengáis doce meses buenos, tiempo para lo que os gusta y siempre alguien con quien reíros. |
| `anschreiben` | eine Person | eine Person | Frohes neues Jahr! Ich wünsche dir zwölf gute Monate, Zeit für alles, was dir Freude macht, und immer jemanden, der mitlacht. | Happy New Year! Here’s to twelve good months, time for the things you love and someone to laugh with along the way. | ¡Feliz año nuevo! Que tengas doce meses buenos, tiempo para lo que te gusta y siempre alguien con quien reírte. |
| `anschreiben` | eine Person | mehrere | Frohes neues Jahr! Ich wünsche euch zwölf gute Monate, Zeit für alles, was euch Freude macht, und immer jemanden, der mitlacht. | Happy New Year to you all! Here’s to twelve good months, time for the things you love and plenty to laugh about along the way. | ¡Feliz año nuevo! Que tengáis doce meses buenos, tiempo para lo que os gusta y siempre alguien con quien reíros. |

Englisch und Spanisch kommen ohne „wir“ und „ich“ aus und hängen nur an der Ansprache.

## 4 Stichworte

Die zehn Vorgaben für Neujahr, in dieser Reihenfolge. Sie gelten, solange die Karte keine eigenen hat.

| Nr. | Deutsch | English | Español |
|---|---|---|---|
| 1 | Glück | Luck | Suerte |
| 2 | Zeit | Time | Tiempo |
| 3 | Mut | Courage | Ganas |
| 4 | Funkeln | Sparkle | Chispa |
| 5 | Freunde | Friends | Amigos |
| 6 | Vorfreude | Fresh starts | Ilusión |
| 7 | Wunderkerzen | Sparklers | Bengalas |
| 8 | Neugier | Curiosity | Curiosidad |
| 9 | Januar | January | Enero |
| 10 | Anstoßen | Cheers | Doce uvas |

## 5 Sprüche

Achtzehn Sprüche für Neujahr, mit eigenen IDs. Keiner sagt „wir“ oder „ich“. So passt jeder zu jedem Absender.

| ID | Deutsch | English | Español |
|---|---|---|---|
| `n-runde` | Zwölf Monate. Alles wieder offen. | Twelve months. All still to play for. | Doce meses. Todo por estrenar. |
| `n-zaehlt` | Alles, was in ein gutes Jahr gehört. | Everything a good year needs. | Todo lo que pide un buen año. |
| `n-nachhall` | Das alte Jahr klingt nach. Das neue legt los. | The old year fades out. The new one strikes up. | El viejo aún resuena. El nuevo ya arranca. |
| `n-schuetteln` | Einmal schütteln, dann neu anfangen. | Shake things up. Start afresh. | Una sacudida y a empezar de nuevo. |
| `n-findet-sich` | Es fügt sich. Nicht alles sofort. | It’ll come together. Give it time. | Todo irá encajando. Poco a poco. |
| `n-stufen` | Eins nach dem anderen. Zwölfmal. | One at a time. Twelve times over. | Uno a uno. Hasta doce. |
| `n-weiter` | Einmal weiterrücken, bitte. | Move along, please. | Un pasito más, por favor. |
| `n-montags` | * Gilt ab sofort. Auch montags. | * Valid immediately. Even on Mondays. | * Válido desde ya. Incluso los lunes. |
| `n-zwischen` | Zwischen den Jahren ist auch ein Ort. | Somewhere between Christmas and New Year. | En algún lugar entre Navidad y Reyes. |
| `n-gold` | Es regnet Gold. Und gute Wünsche. | It’s raining gold. And good wishes. | Llueve oro. Y buenos deseos. |
| `n-knall` | Einmal kräftig knallen. Ganz leise. | One big bang. Ever so quietly. | Un buen petardazo. Sin hacer ruido. |
| `n-countdown` | Fünf, vier, drei, zwei, los. | Five, four, three, two, go. | Cinco, cuatro, tres, dos, ya. |
| `n-ausblick` | Ausblick: gut. | Outlook: good. | Perspectivas: buenas. |
| `n-vorsaetze` | Gute Vorsätze? Gute Leute reichen. | Good resolutions? Good company will do. | ¿Buenos propósitos? Con buena gente basta. |
| `n-kalender` | Ein leerer Kalender. Wie schön. | An empty diary. How lovely. | Una agenda vacía. Qué gusto. |
| `n-januar` | Der Januar darf langsam machen. | January can take its time. | Enero, sin prisa. |
| `n-wumms` | Ohne Böller. Mit Wumms. | No fireworks. Still a bang. | Sin petardos. Con chispa. |
| `n-seite` | Neues Jahr, erste Seite. Schöne Schrift. | New year, page one. Nice type. | Año nuevo, primera página. Buena letra. |

- Der Stern in `n-montags` gehört zum Text.
- `n-zwischen` nennt auf Englisch und Spanisch Weihnachten. Das ist gewollt, die Regel gegen Weihnachten gilt nur für Texte der KI.

### Vorgabe je Baustein

| Baustein | Spruch |
|---|---|
| `kranz` | `n-runde` |
| `worte` | `n-zaehlt` |
| `echo` | `n-nachhall` |
| `kugel` | `n-schuetteln` |
| `finden` | `n-findet-sich` |
| `baum` | `n-stufen` |
| `fenster` | `n-ausblick` |
| `jahr`, `jahr-fein`, `jahr-gegensatz` | `n-weiter` |
| `sterne` | `n-montags` |
| `zwischen` | `n-zwischen` |
| `monate` | `n-runde` |
| `goldregen` | `n-gold` |
| `funken` | `n-knall` |
| `feuerwerk` | `n-wumms` |
| `countdown` | `n-countdown` |

`kranz` behält `n-runde` für immer. Eine Vorgabe steht nicht in der Karte, ein anderer Spruch änderte deshalb auch verschickte Karten.

Neue Karten und Aussendungen bekommen für `kranz` den Spruch `n-januar` als ausdrückliche Wahl mit (`startSpruch` in `lib/anlaesse/neujahr.ts`). Sonst stünde `n-runde` zweimal darin, denn auch „Zwölf Monate“ trägt ihn.

## 6 Zum Gegenlesen

| Schlüssel | Sprache | Sinn auf Deutsch | Urteil |
|---|---|---|---|
| `anschreiben` | English | Auf zwölf gute Monate, Zeit für das, was du liebst, und jemanden, mit dem du unterwegs lachen kannst. | prüfen: ohne „wir wünschen“ |
| Stichwort 3 | Español | Lust, Tatendrang. | prüfen: weicht von „Mut“ ab |
| Stichwort 6 | English | Neuanfänge. | prüfen: weicht von „Vorfreude“ ab |
| Stichwort 10 | Español | Zwölf Trauben, der spanische Brauch zu Mitternacht. | prüfen: ersetzt „Anstoßen“ |
| `n-runde` | English | Zwölf Monate. Noch ist alles drin. | prüfen: Redewendung aus dem Sport |
| `n-nachhall` | English | Das alte Jahr verklingt. Das neue stimmt an. | prüfen: Bild aus der Musik |
| `n-weiter` | English | Bitte weitergehen. | prüfen: klingt nach Durchsage, so gemeint |
| `n-zwischen` | Español | Irgendwo zwischen Weihnachten und Dreikönig. | prüfen: „Reyes“ ist der 6. Januar |
| `n-knall` | Español | Ein ordentlicher Böller. Ohne Lärm. | prüfen |
| `n-wumms` | Español | Ohne Böller. Mit Funken. | prüfen: weicht von „Wumms“ ab |
