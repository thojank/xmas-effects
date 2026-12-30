// Vertrag aller Effekte. Wer einen Effekt schreibt, ersetzt genau eine Datei neben dieser und braucht dafür nur
// diese Datei und `components/umriss.ts`. `components/szenen.ts` ruft die Effekte auf, nie umgekehrt.
//
// Ablauf
// - `baue(v)` zerlegt, vermisst und ordnet an: `teileName`, `versalien`, `setzeText`, Zufall. Es läuft beim
//   Betreten der Station und bei neuer Größe, neuem Namen, neuen Stichworten und neuer Schrift, nie je Bild.
// - Der Zustand lebt im Rückgabewert von `baue`, nie auf Modulebene. Mehrere Kacheln laufen nebeneinander.
// - `zeichne(ctx, a)` hängt nur von `a.t` ab und ändert keinen Zustand. `rechne(a)` gibt es nur bei Physik.
//   `szenen.ts` ruft es bei `a.dt > 0` genau einmal vor `zeichne` auf.
//
// Zeit
// - `a.t` sind Sekunden seit Betreten der Station mal Tempo der Karte. Der Effekt rechnet das Tempo nie selbst ein.
// - `a.dt` ist der Zuwachs von `t` seit dem letzten Bild, höchstens 0,05, bei festen Bildern 0.
// - Das Bild bei `t` gleicht dem bei `t + periode`. `phase(t)` liefert dafür den Winkel. Physik hat `periode: null`,
//   ihre Runden dauern trotzdem `PERIODE`.
//
// Ruhepunkt
// - Zwischen `ruhe.von` und `ruhe.bis` steht der Name ganz, aufrecht, unbewegt, mit Deckkraft 1 und unverdeckt.
//   Beide Werte zählen ab Beginn jeder Runde. Das Fenster dauert mindestens 2,1.
// - `standbild` liegt im Fenster, meist in seiner Mitte. Bei reduzierter Bewegung (`a.ruhig`) setzt `szenen.ts` `a.t`
//   auf diesen Wert, der Effekt braucht dafür keinen eigenen Zweig. Physik wird vorher mit `spuleVor` dorthin gerechnet.
//
// Zeichnen
// - Alles ergibt sich aus `v.feld` in logischen Pixeln, Pixeldichte und Verkleinerung sind schon eingerechnet.
//   Das Bild reicht von x = 0 bis `feld.w + 2 * feld.x` und beginnt bei y = 0. Anschnitt gibt es nur an echten
//   Bildschirmkanten: oben, links und rechts.
// - Unter `feld.y + feld.h` beginnt der Fuß. Dort ist nichts angeschnitten: Was unten zu sehen ist, ist vollständig.
//   Jeder Effekt hält die Kante selbst ein, durch seine Anordnung oder indem er Zeichen vorher ausblendet.
//   `szenen.ts` schneidet dort nur noch zur Sicherheit ab. `/versand/muster/fusskante` zählt, was darunter fiele.
// - Farben kommen nur aus `a.farben`, jeder Effekt setzt `ctx.fillStyle` selbst. `akzent` ist nie leer: Ohne Akzent
//   steht dort die Schriftfarbe. Nur Kreis, Kugel, Textbaum und Echo benutzen ihn, und nur für den Namen.
//   Wer ihn sonst noch benutzt, steht unter „Ausnahmen“.
// - Abstufungen entstehen nur über `ctx.globalAlpha`, das danach wieder 1 ist.
// - Einpassen: `kantenVon` misst einen Satz in Einheiten des Gevierts (1000 je Schriftgröße). Auf die Breite w passt
//   er mit der Schriftgröße `1000 * w / (rechts - links)`. Gemessen wird in `baue`.
// - Versalien nur über `versalien()`, mit `v.sprache`. Unter 24 px mindestens die Stärke `umriss.normal.staerke`. Keine Konturen.
// - Stärke 0 ist das leichte Ende der Achse, bei Schibsted Grotesk, Cinzel und Pixelify Sans also schon die normale
//   Stärke 400. Reicht eine Achse tiefer, als ein Strich trägt (Hepta Slab ab 1), hebt der Zeichenkern alles unter
//   `Schrift.feinste` selbst an. Ein Effekt staffelt deshalb über 0 bis 1. Eine feste Stärke rechnet er mit
//   `lageAufAchse` um, nie von Hand.
//
// Ausweichen
// - Nur der Schluss: Nach „Danke“ braucht der Rückkanal Platz über dem Fuß. `weiche(hoehe, anteil)` lässt das Plakat
//   dann schon `hoehe` px unter `feld.y` enden statt bei `feld.h`. Es bleibt dabei ganz sichtbar.
// - Die Karte ruft `weiche` vor `zeichne` auf, solange sich etwas ändert. `anteil` läuft von 0 bis 1 und ist schon
//   geglättet. Eine neue `hoehe` beginnt bei dem Stand, der gerade zu sehen ist, auch mitten im Übergang.
// - Ohne Aufruf gilt das ganze Feld. Wer `weiche` nicht kennt, wird von `szenen.ts` als Ganzes verkleinert.

