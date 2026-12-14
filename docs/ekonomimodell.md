# Entreprenörskapslyftet – ekonomimodell och testfall

Version 0.1 · 2026-12-14 · Genererad ur spelets kod (`scripts/gen-docs.ts`). Ändra i koden, inte här.

## Modellen

- Alla belopp lagras som heltal i öre. Saldo räknas vid slutet av varje dag, dag 0 (torsdag) till dag 14.
- Startkassa: 11 000 kr. Gemensamma flöden i alla spår: −20 000 kr måndag dag 4 (avtalat), −3 000 kr dag 7 (avtalat), +18 000 kr dag 11 (planerat).
- Omvärlden bestäms av spår och startfrö: spårets avgörande osäkerhet, om specialistens bedömning stämmer (75 %) och om inbetalningen dag 11 blir sen (20 %, kommer då dag 15).
- Styrelsen: ett tidigt besked ger ägarlån 20 000 kr (dag 1 med prognos, annars dag 4), återbetalas med 20 500 kr dag 14.
- Om kassan är negativ efter måndag dag 4 flyttas måndagens förfall till dag 12 mot 1 500 kr i dröjsmålsavgift. I digitalt beslutsstöd är det Teos lön som skjuts upp, vilket kostar relationen till honom. Ordföranden reagerar om hon inte fick veta i tid.
- En faktura är en fordran, inte kassa. Fordringar visas separat och påverkar inte saldot.
- Händelser med samma id avvisas, så att ett förfall aldrig bokas två gånger.

## Kontrollerade räkneexempel ur utvecklingsdokumentet

Alla körs som automatiska tester och stämmer: kassan i avsnitt 4, kassakurvan i avsnitt 21 och figur 1, de fyra vägvalen i avsnitt 50, utspädningen i avsnitt 6, förtursrätten i avsnitt 50 och förlagsavräkningen i avsnitt 62.

## Testfall per spår

Fasta val i tabellerna: prognos före mötet, inga samtal under spelblocken, Alex ringd klockan 16. Profil: forskare.
"Kassa dag 4" är saldot efter måndagens förfall. "Första glapp" är första dag med negativt saldo.

### Digitalt beslutsstöd

Osäkerhet: att kunden kan lämna ut data utan nya avtal (sannolikhet 45 %).

