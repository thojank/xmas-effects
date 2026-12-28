'use client';

// Die einzige Datei, die AG Grid einbindet. `VersandListe` lädt sie erst ab 720 px nach, damit weder die kompakte
// Liste noch die Karte den Code mitbekommt.

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FocusEvent } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  CellStyleModule, ColumnApiModule, GridStateModule, LocaleModule, ModuleRegistry, RenderApiModule, RowStyleModule, ScrollApiModule,
  ValidationModule, createTheme,
  type CellClickedEvent, type ColDef, type ColumnSizeState, type FocusGridInnerElementParams, type GetRowIdParams,
  type GridReadyEvent, type GridState, type StateUpdatedEvent, type SuppressKeyboardEventParams,
  type SuppressNavigableCallbackParams,
} from 'ag-grid-community';
import { AgGridReact, type CustomCellRendererProps } from 'ag-grid-react';
import { KARTENANLAESSE, anlassZu } from '@/lib/anlass';
import { ZUSTAENDE, type Typ } from '@/lib/typen';
import Antwort from './Antwort';
import { Bald, Folgekarte, Fruehere, tageText } from './Geburtstagsinfo';
import KarteLoeschen from './KarteLoeschen';
import { Linkangabe } from './KurzLink';
import Miniatur from './Miniatur';
import Sprachwechsel, { type Sprachmelder } from './Sprachwechsel';
import { laesstSichZeigen, loeschkarteZu, vergleiche, zeitenVon, type Kartenangaben, type Kartenmelder, type Sortierspalte, type Zeile } from './zeilen';

ModuleRegistry.registerModules([
  CellStyleModule, ColumnApiModule, GridStateModule, LocaleModule, RenderApiModule, RowStyleModule, ScrollApiModule,
]);
// Prüft Einstellungen und meldet Fehler in der Konsole. Beim Veröffentlichen fällt der Zweig samt Modul weg.
if (process.env.NODE_ENV !== 'production') ModuleRegistry.registerModules([ValidationModule]);

/* ---------- Aussehen ---------- */

const KEINE_LINIE = { style: 'none', width: 0 } as const;

/**
 * Leeres Thema ohne die Bausteine von AG Grid. Alle Werte zeigen auf die Variablen aus versand.css. Was sich
 * nicht über einen Parameter sagen lässt, steht in tabelle.css.
 */
const THEMA = createTheme().withParams({
  accentColor: 'var(--gold)',
  backgroundColor: 'var(--grund)',
  foregroundColor: 'var(--text)',
  borderColor: 'var(--linie)',
  browserColorScheme: 'dark',
  fontFamily: 'inherit',
  fontSize: '0.9rem',
  spacing: '0.5rem',
  cellHorizontalPadding: '0.75rem',
  wrapperBorder: KEINE_LINIE,
  wrapperBorderRadius: 0,
  columnBorder: KEINE_LINIE,
  headerColumnBorder: KEINE_LINIE,
  pinnedColumnBorder: { style: 'solid', width: 1, color: 'var(--linie)' },
  rowBorder: { style: 'solid', width: 1, color: 'var(--linie)' },
  headerRowBorder: { style: 'solid', width: 1, color: 'var(--linie)' },
  headerHeight: '2.75rem',
  headerBackgroundColor: 'var(--grund)',
  headerTextColor: 'var(--leise)',
  headerFontSize: '0.8rem',
  headerFontWeight: 500,
  headerCellHoverBackgroundColor: 'transparent',
  headerColumnResizeHandleColor: 'var(--rand)',
  headerColumnResizeHandleHeight: '1rem',
  headerColumnResizeHandleWidth: '1px',
  // Deckend: Unter dem festgehaltenen Namen rollen die anderen Spalten durch.
  oddRowBackgroundColor: 'var(--grund)',
  rowHoverColor: 'var(--hauch)',
  focusShadow: 'none',
  scrollbarThumbColor: 'var(--rand)',
  scrollbarTrackColor: 'transparent',
});

const ZEICHEN = { sortAscending: '<span class="richtung">↑</span>', sortDescending: '<span class="richtung">↓</span>' };

/** Nur was hier sichtbar oder vorgelesen wird. Das Sprachpaket von AG Grid brächte Hunderte ungenutzter Texte mit. */
const TEXTE = {
  noRowsToShow: 'Keine Einträge in dieser Ansicht.',
  loadingOoo: 'Wird geladen …',
  ariaSortableColumn: 'Eingabetaste zum Sortieren',
  ariaAnnouncementSeparator: '. ',
};

