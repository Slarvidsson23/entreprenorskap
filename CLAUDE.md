# Instruktioner för Claude i det här repot

Entreprenörskapslyftet är ett webbaserat textdrama på svenska för vuxna som funderar på att starta företag. Claude bygger spelet; teamet fattar beslut, speltestar och ordnar sakkunnig granskning. Projektplan, beslut och utvecklingsdokument finns i claude.ai-projektet "Entreprenörskapslyftet" (bland annat `claude/projektplan-och-beslut.md`). Läs dem innan större ändringar.

## Regler som inte får brytas

- **Pengar är heltal i öre.** Använd `kr()` och `formatKr()` i `src/engine/core.ts`. Aldrig flyttal för belopp.
- **Simuleringen är deterministisk.** Samma spår, profil, val och frö ger exakt samma utfall. All slump går via `rng(seed)` / `makeWorld()`; aldrig `Math.random()` i `src/engine/`.
- **En faktura är inte kassa.** Fordringar ligger i `receivables`, aldrig som kassahändelser.
- **Inga affärshändelser på lördag eller söndag.** Dag 0 är torsdag; dag 2, 3, 9, 10 och 16 är helg. Testerna kontrollerar detta.
- **Genererade dokument redigeras inte för hand.** Ändra i koden och kör `npm run docs`. Uppdatera sedan motsvarande dokument i claude.ai-projektet.
- **Texter följer `docs/stilguide.md`**: andra person, presens, korta meningar, konkreta föremål, berättaren värderar inte, siffror med enhet.
- **Inga personuppgifter samlas in.** Insamlingen i `src/data/telemetry.ts` är frivillig och anonym; ändra den inte till att samla namn, mejl eller annat som identifierar spelaren.

## Arbetssätt

- Kör `npm run check` före varje commit. Alla tester ska gå igenom.
- Spela igenom ändrade vyer i en headless webbläsare (Playwright) i dator- och mobilformat innan de publiceras.
- Arbeta på en gren och öppna en pull request mot `main`, om inte användaren säger något annat. Användaren har godkänt (2026-12-14) att Claude skapar pull requests och gör ändringar i Supabase-projektet. Sammanslagning till `main` görs av användaren, eller av Claude när användaren godkänt just den sammanslagningen.
- Prototypen publiceras också som claude.ai-artefakt med slug `52017eda-99c0-4e4b-9449-4f116b946854`. Bygg den med `SUPABASE_URL="" npm run build`, eftersom den versionen inte kan nå Supabase, och republicera `dist/index.html`. Den riktiga speltestversionen ligger på GitHub Pages.

## Supabase

Projektreferens `itwpwnvpjbzlitfjrdfo`. Schemaändringar görs som nya filer i `supabase/migrations/` med tidsstämpel i namnet; ändra aldrig en migrering som redan körts. Om en migrering körs via Supabase-connectorn får den en ny version i databasen: döp om filen så att tidsstämpeln stämmer med `list_migrations`. Anon-rollen får bara `INSERT` på `playthroughs`. Använd aldrig service_role-nyckeln i webbsidan.