| Styrelsen | Besked | Omvärld | Mandat | Kassa dag 4 | Lägst | Första glapp | Kassa dag 14 | Löfte till Petra | Petra |
|---|---|---|---|---:|---:|---|---:|---|---|
| tidigt besked | A | gynnsam | inget | 17 500 kr | 7 000 kr | inget | 7 000 kr | hållet | +2 |
| tidigt besked | A | gynnsam | grans | 17 500 kr | 7 000 kr | inget | 7 000 kr | hållet | +2 |
| tidigt besked | A | gynnsam | fritt | 17 500 kr | 1 000 kr | inget | 1 000 kr | hållet | +2 |
| tidigt besked | A | ogynnsam | inget | 17 500 kr | −8 000 kr | dag 14, 8 000 kr | −8 000 kr | brutet | -2 |
| tidigt besked | A | ogynnsam | grans | 17 500 kr | −8 000 kr | dag 14, 8 000 kr | −8 000 kr | omförhandlat | +0 |
| tidigt besked | A | ogynnsam | fritt | 17 500 kr | −14 000 kr | dag 14, 14 000 kr | −14 000 kr | omförhandlat | +0 |
| tidigt besked | B | gynnsam | inget | 9 000 kr | 6 000 kr | inget | 9 500 kr | hållet | +1 |
| tidigt besked | B | gynnsam | grans | 9 000 kr | 6 000 kr | inget | 9 500 kr | hållet | +1 |
| tidigt besked | B | gynnsam | fritt | 9 000 kr | 6 000 kr | inget | 9 500 kr | hållet | +1 |
| tidigt besked | B | ogynnsam | inget | 9 000 kr | 6 000 kr | inget | 9 500 kr | hållet | +1 |
| tidigt besked | B | ogynnsam | grans | 9 000 kr | 6 000 kr | inget | 9 500 kr | hållet | +1 |
| tidigt besked | B | ogynnsam | fritt | 9 000 kr | 6 000 kr | inget | 9 500 kr | hållet | +1 |
| tidigt besked | C | – | grans | 11 000 kr | 5 500 kr | inget | 5 500 kr | – | +0 |
| planen håller | A | gynnsam | inget | −2 500 kr | −7 500 kr | dag 4, 2 500 kr | 7 500 kr | hållet | +2 |
| planen håller | A | gynnsam | grans | −2 500 kr | −7 500 kr | dag 4, 2 500 kr | 7 500 kr | hållet | +2 |
| planen håller | A | gynnsam | fritt | −2 500 kr | −13 500 kr | dag 4, 2 500 kr | 1 500 kr | hållet | +2 |
| planen håller | A | ogynnsam | inget | −2 500 kr | −7 500 kr | dag 4, 2 500 kr | −7 500 kr | brutet | -2 |
| planen håller | A | ogynnsam | grans | −2 500 kr | −7 500 kr | dag 4, 2 500 kr | −7 500 kr | omförhandlat | +0 |
| planen håller | A | ogynnsam | fritt | −2 500 kr | −13 500 kr | dag 4, 2 500 kr | −13 500 kr | omförhandlat | +0 |
| planen håller | B | gynnsam | inget | 7 500 kr | 2 500 kr | inget | 8 500 kr | hållet | +1 |
| planen håller | B | gynnsam | grans | 7 500 kr | 2 500 kr | inget | 8 500 kr | hållet | +1 |
| planen håller | B | gynnsam | fritt | 7 500 kr | 2 500 kr | inget | 8 500 kr | hållet | +1 |
| planen håller | B | ogynnsam | inget | 7 500 kr | 2 500 kr | inget | 8 500 kr | hållet | +1 |
| planen håller | B | ogynnsam | grans | 7 500 kr | 2 500 kr | inget | 8 500 kr | hållet | +1 |
| planen håller | B | ogynnsam | fritt | 7 500 kr | 2 500 kr | inget | 8 500 kr | hållet | +1 |
| planen håller | C | – | grans | 9 500 kr | 4 500 kr | inget | 4 500 kr | – | +0 |

Med sen inbetalning (A, tidigt besked, mandat med gräns): lägst −11 000 kr, första glapp dag 12, 5 500 kr.

### Livsmedel

Osäkerhet: att nästa råvaruparti håller samma kvalitet (sannolikhet 55 %).

