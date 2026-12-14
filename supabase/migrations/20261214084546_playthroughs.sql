-- Entreprenörskapslyftet: anonyma speltestresultat.
-- Spelaren skickar ett genomspel frivilligt från veckobrevet. Inga namn, mejl eller inloggning.
-- Den publika (anon) nyckeln får bara lägga till rader, aldrig läsa, ändra eller ta bort.

create table if not exists public.playthroughs (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  client_id     uuid not null,
  app_version   text not null check (char_length(app_version) <= 40),
  track         text not null check (track in ('livsmedel', 'medtech', 'digital')),
  profile       text not null check (profile in ('forskare', 'bransch')),
  seed          bigint not null,
  choices       jsonb not null,
  prediction    jsonb,
  outcome       jsonb not null,
  comment       text check (comment is null or char_length(comment) <= 1000),
  constraint playthroughs_payload_size check (pg_column_size(choices) + pg_column_size(outcome) < 20000)
);

comment on table public.playthroughs is 'Frivilligt inskickade genomspel från speltest. Anonyma; client_id är ett slumpat id per webbläsare.';

create index if not exists playthroughs_created_at_idx on public.playthroughs (created_at);
create index if not exists playthroughs_track_idx on public.playthroughs (track);

alter table public.playthroughs enable row level security;

revoke all on public.playthroughs from anon, authenticated;
grant insert on public.playthroughs to anon;

drop policy if exists "anon får lägga till genomspel" on public.playthroughs;
create policy "anon får lägga till genomspel"
  on public.playthroughs for insert to anon
  with check (true);
