-- Grundschema für die Grußkarten: Personen und Karten getrennt.
-- Stand 25.12.2026. Ausführen im SQL-Editor des Projekts „greeting cards“ oder über die Supabase-CLI.
--
-- Zugriff: Nur der Server der App liest und schreibt, mit dem geheimen Schlüssel.
-- Row Level Security ist an und es gibt keine Regeln. Über die öffentliche Schnittstelle
-- ist deshalb keine Zeile zu sehen, auch nicht mit dem öffentlichen Schlüssel.

-- ---------------------------------------------------------------------------
-- Personen: wem die Karten gelten
-- ---------------------------------------------------------------------------
create table public.personen (
  id         bigint generated always as identity primary key,
  name       text        not null check (char_length(btrim(name)) between 1 and 80),
  typ        text        not null default '' check (typ in ('', 'person', 'familie')),
  -- Leer heißt Deutsch. Gebraucht ab Version 2.0, Stufe 2.
  sprache    text        not null default '' check (sprache in ('', 'de', 'en', 'es')),
  telefon    text        not null default '' check (char_length(telefon) <= 40),
  -- Link zur Person, Futter für die KI. Erscheint nie auf einer Karte.
  link       text        not null default '' check (char_length(link) <= 300),
  -- Thorstens private Notiz. Erscheint nie auf einer Karte.
  notiz      text        not null default '' check (char_length(notiz) <= 2000),
  angelegt   timestamptz not null default now(),
  geaendert  timestamptz not null default now()
);

comment on table public.personen is 'Empfänger der Grußkarten. Eine Person kann mehrere Karten haben.';

-- ---------------------------------------------------------------------------
-- Karten: eine Karte je Person und Anlass, mit eigenem Kurzlink
-- ---------------------------------------------------------------------------
create table public.karten (
  id                bigint generated always as identity primary key,
  person_id         bigint      not null references public.personen (id) on delete restrict,
  anlass            text        not null default 'weihnachten' check (anlass ~ '^[a-z]{3,20}$'),
  -- Kurzcode im Link. Leer, bis die App ihn vergibt.
  kuerzel           text        unique check (kuerzel ~ '^[a-z0-9-]{3,60}$'),
  -- Kürzel aus der Zeit vor den Kurzlinks. Verschickte Links verweisen noch darauf.
  kuerzel_alt       text        unique check (kuerzel_alt ~ '^[a-z0-9-]{3,60}$'),
  -- Leer heißt Standardtext.
  anschreiben       text        not null default '' check (char_length(anschreiben) <= 2000),
  gruss             text        not null default '' check (char_length(gruss) <= 2000),
  -- Gestaltung der Karte, bisher JSON im Baserow-Feld „Karte“.
  einstellung       jsonb       not null default '{}'::jsonb check (jsonb_typeof(einstellung) = 'object'),
  -- '' (neu), 'Link kopiert', 'verschickt'. Alte Zeilen können 'angeschrieben' tragen.
  status            text        not null default '' check (char_length(status) <= 40),
  angeschrieben     timestamptz,
  geoeffnet         timestamptz,
  aufrufe           integer     not null default 0 check (aufrufe >= 0),
  danke             timestamptz,
  -- Nachricht des Empfängers. Bisher stand alles in einem Feld, siehe lib/antwort.ts.
  antwort           text        not null default '' check (char_length(antwort) <= 2000),
  antwort_zeit      timestamptz,
  -- Schreibvorgänge der letzten Stunde in Sekunden seit 1970, für die Mengenbegrenzung.
  antwort_vorgaenge bigint[]    not null default '{}',
  -- Zeilennummer in Baserow. Nur für den Umzug, damit die Kopie wiederholbar ist. Danach entfernen.
  baserow_id        bigint      unique,
  angelegt          timestamptz not null default now(),
  geaendert         timestamptz not null default now()
);

comment on table public.karten is 'Eine Grußkarte: Gestaltung, Kurzlink und was mit ihr geschah.';

create index karten_person_idx on public.karten (person_id);
create index karten_anlass_idx on public.karten (anlass);

-- ---------------------------------------------------------------------------
-- Zeitpunkt der letzten Änderung
-- ---------------------------------------------------------------------------
create function public.setze_geaendert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.geaendert := now();
  return new;
end;
$$;

create trigger personen_geaendert before update on public.personen
  for each row execute function public.setze_geaendert();

create trigger karten_geaendert before update on public.karten
  for each row execute function public.setze_geaendert();

-- ---------------------------------------------------------------------------
-- Aufruf zählen, in einem Schritt. Zwei gleichzeitige Aufrufe zählen beide.
-- Liefert die Zahl der getroffenen Karten: 0 heißt, das Kürzel gibt es nicht.
-- ---------------------------------------------------------------------------
create function public.zaehle_aufruf(p_kuerzel text)
returns integer
language sql
set search_path = ''
as $$
  with getroffen as (
    update public.karten
       set aufrufe   = aufrufe + 1,
           geoeffnet = coalesce(geoeffnet, now())
     where kuerzel = p_kuerzel or kuerzel_alt = p_kuerzel
    returning 1
  )
  select count(*)::integer from getroffen;
$$;

-- ---------------------------------------------------------------------------
-- Herzschlag: eine Zeile, die ein regelmäßiger Aufruf fortschreibt.
-- Im Free-Tarif hält Supabase Projekte ohne Aktivität an.
-- ---------------------------------------------------------------------------
create table public.herzschlag (
  id      smallint    primary key default 1 check (id = 1),
  zuletzt timestamptz not null default now(),
  zaehler bigint      not null default 0
);

insert into public.herzschlag (id) values (1);

create function public.bleib_wach()
returns timestamptz
language sql
set search_path = ''
as $$
  update public.herzschlag
     set zuletzt = now(), zaehler = zaehler + 1
   where id = 1
  returning zuletzt;
$$;

-- ---------------------------------------------------------------------------
-- Zugriff sperren: Row Level Security an, keine Regeln, keine Rechte für die
-- öffentlichen Rollen. Der geheime Schlüssel des Servers umgeht RLS.
-- ---------------------------------------------------------------------------
alter table public.personen   enable row level security;
alter table public.karten     enable row level security;
alter table public.herzschlag enable row level security;

revoke all on table public.personen, public.karten, public.herzschlag from anon, authenticated;

revoke execute on function public.zaehle_aufruf(text) from public, anon, authenticated;
revoke execute on function public.bleib_wach()        from public, anon, authenticated;
revoke execute on function public.setze_geaendert()   from public, anon, authenticated;

grant execute on function public.zaehle_aufruf(text) to service_role;
grant execute on function public.bleib_wach()        to service_role;