| Styrelsen | Besked | Omvärld | Mandat | Kassa dag 4 | Lägst | Första glapp | Kassa dag 14 | Löfte till Mikael | Mikael |
|---|---|---|---|---:|---:|---|---:|---|---|
| tidigt besked | A | gynnsam | inget | 2 000 kr | −3 500 kr | dag 7, 1 000 kr | −3 500 kr | hållet | +2 |
| tidigt besked | A | gynnsam | grans | 2 000 kr | −3 500 kr | dag 7, 1 000 kr | −3 500 kr | hållet | +2 |
| tidigt besked | A | gynnsam | fritt | 2 000 kr | −3 500 kr | dag 7, 1 000 kr | −3 500 kr | hållet | +2 |
| tidigt besked | A | ogynnsam | inget | 2 000 kr | −5 500 kr | dag 7, 3 000 kr | −5 500 kr | brutet | -3 |
| tidigt besked | A | ogynnsam | grans | 2 000 kr | −5 500 kr | dag 7, 3 000 kr | −5 500 kr | omförhandlat | -1 |
| tidigt besked | A | ogynnsam | fritt | 2 000 kr | −11 500 kr | dag 6, 6 000 kr | −11 500 kr | omförhandlat | -1 |
| tidigt besked | B | gynnsam | inget | 7 500 kr | 2 000 kr | inget | 2 000 kr | hållet | +1 |
| tidigt besked | B | gynnsam | grans | 7 500 kr | 2 000 kr | inget | 2 000 kr | hållet | +1 |
| tidigt besked | B | gynnsam | fritt | 7 500 kr | 2 000 kr | inget | 2 000 kr | hållet | +1 |
| tidigt besked | B | ogynnsam | inget | 7 500 kr | 0 kr | inget | 0 kr | hållet | -1 |
| tidigt besked | B | ogynnsam | grans | 7 500 kr | 0 kr | inget | 0 kr | hållet | +0 |
| tidigt besked | B | ogynnsam | fritt | 7 500 kr | 0 kr | inget | 0 kr | hållet | +0 |
| tidigt besked | C | – | grans | 11 000 kr | 5 500 kr | inget | 5 500 kr | – | +0 |
| planen håller | A | gynnsam | inget | 500 kr | −4 500 kr | dag 7, 2 500 kr | −4 500 kr | hållet | +2 |
| planen håller | A | gynnsam | grans | 500 kr | −4 500 kr | dag 7, 2 500 kr | −4 500 kr | hållet | +2 |
| planen håller | A | gynnsam | fritt | 500 kr | −4 500 kr | dag 7, 2 500 kr | −4 500 kr | hållet | +2 |
| planen håller | A | ogynnsam | inget | 500 kr | −6 500 kr | dag 5, 1 500 kr | −6 500 kr | brutet | -3 |
| planen håller | A | ogynnsam | grans | 500 kr | −6 500 kr | dag 5, 1 500 kr | −6 500 kr | omförhandlat | -1 |
| planen håller | A | ogynnsam | fritt | 500 kr | −12 500 kr | dag 5, 1 500 kr | −12 500 kr | omförhandlat | -1 |
| planen håller | B | gynnsam | inget | 6 000 kr | 1 000 kr | inget | 1 000 kr | hållet | +1 |
| planen håller | B | gynnsam | grans | 6 000 kr | 1 000 kr | inget | 1 000 kr | hållet | +1 |
| planen håller | B | gynnsam | fritt | 6 000 kr | 1 000 kr | inget | 1 000 kr | hållet | +1 |
| planen håller | B | ogynnsam | inget | 6 000 kr | −1 000 kr | dag 12, 1 000 kr | −1 000 kr | hållet | -1 |
| planen håller | B | ogynnsam | grans | 6 000 kr | −1 000 kr | dag 12, 1 000 kr | −1 000 kr | hållet | +0 |
| planen håller | B | ogynnsam | fritt | 6 000 kr | −1 000 kr | dag 12, 1 000 kr | −1 000 kr | hållet | +0 |
| planen håller | C | – | grans | 9 500 kr | 4 500 kr | inget | 4 500 kr | – | +0 |

Med sen inbetalning (A, tidigt besked, mandat med gräns): lägst −21 500 kr, första glapp dag 7, 1 000 kr.

### Medicinteknik

Osäkerhet: att er dokumentversion är den partnern kräver (sannolikhet 50 %).

