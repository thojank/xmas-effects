# Texte für Version 2.0: Englisch und Spanisch

**Status: Entwurf von Claude, am 25.12.2026 mit dem Skill `transkreation-en-es` überarbeitet. Offen ist das Gegenlesen der Zeilen mit dem Urteil „prüfen“ durch Muttersprachler.** Erst nach der Freigabe ist diese Datei die Vorlage für Stufe 2 in `docs/briefing-p0-v2.md`.

Stand: 25.12.2026. Die deutschen Texte stammen aus dem Code auf `main`. Die Übersetzungen hat kein Muttersprachler geprüft.

## So ist die Datei zu lesen

- **Deutsch steht als Bezug daneben.** An den deutschen Texten ändert sich nichts.
- **Übernommen wird wortgetreu,** mit jedem Zeichen: Apostroph ’, Auslassungspunkte …, `¡`, `¿` und alle Akzente.
- **Platzhalter** stehen in geschweiften Klammern: `{name}`, `{jahr}`, `{rest}`, `{n}`, `{m}`.
- **Ein Strich „–“** heißt: Diesen Text gibt es in dieser Sprache nicht.
- **Ansprache:** Wo ein Text davon abhängt, ob er an eine Person oder an mehrere geht, hat er zwei Zeilen. Englisch unterscheidet nur im Anschreiben. Spanisch nimmt „tú“ und „vosotros“, nie „usted“.
- **Englisch** ist britisch: Wortwahl, Schreibweise und der Gedankenstrich mit Leerzeichen.
- **Spanisch** ist das Spanisch Spaniens. Ein Spruch braucht die Anführungszeichen « ».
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
| `allgemein.name`, eine Person | dich | you | ti |
| `allgemein.name`, mehrere | euch | you | vosotros |
| `titel.seite` | Frohe Weihnachten | Merry Christmas | Feliz Navidad |
| `link.beschreibung` | Frohe Weihnachten von den Jankowskis | Merry Christmas from the Jankowskis | Feliz Navidad de parte de los Jankowski |

- Im Spanischen bleibt der Familienname in der Mehrzahl unverändert: „Los Jankowski“.
- „The“ und „Los“ haben drei Buchstaben wie „Die“. Die Regel für den Artikel im Schlussplakat greift also weiter.
- `allgemein.name` ist der Name auf Karten ohne Empfänger. Die allgemeine Karte ohne Code spricht immer eine Person an, die weitergeleitete so viele wie die persönliche. Mit `titel.fuer` ergibt er „For you“ und „Para ti“.
- Der Text im Bild der Linkvorschau setzt sich aus `gruss.ganz` und dem Teil des Absenders vor dem Doppelpunkt zusammen: „Merry Christmas · The Jankowskis“, „Feliz Navidad · Los Jankowski“.

## 3 Anschreiben und Rückfrage

| Schlüssel | Ansprache | Deutsch | English | Español |
|---|---|---|---|---|
| `anschreiben` | eine Person | Wir wünschen dir frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr. | Merry Christmas from all of us. Here’s to a few quiet days and a very happy New Year. | Feliz Navidad de parte de todos. Que tengas unos días tranquilos y un año nuevo estupendo. |
| `anschreiben` | mehrere | Wir wünschen euch frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr. | Merry Christmas to all of you, from all of us. Here’s to a few quiet days and a very happy New Year. | Feliz Navidad de parte de todos. Que tengáis unos días tranquilos y un año nuevo estupendo. |
| `rueckfrage` | eine Person | Magst du uns etwas zurückschreiben? | Fancy writing back? | ¿Te apetece escribirnos algo? |
| `rueckfrage` | mehrere | Mögt ihr uns etwas zurückschreiben? | Fancy writing back? | ¿Os apetece escribirnos algo? |

## 4 Bedienung und Antwortformular

