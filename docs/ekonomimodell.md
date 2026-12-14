# Entreprenörskapslyftet – ekonomimodell och testfall

Version 0.3 · 2026-12-14 · Genererad ur spelets kod (`scripts/gen-docs.ts`). Ändra i koden, inte här. Källor och motiveringar till beloppen finns i `docs/ekonomiskt-underlag.md`.

## Modellen

- Alla belopp lagras som heltal i öre och är exklusive moms. Saldo räknas vid slutet av varje dag, dag 0 (torsdag) till dag 14.
- Varje spår har en egen ekonomitabell (`econ` i `src/engine/content.ts`). Texterna hämtar sina siffror därifrån.
- Omvärlden bestäms av spår och startfrö: spårets avgörande osäkerhet, om specialistens bedömning stämmer (75 %) och om inbetalningen dag 11 blir sen (20 %, kommer då dag 15).
- Styrelsen: ett tidigt besked ger ett räntefritt ägarlån (dag 1 med prognos, annars dag 4). Det återbetalas måndag dag 46, efter spelets två veckor, och visas som skuld.
- En faktura är en fordran, inte kassa. Fordringar visas separat och påverkar inte saldot, tills de betalas eller säljs.
- Händelser med samma id avvisas, så att ett förfall aldrig bokas två gånger. En uppskjuten post får ett nytt id och den gamla markeras som ersatt den dag beslutet fattas, så att det grundaren såg tidigare inte ändras i efterhand.

## Kassakriser

Varje vardag kontrolleras saldot. Räcker det inte till dagens förfall stannar spelet klockan 07.30 och grundaren väljer hur dagen ska lösas. Utan val gäller anstånd, eller påminnelse om anstånd inte går.

| Alternativ | Villkor | Kostnad |
|---|---|---|
| Ring och be om anstånd en vecka | Inte om förfallet redan skjutits upp en gång | 450 kr i förseningsersättning per mottagare och 10 % i årlig dröjsmålsränta i 7 dagar. Löner har ingen förseningsersättning men kostar relationen till Teo. |
| Ägarlån från Hedvig | Glappet högst 60 000 kr. Hedvig går inte att nå dag 11 och 12. | Räntefritt, 20 000 kr–60 000 kr i jämna 10 000 kr. Återbetalas dag 46. |
| Privat lån | Hushållets buffert räcker (40 000 kr från början) | Ingen avgift. Relationen till Alex. |
| Sälj en skickad faktura och få … i dag | En skickad kundfaktura som är känd och inte förfallen | 3 % av fakturabeloppet. Beviljade bidrag går inte att sälja. |
| Låt betalningen gå tillbaka och ta påminnelsen | Alltid | 450 kr + 60 kr i påminnelseavgift per mottagare, plus ränta. Ordföranden får veta från någon annan. |

Förutsägelsen om kassan dag 14 har tre band: under 25 000 kr, 25 000 kr–100 000 kr och över 100 000 kr. Verifieringsmedel via innovationskontoret är 50 000 kr, beviljas dag 13 och betalas ut efter perioden.

## Ekonomitabell per spår

### Digitalt beslutsstöd

| Parameter | Belopp | Post |
|---|---:|---|
| Startkassa | 55 000 kr |  |
| Förfall måndag dag 4 | 67 024 kr | Löner med arbetsgivaravgifter |
| Löpande kostnader dag 7 | 8 500 kr | Molntjänst, licenser och försäkring |
| Inbetalning dag 11 | 60 000 kr | Kundens första delbetalning för förstudien |
| Bryggmandat från styrelsen | 30 000 kr |  |
| Kontroll före klockan 16 | 0 kr |  |
| Integratören, en vecka (32 h à 1 100 kr) | 35 200 kr |  |
| Förstudien, andra delen | 60 000 kr |  |
| Pilotlicens per månad | 15 000 kr |  |
| Extra integratörsdagar (fria händer) | 26 400 kr |  |
| Beräkningskostnad, avgränsad analys | 4 500 kr |  |
| Pris för avgränsad analys | 25 000 kr |  |
| Integrationsprojekt med exklusivitet | 180 000 kr |  |
| Integrationsprojekt efter försening | 90 000 kr |  |
| Specialarbete i motbud | 120 000 kr |  |
| Löneökning för Teo i december | 5 257 kr |  |

### Livsmedel

