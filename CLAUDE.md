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

## Arkitektur

- `src/engine/sim.ts` räknar fram hela utfallet ur spelarens val. `src/engine/campaign.ts` håller spelet som en lista av kommandon; tillståndet återskapas alltid med `replay()`, och listan är sparfilen. Ändra inte betydelsen av ett befintligt kommando utan att höja `SAVE_VERSION`.
- **Varje kassapost har `known`: dagen grundaren får veta om den.** Poster som beror på hur omvärlden blev ska ha `known` satt till den dagen, annars läcker framtiden i prognosen. Testerna i `tests/campaign.test.ts` kontrollerar att det som syns fram till i dag stämmer och att senare beslut aldrig ändrar det som redan hänt.
- `say()` sätter dagen för efterföljande `rel()`, `settle()` och `medal()`. Skriv följden innan relationsändringen den förklarar.
- **Säsong 1 har fyra kapitel** (`src/engine/season.ts`): kapitel 1 i `kapitel1.ts`, kapitel 2 i `content.ts`, kapitel 3 och 4 i `kapitel3.ts` och `kapitel4.ts`. Varje kapitel är dag 0–14. `carryFrom()` för över kassa, poster efter dag 14 (flyttade 14 dagar), fordringar, lån, flaggor, åtaganden, ägande och relationer. Motpartens relation följer bara med om det är samma person. Använd flaggor (`c.flag`) för att ett beslut ska få följder i ett senare kapitel, och `baseFor`/`onStart` för att läsa dem.
- Förfallodagar för fordringar och lån ska ligga på vardagar även efter dag 14. Testerna kontrollerar det.
- **Fordringar och lån är objekt med stabilt id** (`Receivable.id`, `Debt.id`). Betalningen är en kassapost med `ref` till objektet. En såld faktura ersätter sin betalning (`voided`), och ett lån räknas som obetalt tills återbetalningen faktiskt är gjord (`outstandingDebts`, `debtDueDay`). Skapa dem alltid via `c.receivable()` och `c.debt()`.
- **En kalender**: `src/engine/calendar.ts` ger säsongsvecka, klockslag och Hedvigs frånvaro per kapitel. Skriv inga veckor eller dagar för hand i vyerna.
- **Innehållsversioner** (`src/engine/version.ts`): en ny scen som kan stoppa spelet får `since` med den innehållsversion den infördes i, så att äldre sparfiler spelas upp med sina egna regler. Lägg till en ny version i `CONTENTS` och nya fixturer när innehållet ändras. Se `docs/sparfil.md`.
- **Fredagens möte** visas sida vid sida (`src/engine/compare.ts`): pengar till dag 14 och 30/60/90 dagar mot att avstå, åtaganden och beslutsrätt. Ge alternativ som ändrar vem som bestämmer ett `control`-fält. Återkommande intäkter och kostnader läggs med `c.recurring()`, men bara i kapitel 4 eller när nästa kapitel inte redan räknar med flödet i `baseFor`.
- **Grundarens vardag** (`LIFE` i `src/engine/common.ts`): heltid, deltid, studier eller omsorg. Den sätter hushållets buffert i kapitel 1, antalet spelblock före 16 (`blocksFor`) och om hämtningen måste ordnas. Fältet `life` i sparfilen saknas för heltid.
- **Efter säsongen** (`src/engine/after.ts`): kalender för de 90 dagarna efter vecka 9 med ägare och belopp, åtaganden som gäller hela perioden och signaler om leveransen håller. Räknas bara ur utfallet.
- **Övningsmotorn** (`src/engine/exercises.ts`, `src/ui/exercises.ts`, `docs/handledarguide.md`): uppgifter med lärandemål, underlag med källa per uppgift, stöd i tre nivåer, låsta försök och regelbaserad bedömning 0–2 per kriterium. Samma svar ska ge samma omdöme, utan språkmodell. Inget i övningarna påverkar säsongens kassa eller sparfil; försök sparas i en egen nyckel. Siffror i övningar som påstår något om simuleringen ska testas mot simuleringen (se `tests/exercises.test.ts`). Perspektiv (investerare, ordförande, stödaktör, coach) öppnas från säsongen med ett underlag byggt av det grundaren vet.
- **Säsong 0** (`src/engine/origin.ts`, `src/ui/season0.ts`): åtta scener som bygger grundaren. Valen sparas som `origin` i sparfilen och ger spår, profil, vardag, flaggor, hushållets buffert och Alex utgångsläge i kapitel 1. Följderna i säsong 1 är förfrågningar och händelser utan val (`happeningsFor`) som bara finns om flaggan finns, alla med `since: "sasong-1.2"`. Alex och barnet finns i alla genomspel; säsong 0 ändrar hur Alex ser på bolaget, inte att Alex finns. Löftet till dig själv bryts högst en gång per säsong (`breakSelf` i `sim.ts`).
- **Margit** (`src/engine/mentor.ts`, `src/ui/companion.ts`): mentorn. Minst fem historier per tema, var och en med en tolkning. Hon påverkar inte simuleringen. I den guidade starten (`guideFor`) talar hon klarspråk: gör nu, varför, titta efter. Historier som antyder en raritet har `hint`.
- **Rekryteringen** (`src/engine/recruit.ts`): kapitel 3 och 4 i alla spår. Kandidaternas dolda egenskaper bestäms av fröet (`traits`). Lön läggs med `c.recurring` i kapitel 4 från första arbetsdagen efter uppsägningstiden, alltid en måndag.
- **Rariteter** (`src/engine/rarities.ts`): sällsynta förfrågningar. En raritet räknas som hittad när förfrågan har visat sig fram till dagen spelaren befinner sig på, aldrig ur framtida dagar i utfallet. Samlingen sparas i en egen nyckel i webbläsaren.
- **Förfrågningar som beror på läget**: `textFor` och `optionsFor` får bara läsa det som är känt den dagen. En förfrågan som läggs till eller tas bort får `since` eller `until`. En förfrågan får aldrig lägga en utbetalning samma dag som den visas; kassakrisen den dagen är redan avgjord.
- **Ordlistan** (`src/ui/glossary.ts`): varje begrepp har vad det betyder och vad det förändrar för spelaren. `SCENE_TERMS` anger två eller tre nyckelbegrepp per scen, med hur de syns just där.
- **Rollövningen** (`src/engine/roleplay.ts`, `src/ui/roleplay.ts`, `docs/rollovning.md`) är fristående och rör inte säsongens sparfil.
- **Lagringen** ligger i `src/ui/storage.ts`: ett aktivt genomspel med id och revision, ett arkiv med de tolv senaste och utkast till formulär. Allt som ersätter ett genomspel ska gå via `replaceWith()`/`confirmReplace()` i `app.ts` så att det gamla hamnar i arkivet. Sparfiler från publicerade versioner ligger i `tests/fixtures/` och ska fortsätta gå att spela upp; ändra dem aldrig.