| Schlüssel | Ansprache | Deutsch | English | Español |
|---|---|---|---|---|
| `knopf.weiter` | beide | Weiter | Next | Siguiente |
| `knopf.nochmal` | beide | Nochmal | Again | Otra vez |
| `knopf.danke` | beide | Danke | Thanks | Gracias |
| `knopf.senden` | beide | Senden | Send | Enviar |
| `knopf.sendet` | beide | Sendet … | Sending… | Enviando… |
| `knopf.weiterleiten` | beide | Weiterleiten | Pass it on | Compartir |
| `knopf.kopiert` | beide | Link kopiert | Link copied | Enlace copiado |
| `linkfenster` | beide | Link zum Weiterleiten | Link to pass on | Enlace para compartir |
| `seite` | beide | Seite {n} von {m} | Page {n} of {m} | Página {n} de {m} |
| `hinweis.schuetteln` | beide | Schütteln oder mit dem Finger rühren | Give it a shake, or stir with a finger | Agitar o remover con el dedo |
| `dank.ohne-antwort` | eine Person | Danke zurück! Wir freuen uns. | Thanks right back! That’s made our day. | ¡Gracias a ti! Nos hace mucha ilusión. |
| `dank.ohne-antwort` | mehrere | Danke zurück! Wir freuen uns. | Thanks right back! That’s made our day. | ¡Gracias a vosotros! Nos hace mucha ilusión. |
| `dank.angekommen` | beide | Angekommen. Danke, {name}! | Got it. Thank you, {name}! | Recibido. ¡Gracias, {name}! |
| `rest.viele` | beide | Noch {rest} Zeichen | {rest} characters left | Quedan {rest} caracteres |
| `rest.eins` | beide | Noch 1 Zeichen | 1 character left | Queda 1 carácter |
| `stoerung.fehler` | eine Person | Das hat nicht geklappt. Bitte gleich noch einmal senden. | That didn’t send. Please try again. | No se ha enviado. Inténtalo otra vez. |
| `stoerung.fehler` | mehrere | Das hat nicht geklappt. Bitte gleich noch einmal senden. | That didn’t send. Please try again. | No se ha enviado. Intentadlo otra vez. |
| `stoerung.zu-oft` | beide | Das waren viele Nachrichten. In einer Stunde geht es wieder. | That’s quite a few messages. Try again in an hour. | Demasiados mensajes seguidos. En una hora se puede enviar otra vez. |

- `knopf.weiterleiten`, vom 27.12.2026: „Pass it on“ heißt „Gib es weiter“ und klingt wärmer als „Forward“. **Urteil: prüfen.** „Reenviar“ hieße, dieselbe Nachricht noch einmal zu schicken, deshalb „Compartir“.
- `rest.eins` ist neu. Deutsch kommt mit einer Form aus, Englisch und Spanisch brauchen die Einzahl.
- `dank.ohne-antwort` und `stoerung.fehler` hängen im Spanischen an der Ansprache. Im Deutschen und Englischen sind beide Zeilen gleich.
- Englisch und Spanisch setzen die Auslassungspunkte ohne Leerzeichen an das Wort.

## 5 Stichworte

Die zehn Vorgaben aus `STANDARD_WORTE`, in dieser Reihenfolge.

| Nr. | Deutsch | English | Español |
|---|---|---|---|
| 1 | Ruhe | Calm | Calma |
| 2 | Plätzchen | Mince pies | Turrón |
| 3 | Lametta | Tinsel | Espumillón |
| 4 | Kerzen | Candles | Velas |
| 5 | Zeit | Time | Tiempo |
| 6 | Schnee | Snow | Nieve |
| 7 | Punsch | Mulled wine | Cava |
| 8 | Freunde | Friends | Amigos |
| 9 | Lichter | Fairy lights | Luces |
| 10 | Pause | Pause | Sobremesa |

## 6 Sprüche

Die sechs Sprüche, die ein Baustein als Vorgabe trägt, gibt es in jeder Sprache: `alle-jahre`, `zaehlt`, `nachhall`, `schuetteln`, `tannenbaum`, `lametta`.