//
// Spätes Bild
// - Nur das Fenster (`fenster.ts`): Sein Foto kommt über das Netz und kann nach dem Bauen eintreffen. Bis dahin stehen die
//   Buchstaben voll. `zeige(foto, sofort)` blendet es über sie ein, das Plakat bleibt dasselbe und die Zeit läuft weiter.
// - Der Stand der Einblendung ist wie bei `weiche` eine Ausnahme von „`zeichne` ändert keinen Zustand“. Er wächst mit
//   `a.dt`, ein festes Bild (`dt: 0`) bleibt also, wie es ist, und braucht `sofort`. Bei `a.ruhig` steht das Foto sofort.
//   Ist es ganz da, hängt wieder jedes Bild nur von `a.t` ab.
//
// Gemeinsamer Bestand
// - Ein Effekt importiert nie einen anderen. Was mehrere brauchen, liegt in neutralen Dateien neben ihnen: `bahnen.ts`
//   teilt Namen auf, `foto.ts` macht aus einem Bild Helligkeit.
//
// Ausnahmen
// - Plakate, die nur ein Anlass kennt, dürfen von diesen Regeln abweichen, aber nur, wo es hier steht. Das gilt auch für
//   `akzent`: Wer hier keinen nennt, steht ganz in der Schriftfarbe.
// - Umspringer (`umspringer.ts`):
//   - Statt des Namens steht das begrüßte Jahr da. „Steht ganz“ gilt für die Zahl.
//   - Die Periode ist 10,6.
//   - In der Bewegung schneidet die Fußkante die Ziffern an, im Ruhefenster nie.
//   - Wo sich zwei Ziffern decken, steht eine Farbe, die aus `a.farben` gemischt ist.
//   - `akzent` trägt die neue Ziffer.
// - Sternchen (`sterne.ts`):
//   - Statt des Namens steht der Gruß da. „Steht ganz“ gilt für ihn, die Sternchen drehen sich im Ruhefenster weiter.
//   - `akzent` tragen einzelne Sternchen.
// - Zwischen den Jahren (`zwischen.ts`):
//   - Statt des Namens stehen das alte und das neue Jahr da, je zweistellig. „Steht ganz“ gilt für beide Zahlen. Dass sie
//     sich im Ruhefenster überlappen, gehört zum Bild.
//   - In der Bewegung schneidet die Fußkante die Ziffern an, im Ruhefenster nie.
//   - Wo sich beide Zahlen decken, steht eine Farbe, die aus `a.farben` gemischt ist.
//   - `akzent` trägt das neue Jahr.
// - Zwölf Monate (`monate.ts`):
//   - Statt des Namens stehen die Monate da. „Steht ganz“ gilt für alle, im Ruhefenster ist der Januar groß.
//   - Die Periode ist 12.
//   - Die kleinen Monate dürfen unter 24 px feiner als normal sein. `Schrift.feinste` gilt weiter, und dünner als 1 px
//     wird ihr Stamm nur, wenn er es in der normalen Stärke auch ist.
// - Goldregen (`goldregen.ts`):
//   - Der Name steht nicht aufrecht, sondern vollständig in den Leuchtspuren. Im Ruhefenster fällt nichts, die Zeichen
//     dürfen funkeln und deshalb unter Deckkraft 1 bleiben.
//   - Zeichen unter 24 px dürfen feiner als normal sein. `Schrift.feinste` gilt weiter, unter 11 px steht keines.
// - Funkenflug (`funken.ts`):
//   - Der Name steht nicht in Buchstaben da, sondern in einem Raster aus Sternchen.
//   - Die Sternchen und zwei Blätter mit dem stehenden Raster sind vorgerendert und entstehen neu, sobald `a.farben`
//     sich ändert. Das ist sein einziger Zustand, das Bild hängt weiter allein von `a.t` und `a.farben` ab.
// - Feuerwerk (`feuerwerk.ts`):
//   - Der Name steht nicht aufrecht, sondern vollständig in den Strahlen. Die große Rakete dreht sich im Ruhefenster kaum
//     merklich weiter, und nur für sie gilt dort „mit Deckkraft 1 und unverdeckt“.
//   - Die Periode ist 8.
// - Countdown (`countdown.ts`):
//   - Vor dem Namen zählen Ziffern von 5 bis 1. Sie stehen im Effekt selbst und kommen aus fünf fremden Schriften.
//   - Im Ruhefenster steht der Gruß mit dem Namen.
//   - Die Periode ist 9,5.
//   - `akzent` trägt der Gruß.
// - Kerzen (`kerzen.ts`):
//   - Im Ruhefenster steht der Name mit dem Gruß darunter. Die Buchstaben stehen still, die Flammen flackern weiter.
//   - Die Flammen sind Kommas aus einer fremden Schrift, ihr Umriss gehört zum Effekt.
//   - `akzent` tragen die Flammen. Ohne Akzent brennt jede als voller Kern in einem Mantel mit Deckkraft 0,45, sonst sähen
//     sie wie Anführungszeichen aus.
// - Jahresringe (`ringe.ts`):
//   - Statt des Namens steht das Alter da. „Steht ganz“ gilt für die Zahl, die Ringe wandern auch im Ruhefenster.
//   - Die Ringe sind Stellen gleichen Abstands zur Zahl. Dazwischen bleibt das Blatt durchsichtig, es deckt nichts zu.
//   - Ein vorgerendertes Blatt entsteht neu, wenn die Ringe wandern oder `a.farben` sich ändert. Das ist sein einziger
//     Zustand, das Bild hängt weiter allein von `a.t` und `a.farben` ab.
//   - Ringe dürfen zu jeder Zeit an der Fußkante enden, die Zahl nie.
//   - Die Periode ist 8.
//   - `akzent` trägt die Zahl.
// - Lebensspirale (`spirale.ts`):
//   - Statt des Namens stehen alle Jahre von der Geburt bis zum gefeierten Jahr da. „Steht ganz“ gilt für sie. Sie liegen
//     auf der Bahn, also nicht aufrecht, und drehen sich im Ruhefenster langsam weiter.
//   - Gewöhnliche Jahre dürfen unter Deckkraft 1 bleiben, damit die hervorgehobenen auch ohne Akzent auffallen.
//   - Ziffern unter 24 px dürfen feiner als normal sein. `Schrift.feinste` gilt weiter.
//   - Die Periode ist 14.
//   - `akzent` trägt das letzte Jahr.
// - Linienstich (`linien.ts`):
//   - Statt des Namens steht das Alter da, nicht in Zeichen, sondern als dickere Stellen waagerechter Linien. „Steht ganz“
//     gilt für die Zahl, die Linien atmen auch im Ruhefenster.
//   - Linien dürfen zu jeder Zeit an der Fußkante enden, die Zahl nie.
//   - Die Periode ist 8.
// - Zählwerk (`zaehlwerk.ts`):
//   - Statt des Namens steht das Alter da, in der Schrift der Karte. „Steht ganz“ gilt für die Zahl.
//   - Davor zählen Ziffern aus fremden Schriften hoch. Sie sind zu groß, um bei jeder Karte mitzuladen, und kommen über
//     `ziffernplatz.ts` als `v.fremdziffern`. Der Effekt importiert sie nie selbst.
// - Horizont (`horizont.ts`):
//   - Statt des Namens steht der Text des Auftakts da, also der Ort oder die Region. „Steht ganz“ gilt für den Ort über
//     dem Wasser. Spiegelung und Wasser bewegen sich im Ruhefenster weiter.
//   - Beim Auf- und Untergehen schneidet die Wasserlinie die Buchstaben an, im Ruhefenster nie.
//   - Die Spiegelung ist der Ort, senkrecht gespiegelt und in waagerechten Streifen seitlich verschoben, nie gestaucht.
//     Lücken entstehen, indem Zeilen fehlen. Sie steht in der Grundfarbe auf dem Wasser und deckt es deshalb zu.
//     Hebt sich der Akzent kaum vom Grund ab, nimmt sie die Schriftfarbe.
//   - Das Wasser ist eine Fläche. Es endet zu jeder Zeit genau an der Fußkante und darf die Spiegelung dort anschneiden.
//   - Nur die Spiegelung ist vorgerendert und entsteht neu, sobald ihre Farbe sich ändert. Das ist sein einziger
//     Zustand, das Bild hängt weiter allein von `a.t` und `a.farben` ab.
//   - Die Periode ist 10.
//   - `akzent` trägt das Wasser.
// - Brandung (`brandung.ts`):
//   - Statt des Namens steht der Text des Auftakts da, also der Ort oder die Region, in jeder Zeile fortlaufend wiederholt.
//   - Im Ruhefenster steht nichts ganz still. Die größte Zeile steht fast: Sie bewegt sich dort um höchstens 3 Prozent der
//     Länge einer Wiederholung. Die anderen Zeilen laufen weiter, und die Welle geht weiter durch die Stärke.
//   - „Steht ganz“ gilt nur für das Standbild: Dort ist der Ort in mindestens einer Zeile ganz zu lesen.
//   - Zeichen unter 24 px dürfen feiner als normal sein. `Schrift.feinste` gilt weiter.
//   - Die Periode ist 10.
//   - `akzent` trägt jede zweite Zeile, darunter die größte.

