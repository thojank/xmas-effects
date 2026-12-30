# Texte für den Urlaubsgruß: Deutsch, Englisch, Spanisch

**Status: Entwurf von Claude vom 26.12.2026, mit dem Skill `transkreation-en-es` geschrieben. Thorsten hat ihn noch nicht gegengelesen, kein Muttersprachler hat ihn geprüft.** Auch die deutschen Texte sind neu. p0 übernimmt wortgetreu. Was Thorsten später ändert, ändert nur Text.

Gehört zu `docs/briefing-p0-urlaub.md`.

## So ist die Datei zu lesen

- Es gelten die Regeln aus `docs/texte-v2.md`: wortgetreu übernehmen, Platzhalter in geschweiften Klammern, Englisch britisch, Spanisch aus Spanien mit „tú“ und „vosotros“.
- `{ort}` ist, was groß im Auftakt steht: der Ort oder die Region, je nach `ebene`.
- `{absender}` ist die Spalte „Groß“ aus F2 der Grundlage, in der Sprache der Karte.
- **Kein Text setzt ein Verhältniswort vor den Ort.** „Grüße aus Harz“ wäre falsch, es hieße „aus dem Harz“, „von Sylt“, „from the Harz“, „desde el Harz“. Der Ort steht deshalb immer für sich.
- Rückfrage, Dank, Knöpfe und Störungsmeldungen sind dieselben wie bei Weihnachten, siehe `docs/texte-v2.md` und `docs/texte-ich-form.md`.

## 1 Titel und Linkvorschau

| Schlüssel | Absender | Deutsch | English | Español |
|---|---|---|---|---|
| `titel.seite` | alle | {ort} | {ort} | {ort} |
| `link.bildtext` | alle | {ort} · {absender} | {ort} · {absender} | {ort} · {absender} |
| `link.beschreibung` | `alle` | Eine Postkarte von den Jankowskis | A postcard from the Jankowskis | Una postal de los Jankowski |
| `link.beschreibung` | jeder andere | Eine Postkarte von {absender} | A postcard from {absender} | Una postal de {absender} |

Beispiel: Titel „Nerja“, im Bild „Nerja · Die Jankowskis“, darunter „Eine Postkarte von den Jankowskis“.

## 2 Anschreiben

| Schlüssel | Absender | Ansprache | Deutsch | English | Español |
|---|---|---|---|---|---|
| `anschreiben` | mehrere | eine Person | Wir sind unterwegs und haben an dich gedacht. Hier kommt ein Stück Urlaub für dich. | We’re away and thinking of you. Here’s a little bit of holiday, just for you. | Estamos de viaje y nos hemos acordado de ti. Aquí va un trocito de vacaciones para ti. |
| `anschreiben` | mehrere | mehrere | Wir sind unterwegs und haben an euch gedacht. Hier kommt ein Stück Urlaub für euch. | We’re away and thinking of you all. Here’s a little bit of holiday to share. | Estamos de viaje y nos hemos acordado de vosotros. Aquí va un trocito de vacaciones para vosotros. |
| `anschreiben` | eine Person | eine Person | Ich bin unterwegs und habe an dich gedacht. Hier kommt ein Stück Urlaub für dich. | I’m away and thinking of you. Here’s a little bit of holiday, just for you. | Estoy de viaje y me he acordado de ti. Aquí va un trocito de vacaciones para ti. |
| `anschreiben` | eine Person | mehrere | Ich bin unterwegs und habe an euch gedacht. Hier kommt ein Stück Urlaub für euch. | I’m away and thinking of you all. Here’s a little bit of holiday to share. | Estoy de viaje y me he acordado de vosotros. Aquí va un trocito de vacaciones para vosotros. |

## 3 Stichworte

Die zehn Vorgaben für den Urlaub. Sie gelten, solange die Karte keine eigenen und keine Stichworte des Orts hat.