/* ---------- Zellen ---------- */

// Alle Zellen stehen auf Modulebene. Eine Komponente, die bei jedem Zeichnen neu entsteht, baute ihre Zelle neu
// auf, und Meldung und Fokus in KurzLink gingen verloren.
type Zelle = CustomCellRendererProps<Zeile>;

const TYPEN: Record<Typ, string> = { person: 'Person', familie: 'Familie', '': 'noch nicht gewählt' };
const LEER = <span className="leer">–</span>;

const Karte = ({ data }: Zelle) => data && (
  <Miniatur id={data.e.id} name={data.e.name} bild={data.bild} beschriftung={data.angaben?.ohneName ? `${data.e.name} gestalten` : undefined} />
);

/** So viele Zeilen passen in der gewohnten Größe unter einen zweizeiligen Namen. Darüber rücken sie zusammen. */
const ZEILEN_UNTER_NAME = 3;

/** Der Name im neuen Modell. Alles unter ihm ist je eine Zeile, denn die Höhe steht fest. Gekürztes steht im `title`. */
function Kartenname({ zeile, angaben: { voll, merkmal, marken } }: { zeile: Zeile; angaben: Kartenangaben }) {
  const { e, tag } = zeile;
  const fruehere = tag?.fruehere ?? [];
  // Ohne Person gibt es niemanden, für den noch etwas zu wählen wäre. Einen vollen Namen hat nur eine „Person“, dann wäre
  // das Wort doppelt.
  const typ = (marken.length > 0 && !e.typ) || (voll && e.typ === 'person') ? '' : TYPEN[e.typ];
  const kennung = [typ, merkmal].filter(Boolean).join(' · ');
  const zeilen = [voll, kennung, ...marken, tag?.bald, fruehere.length].filter(Boolean).length;
  return (
    <div className={zeilen > ZEILEN_UNTER_NAME ? 'wer eng' : 'wer'}>
      <Link className="person" href={`/versand/${e.id}`} prefetch={false} title={e.name}>{e.name}</Link>
      {voll && <span className="voll" title={voll}>{voll}</span>}
      {(kennung || marken.length > 0) && (
        <span className="art" title={[kennung, ...marken].filter(Boolean).join(' · ')}>
          {kennung && <span className={merkmal ? 'merkmal' : undefined}>{kennung}</span>}
          {marken.map((marke) => <span key={marke} className="kartenmarke">{marke}</span>)}
        </span>
      )}
      <Bald zeile={zeile} />
      {fruehere.length > 0 && <div title={`früher: ${fruehere.map(({ id, jahr }) => jahr ?? `Zeile ${id}`).join(', ')}`}><Fruehere zeile={zeile} /></div>}
    </div>
  );
}

const Name = ({ data }: Zelle) => data && (data.angaben ? <Kartenname zeile={data} angaben={data.angaben} /> : (
  <div>
    <Link className="person" href={`/versand/${data.e.id}`} prefetch={false} title={data.e.name}>{data.e.name}</Link>
    <span className="art">{TYPEN[data.e.typ]}</span>
    <Bald zeile={data} />
    <Fruehere zeile={data} />
  </div>
));

const Status = ({ data }: Zelle) => {
  if (!data) return null;
  const marke = <span className={`marke ${data.stand}`}>{ZUSTAENDE[data.stand]}</span>;
  return data.e.bezug?.fest ? <div>{marke}<small className="art">Karte steht fest</small></div> : marke;
};
const Verschickt = ({ data }: Zelle) => data && (zeitenVon(data).verschickt || LEER);
const Geoeffnet = ({ data }: Zelle) => data && (zeitenVon(data).geoeffnet || LEER);
const Aufrufe = ({ data }: Zelle) => data && (data.e.aufrufe || LEER);

const AntwortZelle = ({ data, context }: CustomCellRendererProps<Zeile, unknown, Kontext>) =>
  data && <div><Antwort zeile={data} onLies={context.onLies} /></div>;

const Kurzlink = ({ data }: Zelle) => data && <Linkangabe zeile={data} />;

const Sprache = ({ data, context }: CustomCellRendererProps<Zeile, unknown, Kontext>) =>
  data && <Sprachwechsel e={data.e} zustand={data.stand} onFrage={context.onFrage} onFehler={context.onFehler} />;