import type { Grusswort } from '@/lib/anlass';
import type { Farben } from '@/lib/farben';
import type { Sprache } from '@/lib/sprache';
import { setzeText, type Feld, type Form, type Umriss, type Umrisszeichen } from '../umriss';

export type Ctx = CanvasRenderingContext2D;

/** Finger oder Maus in logischen Pixeln der Zeichenfläche. `vx` und `vy` sind der Weg seit der letzten Bewegung. */
export type Zeiger = { x: number; y: number; vx: number; vy: number; aktiv: boolean };

/** Ziffern aus fremden Schriften, in der Reihenfolge, in der sie an der Reihe sind. `ziffern` geht von 0 bis 9. */
export type Fremdziffern = readonly { id: string; ziffern: readonly Umrisszeichen[] }[];

/**
 * Was `baue` bekommt. `name` hat mindestens ein sichtbares Zeichen, und jeder Teil aus `teileName(name)` ist mit
 * `umriss` zeichenbar. Nur bei Plakaten ohne Namen (siehe „Ausnahmen“) kann er leer sein. In Auftakt, Fenster, Horizont
 * und Brandung steht dort der Text des Auftakts, beim Urlaub also der Ort oder die Region. `worte` sind die Stichworte der Karte und dürfen fehlen, dann stehen in `ersatzworte` die des
 * Anlasses. Auch `grusswort` kommt vom Anlass oder vom Stoff der Karte, in ein oder zwei Zeilen. Kein Effekt trägt einen eigenen Text, der zum Empfänger geht.
 * `sprache` ist die Sprache der Karte, `versalien()` braucht sie für das ẞ.
 */
