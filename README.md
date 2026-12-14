# Entreprenörskapslyftet

Ett webbaserat textdrama om att bygga ett företag. Spelaren fattar beslut i scener, förutser följderna och jämför sedan med vad som faktiskt hände i kassan, i relationerna och i löftena till andra. Målgrupp: vuxna som funderar på att starta, eller just har startat, ett företag, till exempel forskare med ett resultat som kan kommersialiseras.

**Status:** steg 1, en spelbar torsdag ("Vad gör du före klockan 16?") i tre branscher: digitalt beslutsstöd, livsmedel och medicinteknik.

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
src/engine/content.ts   de tre spårens texter och följder
src/engine/common.ts    gemensamma texter (styrelse, samtal, förutsägelse)
src/ui/                 webbgränssnittet (en HTML-mall och app.ts)
src/data/telemetry.ts   frivillig, anonym insamling av genomspel till Supabase
supabase/migrations/    databasschema
docs/                   stilguide samt genererad ekonomimodell och scenpaket
tests/                  automatiska tester
```

## Supabase

Projekt: `itwpwnvpjbzlitfjrdfo`. Tabellen `playthroughs` tar emot genomspel som spelaren själv väljer att skicka från veckobrevet. Den publika anon-nyckeln får bara lägga till rader (RLS); läsning sker i Supabase med inloggat konto eller service-nyckel.

- Bygg med insamling: sätt `SUPABASE_URL` och `SUPABASE_ANON_KEY` (se `.env.example`). Utan dem byggs spelet utan insamling och knappen syns inte.
- Migreringar: körs av `.github/workflows/supabase.yml` när hemligheterna `SUPABASE_ACCESS_TOKEN` och `SUPABASE_DB_PASSWORD` finns, eller manuellt med `supabase db push`.
- Prototypen som publiceras på claude.ai kan inte nå Supabase (sidans säkerhetsregler blockerar anrop till andra adresser). Insamling kräver egen publicering, till exempel GitHub Pages.

## Publicering

`.github/workflows/deploy.yml` publicerar `dist/` på GitHub Pages när repovariabeln `PAGES_ENABLED` är `true` och Pages är inställt på källan "GitHub Actions". Repovariablerna `SUPABASE_URL` och `SUPABASE_ANON_KEY` slår på insamlingen i den publicerade versionen.

## Underlag

Utvecklingsdokumentet, projektplanen och besluten finns i claude.ai-projektet "Entreprenörskapslyftet". Allt innehåll i spelet är fiktivt.
