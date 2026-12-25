# Texte für Version 2.0: Englisch und Spanisch

**Status: Entwurf von Claude. Thorsten hat am 25.12.2026 die fünf Entscheidungen am Ende getroffen. Offen ist das Gegenlesen durch Muttersprachler.** Erst nach der Freigabe ist diese Datei die Vorlage für Stufe 2 in `docs/briefing-p0-v2.md`.

Stand: 25.12.2026. Die deutschen Texte stammen aus dem Code auf `main`. Die Übersetzungen hat kein Muttersprachler geprüft.

## So ist die Datei zu lesen

- **Deutsch steht als Bezug daneben.** An den deutschen Texten ändert sich nichts.
- **Übernommen wird wortgetreu,** mit jedem Zeichen: Apostroph ’, Auslassungspunkte …, `¡`, `¿` und alle Akzente.
- **Platzhalter** stehen in geschweiften Klammern: `{name}`, `{jahr}`, `{rest}`, `{n}`, `{m}`.
- **Ein Strich „–“** heißt: Diesen Text gibt es in dieser Sprache nicht.
- **Ansprache:** Wo ein Text davon abhängt, ob er an eine Person oder an mehrere geht, hat er zwei Zeilen. Englisch unterscheidet nur im Anschreiben. Spanisch nimmt „tú“ und „vosotros“, nie „usted“.
- **Englisch** folgt der amerikanischen Schreibweise.
- **Die Schlüssel** in der ersten Spalte sind ein Vorschlag für das Wörterbuch. Die IDs der Sprüche sind fest.

## 1 Gruß

Steht im Kreis, im Textbaum, in Zusammenfinden, im Bild der Linkvorschau und als Titel der Seite.

| Schlüssel | Deutsch | English | Español |
|---|---|---|---|
| `gruss.ganz` | Frohe Weihnachten | Merry Christmas | Feliz Navidad |
| `gruss.zeile1` | Frohe | Merry | Feliz |
| `gruss.zeile2` | Weihnachten | Christmas | Navidad |
| `gruss.jahr` | {jahr} kann kommen | Bring on {jahr} | Que venga {jahr} |

`gruss.jahr` ist die Zeile im Kreis, wenn eine Karte keine Stichworte hat.

## 2 Absender, Titel und Linkvorschau

| Schlüssel | Deutsch | English | Español |
|---|---|---|---|
| `absender` | Die Jankowskis: Claudia, Thorsten, Arthur, Richard | The Jankowskis: Claudia, Thorsten, Arthur, Richard | Los Jankowski: Claudia, Thorsten, Arthur, Richard |
| `titel.fuer` | Für {name} | For {name} | Para {name} |
| `allgemein.name` | dich | you | ti |
| `titel.seite` | Frohe Weihnachten | Merry Christmas | Feliz Navidad |
| `link.beschreibung` | Frohe Weihnachten von den Jankowskis | Merry Christmas from the Jankowskis | Feliz Navidad de parte de los Jankowski |

- Im Spanischen bleibt der Familienname in der Mehrzahl unverändert: „Los Jankowski“.
- „The“ und „Los“ haben drei Buchstaben wie „Die“. Die Regel für den Artikel im Schlussplakat greift also weiter.
- `allgemein.name` ist der Name der allgemeinen Karte ohne Code. Mit `titel.fuer` ergibt er „For you“ und „Para ti“.
- Der Text im Bild der Linkvorschau setzt sich aus `gruss.ganz` und dem Teil des Absenders vor dem Doppelpunkt zusammen: „Merry Christmas · The Jankowskis“, „Feliz Navidad · Los Jankowski“.

## 3 Anschreiben und Rückfrage

| Schlüssel | Ansprache | Deutsch | English | Español |
|---|---|---|---|---|
| `anschreiben` | eine Person | Wir wünschen dir frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr. | We wish you a merry Christmas, some quiet days over the holidays, and a good start to the new year. | Te deseamos una feliz Navidad, unos días tranquilos entre fiestas y un buen comienzo de año. |
| `anschreiben` | mehrere | Wir wünschen euch frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr. | We wish you all a merry Christmas, some quiet days over the holidays, and a good start to the new year. | Os deseamos una feliz Navidad, unos días tranquilos entre fiestas y un buen comienzo de año. |
| `rueckfrage` | eine Person | Magst du uns etwas zurückschreiben? | Would you like to write something back? | ¿Te apetece escribirnos algo? |
| `rueckfrage` | mehrere | Mögt ihr uns etwas zurückschreiben? | Would you like to write something back? | ¿Os apetece escribirnos algo? |