| Parameter | Belopp | Post |
|---|---:|---|
| Startkassa | 48 000 kr |  |
| Förfall måndag dag 4 | 58 000 kr | Hyra för provkök och emballage |
| Löpande kostnader dag 7 | 6 500 kr | Försäkring, frakt och löpande kostnader |
| Inbetalning dag 11 | 36 000 kr | Betalning från restaurangpiloten |
| Bryggmandat från styrelsen | 30 000 kr |  |
| Kontroll före klockan 16 | 2 500 kr |  |
| Pris till grossisten | 240 kr per hink |  |
| Råvara och produktionstid | 75 kr per hink |  |
| Order i besked A | 400 hinkar |  |
| Mindre leverans vid bakslag | 160 hinkar |  |
| Order i besked B | 120 hinkar |  |
| Provpass i besked B | 3 000 kr |  |
| Omprov | 6 500 kr |  |
| Extra råvaruparti (fria händer) | 18 000 kr |  |
| Distributörens bidrag, avtal med ensamrätt | 45 000 kr |  |
| Volymlöfte med ensamrätt, per månad | 800 hinkar |  |
| Distributörens bidrag, motbud | 18 000 kr |  |
| Volymlöfte i motbud, per månad | 300 hinkar |  |
| Återköp | 240 hinkar |  |
| Halvt råvaruparti med Åker & Kvarn | 9 000 kr |  |

### Medicinteknik

| Parameter | Belopp | Post |
|---|---:|---|
| Startkassa | 82 000 kr |  |
| Förfall måndag dag 4 | 95 000 kr | Delbetalning till konstruktionsbyrån, tre prototyper |
| Löpande kostnader dag 7 | 7 000 kr | Försäkring, kvalitetssystem och frakt |
| Inbetalning dag 11 | 75 000 kr | Industripartnerns andra betalning |
| Bryggmandat från styrelsen | 30 000 kr |  |
| Kontroll före klockan 16 | 0 kr |  |
| Verifieringstest hos testpartnern | 85 000 kr |  |
| Förskott för verifieringsplatsen | 40 000 kr |  |
| Etappbetalning vid godkänt test | 150 000 kr |  |
| Extern granskning (fria händer) | 24 000 kr |  |
| Smalare delprov | 22 000 kr |  |
| Distributörens utvecklingskapital | 400 000 kr |  |
| Distributörens utvecklingskapital efter missat test | 200 000 kr |  |
| Esters investering, hela | 800 000 kr |  |
| Esters andel, hela | 10 % |  |
| Esters investering, mindre | 400 000 kr |  |
| Esters andel, mindre | 6 % |  |


## Kontrollerade räkneexempel ur utvecklingsdokumentet

Alla körs som automatiska tester och stämmer: kassan i avsnitt 4, kassakurvan i avsnitt 21 och figur 1, de fyra vägvalen i avsnitt 50, utspädningen i avsnitt 6, förtursrätten i avsnitt 50 och förlagsavräkningen i avsnitt 62.

## Testfall per spår

Fasta val i tabellerna: prognos före mötet, inga samtal under spelblocken, Alex ringd klockan 16. Profil: forskare.
"Kassa dag 4" är saldot efter måndagens förfall och eventuell kris. "Kriser" visar de dagar kassan inte räckte och hur de löstes med standardvalet.

### Digitalt beslutsstöd

Osäkerhet: att kunden kan lämna ut data utan nya avtal (sannolikhet 45 %).