const Anlass = ({ data }: Zelle) => data && (data.angaben?.ohneAnlass ? LEER : anlassZu(data.anlass).name);

const Aussendung = ({ data }: Zelle) => data && (data.angaben?.aussendung ? <span className="aussendung" title={data.angaben.aussendung}>{data.angaben.aussendung}</span> : LEER);

/**
 * Wer die Karte löscht, landet auf der Zeile darunter. Welche das ist, hängt an der Sortierung und steht nur im Gitter. Gemerkt
 * wird sie bei jedem Klick, auch bei dem im Dialog: Danach ist diese Zeile weg.
 */
function Loeschen({ data, node, context }: CustomCellRendererProps<Zeile, unknown, Kontext>) {
  const nachbar = useRef<number | null>(null);
  if (!data) return null;
  const merke = () => {
    if (node.rowIndex === null) return;
    const nummer = [node.rowIndex + 1, node.rowIndex - 1]
      .map((stelle) => document.querySelector(`.rahmen [row-index="${stelle}"]`)?.getAttribute('row-id')).find(Boolean);
    nachbar.current = nummer ? Number(nummer) : null;
  };
  return (
    <span onClickCapture={merke}>
      <KarteLoeschen karte={loeschkarteZu(data)} onGeloescht={(text) => context.onGeloescht(text, data.e.id, nachbar.current)} />
    </span>
  );
}

const Geburtstag = ({ data }: Zelle) => data && (
  <div>
    {data.tag?.geburtstag || LEER}
    {data.tag && data.tag.teilt.length > 0 && <small className="art">teilt den Tag mit {data.tag.teilt.join(', ')}</small>}
  </div>
);

const InTagen = ({ data, context }: CustomCellRendererProps<Zeile, unknown, Kontext>) => data?.tag && (
  <div className="in-tagen">
    {data.tag.inTagen < 0 ? LEER : tageText(data.tag.inTagen)}
    <Folgekarte zeile={data} onFolgekarte={context.onFolgekarte} onFehler={context.onFehler} />
  </div>
);

const Notiz = ({ data }: Zelle) => data && <span className="notiz" title={data.e.notiz}>{data.e.notiz}</span>;
const Telefon = ({ data }: Zelle) => data && data.e.telefon;

/* ---------- Tastatur ---------- */

const BEDIENBAR = 'a[href], button, input, select:not(:disabled)';

/** Bei `true` hält sich AG Grid heraus, und der Browser geht zum nächsten Bedienelement derselben Zelle. */
function imInneren({ event }: SuppressKeyboardEventParams<Zeile>): boolean {
  if (!(event.target instanceof HTMLElement)) return false;
  // Pfeile, Eingabe und Leertaste gehören dem Auswahlfeld, sonst sprängen sie in die nächste Zelle.
  if (event.key !== 'Tab') return event.target instanceof HTMLSelectElement;
  const elemente = [...(event.target.closest('[role="gridcell"]')?.querySelectorAll<HTMLElement>(BEDIENBAR) ?? [])];
  const stelle = elemente.indexOf(event.target);
  return event.shiftKey ? stelle > 0 : stelle < elemente.length - 1;
}

/**
 * Ob die Antwort eine Schaltfläche ist, weiß nur die gezeichnete Zelle, denn sie misst ihren Text. AG Grid hält
 * genug Zeilen über den Rand hinaus bereit, die nächste steht beim Weitergehen also schon da.
 */
const ohneKnopf = ({ node }: SuppressNavigableCallbackParams<Zeile>) =>
  !document.querySelector(`.rahmen [row-id="${node.id}"] .zelle-antwort button`);

/* ---------- Spalten ---------- */

/** Stehen nur in der Übersicht der Geburtstage und lassen sich deshalb nicht von Hand ausblenden. */
type Tagesspalte = 'geburtstag' | 'inTagen';
const TAGESSPALTEN: readonly Tagesspalte[] = ['geburtstag', 'inTagen'];
const istTagesspalte = (spalte: string) => TAGESSPALTEN.some((id) => id === spalte);

/** Gibt es nur im neuen Datenmodell. */
type Kartenspalte = 'aussendung' | 'loeschen';
const KARTENSPALTEN: readonly Kartenspalte[] = ['aussendung', 'loeschen'];