## 4 Bedienung und Antwortformular

| Schlüssel | Ansprache | Deutsch | English | Español |
|---|---|---|---|---|
| `knopf.weiter` | beide | Weiter | Next | Siguiente |
| `knopf.nochmal` | beide | Nochmal | Again | Otra vez |
| `knopf.danke` | beide | Danke | Thanks | Gracias |
| `knopf.senden` | beide | Senden | Send | Enviar |
| `knopf.sendet` | beide | Sendet … | Sending… | Enviando… |
| `seite` | beide | Seite {n} von {m} | Page {n} of {m} | Página {n} de {m} |
| `hinweis.schuetteln` | beide | Schütteln oder mit dem Finger rühren | Shake, or stir with your finger | Agitar o remover con el dedo |
| `dank.ohne-antwort` | eine Person | Danke zurück! Wir freuen uns. | Thank you too! We’re so glad. | ¡Gracias a ti! Nos alegra mucho. |
| `dank.ohne-antwort` | mehrere | Danke zurück! Wir freuen uns. | Thank you too! We’re so glad. | ¡Gracias a vosotros! Nos alegra mucho. |
| `dank.angekommen` | beide | Angekommen. Danke, {name}! | Got it. Thank you, {name}! | Recibido. ¡Gracias, {name}! |
| `rest.viele` | beide | Noch {rest} Zeichen | {rest} characters left | Quedan {rest} caracteres |
| `rest.eins` | beide | Noch 1 Zeichen | 1 character left | Queda 1 carácter |
| `stoerung.fehler` | eine Person | Das hat nicht geklappt. Bitte gleich noch einmal senden. | That didn’t work. Please try sending it again. | No ha funcionado. Inténtalo de nuevo, por favor. |
| `stoerung.fehler` | mehrere | Das hat nicht geklappt. Bitte gleich noch einmal senden. | That didn’t work. Please try sending it again. | No ha funcionado. Intentadlo de nuevo, por favor. |
| `stoerung.zu-oft` | beide | Das waren viele Nachrichten. In einer Stunde geht es wieder. | That was a lot of messages. You can send again in an hour. | Han sido muchos mensajes. Dentro de una hora se puede otra vez. |

- `rest.eins` ist neu. Deutsch kommt mit einer Form aus, Englisch und Spanisch brauchen die Einzahl.
- `dank.ohne-antwort` und `stoerung.fehler` hängen im Spanischen an der Ansprache. Im Deutschen und Englischen sind beide Zeilen gleich.
- Englisch und Spanisch setzen die Auslassungspunkte ohne Leerzeichen an das Wort.

## 5 Stichworte

Die zehn Vorgaben aus `STANDARD_WORTE`, in dieser Reihenfolge.

| Nr. | Deutsch | English | Español |
|---|---|---|---|
| 1 | Ruhe | Calm | Calma |
| 2 | Plätzchen | Cookies | Turrón |
| 3 | Lametta | Tinsel | Espumillón |
| 4 | Kerzen | Candles | Velas |
| 5 | Zeit | Time | Tiempo |
| 6 | Schnee | Snow | Nieve |
| 7 | Punsch | Mulled wine | Ponche |
| 8 | Freunde | Friends | Amigos |
| 9 | Lichter | Lights | Luces |
| 10 | Pause | Pause | Pausa |

## 6 Sprüche

Die sechs Sprüche, die ein Baustein als Vorgabe trägt, gibt es in jeder Sprache: `alle-jahre`, `zaehlt`, `nachhall`, `schuetteln`, `tannenbaum`, `lametta`.