| Nr. | Deutsch | English | Español |
|---|---|---|---|
| 1 | Pause | Time off | Descanso |
| 2 | Weite | Open sky | Horizonte |
| 3 | Fernweh | Wanderlust | Ganas de viajar |
| 4 | Sonne | Sunshine | Sol |
| 5 | Luft | Fresh air | Aire |
| 6 | Zeit | Time | Tiempo |
| 7 | Ausblick | The view | Vistas |
| 8 | Eis | Ice cream | Helado |
| 9 | Umwege | Detours | Rodeos |
| 10 | Postkarte | Postcards | Postales |

## 4 Sprüche

Vierzehn Sprüche für den Urlaub, mit eigenen IDs. Die letzten zwei kamen am 29.12.2026 mit den Plakaten „Horizont“ und „Brandung“ dazu, auch sie hat kein Muttersprachler geprüft. Kein Spruch spricht den Empfänger an, und keiner sagt „wir“ oder „ich“. So passt jeder zu jedem Absender und jeder Ansprache.

| ID | Deutsch | English | Español |
|---|---|---|---|
| `u-rundherum` | Einmal rundherum. Dann weiter. | Once round, then onwards. | Una vuelta entera. Y a seguir. |
| `u-zaehlt` | Alles, was hier zählt. | All that matters here. | Todo lo que importa aquí. |
| `u-von-weit` | Ein Gruß, der von weit her kommt. | A hello from a long way off. | Un saludo que viene de lejos. |
| `u-schneekugel` | Einmal schütteln, bitte. Wie eine Schneekugel, nur ohne Schnee. | Give it a shake. Like a snow globe, minus the snow. | Agítala. Como una bola de nieve, pero sin nieve. |
| `u-angekommen` | Erst durcheinander. Dann angekommen. | A bit scattered at first. Then: arrived. | Primero, todo revuelto. Luego, en su sitio. |
| `u-hoch-hinaus` | Hoch hinaus. | Onwards and upwards. | Cada vez más alto. |
| `u-postkarte` | Eine Postkarte, die sich bewegt. | A postcard that moves. | Una postal que se mueve. |
| `u-himmel` | Viel Himmel. Wenig Plan. | Lots of sky. Not much of a plan. | Mucho cielo. Poco plan. |
| `u-langsam` | Hier geht alles etwas langsamer. Gut so. | Everything’s a little slower here. Good. | Aquí todo va más despacio. Mejor así. |
| `u-fernweh` | Fernweh, frisch gestillt. | Itchy feet, scratched. | Las ganas de viajar, por fin saciadas. |
| `u-bald` | Bald wieder da. Noch nicht. | Back soon. Not yet, though. | De vuelta pronto. Todavía no. |
| `u-wetter` | Wetter: egal. Laune: bestens. | Weather: who cares. Mood: excellent. | El tiempo, da igual. El ánimo, inmejorable. |
| `u-horizont` | Hier ist es schön. Morgen auch. | Lovely here. Tomorrow too. | Aquí se está bien. Mañana también. |
| `u-rauschen` | Rauschen an. Rest aus. | Waves on. Everything else off. | Olas, sí. Todo lo demás, apagado. |

### Vorgabe je Baustein

| Baustein | Spruch |
|---|---|
| `kranz` | `u-rundherum` |
| `worte` | `u-zaehlt` |
| `echo` | `u-von-weit` |
| `kugel` | `u-schneekugel` |
| `finden` | `u-angekommen` |
| `baum` | `u-hoch-hinaus` |
| `fenster` | `u-postkarte` |
| `horizont` | `u-horizont` |
| `brandung` | `u-rauschen` |

`horizont` und `brandung` gibt es nur beim Urlaub. Beide zeigen den Ort oder die Region, wie der Auftakt. Neue Karten beginnen mit `horizont`.

## 5 Zahlen

Die Zeilen der Seite „Zahlen“. Alles rechnet der Code.

