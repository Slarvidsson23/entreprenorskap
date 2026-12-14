-- Granskning 0.4.0: ett stabilt id per inskick, så att samma genomspel inte kan skickas två gånger.
-- Id:t slumpas i webbläsaren per genomspel och kapitel. Det identifierar inskicket, inte personen.
alter table public.playthroughs
  add column if not exists submission_id uuid;

create unique index if not exists playthroughs_submission_id_key on public.playthroughs (submission_id);

comment on column public.playthroughs.submission_id is 'Slumpat id per inskick (genomspel och kapitel). Hindrar dubbletter. Identifierar inte personen.';