type Spalte = 'karte' | 'name' | 'status' | 'verschickt' | 'geoeffnet' | 'aufrufe' | 'antwort' | 'kurzlink' | 'sprache' | 'anlass' | 'notiz' | 'telefon' | Tagesspalte | Kartenspalte;

/** AG Grid sortiert bei neuen Daten von selbst neu. Verglichen wird deshalb der gehaltene Stand, siehe zeilen.ts. */
const nach = (spalte: Sortierspalte): Pick<ColDef<Zeile>, 'sortable' | 'comparator'> => ({
  sortable: true,
  comparator: (_a, _b, x, y, absteigend) => (x.data && y.data ? vergleiche(spalte, x.data, y.data, absteigend) : 0),
});

// Ohne `field`: Sonst frischte AG Grid eine Zelle nur auf, wenn sich genau dieser eine Wert ändert.
//
// Name, Karte, Status und Kurzlink sind zusammen 640 px breit. So passen sie auch bei 720 px Fensterbreite ohne
// seitliches Rollen in die 656 px der Tabelle, selbst neben einer festen Bildlaufleiste. Der Name steht vor der Karte,
// weil Festgehaltenes immer außen liegt. Hielte man die Karte mit fest, bliebe neben dem Kurzlink kein Platz für Meldungen.
type Spaltenangabe = ColDef<Zeile> & { colId: Spalte; headerName: string };
const ALLE_SPALTEN: Spaltenangabe[] = [
  // Ist Festgehaltenes breiter als die Tabelle, lässt AG Grid es los oder sperrt mit `lockPinned` das seitliche Rollen.
  // Die Obergrenze verhindert beides: Bei 720 px bleibt daneben Platz für den breitesten Kurzlink.
  {
    colId: 'name', headerName: 'Name', width: 180, minWidth: 128, maxWidth: 288, pinned: 'left', lockPinned: true, cellRenderer: Name,
    suppressNavigable: false, ...nach('name'),
  },
  { colId: 'karte', headerName: 'Karte', width: 76, minWidth: 76, cellRenderer: Karte, suppressNavigable: false },
  { colId: 'status', headerName: 'Status', width: 120, minWidth: 120, cellRenderer: Status, ...nach('status') },
  {
    colId: 'kurzlink', headerName: 'Kurzlink', width: 264, minWidth: 264, maxWidth: 360, cellRenderer: Kurzlink, cellClass: 'zelle-kurzlink',
    suppressNavigable: ({ data }) => (data?.angaben ? !data.angaben.zeigbar || (!data.link && !data.fehlt) : !data?.link),
  },
  { colId: 'geburtstag', headerName: 'Geburtstag', width: 150, minWidth: 120, cellRenderer: Geburtstag, cellClass: 'zahl', ...nach('geburtstag') },
  { colId: 'inTagen', headerName: 'in … Tagen', width: 160, minWidth: 144, cellRenderer: InTagen, cellClass: 'zahl', suppressNavigable: ({ data }) => !data?.tag?.neuesJahr, ...nach('inTagen') },
  { colId: 'aussendung', headerName: 'Aussendung', width: 168, minWidth: 112, cellRenderer: Aussendung, ...nach('aussendung') },
  // Gleich nach dem Kurzlink und nie davor: Bis dorthin reicht, was ab 720 px ohne Rollen zu sehen sein muss.
  { colId: 'sprache', headerName: 'Sprache', width: 152, minWidth: 152, cellRenderer: Sprache, suppressNavigable: ({ data }) => !data || data.e.sprache === null || !laesstSichZeigen(data.e), ...nach('sprache') },
  // Solange es nur einen Anlass gibt, stünde in jeder Zeile dasselbe.
  ...(KARTENANLAESSE.length > 1
    ? [{ colId: 'anlass' as const, headerName: 'Anlass', width: 120, minWidth: 96, cellRenderer: Anlass, ...nach('anlass') }]
    : []),
  { colId: 'verschickt', headerName: 'Verschickt', width: 124, minWidth: 104, cellRenderer: Verschickt, cellClass: 'zahl', ...nach('verschickt') },
  { colId: 'geoeffnet', headerName: 'Geöffnet', width: 124, minWidth: 104, cellRenderer: Geoeffnet, cellClass: 'zahl', ...nach('geoeffnet') },
  {
    colId: 'aufrufe', headerName: 'Aufrufe', width: 96, minWidth: 96, cellRenderer: Aufrufe, cellClass: 'zahl rechts', headerClass: 'rechts',
    ...nach('aufrufe'),
  },
  {
    colId: 'antwort', headerName: 'Antwort', flex: 1, minWidth: 240, cellRenderer: AntwortZelle, cellClass: 'zelle-antwort',
    suppressNavigable: ohneKnopf, ...nach('antwort'),
  },
  { colId: 'notiz', headerName: 'Notiz', width: 192, minWidth: 96, cellRenderer: Notiz, ...nach('notiz') },
  { colId: 'telefon', headerName: 'Telefon', width: 168, minWidth: 96, cellRenderer: Telefon, cellClass: 'zahl' },
  // Ganz am Ende, damit niemand beim Kopieren daneben greift.
  { colId: 'loeschen', headerName: 'Löschen', width: 136, minWidth: 136, cellRenderer: Loeschen, suppressNavigable: false },
];