export type Vorgabe = {
  feld: Feld;
  umriss: Umriss;
  name: string;
  worte: readonly string[];
  absender: string;
  sprache: Sprache;
  grusswort: Grusswort;
  ersatzworte: readonly string[];
  /** Texte für den Baustein „Zahlen“, der große zuerst. Alle anderen Effekte lassen sie liegen. */
  zahlen: readonly string[];
  /** Zeilen der freien Seite, um die es geht. Nur „Freitext“ liest sie, dort steht mindestens eine. */
  zeilen: readonly string[];
  /** Das begrüßte Jahr. Steht immer da, wenn ein Plakat es zeigt, und fehlt sonst ganz. */
  jahr?: number;
  /** Die zwölf Monate ab Januar, geschrieben wie im Satz, auf Spanisch also klein. Steht nur da, wenn „Zwölf Monate“ gezeigt wird. */
  monate?: readonly string[];
  /** Das Alter, mindestens 1, und das gefeierte Jahr. Steht bei den vier Plakaten zum Alter immer da. Fehlt es, darf es niemand erfahren. */
  alter?: { alter: number; jahr: number };
  /** Beim Zählwerk immer da, denn ohne sie baut `szenen.ts` das Ersatzplakat. Alle anderen Effekte lassen sie liegen. */
  fremdziffern?: Fremdziffern | null;
};