## Arbetssätt

- Kör `npm run check` före varje commit. Alla tester ska gå igenom.
- Spela igenom ändrade vyer i en headless webbläsare (Playwright) i dator- och mobilformat innan de publiceras. `npm run e2e` kör webbläsartestet i `e2e/smoke.mjs` (320, 640, 844×390 och 1280 pixlar, fokus, tangentbord, axe-core med färgkontrast, rollövningen i alla roller); lokalt kan `CHROMIUM_PATH` peka på en befintlig Chromium.
- Arbeta på en gren och öppna en pull request mot `main`, om inte användaren säger något annat. Användaren har godkänt (2026-12-14) att Claude skapar pull requests och gör ändringar i Supabase-projektet. Användaren har också godkänt (2026-12-14) att Claude slår ihop sina egna pull requests till `main` när alla tester är gröna.
- Prototypen publiceras också som claude.ai-artefakt med slug `52017eda-99c0-4e4b-9449-4f116b946854`. Bygg den med `SUPABASE_URL="" npm run build`, eftersom den versionen inte kan nå Supabase, och republicera `dist/index.html`. Den riktiga speltestversionen ligger på GitHub Pages.

## Supabase

Projektreferens `rixiftltsgzfacqtnuxt`, som sedan 2026-12-16 delas med Ledarskapsspelet (det tidigare egna projektet `itwpwnvpjbzlitfjrdfo` är nedlagt). Spelets tabell är `public.playthroughs`; rör inte Ledarskapsspelets tabeller, funktioner eller edge functions. Migreringshistoriken delas, så kör aldrig `supabase db push` härifrån. Schemaändringar görs som nya filer i `supabase/migrations/` med tidsstämpel i namnet och körs via Supabase-connectorn; döp om filen så att tidsstämpeln stämmer med `list_migrations`. Ändra aldrig en migrering som redan körts. Anon-rollen får bara `INSERT` på `playthroughs`. Använd aldrig service_role-nyckeln i webbsidan.
