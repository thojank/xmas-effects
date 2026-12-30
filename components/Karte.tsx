'use client';

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, FormEvent, MouseEvent, PointerEvent as ZeigerEreignis } from 'react';
import { ANTWORT } from '@/lib/antwort';
import { kartenDatenAus, type KartenDaten } from '@/lib/karte';
import { STANDARD_SPRACHE } from '@/lib/sprache';
import { saetze } from '@/lib/text';
import { WOERTERBUCH, fuelle } from '@/lib/woerterbuch';
import Brief, { ladeKartenschrift } from './Brief';
import { neuesFensterlager } from './fensterplatz';
import {
  KLEINSTES_PLAKAT, bauePlakat, baueSchnee, ladeErsatzschrift, plakatFeld, richteLeinwand, spuleVor, zeichneBild,
  plakattexte, texteZumLaden, type Augenblick, type Plakat, type Plakattexte, type Schnee, type Zeiger,
} from './szenen';
import { ladeUmriss, type Umriss } from './umriss';
import { neuesZiffernlager } from './ziffernplatz';

type Props = {
  karte: KartenDaten;
  /** Kürzel des Empfängers; nur wenn gesetzt, zählen Öffnen und „Danke“. */
  code?: string;
  /** Vorschau der Versandseite: zeigt „Danke“ und das Textfeld, sendet aber nichts. */
  vorschau?: boolean;
  /** Nach „Danke“ folgt ein Textfeld für eine Nachricht zurück. Ohne das Feld `Antwort` in Baserow bleibt es weg. */
  rueckkanal?: boolean;
  /** Startstation, nur mit `vorschau`. */
  ab?: string;
  /** Woher das Bild für „Fenster“ kommt. Fehlt ohne Bild und bei einem Entwurf, dann schickt es die Versandseite. */
  bildadresse?: string;
  /** Pfad und Titel der neutralen Fassung. Fehlt bei Karten, die sich nicht weiterleiten lassen. */
  weiterleitung?: { pfad: string; titel: string };
};

/** Als Wisch zählt nur eine kurze, klar waagerechte Bewegung. Langsames Rühren gehört den Effekten. */
const WISCH = { weg: 48, verhaeltnis: 2, dauer: 600 } as const;
/** Bis zu dieser Strecke in Pixeln gilt ein Klick auf die Fläche als Tipp. */
const TIPP_WEG = 10;
/** So lange nach einem Wisch, in Millisekunden, gehört ein Klick noch zu derselben Berührung. */
const KLICK_NACH_WISCH = 400;
/**
 * So lange in Millisekunden wartet das Plakat auf seine Umrisse, dann erscheint das Ersatzplakat. Ebenso lange wartet
 * „Fenster“ auf seinen Zeichenkern, dann stehen volle Buchstaben da, und das Zählwerk auf seine Ziffern.
 */
const WARTEZEIT = 4000;
/** So lange in Millisekunden bewegen sich die Buchstaben bei reduzierter Bewegung nach dem Rühren weiter. */
const NACHLAUF = 4000;
/** In dieser Zeit in Millisekunden macht das Schlussplakat dem Rückkanal Platz. Das Textfeld wächst im Stylesheet genauso lange. */
const WEICHEN = 400;

/** Dieselbe Kurve wie `--ruhe` im Stylesheet, cubic-bezier(0.2, 0.7, 0.2, 1): Plakat und Textfeld bewegen sich im Gleichschritt. */
function ruhe(x: number): number {
  if (!(x > 0)) return 0;
  if (x >= 1) return 1;
  const kurve = (s: number, p1: number, p2: number) => 3 * (1 - s) ** 2 * s * p1 + 3 * (1 - s) * s ** 2 * p2 + s ** 3;
  // Die Kurve nennt Zeit und Weg zu einem Hilfswert. Gesucht ist der Hilfswert zur Zeit, durch Halbieren.
  let [von, bis] = [0, 1];
  for (let i = 0; i < 24; i++) {
    const mitte = (von + bis) / 2;
    if (kurve(mitte, 0.2, 0.2) < x) von = mitte;
    else bis = mitte;
  }
  return kurve((von + bis) / 2, 0.7, 1);
}

/** Höhe, auf die das Textfeld zuläuft. Solange es wächst oder schrumpft, nennt sein Übergang das Ziel. */
function zielhoehe(feld: HTMLTextAreaElement): number {
  for (const lauf of feld.getAnimations?.() ?? []) {
    if (!(lauf instanceof CSSTransition) || lauf.transitionProperty !== 'height') continue;
    const bilder = (lauf.effect as KeyframeEffect | null)?.getKeyframes() ?? [];
    const ziel = parseFloat(String(bilder[bilder.length - 1]?.height));
    if (Number.isFinite(ziel)) return ziel;
  }
  return feld.getBoundingClientRect().height;
}

