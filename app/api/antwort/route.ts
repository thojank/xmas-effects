import { leseAntwort, saeubereAntwort, schreibeAntwort } from '@/lib/antwort';
import { aendereEmpfaenger, empfaengerPerKuerzel } from '@/lib/baserow';
import { jetztInBerlin } from '@/lib/text';
import { ZUSTAENDE } from '@/lib/typen';

/** Gründe, die die Karte unterscheidet. Alles andere zeigt sie als „hat nicht geklappt“. */
type Grund = 'ungueltig' | 'unbekannt' | 'zu-oft' | 'fehler';

const sage = (status: number, grund?: Grund) => Response.json(grund ? { ok: false, grund } : { ok: true }, { status });

/** Mehr als das kann eine ehrliche Karte nicht schicken: 280 Zeichen und ein Kürzel, als JSON verpackt. */
const GROESSTE_ANFRAGE = 6000;

// Nachricht aus dem Textfeld am Schluss der Karte. Schreiben darf, wer ein gültiges Kürzel hat, also die
// Karte selbst. Je Karte gibt es eine Antwort, eine neue ersetzt die alte. Die Übersicht gibt sie als
// reinen Text aus.
export async function POST(anfrage: Request) {
  let code: unknown;
  let text: string | null;
  try {
    const roh = await anfrage.text();
    if (roh.length > GROESSTE_ANFRAGE) return sage(400, 'ungueltig');
    const daten = JSON.parse(roh) as { code?: unknown; text?: unknown } | null;
    code = daten?.code;
    text = saeubereAntwort(daten?.text);
  } catch {
    return sage(400, 'ungueltig');
  }
  if (typeof code !== 'string' || !text) return sage(400, 'ungueltig');

  try {
    const e = await empfaengerPerKuerzel(code);
    // Ohne das Feld in Baserow gibt es keinen Rückkanal. Die Karte zeigt das Textfeld dann gar nicht erst.
    if (!e || e.antwort === null) return sage(404, 'unbekannt');
    // Zwei Anfragen im selben Augenblick können beide durchkommen. Baserow kennt kein „nur wenn unverändert“.
    const inhalt = schreibeAntwort(leseAntwort(e.antwort), text, jetztInBerlin(), Date.now());
    if (inhalt === null) return sage(429, 'zu-oft');
    await aendereEmpfaenger(e.id, { antwort: inhalt, status: ZUSTAENDE.geantwortet });
    return sage(200);
  } catch (fehler) {
    console.error('Antwort nicht gespeichert', fehler);
    return sage(503, 'fehler');
  }
}