| Styrelsen | Besked | Omvärld | Mandat | Kassa dag 4 | Lägst | Kriser | Kassa dag 14 | Löfte till Petra | Petra |
|---|---|---|---|---:|---:|---|---:|---|---|
| tidigt besked | A | gynnsam | inget | 85 000 kr | 33 629 kr | dag 4: 17 224 kr | 48 629 kr | hållet | +2 |
| tidigt besked | A | gynnsam | grans | 85 000 kr | 33 629 kr | dag 4: 17 224 kr | 48 629 kr | hållet | +2 |
| tidigt besked | A | gynnsam | fritt | 85 000 kr | 7 229 kr | dag 4: 17 224 kr | 22 229 kr | hållet | +2 |
| tidigt besked | A | ogynnsam | inget | 85 000 kr | 33 629 kr | dag 4: 17 224 kr | 33 629 kr | brutet | -2 |
| tidigt besked | A | ogynnsam | grans | 85 000 kr | 33 629 kr | dag 4: 17 224 kr | 33 629 kr | omförhandlat | +0 |
| tidigt besked | A | ogynnsam | fritt | 85 000 kr | 7 229 kr | dag 4: 17 224 kr | 7 229 kr | omförhandlat | +0 |
| tidigt besked | B | gynnsam | inget | 13 476 kr | 4 976 kr | inga | 89 976 kr | hållet | +1 |
| tidigt besked | B | gynnsam | grans | 13 476 kr | 4 976 kr | inga | 89 976 kr | hållet | +1 |
| tidigt besked | B | gynnsam | fritt | 13 476 kr | 4 976 kr | inga | 89 976 kr | hållet | +1 |
| tidigt besked | B | ogynnsam | inget | 13 476 kr | 4 976 kr | inga | 89 976 kr | hållet | +1 |
| tidigt besked | B | ogynnsam | grans | 13 476 kr | 4 976 kr | inga | 89 976 kr | hållet | +1 |
| tidigt besked | B | ogynnsam | fritt | 13 476 kr | 4 976 kr | inga | 89 976 kr | hållet | +1 |
| tidigt besked | C | – | grans | 17 976 kr | 9 476 kr | inga | 69 476 kr | – | +0 |
| planen håller | A | gynnsam | inget | 55 000 kr | 3 629 kr | dag 4: 47 224 kr | 18 629 kr | hållet | +2 |
| planen håller | A | gynnsam | grans | 55 000 kr | 3 629 kr | dag 4: 47 224 kr | 18 629 kr | hållet | +2 |
| planen håller | A | gynnsam | fritt | 55 000 kr | 20 100 kr | dag 4: 47 224 kr, dag 11: 22 771 kr | 95 100 kr | hållet | +2 |
| planen håller | A | ogynnsam | inget | 55 000 kr | 3 629 kr | dag 4: 47 224 kr | 3 629 kr | brutet | -2 |
| planen håller | A | ogynnsam | grans | 55 000 kr | 3 629 kr | dag 4: 47 224 kr | 3 629 kr | omförhandlat | +0 |
| planen håller | A | ogynnsam | fritt | 55 000 kr | 20 100 kr | dag 4: 47 224 kr, dag 11: 22 771 kr | 80 100 kr | omförhandlat | +0 |
| planen håller | B | gynnsam | inget | 50 500 kr | 34 847 kr | dag 4: 16 524 kr | 59 847 kr | hållet | +1 |
| planen håller | B | gynnsam | grans | 50 500 kr | 34 847 kr | dag 4: 16 524 kr | 59 847 kr | hållet | +1 |
| planen håller | B | gynnsam | fritt | 50 500 kr | 34 847 kr | dag 4: 16 524 kr | 59 847 kr | hållet | +1 |
| planen håller | B | ogynnsam | inget | 50 500 kr | 34 847 kr | dag 4: 16 524 kr | 59 847 kr | hållet | +1 |
| planen håller | B | ogynnsam | grans | 50 500 kr | 34 847 kr | dag 4: 16 524 kr | 59 847 kr | hållet | +1 |
| planen håller | B | ogynnsam | fritt | 50 500 kr | 34 847 kr | dag 4: 16 524 kr | 59 847 kr | hållet | +1 |
| planen håller | C | – | grans | 55 000 kr | 39 347 kr | dag 4: 12 024 kr | 39 347 kr | – | +0 |

Med sen inbetalning (A, tidigt besked, mandat med gräns): lägst 55 000 kr, kriser dag 4: 17 224 kr, dag 11: 26 371 kr.

### Livsmedel

Osäkerhet: att nästa råvaruparti håller samma kvalitet (sannolikhet 55 %).