| Styrelsen | Besked | Omvärld | Mandat | Kassa dag 4 | Lägst | Första glapp | Kassa dag 14 | Löfte till Alma | Alma |
|---|---|---|---|---:|---:|---|---:|---|---|
| tidigt besked | A | gynnsam | inget | 1 000 kr | −2 000 kr | dag 7, 2 000 kr | 20 500 kr | hållet | +1 |
| tidigt besked | A | gynnsam | grans | 1 000 kr | −2 000 kr | dag 7, 2 000 kr | 20 500 kr | hållet | +1 |
| tidigt besked | A | gynnsam | fritt | 15 500 kr | 10 500 kr | inget | 15 000 kr | hållet | +1 |
| tidigt besked | A | ogynnsam | inget | 1 000 kr | −4 500 kr | dag 7, 2 000 kr | −4 500 kr | brutet | -2 |
| tidigt besked | A | ogynnsam | grans | 1 000 kr | −2 000 kr | dag 7, 2 000 kr | 20 500 kr | hållet | +1 |
| tidigt besked | A | ogynnsam | fritt | 15 500 kr | 10 500 kr | inget | 15 000 kr | hållet | +1 |
| tidigt besked | B | gynnsam | inget | 7 000 kr | 1 500 kr | inget | 1 500 kr | hållet | +1 |
| tidigt besked | B | gynnsam | grans | 7 000 kr | 1 500 kr | inget | 1 500 kr | hållet | +1 |
| tidigt besked | B | gynnsam | fritt | 7 000 kr | 1 500 kr | inget | 1 500 kr | hållet | +1 |
| tidigt besked | B | ogynnsam | inget | 7 000 kr | 1 500 kr | inget | 1 500 kr | hållet | +1 |
| tidigt besked | B | ogynnsam | grans | 7 000 kr | 1 500 kr | inget | 1 500 kr | hållet | +1 |
| tidigt besked | B | ogynnsam | fritt | 7 000 kr | 1 500 kr | inget | 1 500 kr | hållet | +1 |
| tidigt besked | C | – | grans | 11 000 kr | 5 500 kr | inget | 5 500 kr | – | +0 |
| planen håller | A | gynnsam | inget | −500 kr | −5 500 kr | dag 4, 500 kr | 19 500 kr | hållet | +1 |
| planen håller | A | gynnsam | grans | −500 kr | −5 500 kr | dag 4, 500 kr | 19 500 kr | hållet | +1 |
| planen håller | A | gynnsam | fritt | −4 500 kr | −9 500 kr | dag 4, 4 500 kr | 15 500 kr | hållet | +1 |
| planen håller | A | ogynnsam | inget | −500 kr | −5 500 kr | dag 4, 500 kr | −5 500 kr | brutet | -2 |
| planen håller | A | ogynnsam | grans | −500 kr | −5 500 kr | dag 4, 500 kr | 19 500 kr | hållet | +1 |
| planen håller | A | ogynnsam | fritt | −4 500 kr | −9 500 kr | dag 4, 4 500 kr | 15 500 kr | hållet | +1 |
| planen håller | B | gynnsam | inget | 5 500 kr | 500 kr | inget | 500 kr | hållet | +1 |
| planen håller | B | gynnsam | grans | 5 500 kr | 500 kr | inget | 500 kr | hållet | +1 |
| planen håller | B | gynnsam | fritt | 5 500 kr | 500 kr | inget | 500 kr | hållet | +1 |
| planen håller | B | ogynnsam | inget | 5 500 kr | 500 kr | inget | 500 kr | hållet | +1 |
| planen håller | B | ogynnsam | grans | 5 500 kr | 500 kr | inget | 500 kr | hållet | +1 |
| planen håller | B | ogynnsam | fritt | 5 500 kr | 500 kr | inget | 500 kr | hållet | +1 |
| planen håller | C | – | grans | 9 500 kr | 4 500 kr | inget | 4 500 kr | – | +0 |

Med sen inbetalning (A, tidigt besked, mandat med gräns): lägst −2 000 kr, första glapp dag 7, 2 000 kr.

## Iakttagelser för balansering

- Ett tidigt besked till styrelsen med prognos täcker måndagens glapp i alla spår. Ett optimistiskt besked leder till flyttat förfall i de flesta fall.
- Mandat med gräns räddar löftet vid ett bakslag i alla tre spår. Fria händer räddar det också men kostar 4 000–6 000 kr som ingen godkänt.
- Ägarlånets återbetalning dag 14 kan ge ett nytt glapp när bakslag och sen betalning sammanfaller. Det är avsiktligt: bryggan flyttar problemet, den löser det inte.
- Att avstå (C) är alltid kassamässigt tryggast. Kostnaden syns i relationer och nästa möjlighet, inte i kassan. Bör prövas i speltest: väljer spelare C för ofta?
