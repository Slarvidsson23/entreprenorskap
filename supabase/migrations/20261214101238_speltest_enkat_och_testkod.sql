-- Steg 4: frivillig enkät efter spelet och en testkod som märker en speltestomgång.
-- Båda är anonyma. Testkoden kommer från länken (?test=pilot1) och identifierar omgången, inte personen.

alter table public.playthroughs
  add column if not exists survey jsonb,
  add column if not exists cohort text;

alter table public.playthroughs
  drop constraint if exists playthroughs_cohort_format,
  add constraint playthroughs_cohort_format check (cohort is null or cohort ~ '^[a-z0-9-]{1,32}$'),
  drop constraint if exists playthroughs_survey_size,
  add constraint playthroughs_survey_size check (survey is null or pg_column_size(survey) < 2000);

create index if not exists playthroughs_cohort_idx on public.playthroughs (cohort);

comment on column public.playthroughs.survey is 'Frivillig enkät efter spelet: skalfrågor 1–5 och en grov bakgrundsfråga. Inga personuppgifter.';
comment on column public.playthroughs.cohort is 'Testkod för en speltestomgång, från länken. Identifierar omgången, inte personen.';