/** Was sich je Bild ändert. `stoss` kommt vom Schütteln. Nur lesen: `szenen.ts` setzt ihn nach `rechne` zurück. */
export type Augenblick = {
  t: number;
  dt: number;
  ruhig: boolean;
  /** Stärke und Häufigkeit der Windstöße, 0 heißt keine. */
  unruhe: number;
  farben: Farben;
  zeiger: Zeiger;
  stoss: { x: number; y: number };
};

export type Zeichner = {
  rechne?: (a: Augenblick) => void;
  zeichne: (ctx: Ctx, a: Augenblick) => void;
  /** Siehe „Ausweichen“. Der Übergang ist der einzige Zustand, den ein Plakat ohne Physik hat. */
  weiche?: (hoehe: number, anteil: number) => void;
};

export type Effekt = {
  /** Länge der Schleife in Einheiten von `t`, `null` nur bei Physik. */
  periode: number | null;
  standbild: number;
  /** `null` nur bei Auftakt und Schluss. */
  ruhe: { von: number; bis: number } | null;
  baue: (v: Vorgabe) => Zeichner;
};

/** Länge einer Runde. Bei Tempo 1 sind das Sekunden. */
export const PERIODE = 9;

/** Die letzten zwei Ziffern eines Jahres. 2100 wird „00“. */
export const zweistellig = (jahr: number): string => String(jahr % 100).padStart(2, '0');

/** Winkel 0 bis 2π innerhalb der Schleife. Erst der Rest, dann die Division: So ist t = 9 genau t = 0. */
export function phase(t: number, periode: number = PERIODE): number {
  return (2 * Math.PI * (t % periode)) / periode;
}

/** Weicher Übergang von 0 nach 1, außerhalb begrenzt. */
export function weich(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}