| Schlüssel | Deutsch | English | Español |
|---|---|---|---|
| `zahl.hoehe` | {n} m über dem Meer | {n} m above sea level | {n} m sobre el nivel del mar |
| `zahl.entfernung` | {n} km von zu Hause | {n} km from home | a {n} km de casa |
| `zahl.entfernung.empfaenger`, an eine Person | {n} km von dir | {n} km from you | a {n} km de ti |
| `zahl.entfernung.empfaenger`, an mehrere | {n} km von euch | {n} km from you | a {n} km de vosotros |
| `zahl.koordinaten` | 51,80° N · 10,33° O | 51.80° N · 10.33° E | 51,80° N · 10,33° E |

- `zahl.entfernung.empfaenger` gilt, wenn die Karte einen Wohnort des Empfängers hat. Sonst gilt `zahl.entfernung` mit dem Heimatort der Absender. Ergänzt am 26.12.2026.
- Steht die Höhe groß, dann als „{n} m“ ohne den Zusatz. Der Zusatz gehört in die Zeile darunter.
- Dezimalzeichen: Deutsch und Spanisch Komma, Englisch Punkt.
- Tausender: Deutsch und Spanisch Punkt, Englisch Komma. Vierstellige Zahlen stehen im Spanischen ohne Trennung: „1250 km“.
- Datum: Deutsch „11.1.2026“, Englisch „11 January 2026“, Spanisch „11 de enero de 2026“. Monatsnamen im Spanischen klein.

### Himmelsrichtungen

| Richtung | Deutsch | English | Español |
|---|---|---|---|
| Norden | N | N | N |
| Süden | S | S | S |
| Osten | O | E | E |
| Westen | W | W | O |

Achtung: „O“ heißt im Deutschen Osten und im Spanischen Westen.

## 6 Zum Gegenlesen

| Schlüssel | Sprache | Sinn auf Deutsch | Urteil |
|---|---|---|---|
| `link.beschreibung` | alle | Der Gruß ist eine Postkarte, die Vorlage waren die alten „Greetings from“-Karten. | prüfen: Thorsten entscheidet, ob „Postkarte“ das richtige Wort ist |
| `anschreiben` | English | Wir sind weg und denken an dich. Hier ist ein kleines Stück Urlaub, nur für dich. | sicher. „holiday“ ist britisch für Urlaub |
| `anschreiben`, an mehrere | English | … ein kleines Stück Urlaub zum Teilen. | prüfen: „to share“ weicht vom Deutschen ab, klingt aber natürlicher als „for you all“ zweimal |
| `anschreiben` | Español | Wir sind auf Reisen und haben an dich gedacht. Hier kommt ein Stückchen Urlaub für dich. | sicher |
| Stichwort 3 | English | Reiselust. „Wanderlust“ ist im Englischen ein übliches Lehnwort. | sicher |
| Stichwort 3 | Español | Lust zu reisen. Für „Fernweh“ gibt es kein spanisches Wort. | prüfen |
| `u-rundherum` | English | Einmal im Kreis, dann weiter. | prüfen: Wortspiel mit dem Kreis |
| `u-angekommen` | English | Erst ein wenig verstreut. Dann: angekommen. | sicher |
| `u-angekommen` | Español | Erst alles durcheinander. Dann an seinem Platz. | sicher |
| `u-hoch-hinaus` | English | Weiter und höher, eine feste Wendung. | prüfen: Redewendung |
| `u-fernweh` | English | Wörtlich „juckende Füße, gekratzt“. „Itchy feet“ ist die britische Wendung für Reiselust. | prüfen: Wortspiel, kann auch albern wirken |
| `u-fernweh` | Español | Die Reiselust, endlich gestillt. | prüfen |
| `u-bald` | Español | Bald zurück. Noch nicht. Bewusst ohne „wir“ oder „ich“. | sicher |
| `u-wetter` | English | Wetter: egal. Laune: hervorragend. | sicher |
| `zahl.entfernung` | Español | {n} km von zu Hause entfernt. | sicher |
| `zahl.entfernung.empfaenger` | English | {n} km von dir. Für eine Person und für mehrere gleich. | sicher |
| `zahl.entfernung.empfaenger` | Español | {n} km von dir entfernt, bei mehreren „von euch“. | sicher |
