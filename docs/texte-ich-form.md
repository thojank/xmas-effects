# Texte in der Ich-Form: Deutsch, Englisch, Spanisch

**Status: Entwurf von Claude vom 26.12.2026, mit dem Skill `transkreation-en-es` geschrieben. Thorsten hat ihn noch nicht gegengelesen, kein Muttersprachler hat ihn geprüft.** p0 übernimmt die Texte wortgetreu. Was Thorsten später ändert, ändert nur Text.

Gehört zu F3 in `docs/briefing-p0-anlaesse-grundlage.md`: Schreibt nur eine Person, stimmt „wir“ nicht mehr.

## So ist die Datei zu lesen

- Es gelten die Regeln aus `docs/texte-v2.md`: wortgetreu übernehmen, Platzhalter in geschweiften Klammern, Englisch britisch, Spanisch aus Spanien mit „tú“ und „vosotros“.
- **Absender „mehrere“** ist die Wir-Form. Sie steht schon in `docs/texte-v2.md` und ist hier nur als Bezug wiederholt.
- **Absender „eine Person“** ist die Ich-Form. Nur diese Zeilen sind neu.
- **Ansprache** ist wie bisher der Empfänger: eine Person oder mehrere.

## 1 Weihnachten: Anschreiben

| Schlüssel | Absender | Ansprache | Deutsch | English | Español |
|---|---|---|---|---|---|
| `anschreiben` | mehrere | eine Person | Wir wünschen dir frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr. | Merry Christmas from all of us. Here’s to a few quiet days and a very happy New Year. | Feliz Navidad de parte de todos. Que tengas unos días tranquilos y un año nuevo estupendo. |
| `anschreiben` | eine Person | eine Person | Ich wünsche dir frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr. | Wishing you a merry Christmas, a few quiet days and a very happy New Year. | Feliz Navidad de mi parte. Que tengas unos días tranquilos y un año nuevo estupendo. |
| `anschreiben` | eine Person | mehrere | Ich wünsche euch frohe Weihnachten, ruhige Tage zwischen den Jahren und einen guten Start ins neue Jahr. | Wishing you all a merry Christmas, a few quiet days and a very happy New Year. | Feliz Navidad de mi parte. Que tengáis unos días tranquilos y un año nuevo estupendo. |

- Englisch: „Wishing you …“ kommt ohne „I“ aus und klingt wie eine handgeschriebene Karte. „Merry Christmas from me“ wäre richtig, aber steif.
- Im Satz steht „merry Christmas“ klein, als Gruß allein groß.

## 2 Rückfrage

| Schlüssel | Absender | Ansprache | Deutsch | English | Español |
|---|---|---|---|---|---|
| `rueckfrage` | eine Person | eine Person | Magst du mir etwas zurückschreiben? | Fancy writing back? | ¿Te apetece escribirme algo? |
| `rueckfrage` | eine Person | mehrere | Mögt ihr mir etwas zurückschreiben? | Fancy writing back? | ¿Os apetece escribirme algo? |

Englisch ist in allen vier Fällen gleich.

## 3 Dank

| Schlüssel | Absender | Ansprache | Deutsch | English | Español |
|---|---|---|---|---|---|
| `dank.ohne-antwort` | eine Person | eine Person | Danke zurück! Ich freue mich. | Thanks right back! That’s made my day. | ¡Gracias a ti! Me hace mucha ilusión. |
| `dank.ohne-antwort` | eine Person | mehrere | Danke zurück! Ich freue mich. | Thanks right back! That’s made my day. | ¡Gracias a vosotros! Me hace mucha ilusión. |

## 4 Was gleich bleibt

Diese Texte nennen weder „wir“ noch „uns“ und gelten für jeden Absender:

- alle Knöpfe, „Seite {n} von {m}“, die Hinweise und Störungsmeldungen
- `dank.angekommen`
- alle Sprüche und Stichworte

## 5 Zum Gegenlesen

| Schlüssel | Sprache | Sinn auf Deutsch | Urteil |
|---|---|---|---|
| `anschreiben`, eine Person an eine Person | English | Ich wünsche dir frohe Weihnachten, ein paar ruhige Tage und ein sehr gutes neues Jahr. | sicher |
| `anschreiben`, eine Person an mehrere | English | Dasselbe, an euch alle. | sicher |
| `anschreiben`, eine Person | Español | Frohe Weihnachten von mir. Hab ein paar ruhige Tage und ein großartiges neues Jahr. | prüfen: „de mi parte“ ist üblich, ein Muttersprachler soll den Ton bestätigen |
| `dank.ohne-antwort`, eine Person | English | Danke gleich zurück! Das hat mir den Tag versüßt. | sicher |
| `dank.ohne-antwort`, eine Person | Español | Danke dir! Das freut mich sehr. | sicher |