/** Was React der Zeichenschleife mitteilt. Liegt in einem Ref, damit kein Bild ein Rendern auslöst. */
type Buehne = {
  /** Station, deren Fuß schon im Dokument steht und gemessen ist. */
  station: string;
  /** `undefined` heißt: noch nicht da, `null`: Ersatzplakat. */
  umriss: Umriss | null | undefined;
  breite: number;
  hoehe: number;
  fuss: number;
  /** So weit ragt der Rückkanal über den Fuß hinaus, in px. Um so viel endet das Schlussplakat früher. */
  rueck: number;
  /** Die Station beginnt neu, mit t = 0 und Einblendung. */
  auftritt: boolean;
  /** Das Plakat passt nicht mehr zu Größe, Text oder Schrift. Die Zeit läuft dabei weiter. */
  baue: boolean;
  /** Es gibt etwas zu zeichnen, auch wenn sich nichts bewegt. */
  offen: boolean;
};

/** Meldet still an den Server. Ein Fehler darf die Karte nie stören, der Server protokolliert selbst. */
function melde(pfad: '/api/geoeffnet' | '/api/danke', code: string) {
  fetch(pfad, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
    keepalive: true,
  }).catch(() => {
    // Ohne Netz geht nur die Zählung verloren.
  });
}

/** So lange in Millisekunden heißt der Knopf nach dem Kopieren „Link kopiert“. */
const KOPIERT_ZEIGEN = 3000;

/** Ab so wenigen freien Zeichen nennt das Textfeld den Rest. */
const REST_ZEIGEN = 40;

/** Lange Grüße am Schluss und solche mit vielen Absätzen rollen. */
function istLang(text: string) {
  return text.length + 35 * (text.split('\n').length - 1) > 160;
}

function stationenVon(karte: KartenDaten) {
  return ['auftakt', 'anschreiben', ...karte.szenen.map((s) => s.effekt), 'schluss'];
}