| ID | Deutsch | English | Español |
|---|---|---|---|
| `schuetteln` | Bitte nicht schütteln. Doch, schütteln. | Please do not shake. Oh, go on then. | Por favor, no agitar. Bueno, venga, sí. |
| `lametta` | Mehr Lametta. Mehr Zeit füreinander. | More tinsel. More time for each other. | Más espumillón. Más tiempo juntos. |
| `alle-jahre` | Alle Jahre wieder. Dieses Jahr besonders. | Same time every year. Especially this year. | Como cada año. Este año, más. |
| `nachhall` | Ein Gruß mit Nachhall. | A hello with an echo. | Un saludo con eco. |
| `zaehlt` | Alles, was jetzt zählt. | All that matters right now. | Todo lo que importa ahora. |
| `tannenbaum` | O Tannenbaum, und alle da. | O Christmas tree, and everyone’s here. | El árbol puesto y todos en casa. |
| `rundum` | Rundum gute Wünsche. | Good wishes all round. | Buenos deseos por los cuatro costados. |
| `stillsteht` | Schön, wenn mal alles stillsteht. | Lovely when everything stands still for once. | Qué gusto cuando todo se para un rato. |
| `durchschuetteln` | Kurz durchschütteln, dann wird es ruhig. | A quick shake, then it all settles. | Una sacudida y luego, calma. |
| `laut-leise` | Laut gedacht, leise gewünscht. | Loud letters. Quiet wishes. | Pensado en voz alta, deseado en voz baja. |
| `nicht-stumm` | Still. Nicht stumm. | Quiet. Not silent. | En calma. No en silencio. |
| `januar` | Frohes Fest und ein Januar, der warten kann. | Happy Christmas, and a January that can wait. | Felices fiestas. Y que enero espere. |
| `kein-anhang` | Kein Anhang. Nur gute Wünsche. | No attachments. Just good wishes. | Sin adjuntos. Solo buenos deseos. |
| `plaetzchen` | Das neue Jahr kann kommen. Erst mal Plätzchen. | Bring on the new year. Mince pies first. | Que venga el año nuevo. Pero antes, turrón. |
| `kerzen` | Kerzen an. Benachrichtigungen aus. | Candles on. Notifications off. | Velas encendidas. Notificaciones apagadas. |
| `zeit` | Zeit ist das schönste Geschenk. | Time is the best present. | El tiempo es el mejor regalo. |
| `pause` | Einmal alles auf Pause. | Everything on pause, just this once. | Todo en pausa, por una vez. |
| `duerfen` | Weniger müssen. Mehr dürfen. | Less must. More may. | Menos «tengo que». Más «me apetece». |
| `zwischen-den-jahren` | Zwischen den Jahren ist auch ein Ort. | Somewhere between Christmas and New Year. | En algún lugar entre Navidad y Reyes. |
| `ruhig` | Es darf ruhig ruhig sein. | Quiet is quite all right. | Hoy toca calma. |
| `glanz` | Glanz ja. Stress nein. | Sparkle, yes. Stress, no. | Brillo, sí. Estrés, no. |
| `schrift` | Die Schrift bewegt sich. Sonst heute nichts. | Only the letters are moving today. | Hoy solo se mueven las letras. |
| `baum-welt` | Erst der Baum, dann die Welt. | First the tree, then the world. | Primero el árbol, luego el mundo. |
| `grossbuchstaben` | Von Herzen, in Großbuchstaben. | From the heart, in capitals. | De corazón, en mayúsculas. |
| `naechstes-jahr` | Bis nächstes Jahr. Wir freuen uns drauf. | See you next year. We can’t wait. | Hasta el año que viene. Ya tenemos ganas. |

## 7 Seite für unbekannte Links

Diese Seite kennt keinen Empfänger. Sie nimmt die Sprache des Browsers wie die allgemeine Karte.

| Schlüssel | Deutsch | English | Español |
|---|---|---|---|
| `fehlt.titel` | Nicht gefunden | Not found | Tarjeta no encontrada |
| `fehlt.text` | Unter diesem Link liegt keine Karte. Vielleicht fehlt ein Zeichen, der ganze Link hilft meistens weiter. | There’s no card at this link. A character may be missing – the full link usually does the trick. | En este enlace no hay ninguna tarjeta. Puede que falte algún carácter: con el enlace completo suele funcionar. |

## Was die Überarbeitung geändert hat

Am 25.12.2026 mit dem Skill `transkreation-en-es`. 48 Zeilen sind geändert, 14 davon tragen das Urteil „prüfen“. Alle anderen Texte blieben, wie sie waren. Die Spalte „Sinn auf Deutsch“ sagt, was jetzt dort steht.