const SPALTEN = { alt: ALLE_SPALTEN.filter(({ colId }) => !KARTENSPALTEN.some((id) => id === colId)), neu: ALLE_SPALTEN };
type Modell = keyof typeof SPALTEN;

// Mit Tab erreichbar sind nur Zellen mit Bedienelementen, sonst hielte der Fokus auf jedem Status und jeder Zeit.
const JEDE_SPALTE: ColDef<Zeile> = { sortable: false, suppressMovable: true, suppressNavigable: true, suppressKeyboardEvent: imInneren };

/* ---------- Merken ---------- */

const SCHLUESSEL = 'versand-spalten';

type Spaltenstand = { versteckt: Spalte[]; breiten: ColumnSizeState[] };

const STANDARD: Spaltenstand = { versteckt: ['notiz', 'telefon'], breiten: [] };

/**
 * Standardbreiten vor Fassung 2. Gespeichert werden immer alle Breiten, auch wenn man nur eine Spalte ausblendet. Diese
 * Werte hat also meist niemand gewählt, und mit ihnen ragte der Kurzlink bei 720 px wieder aus der Tabelle.
 *
 * Die Spalten „Sprache“, „Anlass“ und „Aussendung“ kamen später dazu und brauchen keine neue Fassung: Gemerkt sind nur Breiten und Ausgeblendetes,
 * nie die Reihenfolge. Eine Spalte, die der Speicher nicht kennt, steht deshalb an ihrem Platz, sichtbar und in
 * Standardbreite.
 */
const FASSUNG = 2;
const FRUEHER: Partial<Record<Spalte, number>> = { name: 208, status: 128, kurzlink: 288 };

/**
 * Name lässt sich nicht ausblenden, sonst wüsste man nicht mehr, wessen Zeile man sieht. Ebenso „Löschen“: Wer die Spalte
 * vergessen hat, suchte den Knopf vergeblich.
 */
const waehlbare = (modell: Modell) => SPALTEN[modell].filter(({ colId }) => colId !== 'name' && colId !== 'loeschen' && !istTagesspalte(colId));

const istZahl = (wert: unknown, von: number, bis: number): wert is number => typeof wert === 'number' && wert >= von && wert <= bis;

/** Der Speicher gehört dem Browser und kann alles enthalten. Übernommen wird nur, was zu heutigen Spalten passt. */
function pruefeSpalten(roh: unknown, modell: Modell): Spaltenstand {
  if (typeof roh !== 'object' || roh === null) return STANDARD;
  const versteckt = 'versteckt' in roh ? roh.versteckt : null;
  const breiten = 'breiten' in roh ? roh.breiten : null;
  const alt = !('fassung' in roh) || roh.fassung !== FASSUNG;
  return {
    versteckt: Array.isArray(versteckt) ? waehlbare(modell).map(({ colId }) => colId).filter((id) => versteckt.includes(id)) : STANDARD.versteckt,
    breiten: !Array.isArray(breiten) ? [] : breiten.flatMap((eintrag: unknown): ColumnSizeState[] => {
      if (typeof eintrag !== 'object' || eintrag === null || !('colId' in eintrag)) return [];
      const spalte = SPALTEN[modell].find(({ colId }) => colId === eintrag.colId);
      const width = 'width' in eintrag && istZahl(eintrag.width, 40, 2000) ? eintrag.width : undefined;
      const flex = 'flex' in eintrag && istZahl(eintrag.flex, 0.01, 100) ? eintrag.flex : undefined;
      if (spalte && alt && width !== undefined && width === FRUEHER[spalte.colId]) return [];
      return spalte && (width ?? flex) !== undefined ? [{ colId: spalte.colId, width, flex }] : [];
    }),
  };
}