export default function Karte({ karte: geladen, code, vorschau = false, rueckkanal = false, ab, bildadresse, weiterleitung }: Props) {
  // Ungespeicherter Stand der Versandseite, nur in der Vorschau.
  const [entwurf, setEntwurf] = useState<KartenDaten | null>(null);
  const karte = entwurf ?? geladen;
  const { anschreiben, absender, gruss, szenen, look, sprache, ansprache } = karte;
  // Jeder Text der Karte, der nicht von uns getippt ist, kommt von hier.
  const w = WOERTERBUCH[sprache];
  const texte = plakattexte(karte);
  const { name } = texte;
  const stationen = stationenVon(karte);
  const [station, setStation] = useState(() => (vorschau && ab && stationen.includes(ab) ? ab : 'auftakt'));
  const [gedankt, setGedankt] = useState(false);
  const [nachricht, setNachricht] = useState('');
  const [sendung, setSendung] = useState<'offen' | 'sendet' | 'angekommen'>('offen');
  const [stoerung, setStoerung] = useState('');
  const [kopiert, setKopiert] = useState(false);
  const teilt = useRef(false);
  const dankzeile = useRef<HTMLParagraphElement>(null);
  const flaeche = useRef<HTMLElement>(null);
  const leinwand = useRef<HTMLCanvasElement>(null);
  const fuss = useRef<HTMLDivElement>(null);
  const formular = useRef<HTMLFormElement>(null);
  /** Immer der neueste Stand, auch zwischen Ereignis und Rendern. */
  const jetzt = useRef({ station, stationen });
  const bild = useRef({ ...texte, look, wahl: karte.bild });
  const [fenster] = useState(neuesFensterlager);
  const [ziffern] = useState(neuesZiffernlager);
  const buehne = useRef<Buehne>({
    station, umriss: undefined, breite: 0, hoehe: 0, fuss: 0, rueck: 0, auftritt: true, baue: true, offen: true,
  });
  const gezaehlt = useRef(false);
  const bereitGemeldet = useRef(false);
  const bewegungsdaten = useRef<'offen' | 'gefragt' | 'erledigt'>('offen');
  const druck = useRef<{ id: number; x: number; y: number; zeit: number } | null>(null);
  const letzterWisch = useRef(-Infinity);

  const springe = useCallback((ziel: string) => {
    jetzt.current.station = ziel;
    // Die Versandseite nennt auch die Station, die schon läuft. Gleicher Zustand heißt: Sie beginnt nicht neu.
    setStation(ziel);
  }, []);

  /** Wechsel durch Wisch, Knopf oder Taste um `schritte` Stationen. An beiden Enden passiert nichts. */
  const gehe = useCallback((schritte: number) => {
    const { station: bisher, stationen: namen } = jetzt.current;
    const nr = namen.indexOf(bisher);
    const ziel = namen[nr + schritte];
    if (!ziel) return;
    if (code && nr === 0 && !gezaehlt.current) {
      gezaehlt.current = true;
      melde('/api/geoeffnet', code);
    }
    springe(ziel);
    if (vorschau && window.parent !== window) {
      window.parent.postMessage({ quelle: 'karte', art: 'station', ab: ziel }, window.location.origin);
    }
  }, [code, vorschau, springe]);

  /**
   * iOS gibt Bewegungsdaten erst nach einer Freigabe aus einer Nutzeraktion heraus frei. Eine Berührung gilt
   * erst beim Loslassen als solche. Lehnt Safari ohne Rückfrage ab, folgt beim nächsten Tipp ein neuer Versuch.
   */
  const frageBewegungsdaten = () => {
    const DME = (window as unknown as { DeviceMotionEvent?: { requestPermission?: () => Promise<string> } }).DeviceMotionEvent;
    if (!DME?.requestPermission || bewegungsdaten.current !== 'offen') return;
    bewegungsdaten.current = 'gefragt';
    DME.requestPermission().then(
      () => { bewegungsdaten.current = 'erledigt'; },
      () => { bewegungsdaten.current = 'offen'; },
    );
  };

  const gedrueckt = (e: ZeigerEreignis) => {
    // Zwei Finger vergrößern die Seite. Der erste darf dann weder als Wisch noch als Tipp enden.
    // Im Textfeld gehört der Finger dem Schreiben und Markieren, nicht dem Wischen.
    if (!e.isPrimary || (e.target as Element).closest('.rueckkanal')) {
      druck.current = null;
      return;
    }
    letzterWisch.current = -Infinity;
    druck.current = e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY, zeit: e.timeStamp } : null;
  };

  const losgelassen = (e: ZeigerEreignis) => {
    frageBewegungsdaten();
    const d = druck.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    const waagerecht = Math.abs(dx) >= WISCH.weg && Math.abs(dx) >= WISCH.verhaeltnis * Math.abs(dy);
    if (!waagerecht || e.timeStamp - d.zeit > WISCH.dauer) return;
    letzterWisch.current = e.timeStamp;
    gehe(dx < 0 ? 1 : -1);
  };

  const abgebrochen = (e: ZeigerEreignis) => {
    if (e.pointerId === druck.current?.id) druck.current = null;
  };

  // Mit der Maus folgt auf einen Wisch noch ein Klick. Er darf weder den Knopf darunter noch die Fläche auslösen.
  const klickPruefen = (e: MouseEvent) => {
    if (e.timeStamp - letzterWisch.current < KLICK_NACH_WISCH) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    frageBewegungsdaten();
  };

  // Nur am Auftakt führt ein Tipp auf die Fläche weiter. Knöpfe lösen selbst aus.
  const flaecheGetippt = (e: MouseEvent) => {
    if (jetzt.current.station !== 'auftakt' || (e.target as Element).closest('button')) return;
    const d = druck.current;
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) <= TIPP_WEG) gehe(1);
  };

  const danke = () => {
    if (gedankt) return;
    setGedankt(true);
    if (code) melde('/api/danke', code);
  };

  const teile = async ({ pfad, titel }: NonNullable<Props['weiterleitung']>) => {
    // In der Vorschau geht nichts hinaus, wie bei „Danke“.
    if (vorschau) {
      setKopiert(true);
      return;
    }
    const url = new URL(pfad, window.location.origin).href;
    // Vor `share` darf nichts warten: iOS öffnet das Menü nur unmittelbar nach dem Tipp.
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: titel, url });
        return;
      } catch (fehler) {
        // Wer das Menü schließt, wollte nicht teilen. Bei allem anderen hilft das Kopieren.
        if (fehler instanceof DOMException && fehler.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setKopiert(true);
    } catch {
      // Ohne Zwischenablage, etwa im Browser mancher Apps, lässt sich der Link hier von Hand markieren.
      window.prompt(w.linkfenster, url);
    }
  };

  const leiteWeiter = async () => {
    // Ein zweites Menü lehnt der Browser ab, solange das erste offen ist. Daraus darf kein Kopieren werden.
    if (!weiterleitung || teilt.current) return;
    teilt.current = true;
    try {
      await teile(weiterleitung);
    } finally {
      teilt.current = false;
    }
  };

  useEffect(() => {
    if (!kopiert) return;
    const frist = setTimeout(() => setKopiert(false), KOPIERT_ZEIGEN);
    return () => clearTimeout(frist);
  }, [kopiert]);

  const sende = async (ev: FormEvent) => {
    ev.preventDefault();
    const text = nachricht.trim();
    if (!text || sendung !== 'offen') return;
    setStoerung('');
    // In der Vorschau geht nichts hinaus. Die Bestätigung erscheint trotzdem, damit man sie ansehen kann.
    if (!code) {
      setSendung('angekommen');
      return;
    }
    setSendung('sendet');
    try {
      const antwort = await fetch('/api/antwort', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, text }),
      });
      if (antwort.ok) {
        setSendung('angekommen');
        return;
      }
      setStoerung(antwort.status === 429 ? w.stoerung.zuOft : w.stoerung.fehler[ansprache]);
    } catch {
      setStoerung(w.stoerung.fehler[ansprache]);
    }
    // Der Text bleibt im Feld stehen, damit ihn niemand zweimal tippen muss.
    setSendung('offen');
  };

  // Das Wurzel-Layout kennt den Empfänger nicht und sagt `lang="de"`. Vorleser und Silbentrennung richten sich nach
  // dem Dokument, deshalb zieht es hier nach. Beim Verlassen gilt wieder die Sprache der übrigen Seiten.
  useEffect(() => {
    document.documentElement.lang = sprache;
    return () => {
      document.documentElement.lang = STANDARD_SPRACHE;
    };
  }, [sprache]);

  // Mit dem Formular verschwindet der Knopf, der den Fokus hatte. Er geht an die Bestätigung.
  useEffect(() => {
    if (sendung === 'angekommen') dankzeile.current?.focus({ preventScroll: true });
  }, [sendung]);

  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      // Mit Zusatztaste gehören die Pfeile dem Browser, etwa Alt und Pfeil links für den Verlauf.
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      // Im Textfeld bewegen die Pfeile die Schreibmarke.
      if (e.target instanceof Element && e.target.closest('textarea, input')) return;
      if (e.key === 'ArrowRight') gehe(1);
      if (e.key === 'ArrowLeft') gehe(-1);
    };
    window.addEventListener('keydown', taste);
    return () => window.removeEventListener('keydown', taste);
  }, [gehe]);

  // Kopplung mit den Reitern der Versandseite, die diese Karte als iframe zeigt.
  useEffect(() => {
    if (!vorschau || window.parent === window) return;
    const nachricht = (e: MessageEvent<unknown>) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      const d = e.data as { quelle?: unknown; art?: unknown; bild?: unknown; ab?: unknown; entwurf?: unknown } | null;
      if (d?.quelle !== 'gestalten') return;
      // Ein ungespeichertes Bild kommt nur so zur Karte, nie über eine Adresse. Es geht dem Entwurf voraus.
      if (d.art === 'bild') {
        if (d.bild === null || d.bild instanceof Blob) fenster.nimm(d.bild);
        return;
      }
      if (typeof d.ab !== 'string') return;
      if (d.entwurf === undefined) {
        springe(jetzt.current.stationen.includes(d.ab) ? d.ab : 'auftakt');
        return;
      }
      const neu = typeof d.entwurf === 'string' ? kartenDatenAus(d.entwurf) : null;
      if (!neu) return;
      const namen = stationenVon(neu);
      jetzt.current.stationen = namen;
      setEntwurf(neu);
      if (!namen.includes(jetzt.current.station)) springe(namen.includes(d.ab) ? d.ab : 'auftakt');
    };
    window.addEventListener('message', nachricht);
    if (!bereitGemeldet.current) {
      bereitGemeldet.current = true;
      window.parent.postMessage({ quelle: 'karte', art: 'bereit' }, window.location.origin);
    }
    return () => window.removeEventListener('message', nachricht);
  }, [vorschau, springe, fenster]);

  // ---- Zeichnen. Die Schleife liest nur aus Refs, die folgenden Effekte halten sie auf dem Laufenden.

  const messe = useCallback(() => {
    const b = buehne.current;
    const cv = leinwand.current;
    if (!cv || !fuss.current) return;
    // Nicht `innerWidth`: Das schrumpft auf dem iPhone beim Vergrößern mit zwei Fingern.
    const [breite, hoehe, unten] = [cv.clientWidth, cv.clientHeight, fuss.current.offsetHeight];
    // Der Rückkanal liegt über dem Fuß und ändert dessen Höhe nicht. Gemessen wird, wo er stehen wird, nicht wo
    // er mitten im Wachsen gerade ist: Das Plakat braucht das Ziel, um im selben Augenblick loszugehen.
    let rueck = 0;
    const form = formular.current;
    const feld = form?.querySelector('textarea');
    if (form && feld) {
      const ueber = fuss.current.getBoundingClientRect().top - form.getBoundingClientRect().top;
      const ohneFeld = ueber - feld.getBoundingClientRect().height;
      // Mehr als diesen Teil seiner Höhe gibt das Plakat nicht her. Was dem Textfeld dann fehlt, rollt es innen.
      const platz = (1 - KLEINSTES_PLAKAT) * plakatFeld(breite, hoehe, unten).h - ohneFeld;
      form.style.setProperty('--feldgrenze', `${Math.floor(platz)}px`);
      rueck = Math.max(0, ohneFeld + zielhoehe(feld));
    }
    if (breite === b.breite && hoehe === b.hoehe && unten === b.fuss) {
      if (Math.abs(rueck - b.rueck) > 0.5) Object.assign(b, { rueck, offen: true });
      return;
    }
    Object.assign(b, { breite, hoehe, fuss: unten, rueck, baue: true, offen: true });
  }, []);

  // Farben und Tempo wirken ab dem nächsten Bild, ohne dass ein Plakat neu entsteht.
  useLayoutEffect(() => {
    jetzt.current = { station, stationen };
    bild.current = { ...texte, look, wahl: karte.bild };
    buehne.current.offen = true;
  });

  // Alles, was ein Plakat an Text zeigt. Mit der Sprache wechseln auch Gruß und Ersatz-Stichworte.
  const textSchluessel = JSON.stringify(texte);
  useLayoutEffect(() => {
    buehne.current.baue = true;
  }, [textSchluessel]);

  // Ausschnitt und Behandlung stecken im Plakat. Verglichen als Text, denn mit jedem Entwurf entsteht `bild` neu. Alle
  // anderen Plakate bleiben stehen, sonst begänne Physik von vorn.
  const bildSchluessel = JSON.stringify(karte.bild);
  useLayoutEffect(() => {
    if (buehne.current.station === 'fenster') buehne.current.baue = true;
  }, [bildSchluessel]);

  // Erst wenn der neue Fuß im Dokument steht, ist das Feld des neuen Plakats bekannt.
  useLayoutEffect(() => {
    messe();
    buehne.current.station = station;
    buehne.current.auftritt = true;
  }, [station, messe]);

  useEffect(() => {
    let gilt = true;
    const uebernimm = (umriss: Umriss | null) => {
      const b = buehne.current;
      if (!gilt || umriss === b.umriss) return;
      // Lösen die Umrisse das Ersatzplakat ab, ist das ein neuer Auftritt. Beim Schriftwechsel läuft die Zeit weiter.
      if (b.umriss === null) b.auftritt = true;
      Object.assign(b, { umriss, baue: true, offen: true });
    };
    const frist = setTimeout(() => {
      // Beim Schriftwechsel in der Vorschau bleibt solange die bisherige Schrift stehen.
      if (buehne.current.umriss === undefined) uebernimm(null);
    }, WARTEZEIT);
    void ladeUmriss(look.schrift, texteZumLaden(JSON.parse(textSchluessel) as Plakattexte)).then((umriss) => {
      clearTimeout(frist);
      uebernimm(umriss);
    });
    return () => {
      gilt = false;
      clearTimeout(frist);
    };
  }, [look.schrift, textSchluessel]);

  // Die Schrift des Anschreibens lädt schon am Auftakt, sonst stünde der Text erst in der Ersatzschrift.
  useEffect(() => {
    void ladeKartenschrift(look.schrift, anschreiben);
    // Die Kursive für Spruch und Grußzeile lädt nur, wenn die Karte sie zeigt, und dann vor dem ersten Spruch.
    if (look.kursiv) void document.fonts.load(`italic 400 19px 'Karte ${look.schrift}'`).catch(() => null);
  }, [look.schrift, look.kursiv, anschreiben]);

  // Code und Bild des Fensters laden eine Station vorher, damit beim Betreten meist alles da ist. Der Auftakt lädt nie
  // etwas davon mit: Dort zählt, dass der Name schnell steht.
  const naht = (ziel: string) => station === ziel || (station !== 'auftakt' && stationen[stationen.indexOf(station) + 1] === ziel);
  const fensterNaht = naht('fenster');
  const holeVon = entwurf ? undefined : bildadresse;
  useEffect(() => {
    if (fensterNaht) fenster.brauche(holeVon);
  }, [fensterNaht, holeVon, fenster]);
  useEffect(() => () => fenster.schliesse(), [fenster]);
  // Ebenso die Ziffern des Zählwerks.
  const zaehlwerkNaht = naht('zaehlwerk');
  useEffect(() => {
    if (zaehlwerkNaht) ziffern.brauche();
  }, [zaehlwerkNaht, ziffern]);
  useEffect(() => () => ziffern.schliesse(), [ziffern]);

  useEffect(() => {
    const cv = leinwand.current;
    if (!cv || !fuss.current) return;
    const b = buehne.current;
    let ctx: CanvasRenderingContext2D | null = null;
    let anfrage = 0;
    let zuletzt = performance.now();
    let laeuft = !document.hidden;
    const reduziert = window.matchMedia('(prefers-reduced-motion: reduce)');
    const zeiger: Zeiger = { x: 0, y: 0, vx: 0, vy: 0, aktiv: false };
    const stoss = { x: 0, y: 0 };
    let geruehrt = -Infinity;
    let plakat: Plakat | null = null;
    // Das Foto, das im Plakat schon steckt.
    let foto = fenster.foto;
    let schnee: Schnee | null = null;
    let schneeZu: readonly unknown[] = [];
    let erscheint = false;
    let t = 0;
    // Läuft über alle Stationen weiter, sonst spränge der Schnee bei jedem Wechsel.
    let schneeZeit = 0;
    // Höhe, auf die das Schlussplakat zuläuft, und seit wann. Unter 0 heißt: Das Plakat ist neu und steht sofort dort.
    let platz = { hoehe: -1, seit: -Infinity, steht: false };

    const augenblick = (dt: number): Augenblick => {
      const { look: { farben, unruhe } } = bild.current;
      return { t, dt, ruhig: reduziert.matches, unruhe, farben, zeiger, stoss };
    };

    const baue = (umriss: Umriss | null) => {
      const { breite: W, hoehe: H } = b;
      const { look: _, wahl, ...texteJetzt } = bild.current;
      ctx = richteLeinwand(cv, W, H);
      foto = fenster.foto;
      const fremdziffern = b.station === 'zaehlwerk' ? ziffern.ziffern ?? null : undefined;
      plakat = bauePlakat(
        b.station,
        { feld: plakatFeld(W, H, b.fuss), umriss, fremdziffern, ...texteJetzt },
        wahl ? { kern: fenster.kern ?? null, wahl, foto } : null,
      );
      if (umriss && [W, H, umriss].some((wert, i) => wert !== schneeZu[i])) {
        schnee = baueSchnee(W, H, umriss);
        schneeZu = [W, H, umriss];
      }
      if (!umriss) {
        schnee = null;
        schneeZu = [];
      }
      if (!umriss || fremdziffern === null) {
        // Hier steht das Ersatzplakat. Bei reduzierter Bewegung gibt es sonst kein weiteres Bild, wenn seine Schrift erst jetzt
        // eintrifft.
        void ladeErsatzschrift(texteZumLaden(texteJetzt).join('')).then(() => {
          b.offen = true;
        });
      }
      platz.hoehe = -1;
      if (!plakat) return;
      // Neu gebaute Physik kennt keine Vorgeschichte und beginnt deshalb von vorn.
      if (plakat.rechne) t = 0;
      if (reduziert.matches) spuleVor(plakat, augenblick(0), plakat.standbild);
      if (!erscheint) return;
      erscheint = false;
      // Die Animation läuft nur neu an, wenn der Browser die Klasse einmal ohne sie berechnet hat.
      cv.classList.remove('erscheint');
      void cv.offsetWidth;
      cv.classList.add('erscheint');
    };

    const rahmen = (zeit: number) => {
      if (!laeuft) return;
      anfrage = requestAnimationFrame(rahmen);
      const { look: { tempo, schnee: schneit } } = bild.current;
      const dt = Math.min(Math.max(0, (zeit - zuletzt) / 1000) * tempo, 0.05);
      zuletzt = zeit;

      if (b.auftritt) {
        b.auftritt = false;
        b.baue = true;
        b.offen = true;
        plakat = null;
        erscheint = true;
        t = 0;
        // Rühren und Schütteln von vorher dürfen nicht nachwirken.
        geruehrt = -Infinity;
        stoss.x = 0;
        stoss.y = 0;
      }
      // Kommt das Foto nach dem Plakat, blendet es über die vollen Buchstaben ein. Nimmt die Gestaltung es weg, entsteht
      // das Plakat neu.
      if (plakat?.zeige && fenster.foto !== foto) {
        foto = fenster.foto;
        if (foto) plakat.zeige(foto, false);
        else b.baue = true;
        b.offen = true;
      }
      // Ohne Umrisse steht das Ersatzplakat, das braucht den Zeichenkern des Fensters nicht.
      const fehltKern = b.station === 'fenster' && Boolean(b.umriss) && fenster.wartet(WARTEZEIT);
      const fehltZiffer = b.station === 'zaehlwerk' && Boolean(b.umriss) && ziffern.wartet(WARTEZEIT);
      if (b.baue && b.umriss !== undefined && !fehltKern && !fehltZiffer) {
        b.baue = false;
        baue(b.umriss);
        // Beim Warten auf Zeichenkern oder Ziffern liefen Bilder ohne Plakat durch. Bei reduzierter Bewegung käme sonst keines mehr.
        b.offen = true;
      }
      if (!ctx) return;

      // Bei reduzierter Bewegung rührt sich nur etwas, wenn jemand rührt, und kommt danach wieder zur Ruhe.
      const ruhig = reduziert.matches;
      // Das Schlussplakat endet über dem Rückkanal, aber nie unter seiner halben Höhe. Bei reduzierter Bewegung
      // steht es ohne Übergang dort.
      if (plakat?.weiche) {
        const hoehe = Math.max(KLEINSTES_PLAKAT * plakat.feld.h, plakat.feld.h - b.rueck);
        if (hoehe !== platz.hoehe) platz = { hoehe, seit: platz.hoehe < 0 ? -Infinity : zeit, steht: false };
        if (!platz.steht) {
          const anteil = ruhig ? 1 : ruhe((zeit - platz.seit) / WEICHEN);
          plakat.weiche(hoehe, anteil);
          platz.steht = anteil >= 1;
          b.offen = true;
        }
      }
      const laeuftBild = ruhig ? Boolean(plakat?.rechne) && zeit - geruehrt < NACHLAUF : plakat !== null;
      if (!laeuftBild && !b.offen) return;
      b.offen = false;
      if (laeuftBild && !ruhig) {
        t += dt;
        schneeZeit += dt;
      }
      // Im Anschreiben lenkt nichts ab, auch kein Schnee.
      zeichneBild(ctx, {
        W: b.breite, H: b.hoehe, plakat, schnee: schneit && plakat ? schnee : null, schneeZeit, a: augenblick(laeuftBild ? dt : 0),
      });
      zeiger.vx *= 0.8;
      zeiger.vy *= 0.8;
    };

    const bewegt = (e: PointerEvent) => {
      zeiger.vx = e.clientX - zeiger.x;
      zeiger.vy = e.clientY - zeiger.y;
      zeiger.x = e.clientX;
      zeiger.y = e.clientY;
      zeiger.aktiv = true;
      geruehrt = performance.now();
    };
    const weg = () => {
      zeiger.aktiv = false;
    };

    // Schütteln: Sprünge in der Beschleunigung werden zu Stößen. Das Vorzeichen ist je nach
    // Betriebssystem verschieden, für den Effekt aber unerheblich.
    let ax = 0;
    let ay = 0;
    let erste = true;
    const geschuettelt = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null || reduziert.matches) return;
      if (!erste) {
        const dx = a.x - ax;
        const dy = a.y - ay;
        if (Math.hypot(dx, dy) > 2.2) {
          stoss.x += Math.max(-6, Math.min(6, dx)) * 0.9;
          stoss.y += Math.max(-6, Math.min(6, -dy)) * 0.9;
        }
      }
      erste = false;
      ax = a.x;
      ay = a.y;
    };

    const sichtbar = () => {
      if (document.hidden) {
        laeuft = false;
        cancelAnimationFrame(anfrage);
      } else if (!laeuft) {
        laeuft = true;
        zuletzt = performance.now();
        // Im Hintergrund hält iOS das Laden an. Diese Zeit zählt nicht als Warten.
        fenster.warteNeu();
        ziffern.warteNeu();
        anfrage = requestAnimationFrame(rahmen);
      }
    };
    const umgestellt = () => {
      b.auftritt = true;
    };
    // Wer vergrößert hat, soll das Bild mit einem Finger verschieben können. Solange ruht das Wischen.
    const gezoomt = () => {
      flaeche.current?.classList.toggle('gezoomt', (window.visualViewport?.scale ?? 1) > 1.01);
    };

    const beobachter = new ResizeObserver(messe);
    beobachter.observe(cv);
    beobachter.observe(fuss.current);
    window.addEventListener('pointermove', bewegt);
    window.addEventListener('pointerdown', bewegt);
    window.addEventListener('pointerup', weg);
    window.addEventListener('pointercancel', weg);
    window.addEventListener('devicemotion', geschuettelt);
    window.visualViewport?.addEventListener('resize', gezoomt);
    reduziert.addEventListener('change', umgestellt);
    document.addEventListener('visibilitychange', sichtbar);
    if (laeuft) anfrage = requestAnimationFrame(rahmen);

    return () => {
      laeuft = false;
      cancelAnimationFrame(anfrage);
      beobachter.disconnect();
      window.removeEventListener('pointermove', bewegt);
      window.removeEventListener('pointerdown', bewegt);
      window.removeEventListener('pointerup', weg);
      window.removeEventListener('pointercancel', weg);
      window.removeEventListener('devicemotion', geschuettelt);
      window.visualViewport?.removeEventListener('resize', gezoomt);
      reduziert.removeEventListener('change', umgestellt);
      document.removeEventListener('visibilitychange', sichtbar);
      // Kommt die Schleife zurück, etwa im Strict Mode, braucht sie ein neues Plakat.
      b.auftritt = true;
    };
  }, [messe, fenster, ziffern]);

  const nr = stationen.indexOf(station);
  const amSchluss = station === 'schluss';
  const imBrief = station === 'anschreiben';
  const mitWeiter = amSchluss && weiterleitung !== undefined;
  const mitDanke = amSchluss && (Boolean(code) || vorschau);
  const schreibt = mitDanke && rueckkanal && gedankt && sendung !== 'angekommen';
  const dankText = !gedankt ? '' : sendung === 'angekommen' ? fuelle(w.dank.angekommen, { name }) : rueckkanal ? karte.rueckfrage : karte.dank;
  const rest = ANTWORT.laenge - nachricht.length;
  const szene = szenen.find((s) => s.effekt === station);
  // Der Name bleibt ein eigener Textknoten wie vor den Sprachen. In einem Stück setzt Chrome die Zeile um Bruchteile
  // eines Pixels anders, und verschickte Karten sollen bildgleich bleiben.
  const [vorName, nachName = ''] = w.titel.fuer.split('{name}');
  const werte = {
    '--grund': look.farben.grund, '--text': look.farben.schrift, '--akzent': look.farben.akzent, '--stationen': stationen.length,
  } as CSSProperties;
  /** Die Zeichenzahl lässt CSS die Zeile auf ihre Breite einpassen, ohne dass jemand messen muss. */
  const zeichen = (text: string) => ({ '--zeichen': Math.max(1, text.length) }) as CSSProperties;
  const namen = absender.klein && <p className="klein namen" style={zeichen(absender.klein)}>{absender.klein}</p>;

  // Der Rückkanal kommt mit „Danke“ und geht mit dem Senden. Dazwischen wächst er mit dem Textfeld, mit dem Hinweis
  // auf die restlichen Zeichen und mit einer Fehlermeldung. Jedes Mal braucht das Plakat das neue Maß.
  useLayoutEffect(() => {
    messe();
    if (!formular.current) return;
    const beobachter = new ResizeObserver(messe);
    beobachter.observe(formular.current);
    return () => beobachter.disconnect();
  }, [schreibt, messe]);

  return (
    <main
      ref={flaeche}
      className={look.kursiv ? 'karte kursive' : 'karte'}
      lang={sprache}
      style={werte}
      onPointerDown={gedrueckt}
      onPointerUp={losgelassen}
      onPointerCancel={abgebrochen}
      onClickCapture={klickPruefen}
      onClick={flaecheGetippt}
    >
      <canvas ref={leinwand} className="leinwand" aria-hidden="true" />

      <div ref={fuss} className={`fuss${imBrief ? ' fuss-brief' : ''}${mitDanke ? ' fuss-danke' : ''}${mitWeiter ? ' fuss-weiter' : ''}`}>
        {/* Die Zeile hält ihren Platz von Anfang an frei: Für den Dank allein verschiebt sich nichts. Der Rückkanal
            wächst aus ihr nach oben über den Fuß hinaus. `messe` nimmt sein Maß, und das Schlussplakat macht ihm
            Platz, statt verdeckt zu werden. */}
        {mitDanke && (
          <div className="dank">
            {/* Solange das Formular offen ist, steht die Frage sichtbar an seinem Textfeld. */}
            <p ref={dankzeile} className={`klein${schreibt ? ' nur-vorleser' : ''}`} role="status" tabIndex={-1}>{dankText}</p>
            {schreibt && (
              <form ref={formular} className="rueckkanal" onSubmit={sende}>
                <div className="rueckkanal-kopf">
                  <label className="klein" htmlFor="rueckkanal-text">{karte.rueckfrage}</label>
                  <button className="knopf" aria-disabled={!nachricht.trim() || sendung === 'sendet'}>
                    {sendung === 'sendet' ? w.knopf.sendet : w.knopf.senden}
                  </button>
                </div>
                {/* Der Platzhalter aus einem Leerzeichen lässt das Stylesheet erkennen, ob etwas im Feld steht. */}
                <textarea
                  id="rueckkanal-text"
                  rows={1}
                  maxLength={ANTWORT.laenge}
                  placeholder=" "
                  autoComplete="off"
                  value={nachricht}
                  onChange={(ev) => setNachricht(ev.target.value)}
                  // Mit dem Fokus wächst das Feld. Der Beobachter merkt das erst ein Bild später.
                  onFocus={messe}
                  onBlur={messe}
                  aria-describedby="rueckkanal-rest"
                />
                <p id="rueckkanal-rest" className="klein rueckkanal-rest">
                  <span role="alert">{stoerung}</span>
                  {!stoerung && rest <= REST_ZEIGEN && <span className="hinweis">{rest === 1 ? w.rest.eins : fuelle(w.rest.viele, { rest })}</span>}
                </p>
              </form>
            )}
          </div>
        )}
        <div className="ansage" role="status">
          <div className="ansage-text" key={station}>
            <p className="nur-vorleser">{fuelle(w.seite, { n: nr + 1, m: stationen.length })}</p>
            {imBrief && (
              <>
                <Brief text={anschreiben} schrift={look.schrift} />
                <p className="absender" style={zeichen(absender.gross)}>{absender.gross}</p>
              </>
            )}
            {amSchluss && <h1 className="nur-vorleser">{absender.gross}</h1>}
            <div className="kleintext">
              {station === 'auftakt' && <h1 className="klein">{vorName}{name}{nachName}</h1>}
              {station === 'auftakt' && karte.unterzeile && <p className="klein">{karte.unterzeile}</p>}
              {/* Steht im Plakat nicht der Name, sagt es sonst niemand vor. */}
              {station === 'auftakt' && karte.auftakt !== name && <p className="nur-vorleser">{karte.auftakt}</p>}
              {szene?.spruch && (
                <p className="klein spruch">
                  {saetze(szene.spruch).map((satz, i) => <Fragment key={i}><span>{satz}</span>{' '}</Fragment>)}
                </p>
              )}
              {szene?.hinweis && <p className="klein hinweis">{szene.hinweis}</p>}
              {amSchluss && gruss && <p className={`klein gruss${istLang(gruss) ? ' lang' : ''}`}>{gruss}</p>}
              {(imBrief || amSchluss) && namen}
            </div>
          </div>
        </div>
        <div className="leiste">
          {/* Am Schluss steht „Weiterleiten“ an der Stelle der Striche. Alles zusammen passt auf schmale Handys nicht,
              und eine eigene Zeile nähme dem Schlussplakat Platz. */}
          {mitWeiter ? (
            <>
              <button className="knopf" onClick={leiteWeiter}>{kopiert ? w.knopf.kopiert : w.knopf.weiterleiten}</button>
              <span className="nur-vorleser" role="status">{kopiert ? w.knopf.kopiert : ''}</span>
            </>
          ) : (
            <span className="weg" aria-hidden="true">
              {stationen.map((id) => <i key={id} className={id === station ? 'an' : ''} />)}
            </span>
          )}
          <span className="knoepfe">
            {mitDanke && <button className="knopf" aria-disabled={gedankt} onClick={danke}>{w.knopf.danke}</button>}
            {/* Ein einziger Knopf für alle Stationen, damit er beim Wechsel den Tastaturfokus behält. Rechts
                außen steht am Schluss „Nochmal“, damit ein doppelter Tipp auf „Weiter“ kein „Danke“ auslöst. */}
            <button className="knopf" onClick={() => gehe(amSchluss ? -nr : 1)}>{amSchluss ? w.knopf.nochmal : w.knopf.weiter}</button>
          </span>
        </div>
      </div>
    </main>
  );
}