| Styrelsen | Besked | Omvärld | Mandat | Kassa dag 4 | Lägst | Kriser | Kassa dag 14 | Löfte till Mikael | Mikael |
|---|---|---|---|---:|---:|---|---:|---|---|
| tidigt besked | A | gynnsam | inget | 48 000 kr | 18 938 kr | dag 4: 10 000 kr | 18 938 kr | hållet | +2 |
| tidigt besked | A | gynnsam | grans | 48 000 kr | 18 938 kr | dag 4: 10 000 kr | 18 938 kr | hållet | +2 |
| tidigt besked | A | gynnsam | fritt | 48 000 kr | 18 938 kr | dag 4: 10 000 kr | 18 938 kr | hållet | +2 |
| tidigt besked | A | ogynnsam | inget | 48 000 kr | 12 438 kr | dag 4: 10 000 kr | 12 438 kr | brutet | -3 |
| tidigt besked | A | ogynnsam | grans | 48 000 kr | 12 438 kr | dag 4: 10 000 kr | 12 438 kr | omförhandlat | -1 |
| tidigt besked | A | ogynnsam | fritt | 48 000 kr | 17 000 kr | dag 4: 10 000 kr, dag 11: 5 562 kr | 53 000 kr | omförhandlat | -1 |
| tidigt besked | B | gynnsam | inget | 8 000 kr | 1 500 kr | inga | 37 500 kr | hållet | +1 |
| tidigt besked | B | gynnsam | grans | 8 000 kr | 1 500 kr | inga | 37 500 kr | hållet | +1 |
| tidigt besked | B | gynnsam | fritt | 8 000 kr | 1 500 kr | inga | 37 500 kr | hållet | +1 |
| tidigt besked | B | ogynnsam | inget | 8 000 kr | 1 500 kr | dag 7: 5 000 kr | 30 537 kr | hållet | -1 |
| tidigt besked | B | ogynnsam | grans | 8 000 kr | 1 500 kr | dag 7: 5 000 kr | 30 537 kr | hållet | +0 |
| tidigt besked | B | ogynnsam | fritt | 8 000 kr | 1 500 kr | dag 7: 5 000 kr | 30 537 kr | hållet | +0 |
| tidigt besked | C | – | grans | 20 000 kr | 13 500 kr | inga | 49 500 kr | – | +0 |
| planen håller | A | gynnsam | inget | 18 000 kr | 11 500 kr | dag 4: 40 000 kr, dag 11: 11 062 kr | 47 500 kr | hållet | +2 |
| planen håller | A | gynnsam | grans | 18 000 kr | 11 500 kr | dag 4: 40 000 kr, dag 11: 11 062 kr | 47 500 kr | hållet | +2 |
| planen håller | A | gynnsam | fritt | 18 000 kr | 11 500 kr | dag 4: 40 000 kr, dag 11: 11 062 kr | 47 500 kr | hållet | +2 |
| planen håller | A | ogynnsam | inget | 18 000 kr | 5 000 kr | dag 4: 40 000 kr, dag 11: 17 562 kr | 41 000 kr | brutet | -3 |
| planen håller | A | ogynnsam | grans | 18 000 kr | 5 000 kr | dag 4: 40 000 kr, dag 11: 17 562 kr | 41 000 kr | omförhandlat | -1 |
| planen håller | A | ogynnsam | fritt | 18 000 kr | 5 000 kr | dag 4: 40 000 kr, dag 6: 6 500 kr, dag 11: 17 562 kr | 22 515 kr | omförhandlat | -1 |
| planen håller | B | gynnsam | inget | 36 000 kr | 6 938 kr | dag 4: 22 000 kr | 6 938 kr | hållet | +1 |
| planen håller | B | gynnsam | grans | 36 000 kr | 6 938 kr | dag 4: 22 000 kr | 6 938 kr | hållet | +1 |
| planen håller | B | gynnsam | fritt | 36 000 kr | 6 938 kr | dag 4: 22 000 kr | 6 938 kr | hållet | +1 |
| planen håller | B | ogynnsam | inget | 36 000 kr | 438 kr | dag 4: 22 000 kr | 438 kr | hållet | -1 |
| planen håller | B | ogynnsam | grans | 36 000 kr | 438 kr | dag 4: 22 000 kr | 438 kr | hållet | +0 |
| planen håller | B | ogynnsam | fritt | 36 000 kr | 438 kr | dag 4: 22 000 kr | 438 kr | hållet | +0 |
| planen håller | C | – | grans | 48 000 kr | 18 938 kr | dag 4: 10 000 kr | 18 938 kr | – | +0 |

Med sen inbetalning (A, tidigt besked, mandat med gräns): lägst 41 500 kr, kriser dag 4: 10 000 kr, dag 11: 17 062 kr.

### Medicinteknik

Osäkerhet: att er dokumentversion är den partnern kräver (sannolikhet 50 %).