function leseSpalten(modell: Modell): Spaltenstand {
  try {
    return pruefeSpalten(JSON.parse(localStorage.getItem(SCHLUESSEL) ?? 'null'), modell);
  } catch {
    // Gesperrter Speicher oder kaputter Inhalt. Die Standardspalten genügen, eine Meldung hülfe niemandem.
    return STANDARD;
  }
}

function merkeSpalten({ sources, state }: StateUpdatedEvent<Zeile>) {
  if (!sources.includes('columnSizing') && !sources.includes('columnVisibility')) return;
  const stand = {
    fassung: FASSUNG,
    // Sind alle Spalten sichtbar, fehlt der Eintrag im Zustand ganz.
    versteckt: (state.columnVisibility?.hiddenColIds ?? []).filter((id) => !istTagesspalte(id)),
    breiten: state.columnSizing?.columnSizingModel ?? [],
  };
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(stand));
  } catch {
    // Gesperrter oder voller Speicher. Die Spalten gelten dann nur bis zum nächsten Laden.
  }
}

const alsZustand = ({ versteckt, breiten }: Spaltenstand, geburtstage: boolean): GridState => ({
  partialColumnState: true,
  columnVisibility: { hiddenColIds: [...versteckt, ...(geburtstage ? [] : TAGESSPALTEN)] },
  ...(breiten.length > 0 && { columnSizing: { columnSizingModel: breiten } }),
});

/* ---------- Tabelle ---------- */

const zeilenId = ({ data }: GetRowIdParams<Zeile>) => String(data.e.id);
const ZEILENKLASSEN = { 'neu-da': ({ data }: { data?: Zeile }) => data?.neu === true, bald: ({ data }: { data?: Zeile }) => data?.tag?.bald === true };
const benenne = ({ api }: GridReadyEvent<Zeile>) => api.setGridAriaProperty('label', 'Empfänger');

/** Schmaler als das passt der längste eigene Text von KurzLink nicht mehr in die Höhe der Zeile, in px. */
const MELDUNG_BREITE = 190;

/** So breit liegt die senkrechte Bildlaufleiste von AG Grid am rechten Rand über den Zeilen, in px. */
const LEISTE = 16;

type Kontext = { onLies: (id: number) => void } & Sprachmelder & Kartenmelder;

type Props = {
  /** Passend und in Startordnung. */
  zeilen: readonly Zeile[];
  onLies: (id: number) => void;
  /** Nach jeder neuen Sortierung. */
  onNeuOrdnen: () => void;
  /** Platz für „Spalten“ neben der Suche. */
  spaltenplatz: HTMLElement | null;
  /** Gezeigt werden nur Geburtstagskarten, dann kommen zwei Spalten dazu. */
  geburtstage: boolean;
  modell: Modell;
} & Sprachmelder & Kartenmelder;