| ID | Deutsch | English | Español |
|---|---|---|---|
| `schuetteln` | Bitte nicht schütteln. Doch, schütteln. | Please don’t shake. Oh, go on, shake. | Por favor, no agitar. Bueno, sí. |
| `lametta` | Mehr Lametta. Mehr Zeit füreinander. | More tinsel. More time for each other. | Más espumillón. Más tiempo juntos. |
| `alle-jahre` | Alle Jahre wieder. Dieses Jahr besonders. | Same time every year. This year especially. | Como cada año. Este año, más. |
| `nachhall` | Ein Gruß mit Nachhall. | A greeting that echoes. | Un saludo con eco. |
| `zaehlt` | Alles, was jetzt zählt. | Everything that matters now. | Todo lo que importa ahora. |
| `tannenbaum` | O Tannenbaum, und alle da. | O Christmas tree, and everyone’s here. | Oh, árbol de Navidad, y todos aquí. |
| `rundum` | Rundum gute Wünsche. | Good wishes all around. | Buenos deseos a la redonda. |
| `stillsteht` | Schön, wenn mal alles stillsteht. | Lovely when everything stands still for once. | Qué bien cuando todo se para un momento. |
| `durchschuetteln` | Kurz durchschütteln, dann wird es ruhig. | A quick shake, then it all settles. | Una sacudida y luego, calma. |
| `laut-leise` | Laut gedacht, leise gewünscht. | Thought out loud, wished quietly. | Pensado en voz alta, deseado en voz baja. |
| `nicht-stumm` | Still. Nicht stumm. | Quiet. Not silent. | En calma. No en silencio. |
| `januar` | Frohes Fest und ein Januar, der warten kann. | Happy holidays, and a January that can wait. | Felices fiestas y un enero que puede esperar. |
| `kein-anhang` | Kein Anhang. Nur gute Wünsche. | No attachment. Just good wishes. | Sin adjuntos. Solo buenos deseos. |
| `plaetzchen` | Das neue Jahr kann kommen. Erst mal Plätzchen. | Bring on the new year. Cookies first. | Que venga el año nuevo. Primero, turrón. |
| `kerzen` | Kerzen an. Benachrichtigungen aus. | Candles on. Notifications off. | Velas encendidas. Notificaciones apagadas. |
| `zeit` | Zeit ist das schönste Geschenk. | Time is the best gift. | El tiempo es el mejor regalo. |
| `pause` | Einmal alles auf Pause. | Everything on pause, just this once. | Todo en pausa, por una vez. |
| `duerfen` | Weniger müssen. Mehr dürfen. | Less have to. More get to. | Menos obligaciones. Más ganas. |
| `zwischen-den-jahren` | Zwischen den Jahren ist auch ein Ort. | The days in between are a place too. | Entre un año y otro también hay un lugar. |
| `ruhig` | Es darf ruhig ruhig sein. | Quiet is quite all right. | – |
| `glanz` | Glanz ja. Stress nein. | Sparkle, yes. Stress, no. | Brillo, sí. Estrés, no. |
| `schrift` | Die Schrift bewegt sich. Sonst heute nichts. | The type is moving. Nothing else today. | Las letras se mueven. Hoy, nada más. |
| `baum-welt` | Erst der Baum, dann die Welt. | First the tree, then the world. | Primero el árbol, luego el mundo. |
| `grossbuchstaben` | Von Herzen, in Großbuchstaben. | From the heart, in capital letters. | De corazón, en mayúsculas. |
| `naechstes-jahr` | Bis nächstes Jahr. Wir freuen uns drauf. | See you next year. We’re looking forward to it. | Hasta el año que viene. Ya tenemos ganas. |

## 7 Seite für unbekannte Links

Diese Seite kennt keinen Empfänger. Sie nimmt die Sprache des Browsers wie die allgemeine Karte.

| Schlüssel | Deutsch | English | Español |
|---|---|---|---|
| `fehlt.titel` | Nicht gefunden | Not found | No encontrada |
| `fehlt.text` | Unter diesem Link liegt keine Karte. Vielleicht fehlt ein Zeichen, der ganze Link hilft meistens weiter. | There is no card at this link. A character may be missing. The complete link usually works. | En este enlace no hay ninguna tarjeta. Puede que falte un carácter. Con el enlace completo suele funcionar. |

## Entscheidungen

Von Thorsten am 25.12.2026 entschieden.

| Nr. | Frage | Entschieden |
|---|---|---|
| X1 | Englisch amerikanisch oder britisch? | Amerikanisch: „Cookies“, „all around“. |
| X2 | „Plätzchen“ im Spanischen | „Turrón“, bei den Stichworten und im Spruch `plaetzchen`. |
| X3 | „Punsch“ im Englischen | „Mulled wine“. „Punch“ liest sich in Versalien wie ein Schlag. |
| X4 | Spruch `ruhig` auf Spanisch | Fehlt. Das doppelte „ruhig“ lässt sich nicht übertragen. |
| X5 | Frei übertragene Sprüche `alle-jahre`, `duerfen`, `rundum`, `zwischen-den-jahren` | Bleiben wie im Entwurf. |

## Offen

- Gegenlesen durch Muttersprachler, vor allem für die Sprüche. Danach die Freigabe.
