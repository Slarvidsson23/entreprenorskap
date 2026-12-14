# Sparfilen

En sparfil är en JSON-fil med spelarens val. Tillståndet räknas alltid fram på nytt genom att spela upp valen (`replay()` i `src/engine/campaign.ts`). Filen innehåller inga personuppgifter.

## Schema (version 4)

| Fält | Typ | Innebörd |
|---|---|---|
| `v` | tal | Filformatets version. Höjs bara när ett befintligt kommando byter betydelse (`SAVE_VERSION`). |
| `content` | text | Innehållsversionen genomspelet började med, till exempel `sasong-1.1`. Se nedan. |
| `track` | `livsmedel` · `medtech` · `digital` | Bolaget. |
| `profile` | `forskare` · `bransch` | Grundarprofilen. |
| `seed` | heltal | Omvärldens frö. |
| `life` | `heltid` · `deltid` · `studier` · `omsorg` | Grundarens vardag. Saknas i äldre filer och betyder då `heltid`; filer med heltid skriver inte fältet. |
| `origin` | objekt | Valen i säsong 0, en nyckel per scen: `ide`, `bakgrund`, `vardag`, `alex`, `livet`, `pengar`, `margit`, `lofte`. Saknas vid snabbstart, i den guidade starten och i äldre filer. `track`, `profile` och `life` måste stämma med valen. Valen ger flaggor, hushållets buffert och Alex utgångsläge i kapitel 1 (`originOf()` i `src/engine/origin.ts`). |
| `commands` | lista | Spelarens val i ordning. Se kommandotyperna nedan. |
| `name`, `id`, `app` | text | Bara i exporterade filer: genomspelets namn, id och spelets version. Läses men krävs inte. |

Kommandon: `pre {v}`, `board {v}`, `act {v}`, `endBlocks`, `predict1 {v}`, `decide {offer, mandate, home}`, `next`, `crisis {day, v}`, `reply {id, v}`, `warning {v}`, `predict2 {v}`, `deal {v}`, `chapter`. `validateSave()` kontrollerar att varje kommando har sina fält innan uppspelningen börjar.

## Två versionsnummer

- **Filformat (`v`).** Ändras när ett kommando byter betydelse. En fil med äldre format läses inte; spelaren får ett besked och det pågående genomspelet rörs inte.
- **Innehåll (`content`).** Ändras när scener läggs till eller ändras. Listan står i `src/engine/version.ts`.

## Så hålls äldre sparfiler spelbara

1. En ny scen som kan stoppa spelet (en förfrågan, en kris, ett nytt val) får `since` satt till den innehållsversion den infördes i. Genomspel som började med en äldre version spelas upp utan den.
2. Nya kassaposter som bara påverkar dagar efter det spelade kapitlet ändrar inte vilka val som behövs, och kräver ingen migrering.
3. Om en äldre fil ändå inte går att spela upp hela vägen spelar `replayPartial()` upp den så långt det går. Spelaren ser vilket kommando som inte längre passar och kan fortsätta därifrån. Den ursprungliga sparningen läggs i arkivet.
4. Representativa sparfiler från varje publicerad innehållsversion ligger i `tests/fixtures/` och spelas upp i testerna. De ändras aldrig.

## Innehållsversioner

| Version | Införd | Nytt |
|---|---|---|
| `sasong-1` | 0.4.0 | Säsong 1, fyra kapitel. |
| `sasong-1.1` | 0.5.0 | Liv återkommer dag 12 med veto bara över nästa runda, om motbudet avslogs (medicinteknik, kapitel 3). |
| `sasong-1.2` | 0.8.0 | Följder av säsong 0 (Alex, mamma, hunden, föreningen, moster Inga, bilen, bolånet, löftet till dig själv). Rekryteringen i kapitel 3 och 4 i alla spår, som ersätter digitalspårets förfrågan `rekrytering`. Rariteterna: vykortet och Ottilia, hundrastgården, dubbelbetalningen, konkurrenten för en krona och Vega. Förfrågningar kan ha `until` (borttagen från och med en version) och text eller alternativ som beror på läget (`textFor`, `optionsFor`). |