export default function Tabelle({ zeilen, onLies, onNeuOrdnen, spaltenplatz, geburtstage, modell, onFrage, onFehler, onGeloescht, onFolgekarte }: Props) {
  const [anfang] = useState(() => leseSpalten(modell));
  const [initialState] = useState(() => alsZustand(anfang, geburtstage));
  const [versteckt, setVersteckt] = useState<ReadonlySet<Spalte>>(() => new Set(anfang.versteckt));
  const kontext = useMemo<Kontext>(() => ({ onLies, onFrage, onFehler, onGeloescht, onFolgekarte }), [onLies, onFrage, onFehler, onGeloescht, onFolgekarte]);
  const gitter = useRef<AgGridReact<Zeile>>(null);
  const rahmen = useRef<HTMLDivElement>(null);
  /** Richtung des letzten Tab: 1 vorwärts, -1 zurück, 0 heißt, der Fokus kam anders. */
  const richtung = useRef(0);

  // Ein neuer Filter oder eine neue Suche beginnt oben, sonst stünde man nach „neu“ mitten in der Auswahl. Erkannt am
  // Fokus: Wer in der Tabelle arbeitet, behält seine Stelle, auch wenn eine Zeile in Baserow gelöscht wurde.
  const bisher = useRef(zeilen);
  useEffect(() => {
    const da = new Set(zeilen.map(({ e }) => e.id));
    const losgelassen = bisher.current.some(({ e }) => !da.has(e.id));
    bisher.current = zeilen;
    if (losgelassen && da.size > 0 && !rahmen.current?.contains(document.activeElement)) gitter.current?.api?.ensureIndexVisible(0, 'top');
  }, [zeilen]);

  const neueId = zeilen.find((z) => z.neu)?.e.id;
  // Rollt nur. Der Fokus bleibt im Formular, damit gleich der nächste Name folgen kann.
  useEffect(() => {
    if (neueId === undefined) return;
    let bild = 0;
    const holeInSicht = (versuche: number) => {
      // Bei jedem Versuch neu: War die Tabelle leer, blendet AG Grid die Zeilen erst nach diesem Effekt wieder ein. Bis
      // dahin hat der Inhalt keine Höhe, und das Rollen bliebe bei 0 stehen. Ein Ereignis für das Einblenden gibt es nicht.
      gitter.current?.api?.ensureNodeVisible((node) => node.data?.e.id === neueId);
      // Ein niedriges Fenster rollt auch selbst. AG Grid zeichnet die Zeile erst ein paar Bilder später.
      const zeile = rahmen.current?.querySelector(`[row-id="${neueId}"]`);
      if (zeile) zeile.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      else if (versuche > 0) bild = requestAnimationFrame(() => holeInSicht(versuche - 1));
    };
    holeInSicht(60);
    return () => cancelAnimationFrame(bild);
  }, [neueId]);

  useEffect(() => {
    gitter.current?.api?.setColumnsVisible([...TAGESSPALTEN], geburtstage);
  }, [geburtstage]);

  const ordneNeu = useCallback(() => onNeuOrdnen(), [onNeuOrdnen]);

  /**
   * Meldungen von KurzLink erscheinen neben der Zelle, dort ist mehr Platz. Vor dem Klick steht nicht fest, auf
   * welcher Seite. Links endet er am festgehaltenen Namen, darunter verschwände die Meldung. Nur wenn Name und Kurzlink
   * breit gezogen sind, reicht er nirgends, dann steht sie über oder unter der Zeile. Außerdem rückt eine
   * angeschnittene Zeile ganz in Sicht, sonst wäre es auch ihre Meldung.
   */
  const schaffePlatz = useCallback(({ api, column, node, event }: CellClickedEvent<Zeile>) => {
    const flaeche = rahmen.current;
    const zelle = event?.target instanceof Element && event.target.closest('.zelle-kurzlink');
    if (!flaeche || !zelle) return;
    api.ensureNodeVisible(node);
    api.ensureColumnVisible(column);
    const name = api.getColumn('name')?.getActualWidth() ?? 0;
    const miss = () => {
      const [aussen, innen] = [flaeche.getBoundingClientRect(), zelle.getBoundingClientRect()];
      const [links, rechts] = [innen.left - aussen.left - name, aussen.right - innen.right - LEISTE];
      return { links, rechts, breite: Math.floor(Math.max(links, rechts)), unten: innen.top + innen.bottom < aussen.top + aussen.bottom };
    };
    let platz = miss();
    if (platz.breite < MELDUNG_BREITE) {
      // Gleich hinter den Namen gerollt, liegt aller Platz auf einer Seite.
      api.ensureColumnVisible(column, 'start');
      platz = miss();
    }
    const daneben = platz.rechts > platz.links ? 'rechts' : 'links';
    flaeche.dataset.meldung = platz.breite >= MELDUNG_BREITE ? daneben : platz.unten ? 'unten' : 'oben';
    flaeche.style.setProperty('--platz', `${platz.breite}px`);
  }, []);

  // AG Grid setzt den Fokus auf die ganze Zelle. Kam er mit Tab, geht er gleich weiter auf ihr Bedienelement.
  const inDieZelle = (ev: FocusEvent<HTMLElement>) => {
    const zelle = ev.target;
    const weg = richtung.current;
    if (!weg || zelle.role !== 'gridcell') return;
    const springe = () => {
      const elemente = zelle.querySelectorAll<HTMLElement>(BEDIENBAR);
      elemente[weg < 0 ? elemente.length - 1 : 0]?.focus();
      return elemente.length > 0;
    };
    // Eine gerade erst in Sicht gerollte Zelle bekommt den Fokus, bevor ihr Inhalt gezeichnet ist.
    if (!springe()) requestAnimationFrame(() => { if (document.activeElement === zelle) springe(); });
  };

  const vonAussen = useCallback(({ fromBottom }: FocusGridInnerElementParams<Zeile>) => {
    if (fromBottom) richtung.current = -1;
    return false;
  }, []);

  const schalteSpalte = (spalte: Spalte, an: boolean) => {
    setVersteckt((bisher) => new Set(an ? [...bisher].filter((id) => id !== spalte) : [...bisher, spalte]));
    gitter.current?.api.setColumnsVisible([spalte], an);
  };

  return (
    <div
      ref={rahmen}
      className="rahmen"
      onKeyDownCapture={(ev) => { richtung.current = ev.key !== 'Tab' ? 0 : ev.shiftKey ? -1 : 1; }}
      onPointerDownCapture={() => { richtung.current = 0; }}
      onFocus={inDieZelle}
    >
      {spaltenplatz && createPortal(<Spaltenwahl spalten={waehlbare(modell)} versteckt={versteckt} onSchalte={schalteSpalte} />, spaltenplatz)}
      <AgGridReact<Zeile>
        ref={gitter}
        theme={THEMA}
        // In einer Ebene für sich gewinnen versand.css und tabelle.css immer, gleich wie genau AG Grid auswählt.
        themeCssLayer="ag-grid"
        icons={ZEICHEN}
        localeText={TEXTE}
        // Nur der Typ ist enger: AG Grid verlangt ein änderbares Array, ändert es aber nicht.
        rowData={zeilen as Zeile[]}
        columnDefs={SPALTEN[modell]}
        defaultColDef={JEDE_SPALTE}
        context={kontext}
        getRowId={zeilenId}
        rowHeight={112}
        rowClassRules={ZEILENKLASSEN}
        initialState={initialState}
        enableCellTextSelection
        suppressMultiSort
        suppressDragLeaveHidesColumns
        // Sonst baute waagerechtes Rollen Zellen ab, und eine Meldung ginge verloren.
        suppressColumnVirtualisation
        animateRows={false}
        focusGridInnerElement={vonAussen}
        onGridReady={benenne}
        onStateUpdated={merkeSpalten}
        onSortChanged={ordneNeu}
        onCellClicked={schaffePlatz}
      />
    </div>
  );
}