/** Zufall mit fester Saat, damit eine Anordnung bei jedem Laden gleich aussieht. Nur in `baue` anlegen. */
export function zufall(saat: number): () => number {
  let a = saat >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Trennt an Leerzeichen und nach einem Bindestrich: „Anna-Lena Müller“ wird „Anna-“, „Lena“, „Müller“.
 * Ein Zeichen ohne Buchstaben wie „&“ bleibt beim nächsten Teil, allein würde es sonst zur größten Zeile.
 */
export function teileName(name: string): string[] {
  const teile: string[] = [];
  let zeichen = '';
  for (const wort of name.trim().split(/\s+/)) {
    for (const teil of wort.match(/-*[^-]+-*|-+/g) ?? []) {
      if (/[\p{L}\p{N}]/u.test(teil)) {
        teile.push(zeichen + teil);
        zeichen = '';
      } else {
        zeichen += `${teil} `;
      }
    }
  }
  const rest = zeichen.trim();
  if (rest) teile.push([teile.pop(), rest].filter(Boolean).join(' '));
  return teile;
}

/** Gegenstück zu `teileName`: fügt Teile zusammen, nach einem Bindestrich ohne Leerzeichen. */
export function verbindeTeile(teile: readonly string[]): string {
  return teile.reduce((text, teil) => (text && !text.endsWith('-') ? `${text} ${teil}` : text + teil), '');
}

/** Lässt Wörter und Namensteile weg, von denen in dieser Schrift nichts übrig bleibt, etwa ein Emoji. */
export function nurZeichenbares(u: Umriss, text: string): string {
  const sichtbar = (teil: string) => setzeText(u, teil).zeichen.some((zeichen) => zeichen.p);
  return text.split(/\s+/).map((wort) => teileName(wort).filter(sichtbar).join('')).filter(Boolean).join(' ');
}

const HOECHSTENS_NAMENSZEILEN = 4;

/**
 * Namensteile für Effekte, die den Namen in Zeilen stapeln, höchstens vier. Darüber hinaus rücken die kürzesten
 * Nachbarn zusammen. Auftakt und Schluss teilen genauer, nach gemessener Breite, siehe `teileBahnen` in `bahnen.ts`.
 */
export function namenszeilen(name: string): string[] {
  const teile = teileName(name);
  while (teile.length > HOECHSTENS_NAMENSZEILEN) {
    const laengen = teile.slice(1).map((teil, i) => teil.length + teile[i].length);
    const stelle = laengen.indexOf(Math.min(...laengen));
    teile.splice(stelle, 2, verbindeTeile(teile.slice(stelle, stelle + 2)));
  }
  return teile;
}

/** Zusammen höchstens so viele Zeichen, dann teilen sich zwei Namensteile eine Zeile. */
const KURZ = 7;

/** Kurze Teile teilen sich eine Zeile. Ein „J.“ oder „DEL“ allein wäre sonst das größte Wort des Plakats. */
export function fasseKurze(teile: readonly string[]): string[] {
  return teile.reduce<string[]>((zeilen, teil) => {
    const vorige = zeilen[zeilen.length - 1];
    const zusammen = vorige && !vorige.endsWith('-') ? verbindeTeile([vorige, teil]) : '';
    return zusammen && zusammen.length <= KURZ ? [...zeilen.slice(0, -1), zusammen] : [...zeilen, teil];
  }, []);
}

/** Anteil der Zeilenhöhe für alles über der Versalhöhe und unter der Grundlinie. */
const RAGT_OBEN = 0.17;
const RAGT_UNTEN = 0.12;

/** Ob ein Zeichen in Versalien über Versalhöhe oder Grundlinie hinausragt, mehr als ein runder Buchstabe es tut. */
export function ragtHinaus({ y0, y1 }: Form, versal: number): boolean {
  return y1 > 1.06 * versal || y0 < -0.06 * versal;
}

/**
 * Höhe eines Punktes in der Zeile, 0 bis 1. Umlautpunkte und Unterlängen bekommen einen schmalen Streifen, der
 * Buchstabe behält den Rest. So stoßen sie nie an die Nachbarzeile, und das Ü sieht nicht aus wie ein kleines ü.
 */
export function passeEin({ y0, y1 }: Form, versal: number, y: number): number {
  const fuss = y0 < -0.06 * versal ? RAGT_UNTEN : 0;
  const kopf = y1 > 1.06 * versal ? 1 - RAGT_OBEN : 1;
  if (y < 0) return fuss ? fuss * (1 - y / y0) : y / versal;
  if (y > versal) return kopf < 1 ? kopf + ((1 - kopf) * (y - versal)) / (y1 - versal) : y / versal;
  return fuss + ((kopf - fuss) * y) / versal;
}