| Styrelsen | Besked | Omvärld | Mandat | Kassa dag 4 | Lägst | Kriser | Kassa dag 14 | Löfte till Alma | Alma |
|---|---|---|---|---:|---:|---|---:|---|---|
| tidigt besked | A | gynnsam | inget | 72 000 kr | 44 367 kr | dag 4: 23 000 kr | 194 367 kr | hållet | +1 |
| tidigt besked | A | gynnsam | grans | 72 000 kr | 44 367 kr | dag 4: 23 000 kr | 194 367 kr | hållet | +1 |
| tidigt besked | A | gynnsam | fritt | 72 000 kr | 19 871 kr | dag 4: 47 000 kr | 169 871 kr | hållet | +1 |
| tidigt besked | A | ogynnsam | inget | 72 000 kr | 44 367 kr | dag 4: 23 000 kr | 44 367 kr | brutet | -2 |
| tidigt besked | A | ogynnsam | grans | 72 000 kr | 44 367 kr | dag 4: 23 000 kr | 194 367 kr | hållet | +1 |
| tidigt besked | A | ogynnsam | fritt | 72 000 kr | 19 871 kr | dag 4: 47 000 kr | 169 871 kr | hållet | +1 |
| tidigt besked | B | gynnsam | inget | 90 000 kr | 62 367 kr | dag 4: 5 000 kr | 62 367 kr | hållet | +1 |
| tidigt besked | B | gynnsam | grans | 90 000 kr | 62 367 kr | dag 4: 5 000 kr | 62 367 kr | hållet | +1 |
| tidigt besked | B | gynnsam | fritt | 90 000 kr | 62 367 kr | dag 4: 5 000 kr | 62 367 kr | hållet | +1 |
| tidigt besked | B | ogynnsam | inget | 90 000 kr | 62 367 kr | dag 4: 5 000 kr | 62 367 kr | hållet | +1 |
| tidigt besked | B | ogynnsam | grans | 90 000 kr | 62 367 kr | dag 4: 5 000 kr | 62 367 kr | hållet | +1 |
| tidigt besked | B | ogynnsam | fritt | 90 000 kr | 62 367 kr | dag 4: 5 000 kr | 62 367 kr | hållet | +1 |
| tidigt besked | C | – | grans | 17 000 kr | 10 000 kr | inga | 85 000 kr | – | +0 |
| planen håller | A | gynnsam | inget | 42 000 kr | 14 367 kr | dag 4: 53 000 kr | 164 367 kr | hållet | +1 |
| planen håller | A | gynnsam | grans | 42 000 kr | 14 367 kr | dag 4: 53 000 kr | 164 367 kr | hållet | +1 |
| planen håller | A | gynnsam | fritt | 42 000 kr | 35 000 kr | dag 4: 77 000 kr, dag 11: 10 129 kr | 260 000 kr | hållet | +1 |
| planen håller | A | ogynnsam | inget | 42 000 kr | 14 367 kr | dag 4: 53 000 kr | 14 367 kr | brutet | -2 |
| planen håller | A | ogynnsam | grans | 42 000 kr | 14 367 kr | dag 4: 53 000 kr | 164 367 kr | hållet | +1 |
| planen håller | A | ogynnsam | fritt | 42 000 kr | 35 000 kr | dag 4: 77 000 kr, dag 11: 10 129 kr | 260 000 kr | hållet | +1 |
| planen håller | B | gynnsam | inget | 60 000 kr | 32 367 kr | dag 4: 35 000 kr | 32 367 kr | hållet | +1 |
| planen håller | B | gynnsam | grans | 60 000 kr | 32 367 kr | dag 4: 35 000 kr | 32 367 kr | hållet | +1 |
| planen håller | B | gynnsam | fritt | 60 000 kr | 32 367 kr | dag 4: 35 000 kr | 32 367 kr | hållet | +1 |
| planen håller | B | ogynnsam | inget | 60 000 kr | 32 367 kr | dag 4: 35 000 kr | 32 367 kr | hållet | +1 |
| planen håller | B | ogynnsam | grans | 60 000 kr | 32 367 kr | dag 4: 35 000 kr | 32 367 kr | hållet | +1 |
| planen håller | B | ogynnsam | fritt | 60 000 kr | 32 367 kr | dag 4: 35 000 kr | 32 367 kr | hållet | +1 |
| planen håller | C | – | grans | 82 000 kr | 54 367 kr | dag 4: 13 000 kr | 54 367 kr | – | +0 |

Med sen inbetalning (A, tidigt besked, mandat med gräns): lägst 65 000 kr, kriser dag 4: 23 000 kr, dag 11: 30 633 kr.

## Iakttagelser för balansering

- Måndagens förfall är större än startkassan i alla tre spår. Ett tidigt besked till styrelsen med prognos täcker glappet när beskedet klockan 16 inte kostar pengar före måndag. Beskedet A gör glappet större än bryggmandatet i medicinteknik och digitalt beslutsstöd.
- Ett anstånd på måndag flyttar förfallet till måndag dag 11. Samma dag kan inbetalningen bli sen och Hedvig går inte att nå. Den andra krisen är avsiktlig: den visar att ett anstånd flyttar problemet.
- En såld faktura är det enda sättet att få pengar från en leverans före förfallodagen. Den kostar 3 % och finns bara när leveransen är gjord och fakturan skickad.
- Medicintekniks kapital på fredagens möte är en storleksordning större än de andra spårens. Det speglar att utvecklingen kostar mer, inte att spåret är lättare: Ester tar 6–10 % av bolaget.
- Att avstå (C) är fortfarande kassamässigt tryggast. Kostnaden syns i relationer och nästa möjlighet. Bör prövas i speltest.