/** Eigenes kleines Menü, AG Grid hat eine Spaltenauswahl nur in der Bezahlfassung. */
function Spaltenwahl({ spalten, versteckt, onSchalte }: { spalten: readonly Spaltenangabe[]; versteckt: ReadonlySet<Spalte>; onSchalte: (spalte: Spalte, an: boolean) => void }) {
  const [offen, setOffen] = useState(false);
  const menue = useId();
  const knopf = useRef<HTMLButtonElement>(null);
  const huelle = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!offen) return;
    const druecke = (ev: PointerEvent) => {
      if (ev.target instanceof Node && !huelle.current?.contains(ev.target)) setOffen(false);
    };
    // Am Dokument, denn Safari gibt einem angeklickten Knopf keinen Fokus. Escape käme sonst nicht hier an.
    const taste = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      setOffen(false);
      knopf.current?.focus();
    };
    document.addEventListener('pointerdown', druecke);
    document.addEventListener('keydown', taste);
    return () => {
      document.removeEventListener('pointerdown', druecke);
      document.removeEventListener('keydown', taste);
    };
  }, [offen]);

  return (
    <div
      ref={huelle}
      // Wer mit Tab weitergeht, soll nicht unter dem offenen Menü landen.
      onBlur={(ev) => { if (ev.relatedTarget && !ev.currentTarget.contains(ev.relatedTarget)) setOffen(false); }}
    >
      <button ref={knopf} type="button" className="taste" aria-expanded={offen} aria-controls={menue} onClick={() => setOffen(!offen)}>
        Spalten
      </button>
      <div id={menue} className="spaltenwahl" role="group" aria-label="Sichtbare Spalten" hidden={!offen}>
        {spalten.map(({ colId, headerName }) => (
          <label key={colId}>
            <input type="checkbox" checked={!versteckt.has(colId)} onChange={(ev) => onSchalte(colId, ev.target.checked)} />
            {headerName}
          </label>
        ))}
      </div>
    </div>
  );
}