| Schlüssel | Sprache | Vorher | Jetzt | Sinn auf Deutsch | Warum | Urteil |
|---|---|---|---|---|---|---|
| `anschreiben, eine Person` | EN | We wish you a merry Christmas, some quiet days over the holidays, and a good start to the new year. | Merry Christmas from all of us. Here’s to a few quiet days and a very happy New Year. | Frohe Weihnachten von uns allen. Auf ein paar ruhige Tage und ein sehr gutes neues Jahr. | „We wish you …“ klingt nach Geschäftsbrief, „good start“ ist eine deutsche Wendung. | sicher |
| `anschreiben, eine Person` | ES | Te deseamos una feliz Navidad, unos días tranquilos entre fiestas y un buen comienzo de año. | Feliz Navidad de parte de todos. Que tengas unos días tranquilos y un año nuevo estupendo. | Frohe Weihnachten von uns allen. Hab ein paar ruhige Tage und ein großartiges neues Jahr. | Wunsch im Subjuntivo statt „Te deseamos“. | sicher |
| `anschreiben, mehrere` | EN | We wish you all a merry Christmas, some quiet days over the holidays, and a good start to the new year. | Merry Christmas to all of you, from all of us. Here’s to a few quiet days and a very happy New Year. | Frohe Weihnachten euch allen, von uns allen. Auf ein paar ruhige Tage und ein sehr gutes neues Jahr. | Wie oben, für mehrere. | sicher |
| `anschreiben, mehrere` | ES | Os deseamos una feliz Navidad, unos días tranquilos entre fiestas y un buen comienzo de año. | Feliz Navidad de parte de todos. Que tengáis unos días tranquilos y un año nuevo estupendo. | Frohe Weihnachten von uns allen. Habt ein paar ruhige Tage und ein großartiges neues Jahr. | Wie oben, für mehrere. | sicher |
| `rueckfrage, eine Person` | EN | Would you like to write something back? | Fancy writing back? | Lust, zurückzuschreiben? | Britisch und locker. Vorsichtiger: „Would you like to write back?“ | prüfen |
| `rueckfrage, mehrere` | EN | Would you like to write something back? | Fancy writing back? | Lust, zurückzuschreiben? | Wie oben. | prüfen |
| `hinweis.schuetteln` | EN | Shake, or stir with your finger | Give it a shake, or stir with a finger | Schüttel es oder rühr mit einem Finger | Klingt gesprochen statt nach Anleitung. | sicher |
| `dank.ohne-antwort, eine Person` | EN | Thank you too! We’re so glad. | Thanks right back! That’s made our day. | Danke zurück! Das hat uns den Tag schön gemacht. | Britische Wendung. | sicher |
| `dank.ohne-antwort, eine Person` | ES | ¡Gracias a ti! Nos alegra mucho. | ¡Gracias a ti! Nos hace mucha ilusión. | Danke dir! Wir freuen uns riesig. | Wendung aus Spanien. | sicher |
| `dank.ohne-antwort, mehrere` | EN | Thank you too! We’re so glad. | Thanks right back! That’s made our day. | Danke zurück! Das hat uns den Tag schön gemacht. | Wie oben. | sicher |
| `dank.ohne-antwort, mehrere` | ES | ¡Gracias a vosotros! Nos alegra mucho. | ¡Gracias a vosotros! Nos hace mucha ilusión. | Danke euch! Wir freuen uns riesig. | Wie oben. | sicher |
| `stoerung.fehler, eine Person` | EN | That didn’t work. Please try sending it again. | That didn’t send. Please try again. | Das wurde nicht gesendet. Bitte noch einmal versuchen. | Sagt, was geschah. | sicher |
| `stoerung.fehler, eine Person` | ES | No ha funcionado. Inténtalo de nuevo, por favor. | No se ha enviado. Inténtalo otra vez. | Es wurde nicht gesendet. Versuch es noch einmal. | Sagt, was geschah. Ohne „por favor“. | sicher |
| `stoerung.fehler, mehrere` | EN | That didn’t work. Please try sending it again. | That didn’t send. Please try again. | Das wurde nicht gesendet. Bitte noch einmal versuchen. | Wie oben. | sicher |
| `stoerung.fehler, mehrere` | ES | No ha funcionado. Intentadlo de nuevo, por favor. | No se ha enviado. Intentadlo otra vez. | Es wurde nicht gesendet. Versucht es noch einmal. | Wie oben. | sicher |
| `stoerung.zu-oft` | EN | That was a lot of messages. You can send again in an hour. | That’s quite a few messages. Try again in an hour. | Das sind ziemlich viele Nachrichten. In einer Stunde geht es wieder. | Britisches Understatement. | sicher |
| `stoerung.zu-oft` | ES | Han sido muchos mensajes. Dentro de una hora se puede otra vez. | Demasiados mensajes seguidos. En una hora se puede enviar otra vez. | Zu viele Nachrichten hintereinander. In einer Stunde geht es wieder. | Klarer. | sicher |
| `wort 2` | EN | Cookies | Mince pies | Mince Pies | Kulturbezug statt „Biscuits“. | prüfen |
| `wort 7` | ES | Ponche | Cava | Cava | Kulturbezug: In Spanien stößt man zu Weihnachten mit Cava an. | prüfen |
| `wort 9` | EN | Lights | Fairy lights | Lichterkette | So heißen die Lichter zu Weihnachten. | sicher |
| `wort 10` | ES | Pausa | Sobremesa | das lange Sitzenbleiben nach dem Essen | Das spanische Wort für die Pause am Tisch. | prüfen |
| `schuetteln` | EN | Please don’t shake. Oh, go on, shake. | Please do not shake. Oh, go on then. | Bitte nicht schütteln. Ach, na gut. | „Oh, go on then“ ist das britische Nachgeben. Humor. | prüfen |
| `schuetteln` | ES | Por favor, no agitar. Bueno, sí. | Por favor, no agitar. Bueno, venga, sí. | Bitte nicht schütteln. Na gut, komm, doch. | „Venga“ ist das Nachgeben in Spanien. Humor. | prüfen |
| `nachhall` | EN | A greeting that echoes. | A hello with an echo. | Ein Hallo mit Echo. | „Greeting“ klingt nach Amtssprache. | sicher |
| `zaehlt` | EN | Everything that matters now. | All that matters right now. | Alles, was gerade zählt. | Natürlichere Wendung. | sicher |
| `tannenbaum` | ES | Oh, árbol de Navidad, y todos aquí. | El árbol puesto y todos en casa. | Der Baum steht und alle sind zu Hause. | Das Lied kennt in Spanien kaum jemand. Schlichte Zeile. | sicher |
| `rundum` | EN | Good wishes all around. | Good wishes all round. | Gute Wünsche ringsum. | Britisch „all round“. | sicher |
| `rundum` | ES | Buenos deseos a la redonda. | Buenos deseos por los cuatro costados. | Gute Wünsche von allen vier Seiten. | „A la redonda“ heißt nur „im Umkreis“. Redewendung. | prüfen |
| `stillsteht` | ES | Qué bien cuando todo se para un momento. | Qué gusto cuando todo se para un rato. | Wie schön, wenn alles eine Weile anhält. | Gesprochenes Spanisch. | sicher |
| `laut-leise` | EN | Thought out loud, wished quietly. | Loud letters. Quiet wishes. | Laute Buchstaben. Leise Wünsche. | Neu geschrieben: Die Karte ist laut gesetzt, der Wunsch leise. | prüfen |
| `januar` | EN | Happy holidays, and a January that can wait. | Happy Christmas, and a January that can wait. | Frohe Weihnachten und ein Januar, der warten kann. | „Happy holidays“ ist amerikanisch, „holidays“ heißt britisch Urlaub. | sicher |
| `januar` | ES | Felices fiestas y un enero que puede esperar. | Felices fiestas. Y que enero espere. | Frohe Festtage. Und der Januar soll warten. | Wunsch im Subjuntivo. | sicher |
| `kein-anhang` | EN | No attachment. Just good wishes. | No attachments. Just good wishes. | Keine Anhänge. Nur gute Wünsche. | Mehrzahl ist üblich. | sicher |
| `plaetzchen` | EN | Bring on the new year. Cookies first. | Bring on the new year. Mince pies first. | Das neue Jahr kann kommen. Erst die Mince Pies. | Kulturbezug: Mince Pies sind das britische Weihnachtsgebäck. | prüfen |
| `plaetzchen` | ES | Que venga el año nuevo. Primero, turrón. | Que venga el año nuevo. Pero antes, turrón. | Das neue Jahr kann kommen. Aber vorher Turrón. | „Pero antes“ ist flüssiger. | sicher |
| `zeit` | EN | Time is the best gift. | Time is the best present. | Zeit ist das beste Geschenk. | Britisch „present“. | sicher |
| `duerfen` | EN | Less have to. More get to. | Less must. More may. | Weniger Muss. Mehr Darf. | Eigenes Spiel mit zwei Modalverben. Alternative: „Less have to. More get to.“ | prüfen |
| `duerfen` | ES | Menos obligaciones. Más ganas. | Menos «tengo que». Más «me apetece». | Weniger „ich muss“. Mehr „ich habe Lust“. | Das spanische Paar für müssen und dürfen. Braucht « ». | prüfen |
| `zwischen-den-jahren` | EN | The days in between are a place too. | Somewhere between Christmas and New Year. | Irgendwo zwischen Weihnachten und Neujahr. | Die Wendung „zwischen den Jahren“ gibt es nicht, „somewhere“ hält den Ort. | prüfen |
| `zwischen-den-jahren` | ES | Entre un año y otro también hay un lugar. | En algún lugar entre Navidad y Reyes. | Irgendwo zwischen Weihnachten und Dreikönig. | Kulturbezug: In Spanien reichen die Festtage bis Reyes. | prüfen |
| `ruhig` | ES | – | Hoy toca calma. | Heute ist Ruhe dran. | Wortspiel aufgegeben, schlichte Zeile. Vorher fehlte der Spruch. | sicher |
| `schrift` | EN | The type is moving. Nothing else today. | Only the letters are moving today. | Heute bewegen sich nur die Buchstaben. | Ein Satz statt zwei, „letters“ versteht jeder. | sicher |
| `schrift` | ES | Las letras se mueven. Hoy, nada más. | Hoy solo se mueven las letras. | Heute bewegen sich nur die Buchstaben. | Ein Satz statt zwei. | sicher |
| `grossbuchstaben` | EN | From the heart, in capital letters. | From the heart, in capitals. | Von Herzen, in Großbuchstaben. | Kürzer. | sicher |
| `naechstes-jahr` | EN | See you next year. We’re looking forward to it. | See you next year. We can’t wait. | Bis nächstes Jahr. Wir können es kaum erwarten. | Wärmer als „looking forward to it“. | sicher |
| `fehlt.titel` | ES | No encontrada | Tarjeta no encontrada | Karte nicht gefunden | „No encontrada“ allein hängt in der Luft. | sicher |
| `fehlt.text` | EN | There is no card at this link. A character may be missing. The complete link usually works. | There’s no card at this link. A character may be missing – the full link usually does the trick. | Unter diesem Link liegt keine Karte. Vielleicht fehlt ein Zeichen, der ganze Link hilft meistens. | Britischer Gedankenstrich mit Leerzeichen. | sicher |
| `fehlt.text` | ES | En este enlace no hay ninguna tarjeta. Puede que falte un carácter. Con el enlace completo suele funcionar. | En este enlace no hay ninguna tarjeta. Puede que falte algún carácter: con el enlace completo suele funcionar. | Unter diesem Link liegt keine Karte. Vielleicht fehlt ein Zeichen: Mit dem ganzen Link klappt es meist. | Ein Satzgefüge statt drei kurzer Sätze. | sicher |

## Entscheidungen

Von Thorsten am 25.12.2026 entschieden.

| Nr. | Frage | Entschieden |
|---|---|---|
| X1 | Englisch amerikanisch oder britisch? | Britisch. Zuerst amerikanisch, am selben Tag geändert. |
| X2 | „Plätzchen“ | Spanisch „Turrón“, englisch „Mince pies“. |
| X3 | „Punsch“ | Englisch „Mulled wine“, spanisch „Cava“. |
| X4 | Spruch `ruhig` auf Spanisch | Gibt es jetzt als schlichte Zeile ohne Wortspiel: „Hoy toca calma.“ |
| X5 | Sprüche mit Wortspiel oder Kulturbezug | Neu geschrieben statt übersetzt, siehe oben. |

## Offen

- Gegenlesen durch Muttersprachler, zuerst die Zeilen mit dem Urteil „prüfen“. Danach die Freigabe.
- Die Zeichen « » müssen in der Schrift des Kleintexts vorhanden sein.
