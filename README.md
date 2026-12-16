# Entreprenörskapslyftet

Ett webbaserat textdrama om att bygga ett företag. Spelaren fattar beslut i scener, förutser följderna och jämför sedan med vad som faktiskt hände i kassan, i relationerna och i löftena till andra. Målgrupp: vuxna som funderar på att starta, eller just har startat, ett företag, till exempel forskare med ett resultat som kan kommersialiseras.

**Status:** säsong 1 (0.8.0): säsong 0 som bygger grundaren i åtta scener, mentorn Margit med 75 historier, guidad start i alla spår där Margit talar klarspråk, rekrytering i kapitel 3 och 4 i alla spår, och sex rariteter. Tidigare (0.7.0): övningsmotor med guidad start, affärsidékort, pitch till fem mottagare, testlogg och rekrytering, byt perspektiv i säsongen, handledarvy. Tidigare (0.6.0): grundarens vardag vid start, hoppa till nästa beslut, 90 dagar efter säsongen med ägare, egna beslut för alla sju roller i rollövningen. Tidigare (0.5.0): rollövningen "Pengar, kontroll och nästa bevis", fredagens möte sida vid sida med 30/60/90 dagar och beslutsrätt, lärandekvitto, jämförelse mellan original och omspel, innehållsversioner för sparfiler. Tidigare (0.4.1): åtta spelveckor i fyra kapitel. 0.4.1 åtgärdar den externa granskningen av 0.4.0: arkiv för tidigare genomspel, ärlig sparstatus, import på startsidan, skydd mot två flikar, en kalender för hela säsongen, första kassagap i prognosen, fordringar och lån som följer med som egna poster, och mobilvy ned till 320 pixlar. Tidigare: steg 3. Två spelveckor i tre branscher (digitalt beslutsstöd, livsmedel och medicinteknik): torsdagens beslut före klockan 16, veckan dag för dag med kassakriser och förfrågningar från andra människor, och fredagens möte i vecka 4. Beloppen bygger på svenska exempel från 2026 (se `docs/ekonomiskt-underlag.md`). Spelet sparas automatiskt och kan exporteras som sparfil.

## Kom igång

```bash
npm ci
npm run check     # typkontroll, tester och bygge
open dist/index.html
```

| Kommando | Gör |
|---|---|
| `npm run build` | Bygger hela spelet till en fil, `dist/index.html` |
| `npm test` | Kör alla tester, bland annat utvecklingsdokumentets räkneexempel och alla valkombinationer |
| `npm run docs` | Genererar `docs/ekonomimodell.md` och `docs/scenpaket-fore-klockan-16.md` ur koden |

## Struktur

```
src/engine/core.ts      pengar i heltalsören, seedad slump, huvudbok, ägartabell
src/engine/sim.ts       omvärld, kunskapsläge, simulering, poängsättning av förutsägelser
src/engine/campaign.ts  kampanjen som kommandolista: replay, sparfil, spola tillbaka
src/engine/content.ts   de tre spårens texter och följder
src/engine/common.ts    gemensamma texter (styrelse, samtal, förutsägelse)
src/ui/                 webbgränssnittet (en HTML-mall och app.ts)
src/data/telemetry.ts   frivillig, anonym insamling av genomspel till Supabase
supabase/migrations/    databasschema
docs/                   stilguide samt genererad ekonomimodell och scenpaket
tests/                  automatiska tester
```

## Supabase

Projekt: `rixiftltsgzfacqtnuxt` (delas med Ledarskapsspelet sedan 2026-12-16 för att spara kostnad; det tidigare egna projektet `itwpwnvpjbzlitfjrdfo` är nedlagt). Tabellen `public.playthroughs` (plural; Ledarskapsspelets egen tabell heter `playthrough`) tar emot genomspel som spelaren själv väljer att skicka från veckobrevet. Den publika anon-nyckeln får bara lägga till rader (RLS); läsning sker i Supabase med inloggat konto eller service-nyckel.

- Bygget använder projektets adress och publika nyckel som standard (`build.mjs`). Sätt `SUPABASE_URL=""` för ett bygge utan insamling; då syns inte knappen.
- Tabellen skapades 2026-12-14 (migreringarna i `supabase/migrations/`) och återskapades i det delade projektet 2026-12-16 som en samlad migrering, `entreprenorsspelet_playthroughs`. Projektets migreringshistorik delas med Ledarskapsspelet, så kör aldrig `supabase db push` från det här repot mot det: lägg nya schemaändringar som nya filer i `supabase/migrations/` och kör dem via Supabase-connectorn. Arbetsflödet `.github/workflows/supabase.yml` körs därför bara för hand.
- Prototypen som publiceras på claude.ai kan inte nå Supabase (sidans säkerhetsregler blockerar anrop till andra adresser). Insamling kräver egen publicering, till exempel GitHub Pages.

## Publicering

`.github/workflows/deploy.yml` publicerar `dist/` på GitHub Pages vid varje push till `main`. Pages måste vara inställt på källan "GitHub Actions" under Settings → Pages. Adress: https://slarvidsson23.github.io/entreprenorskap/

## Underlag

Utvecklingsdokumentet, projektplanen och besluten finns i claude.ai-projektet "Entreprenörskapslyftet". Allt innehåll i spelet är fiktivt.
