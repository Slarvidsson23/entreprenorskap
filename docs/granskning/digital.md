# Granskningspaket: Digitalt beslutsstöd

Version 0.4 · 2026-12-14 · Genererat ur spelets innehåll. Ändra i koden och kör `npm run docs`.

## Till granskaren

Entreprenörskapslyftet är ett textdrama för vuxna som funderar på att starta företag. Spelaren fattar beslut under tidspress och ser följderna dag för dag. Bolagen och personerna är påhittade, men situationerna, beloppen och reglerna ska vara trovärdiga för någon som arbetar i branschen.

Vi vill att du läser kapitlen nedan och svarar på frågorna under varje kapitel. Skriv gärna direkt i dokumentet. Allt du inte hinner med är också värdefullt att få veta.

**Kompetens vi söker för det här spåret:** en jurist inom dataskydd (personuppgiftsbiträdesavtal, underbiträden), en IT- eller driftchef på en grossist och en grundare som har sålt och infört ett mjukvarusystem i logistik.

Belopp är exklusive moms. Gemensamma regler för förseningsersättning, dröjsmålsränta, ägarlån och fakturaköp står i `docs/ekonomimodell.md`, med källor i `docs/ekonomiskt-underlag.md`.

## Kapitel 1: behov, vecka 1–2

*Vems problem löser du, och hur vet du det?*

### Öppning

> Klockan är 13.48, torsdag i vecka 1. Om tolv minuter börjar styrelsemötet.
>
> Petra är planerare hos en grossist. Hon har skickat en export med två års kampanjdata och vill visa en jämförelse mot deras nuvarande prognos på ledningsmötet fredag nästa vecka. Datan behöver tvättas: 16 timmar för en frilansare, 18 000 kr. Hon behöver besked före klockan 16.
>
> Teo har öppnat filen på sin skärm. Rullningslisten är kortare än han väntade sig.
>
> ”Vem äger frågan hos dem?” skriver han i chatten. ”Petra eller hennes chef?”

### Personer

- **Petra**, planerare hos kunden
- **Teo**, dataingenjör, anställd på halvtid
- Konkurrent om Petras pilot: Siktlinje
- Fredagens möte: **Henrik Ås**, inköpschef hos kunden

### Avgörande osäkerhet

Att kundens export innehåller alla kampanjveckor. Sannolikhet att det håller: 50 %.

- Specialistens bedömning om det håller: Teo bläddrar i filen. – Det ser komplett ut på ytan. Jag har inte räknat veckorna.
- Om det inte håller: Teo bläddrar i filen. – Filen är mindre än jag väntade mig. Jag tror att något år saknas.
- Kontroll (be teo räkna kampanjveckorna i exporten): Teo återkommer 15.30. Alla 104 veckor finns. / Teo återkommer 15.30. Elva kampanjveckor från förra året saknas.
- Samtal med motparten: Petra svarar från ett lager. – Kan ni visa jämförelsen på riktiga data till fredag nästa vecka tar jag med den till ledningsmötet. Min chef Henrik bestämmer om förstudier. Siktlinje har erbjudit en gratis pilot.

### Besked klockan 16

| | Besked | Pris och tid | Blir bindande |
|---|---|---|---|
| A | Lova jämförelsen på riktiga kampanjdata till fredag dag 8 | Datatvätt: 18 000 kr, betalas måndag. Du behöver ringa frilansaren efter 16. | Ett leveranslöfte till Petra inför hennes ledningsmöte. |
| B | Erbjud en jämförelse på syntetiska data | 3 000 kr i beräkningskostnad. Svagare underlag för Petras möte. | En mindre leverans som inte kräver kundens data. |
| C | Tacka nej till Petra och boka möten med två andra grossister | Ingen kostnad. Siktlinje får Petras pilot. | Inget. |

Mandat: *Behåll alla kontakter med Petra själv* / *Ge Teo mandat att prata direkt med Petra om data och tidplan, högst 10 000 kr i nya kostnader* / *Ge Teo fria händer att få jämförelsen klar*.

### Följder

**A, gynnsam omvärld, mandat med gräns:** fredag dag 8: Petra visade jämförelsen. Prognosen slog deras egen i nio kampanjer av tolv.

**A, gynnsam omvärld, mandat saknas:** fredag dag 8: Petra visade jämförelsen. Prognosen slog deras egen i nio kampanjer av tolv.

**A, ogynnsam omvärld, mandat med gräns:** tisdag dag 5: Teo såg att veckor saknades och bad Petra om en ny export samma dag. Frilansaren fick fyra timmar till. fredag dag 8: Petra visade jämförelsen på komplett data. *Medaljer: Tidigt besked, Mandat som höll.*

**A, ogynnsam omvärld, mandat saknas:** fredag dag 8: Petra visade jämförelsen. Henrik frågade varför förra årets julkampanj saknades. Ingen hade något svar.

**B, gynnsam omvärld, mandat med gräns:** fredag dag 8: Petra visade jämförelsen på syntetiska data. Henrik bad om samma sak på riktiga data.

**B, gynnsam omvärld, mandat saknas:** fredag dag 8: Petra visade jämförelsen på syntetiska data. Henrik bad om samma sak på riktiga data.

**B, ogynnsam omvärld, mandat med gräns:** fredag dag 8: Petra visade jämförelsen på syntetiska data. Henrik bad om samma sak på riktiga data.

**B, ogynnsam omvärld, mandat saknas:** fredag dag 8: Petra visade jämförelsen på syntetiska data. Henrik bad om samma sak på riktiga data.

**C, mandat med gräns:** fredag dag 1: Petra tackade ja till Siktlinjes pilot. onsdag dag 6: Två andra grossister bokade möten i vecka 3.

### Tisdagens varning

> Tisdag 16.40. Teo skriver i chatten.
>
> ”Elva kampanjveckor saknas i exporten. Jämförelsen blir missvisande just där vi är bäst. Petra visar den för ledningen på fredag.”
>
> ”Jag kan be henne om en ny export, men jag får inte prata med kunden. Det har du sagt.”

### Fredagens möte: en betald förstudie, men vem äger resultaten?

**Efter en vecka där löftet hölls**

> Fredag dag 8, klockan 15.30. Petra har bokat in dig hos sin chef, Henrik Ås, direkt efter ledningsmötet.
>
> – Petras jämförelse var det bästa på mötet. Jag vill ha mer av det.
>
> Han lägger fram ett avtal om en förstudie på 120 000 kr i två delar, där kunden äger resultaten och metoden.

| | Alternativ | Pengar | Blir bindande | Öppet |
|---|---|---|---|---|
| a | Skriv under förstudien: 120 000 kr, kunden äger resultaten | 60 000 kr i vecka 4 och 60 000 kr när förstudien är klar. | Kunden äger resultat och metod från förstudien. | ja |
| b | Motbud: ni behåller rätten till metoden, 100 000 kr | Kunden äger sina resultat. Henrik lär fråga Petra först. | Kunden äger resultaten, ni äger metoden. | ja |
| c | Tacka nej och sök en kund som delar rättigheterna | Inga pengar nu. | Inget. | ja |

Motbudet godtas i det här läget: **ja**.

**Efter ett mindre steg**

> Fredag dag 8, klockan 15.30. Petra har bokat in dig hos sin chef, Henrik Ås, direkt efter ledningsmötet.
>
> – Petra tror på det här. Jag har inte sett tillräckligt än.
>
> Han lägger fram ett avtal om en förstudie på 120 000 kr i två delar, där kunden äger resultaten och metoden.

| | Alternativ | Pengar | Blir bindande | Öppet |
|---|---|---|---|---|
| a | Skriv under förstudien: 120 000 kr, kunden äger resultaten | 60 000 kr i vecka 4 och 60 000 kr när förstudien är klar. | Kunden äger resultat och metod från förstudien. | ja |
| b | Motbud: ni behåller rätten till metoden, 100 000 kr | Kunden äger sina resultat. Henrik lär fråga Petra först. | Kunden äger resultaten, ni äger metoden. | ja |
| c | Tacka nej och sök en kund som delar rättigheterna | Inga pengar nu. | Inget. | ja |

Motbudet godtas i det här läget: **ja**.

**Efter ett brutet löfte**

> Fredag dag 8, klockan 15.30. Petra har bokat in dig hos sin chef, Henrik Ås, direkt efter ledningsmötet.
>
> – Jag vill förstå varför siffrorna saknade julkampanjen innan vi pratar pengar.
>
> Han lägger fram ett avtal om en förstudie på 120 000 kr i två delar, där kunden äger resultaten och metoden.

| | Alternativ | Pengar | Blir bindande | Öppet |
|---|---|---|---|---|
| a | Skriv under förstudien: 120 000 kr, kunden äger resultaten | 60 000 kr i vecka 4 och 60 000 kr när förstudien är klar. | Kunden äger resultat och metod från förstudien. | ja |
| b | Motbud: ni behåller rätten till metoden, 100 000 kr | Kunden äger sina resultat. Henrik lär fråga Petra först. | Kunden äger resultaten, ni äger metoden. | ja |
| c | Tacka nej och sök en kund som delar rättigheterna | Inga pengar nu. | Inget. | ja |

Motbudet godtas i det här läget: **nej**.

### Förfrågningar

- *fredag dag 1, Alex, din partner.* (Från innehållsversion sasong-1.2.) Fredag 07.15. Alex har kontoutdraget från sparkontot på köksbänken. – Du har inte tagit ut någon lön sedan maj. När tänkte du säga hur det går? Svar: berätta allt: kassan, måndagens förfall och vad du inte vet (Det tar en halvtimme före förskolan.); säg att det går bra (Det går fort.); eller inget svar.
- *onsdag dag 6, Alex, din partner.* Onsdag 18.40. Alex håller upp telefonen med en bild på en röd stuga. – Mina syskon har bokat stugan vecka 6. Kan du vara ledig hela veckan? På riktigt ledig. Jag måste svara dem i kväll. Svar: lova att vara ledig hela vecka 6 (Någon annan behöver kunna fatta beslut den veckan.); säg att du jobbar två timmar om dagen därifrån (Alex vet vad som gäller.); eller inget svar.
- *onsdag dag 6, Vera Holm, vd för Siktlinje.* Onsdag 13.15. Vera Holm på Siktlinje ringer. – Vi har en monter på Logistikdagarna i vecka 4. Den är för stor för oss. Vill ni dela? 12 000 kr, betalning måndag dag 11. Grossisterna går förbi alla montrar. Svar: dela montern med Siktlinje (12 000 kr måndag dag 11. Ni står bredvid en konkurrent i två dagar.); tacka nej (Inga pengar ut.); eller inget svar.
- *torsdag dag 7, Hedvig Marklund, styrelseordförande och delägare.* Torsdag 07.55. Hedvig mejlar från en flygplats. – Skicka en kassaprognos för åtta veckor före lunch. Jag läser den på planet. Jag vill se när pengarna tar slut om inget nytt kommer in. Svar: skicka prognosen för åtta veckor (Tar en timme. Hon ser samma siffror som du.); svara kort att allt ser bra ut (Tar två minuter.); eller inget svar.

### Frågor till granskaren, kapitel 1

1. Är 1 125 kr i timmen rimligt för en frilansande dataingenjör som tvättar kampanjdata?

   Svar:

2. Behöver en grossist ett personuppgiftsbiträdesavtal för att lämna ut kampanj- och försäljningsdata utan personuppgifter?

   Svar:

3. Är det vanligt att kunden vill äga både resultat och metod i en betald förstudie, och vad brukar en motpart godta?

   Svar:

4. Finns det något i kapitlet som en person i branschen skulle reagera på som fel eller orealistiskt?

   Svar:

## Kapitel 2: genomförbarhet, vecka 3–4

*Går det att göra det du lovar, med de människor och pengar du har?*

### Öppning

> Klockan är 13.48. Om tolv minuter börjar styrelsemötet.
>
> Integratören kan reservera två veckor från måndag, 32 timmar i veckan à 1 100 kr, men bara om du bekräftar före klockan 16. Piloten på syntetiska data är klar, och felen är mindre än i kundens nuvarande prognos. Nästa steg kräver kundens riktiga lagerdata. Exporten innehåller också schemat för personalen.
>
> Vem hos kunden som får godkänna åtkomsten vet du inte säkert.
>
> Teo har skrivit i chatten: ”Om vi kör på riktiga data vill jag veta vem som har sagt ja. Skriftligt.”

### Personer

- **Petra**, planerare hos kunden
- **Teo**, dataingenjör, anställd på halvtid
- Konkurrent om integratörens tid: Siktlinje
- Fredagens möte: **Henrik Ås**, inköpschef hos kunden

### Avgörande osäkerhet

Att kunden kan lämna ut data utan nya avtal. Sannolikhet att det håller: 45 %.

- Specialistens bedömning om det håller: Teo svarar efter en minut. – Petra sa att exporten redan används av en annan leverantör. Då finns det nog ett avtal. Men jag har inte sett det.
- Om det inte håller: Teo svarar efter en minut. – Personalschemat ligger i samma export. Jag tror inte att de får lämna ut den utan ett PUB-avtal.
- Kontroll (fråga petra vem som godkänner dataåtkomsten): Petra återkommer 15.30. Dataskyddsombudet säger att det befintliga avtalet räcker för lagerdata. Personalschemat filtreras bort. / Petra återkommer 15.30. Dataskyddsombudet vill ha ett personuppgiftsbiträdesavtal innan någon data lämnas ut.
- Samtal med motparten: Petra svarar från en korridor. – Startar ni på måndag kan jag attestera andra delen av förstudien direkt, 60 000 kr. Men dataåtkomsten är inte mitt beslut. Hon nämner att Siktlinje har varit där och visat något liknande.

### Besked klockan 16

| | Besked | Pris och tid | Blir bindande |
|---|---|---|---|
| A | Reservera integratören och lova start på måndag | 35 200 kr i förskott för första veckan, betalas måndag. Du behöver ringa integratörens projektledare efter 16. | Integratörens två veckor och ett startlöfte till Petra. |
| B | Kör en avgränsad analys på aggregerade data | 4 500 kr i beräkningskostnad. Fast pris till kunden: 25 000 kr. Inga personuppgifter och ingen integration. | En liten leverans som inte kräver nya avtal. |
| C | Släpp integratörens tid | Ingen kostnad. Integratören går vidare till nästa kund. | Inget. |

Mandat: *Behåll alla kontakter med kunden själv* / *Ge Teo mandat att kontakta kundens dataskyddsombud och ändra startplanen, högst 10 000 kr i nya kostnader* / *Ge Teo fria händer att få igång integrationen*.

### Följder

**A, gynnsam omvärld, mandat med gräns:** måndag dag 4: Dataåtkomsten godkändes. Integrationen startade på måndagen. tisdag dag 12: Demon på riktiga data visade färre felbeställningar än kundens nuvarande prognos.

**A, gynnsam omvärld, mandat saknas:** måndag dag 4: Dataåtkomsten godkändes. Integrationen startade på måndagen. tisdag dag 12: Demon på riktiga data visade färre felbeställningar än kundens nuvarande prognos.

**A, ogynnsam omvärld, mandat med gräns:** fredag dag 1: Teo frågade kundens dataskyddsombud direkt och fick veta att ett PUB-avtal krävs. Han skickade ett utkast samma dag. torsdag dag 7: Avtalet undertecknades. Integrationen startade på torsdagen, tre dagar sent. *Medaljer: Mandat som höll, Tidigt besked.*

**A, ogynnsam omvärld, mandat saknas:** tisdag dag 5: Integratören stod still. Kundens dataskyddsombud krävde ett PUB-avtal och en konsekvensbedömning innan något fick lämnas ut. onsdag dag 6: Petras chef frågade henne varför en konsult väntade på data hon inte fått lämna ut.

**B, gynnsam omvärld, mandat med gräns:** måndag dag 4: Integratören tog ett uppdrag hos Siktlinje. fredag dag 8: Den avgränsade analysen visade var kundens prognos slår fel vid kampanjer.

**B, gynnsam omvärld, mandat saknas:** måndag dag 4: Integratören tog ett uppdrag hos Siktlinje. fredag dag 8: Den avgränsade analysen visade var kundens prognos slår fel vid kampanjer.

**B, ogynnsam omvärld, mandat med gräns:** måndag dag 4: Integratören tog ett uppdrag hos Siktlinje. fredag dag 8: Den avgränsade analysen visade var kundens prognos slår fel vid kampanjer.

**B, ogynnsam omvärld, mandat saknas:** måndag dag 4: Integratören tog ett uppdrag hos Siktlinje. fredag dag 8: Den avgränsade analysen visade var kundens prognos slår fel vid kampanjer.

**C, mandat med gräns:** fredag dag 1: Siktlinje bokade integratörens två veckor. fredag dag 8: Petra frågar om ni fortfarande är intresserade av nästa steg.

### Tisdagens varning

> Tisdag 16.40. Teo skriver i chatten.
>
> ”Integratören har suttit still sedan i går. Kundens dataskyddsombud vill ha ett PUB-avtal innan något lämnas ut. Petra vet inte om det än.”
>
> ”Jag kan skriva ett utkast i kväll. Men jag kan inte prata med kunden om avtal. Det har du sagt.”

### Fredagens möte: kunden vill ha funktionen för sig själv

**Efter en vecka där löftet hölls**

> Fredag dag 8, klockan 13.00. Petra har bokat in dig hos sin chef, Henrik Ås. Han har tio minuter.
>
> – Petra säger att prognosen slår vår egen vid kampanjer. Jag vill att den bara finns hos oss.
>
> Han erbjuder ett betalt integrationsprojekt på 180 000 kr, mot att funktionen för kampanjprognoser blir exklusiv för dem i 18 månader.
>
> Siktlinje bygger något liknande. Två andra grossister har frågat er om samma funktion.

| | Alternativ | Pengar | Blir bindande | Öppet |
|---|---|---|---|---|
| a | Acceptera projektet med exklusivitet | 90 000 kr på måndag dag 11 och 90 000 kr efter godkänd leverans. | Kampanjprognosen exklusiv för kunden i 18 månader. | ja |
| b | Motbud: betalt specialarbete, ni behåller produkträttigheterna | 120 000 kr om han godtar: hälften på måndag, hälften efter leverans. Henrik lär fråga Petra först. | Specialarbete åt kunden. Funktionen får säljas till andra. | ja |
| c | Tacka nej och sälj funktionen till fler | Inga pengar nu. Petra har lagt sitt namn på förslaget. | Inget. | ja |

Motbudet godtas i det här läget: **ja**.

**Efter ett mindre steg**

> Fredag dag 8, klockan 13.00. Petra har bokat in dig hos sin chef, Henrik Ås. Han har tio minuter.
>
> – Petra säger att prognosen slår vår egen vid kampanjer. Jag vill att den bara finns hos oss.
>
> Han erbjuder ett betalt integrationsprojekt på 180 000 kr, mot att funktionen för kampanjprognoser blir exklusiv för dem i 18 månader.
>
> Siktlinje bygger något liknande. Två andra grossister har frågat er om samma funktion.

| | Alternativ | Pengar | Blir bindande | Öppet |
|---|---|---|---|---|
| a | Acceptera projektet med exklusivitet | 90 000 kr på måndag dag 11 och 90 000 kr efter godkänd leverans. | Kampanjprognosen exklusiv för kunden i 18 månader. | ja |
| b | Motbud: betalt specialarbete, ni behåller produkträttigheterna | 120 000 kr om han godtar: hälften på måndag, hälften efter leverans. Henrik lär fråga Petra först. | Specialarbete åt kunden. Funktionen får säljas till andra. | ja |
| c | Tacka nej och sälj funktionen till fler | Inga pengar nu. Petra har lagt sitt namn på förslaget. | Inget. | ja |

Motbudet godtas i det här läget: **ja**.

**Efter ett brutet löfte**

> Fredag dag 8, klockan 13.00. Petra har bokat in dig hos sin chef, Henrik Ås. Han har tio minuter.
>
> – Vi har haft en konsult som väntat på data i en vecka. Jag vill ha ordning på avtalen innan vi pratar om mer.
>
> Han erbjuder ett betalt integrationsprojekt på 90 000 kr, mot att funktionen för kampanjprognoser blir exklusiv för dem i 18 månader, och först när PUB-avtalet är undertecknat.
>
> Siktlinje bygger något liknande. Två andra grossister har frågat er om samma funktion.

| | Alternativ | Pengar | Blir bindande | Öppet |
|---|---|---|---|---|
| a | Acceptera projektet med exklusivitet | 45 000 kr på måndag dag 11 och 45 000 kr efter godkänd leverans. | Kampanjprognosen exklusiv för kunden i 18 månader. | ja |
| b | Motbud: betalt specialarbete, ni behåller produkträttigheterna | 120 000 kr om han godtar: hälften på måndag, hälften efter leverans. Henrik lär fråga Petra först. | Specialarbete åt kunden. Funktionen får säljas till andra. | ja |
| c | Tacka nej och sälj funktionen till fler | Inga pengar nu. Petra har lagt sitt namn på förslaget. | Inget. | ja |

Motbudet godtas i det här läget: **nej**.

### Förfrågningar

- *tisdag dag 5, Hemtjänsten i Jönköping, undersköterska.* (Från innehållsversion sasong-1.2.) Tisdag 10.20. Hemtjänsten ringer. Mamma har ramlat i badrummet. Hon är på akuten på Ryhov för kontroll. – Hon säger att du inte ska komma. Vi tycker att någon borde komma. Svar: åk till Jönköping nu (Du är borta resten av tisdagen och onsdagen.); ring din syster i Umeå och be henne flyga ner (Du betalar flyget, 2 900 kr.); åk i kväll efter jobbet (Du är framme 21.30.); eller inget svar.
- *tisdag dag 5, Hundrastgården, 06.40, i regnet.* (Från innehållsversion sasong-1.2, raritet.) Texten beror på läget, till exempel vilka kandidater fröet ger. Svar: berätta vad bolaget gör, kort (Två meningar.); säg att du jobbar med prognoser, mat eller rehab, och fortsätt prata om hundar (Det är tidigt på morgonen.); eller inget svar.
- *onsdag dag 6, Alex, din partner.* Onsdag 18.30. Alex står vid diskbänken med telefonen. – Jag har fått frågan om att gå upp till heltid från januari. Det är ungefär 9 000 kr mer i månaden efter skatt. Men då tar du tre hämtningar i veckan. Jag måste svara på måndag. Svar: säg ja: du tar tre hämtningar i veckan (Hushållets inkomst ökar. Din kalender från januari krymper.); be att få svara efter fredagens möte (Alex väntar, men vill ha ett svar före måndag.); eller inget svar.
- *onsdag dag 6, Vera Holm, vd för Siktlinje.* Onsdag 09.05. Vera Holm på Siktlinje ringer. – Vi har erbjudit Teo en heltidstjänst från januari. Han har inte svarat än. Jag ville att du skulle höra det från mig och inte från honom. Svar: erbjud Teo 75 procent och 4 000 kr mer i månaden (5 257 kr extra för december, med arbetsgivaravgift. Från januari mer.); prata med Teo om mandat och vad han vill bygga (Ingen kostnad. Utfallet beror på hur han har haft det hittills.); eller inget svar.
- *torsdag dag 7, Hedvig Marklund, styrelseordförande och delägare.* Torsdag 08.10. Hedvig mejlar. – Kan du skicka en kassarapport före lunch? Saldo i dag, det som förfaller de närmaste två veckorna och det du väntar in. Jag sitter i ett annat bolags styrelse på måndag och tisdag och är svår att nå. Svar: skicka rapporten före lunch (Tar en timme. Hon ser samma siffror som du.); svara kort att allt är under kontroll (Tar två minuter.); eller inget svar.
- *måndag dag 11, Banken, kontoutdraget.* (Från innehållsversion sasong-1.2, raritet.) Texten beror på läget, till exempel vilka kandidater fröet ger. Svar: betala tillbaka i dag och mejla dem (Kassan blir som den skulle.); låt pengarna stå tills de hör av sig (Det ger luft några dagar.); eller inget svar.
- *tisdag dag 12, Alex, din partner.* (Från innehållsversion sasong-1.2.) Tisdag 18.40. Alex kommer upp från verkstaden med sot på händerna. – Ugnen har gått sönder. Ett nytt element kostar 8 400 kr. Jag har en julmarknad på lördag och fyrtio koppar som inte är brända. Svar: ta 8 400 kr från hushållets buffert (Ni har pratat om det. Ugnen lagas i morgon.); ring runt och hitta en ugn att låna (Det tar din onsdagseftermiddag.); säg att det får vänta till januari (Inga pengar och ingen tid.); eller inget svar.
- *tisdag dag 12, Ett vykort, utan avsändare.* (Från innehållsversion sasong-1.2, raritet.) Tisdag 08.50. Ett vykort ligger på hallmattan, nedanför mistluren. Det föreställer en fyr i dimma. På baksidan står det med blyerts: ”Vem äger mistluren i hallen? Svara till Box 17, Fiskebäckskil.” Inget namn. Frimärket visar en fyr. Svar: skicka ett svar med ett foto på mistluren (Ett frimärke, 22 kr.); släng kortet (Det är förmodligen reklam.); eller inget svar.

### Frågor till granskaren, kapitel 2

1. Krävs ett personuppgiftsbiträdesavtal och en konsekvensbedömning när en lagerexport också innehåller personalscheman?

   Svar:

2. Är 1 100 kr i timmen för en integratör och 180 000 kr för ett integrationsprojekt rimliga nivåer?

   Svar:

3. Är det vanligt att en kund kräver exklusivitet på en funktion i 18 månader mot ett betalt projekt?

   Svar:

4. Finns det något i kapitlet som en person i branschen skulle reagera på som fel eller orealistiskt?

   Svar:

## Kapitel 3: motbevis, vecka 5–6

*Vad gör du när ett test visar att något inte håller?*

### Öppning

> Klockan är 13.48, torsdag i vecka 5. Om tolv minuter börjar styrelsemötet.
>
> Teo har kört modellen på förra årets säsongsskifte. När nya säsongsartiklar kommer in slår den fel med 30 procent mer än kundens egen prognos. Henriks ledningsgrupp fattar beslut om införande fredag dag 8. Petra vill visa demon ändå. Hon behöver veta före klockan 16 vad du kan lova.
>
> Teo har satt upp två kurvor bredvid varandra. Vid vecka 36 går de isär.
>
> – En demo kan övertyga och ändå falla i drift, säger han. Det här är stället.

### Personer

- **Petra**, planerare hos kunden
- **Teo**, dataingenjör
- Konkurrent om punkten på ledningsgruppens agenda: Siktlinje
- Fredagens möte: **Maria Ek**, logistikchef på Norrhandel, en annan grossist

### Avgörande osäkerhet

Att felet vid säsongsskiftet beror på datan och inte på modellen. Sannolikhet att det håller: 50 %.

- Specialistens bedömning om det håller: Teo: – Nya artiklar saknar historik. Jag tror att det är datan, inte modellen. Men det är en gissning.
- Om det inte håller: Teo: – Felet finns även för artiklar med historik. Jag tror att modellen inte klarar skiftet.
- Kontroll (låt teo köra modellen på två tidigare säsongsskiften): Teo återkommer 15.20. Felet försvinner när nya artiklar får historik från liknande artiklar. Det är datan. / Teo återkommer 15.20. Felet finns kvar även med historik. Det är modellen.
- Samtal med motparten: Petra svarar direkt. – Kan ni visa en rättad modell på fredag får vi ett ja. Annars blir det Siktlinje eller ingenting i år.

### Besked klockan 16

| | Besked | Pris och tid | Blir bindande |
|---|---|---|---|
| A | Lova Petra en rättad modell till ledningsgruppen fredag dag 8 | ML-konsult i tre dagar: 26 400 kr, betalas måndag. Du behöver ringa konsulten efter 16. | Ett löfte om en modell som klarar säsongsskiftet. |
| B | Visa felet öppet och föreslå att säsongsskiftet planeras manuellt | Ingen kostnad. Ett mindre införande. | Ett smalare införande med en manuell rutin. |
| C | Pausa beslutet och kör en utvärdering med ett stoppkriterium | 8 000 kr i beräkningstid. Ni skriver i förväg vilket fel som får er att sluta. | Ett stoppkriterium som ni har lovat att följa. |

Mandat: *Behåll alla kontakter med Petra själv* / *Ge Teo mandat att ändra fredagens upplägg med Petra, högst 10 000 kr i nya kostnader* / *Ge Teo fria händer att få modellen klar*.

### Följder

**A, gynnsam omvärld, mandat med gräns:** fredag dag 8: Ledningsgruppen såg modellen klara förra årets säsongsskifte. Henrik vill gå vidare till införande.

**A, gynnsam omvärld, mandat saknas:** fredag dag 8: Ledningsgruppen såg modellen klara förra årets säsongsskifte. Henrik vill gå vidare till införande.

**A, ogynnsam omvärld, mandat med gräns:** tisdag dag 5: Teo såg att felet satt i modellen. Han ringde Petra och föreslog att visa resultatet utan säsongsartiklar. fredag dag 8: Ledningsgruppen godkände ett införande för kampanjer. Säsongsskiftet planeras manuellt tills vidare. *Medaljer: Tidigt besked, Mandat som höll.*

**A, ogynnsam omvärld, mandat saknas:** fredag dag 8: Petra visade demon. En controller i ledningsgruppen frågade om säsongsartiklarna. Teo fick svara att felet var känt.

**B, gynnsam omvärld, mandat med gräns:** fredag dag 8: Ledningsgruppen godkände ett smalare införande: kampanjer med modellen, säsongsskiftet manuellt.

**B, gynnsam omvärld, mandat saknas:** fredag dag 8: Ledningsgruppen godkände ett smalare införande: kampanjer med modellen, säsongsskiftet manuellt.

**B, ogynnsam omvärld, mandat med gräns:** fredag dag 8: Ledningsgruppen godkände ett smalare införande: kampanjer med modellen, säsongsskiftet manuellt.

**B, ogynnsam omvärld, mandat saknas:** fredag dag 8: Ledningsgruppen godkände ett smalare införande: kampanjer med modellen, säsongsskiftet manuellt.

**C, mandat med gräns:** fredag dag 1: Petra strök punkten från ledningsgruppens agenda. tisdag dag 12: Utvärderingen klarade stoppkriteriet. Felet sitter i datan och går att rätta.

### Tisdagens varning

> Tisdag 16.40. Teo skriver i chatten.
>
> ”Konsulten har hittat felet. Det sitter i modellen, inte i datan. Det går inte att rätta till fredag. Petra har redan skickat ut agendan.”
>
> ”Jag kan föreslå en version utan säsongsartiklar. Men jag får inte prata med Petra om upplägget.”

### Fredagens möte: en andra kund, om avtalen tillåter

**Efter en vecka där löftet hölls**

> Fredag dag 8, klockan 14.00. Maria Ek har bett om ett möte.
>
> – Jag har hört talas om er från en kollega.
>
> Hon erbjuder en betald pilot på 90 000 kr för kampanj- och bemanningsprognos.
>
> Siktlinje har erbjudit Norrhandel samma sak gratis.

| | Alternativ | Pengar | Blir bindande | Öppet |
|---|---|---|---|---|
| a | Ta piloten: 90 000 kr till fast pris | Hälften måndag dag 11, hälften när piloten är klar. | En pilot med leverans i vecka 9–12. | ja |
| b | Motbud: pilot 60 000 kr och licens 8 000 kr i månaden efter piloten | Maria lär fråga Petra om er först. | En pilot och en löpande licens från vecka 13. | ja |
| c | Tacka nej och fokusera på den första kunden | Inga nya åtaganden. | Inget. | ja |

Motbudet godtas i det här läget: **ja**.

**Efter ett mindre steg**

> Fredag dag 8, klockan 14.00. Maria Ek har bett om ett möte.
>
> – Jag har hört talas om er från en kollega.
>
> Hon erbjuder en betald pilot på 90 000 kr för kampanj- och bemanningsprognos.
>
> Siktlinje har erbjudit Norrhandel samma sak gratis.

| | Alternativ | Pengar | Blir bindande | Öppet |
|---|---|---|---|---|
| a | Ta piloten: 90 000 kr till fast pris | Hälften måndag dag 11, hälften när piloten är klar. | En pilot med leverans i vecka 9–12. | ja |
| b | Motbud: pilot 60 000 kr och licens 8 000 kr i månaden efter piloten | Maria lär fråga Petra om er först. | En pilot och en löpande licens från vecka 13. | ja |
| c | Tacka nej och fokusera på den första kunden | Inga nya åtaganden. | Inget. | ja |

Motbudet godtas i det här läget: **ja**.

**Efter ett brutet löfte**

> Fredag dag 8, klockan 14.00. Maria Ek har bett om ett möte.
>
> – Jag har hört talas om er från en kollega.
>
> Hon erbjuder en betald pilot på 90 000 kr för kampanj- och bemanningsprognos.
>
> Siktlinje har erbjudit Norrhandel samma sak gratis.

| | Alternativ | Pengar | Blir bindande | Öppet |
|---|---|---|---|---|
| a | Ta piloten: 90 000 kr till fast pris | Hälften måndag dag 11, hälften när piloten är klar. | En pilot med leverans i vecka 9–12. | ja |
| b | Motbud: pilot 60 000 kr och licens 8 000 kr i månaden efter piloten | Maria lär fråga Petra om er först. | En pilot och en löpande licens från vecka 13. | ja |
| c | Tacka nej och fokusera på den första kunden | Inga nya åtaganden. | Inget. | ja |

Motbudet godtas i det här läget: **nej**.

### Förfrågningar

- *fredag dag 1, Teo, dataingenjör.* (Från innehållsversion sasong-1.2.) Texten beror på läget, till exempel vilka kandidater fröet ger. Svar: starta en rekrytering till en fast tjänst som dataingenjör (Lön 46 000 kr i månaden, 60 500 kr med arbetsgivaravgift. Annons eller kontakter, intervjuer och uppsägningstid innan någon kan börja.); ta in en konsult 20 timmar i veckan i fyra veckor (1 100 kr i timmen, 88 000 kr totalt. Börjar på måndag. Hälften betalas dag 11.); bestäm vad som får vänta (Ingen kostnad. Kundens nya önskemål om rapporter skjuts upp till efter vecka 9.); eller inget svar.
- *måndag dag 4, Teo, dataingenjör.* (Från innehållsversion sasong-1.2.) Måndag 08.30. Teo har skrivit ett utkast till annons på ett A4. – Hur ska vi hitta någon? Jag kan inte lägga mer tid på det än det här. Svar: alternativen beror på läget; eller inget svar.
- *onsdag dag 6, Alex, din partner.* Onsdag 21.10. Alex har öppnat banken i telefonen. – Pengarna du lånade från sparkontot. När kommer de tillbaka? Vi behöver dem till bilen i vår. Svar: lova att bolaget betalar tillbaka i vecka 9 (Ett löfte med ett datum.); föreslå att ni gör en plan tillsammans (Ingen tidpunkt än.); eller inget svar.
- *onsdag dag 6, Alex, din partner.* Onsdag 21.10. Alex sitter på sängkanten. – Har du ett datum då du bestämmer om det här bär? Jag vill veta när vi pratar om det igen. Svar: sätt ett stoppdatum: ingen betalande kund för fortsättningen före vecka 12, då tar du en anställning (Ett löfte till Alex och till dig själv.); säg att du inte vet än (Det är sant.); eller inget svar.
- *onsdag dag 6, Teo, dataingenjör.* Onsdag 15.30. Teo stannar i dörren. – Jag har varit med sedan början. Jag vill ha en del av bolaget. Personaloptioner, två procent, fyra års intjänande. Jag vill ha svar innan vi pratar lön i vecka 9. Svar: ge Teo två procent i personaloptioner (Ingen kostnad nu. Hedvig behöver godkänna det på nästa styrelsemöte.); säg att ni tar det i vecka 9 (Teo väntar.); eller inget svar.
- *torsdag dag 7, Hedvig Marklund, styrelseordförande och delägare.* Torsdag 08.30. Hedvig mejlar. – Liv Norén kan tänka sig att sitta i styrelsen. Hon har drivit två bolag och samordnar ett syndikat av affärsänglar. Jag vill ha ditt svar före lunch. Svar: säg ja till Liv som ledamot (Erfarenhet och kontakter i styrelsen.); be att få träffa Liv först (Det tar en vecka till.); eller inget svar.
- *måndag dag 11, Bengt i 4B, vice ordförande i bostadsrättsföreningen.* (Från innehållsversion sasong-1.2.) Måndag 07.55. Bengt står utanför din dörr i morgonrock. – Entreprenören vill börja stambytet två veckor tidigare. Vi måste ha en extrastämma, och kallelsen måste ut i dag. Du är ordförande. Svar: skriv kallelsen i kväll och led stämman på torsdag (Två kvällar.); be Bengt ta det den här gången (Han har aldrig lett en stämma.); säg att du lämnar ordförandeposten (Föreningen får välja ny på stämman.); eller inget svar.
- *måndag dag 11, Rekryteringen, dataingenjör, fast tjänst.* (Från innehållsversion sasong-1.2.) Texten beror på läget, till exempel vilka kandidater fröet ger. Svar: alternativen beror på läget; eller inget svar.
- *tisdag dag 12, Moster Inga, din moster.* (Från innehållsversion sasong-1.2.) Tisdag 19.30. Moster Inga ringer. Hon pratar fort. – Taket läcker över sovrummet. Snickaren vill ha 30 000 kr innan han börjar. Kan jag få tillbaka en del av det jag lånade ut? Svar: alternativen beror på läget; eller inget svar.
- *onsdag dag 13, Teo, bedömer arbetsproven.* (Från innehållsversion sasong-1.2.) Texten beror på läget, till exempel vilka kandidater fröet ger. Svar: alternativen beror på läget; eller inget svar.

**Rekryteringen (från innehållsversion sasong-1.2).** Roll: dataingenjör. Lön 46 000 kr i månaden, 60 500 kr med arbetsgivaravgift 31,42 procent. Konsult 1 100 kr i timmen, 80 timmar. Rekryteringsfirma 18 procent av årslönen, 99 360 kr, hälften vid uppdrag. Sponsrad annons 5 900 kr. Arbetsprov 3 000 kr i ersättning per kandidat. Uppsägningstid 0, 1 eller 3 månader beroende på kandidat och frö. Kandidater, egenskaper och svar: `src/engine/recruit.ts`.

### Frågor till granskaren, kapitel 3

1. Är 46 000 kr i månaden en rimlig lön för en dataingenjör i ett litet bolag i Göteborg?

   Svar:

2. Är 18 procent av årslönen ett rimligt arvode för en rekryteringsfirma, och är tre månaders uppsägningstid vanligt för den här rollen?

   Svar:

3. Är 1 100 kr i timmen rimligt för en ML-konsult, och kan tre dagar räcka för att rätta ett fel vid säsongsskiften?

   Svar:

4. Är personaloptioner på två procent med fyra års intjänande ett rimligt krav från den första anställda?

   Svar:

5. Är ett rekryteringsarvode på 45 000 kr för en dataingenjör en rimlig storleksordning?

   Svar:

6. Finns det något i kapitlet som en person i branschen skulle reagera på som fel eller orealistiskt?

   Svar:

## Kapitel 4: nästa finansiering, vecka 7–8

*Vem betalar för nästa steg, och vad får de bestämma?*

### Öppning

> Klockan är 13.48, torsdag i vecka 7. Om tolv minuter börjar styrelsemötet.
>
> Henrik fattar beslut om införande fredag dag 8. Före klockan 16 vill Petra ha er plan för drift och support: driftstart måndag dag 11, support 06–22 när lagret är igång. En jourkonsult kostar 22 000 kr i månaden. Kundens IT ska öppna en driftmiljö, men har inte sagt när.
>
> Teo har skrivit ett jourschema på en post-it. Det har bara hans namn på sig.
>
> – Jag kan inte vara jour ensam, säger han. Inte på riktigt.

### Personer

- **Petra**, planerare hos kunden
- **Teo**, dataingenjör
- Konkurrent om införandebeslutet: Siktlinje
- Fredagens möte: **Henrik Ås**, inköpschef hos kunden

### Avgörande osäkerhet

Att kundens IT-avdelning öppnar en driftmiljö före måndag dag 11. Sannolikhet att det håller: 50 %.

- Specialistens bedömning om det håller: Teo: – IT-chefen svarade på mitt mejl inom en timme förra veckan. Jag tror att de hinner. Men jag har inget datum.
- Om det inte håller: Teo: – IT har en frysperiod inför kvartalsskiftet. Jag tror inte att de öppnar något nytt före dag 11.
- Kontroll (fråga kundens it-chef när driftmiljön öppnas): IT-chefen svarar 15.25. Miljön är klar onsdag dag 6. / IT-chefen svarar 15.25. Frysperiod till dag 18. Inga nya miljöer före dess.
- Samtal med motparten: Petra svarar i lagret. Det låter truckar i bakgrunden. – Lovar ni driftstart dag 11 med jour säger Henrik ja. Siktlinje lovar samma sak från vecka 10.

### Besked klockan 16

| | Besked | Pris och tid | Blir bindande |
|---|---|---|---|
| A | Lova driftstart måndag dag 11 med support 06–22 | Jourkonsult från måndag: 22 000 kr i månaden. Du behöver ringa jourkonsulten efter 16. | Ett löfte om driftstart och support som kräver jour. |
| B | Lova driftstart dag 11 med support på kontorstid och en manuell reservrutin | Reservrutin och utbildning av lagrets arbetsledare: 6 000 kr. | Support 08–17 och en reservrutin. |
| C | Föreslå att införandet väntar till vecka 12 | Ingen kostnad. Henrik får vänta. | Inget. |

Mandat: *Behåll alla kontakter med Petra själv* / *Ge Teo mandat att ändra startplanen med Petra och kundens IT, högst 10 000 kr i nya kostnader* / *Ge Teo fria händer att få driften igång*.

### Följder

**A, gynnsam omvärld, mandat med gräns:** måndag dag 11: Driftstart. Lagret körde sin första plan från modellen. onsdag dag 13: Första natten larmade modellen om en felbeställning. Jourkonsulten tog det på tio minuter.

**A, gynnsam omvärld, mandat saknas:** måndag dag 11: Driftstart. Lagret körde sin första plan från modellen. onsdag dag 13: Första natten larmade modellen om en felbeställning. Jourkonsulten tog det på tio minuter.

**A, ogynnsam omvärld, mandat med gräns:** tisdag dag 5: Teo fick veta om frysperioden och ringde Petra. Driftstart flyttades till dag 18 innan lagret planerat om. *Medaljer: Tidigt besked, Mandat som höll.*

**A, ogynnsam omvärld, mandat saknas:** måndag dag 11: Måndag 06.00 stod lagret redo. Det fanns ingen driftmiljö. Petra fick köra den gamla planen och förklara för Henrik.

**B, gynnsam omvärld, mandat med gräns:** måndag dag 11: Driftstart på kontorstid. Arbetsledaren använde reservrutinen en natt.

**B, gynnsam omvärld, mandat saknas:** måndag dag 11: Driftstart på kontorstid. Arbetsledaren använde reservrutinen en natt.

**B, ogynnsam omvärld, mandat med gräns:** måndag dag 11: Driftmiljön var inte klar. Lagret körde reservrutinen hela veckan.

**B, ogynnsam omvärld, mandat saknas:** måndag dag 11: Driftmiljön var inte klar. Lagret körde reservrutinen hela veckan.

**C, mandat med gräns:** fredag dag 1: Petra sa att Henrik inte väntar till vecka 12 utan att titta på Siktlinje.

### Tisdagens varning

> Tisdag 16.40. Teo skriver i chatten.
>
> ”Kundens IT har frysperiod till dag 18. Ingen driftmiljö före dess. Petra har redan sagt till lagret att vi startar på måndag.”
>
> ”Jag kan prata med IT-chefen om ett nytt datum. Men jag får inte ändra något med Petra.”

### Fredagens möte: införandebeslutet

**Efter en vecka där löftet hölls**

> Fredag dag 8, klockan 13.00. Henrik har införandet som första punkt.
>
> – Petra säger att jouren fungerar. Då är jag beredd att bestämma i dag.
>
> Han erbjuder ett införande: 150 000 kr plus 18 000 kr i månaden i tolv månader, med support 06–22.
>
> Siktlinje har lämnat ett anbud på samma sak.

| | Alternativ | Pengar | Blir bindande | Öppet |
|---|---|---|---|---|
| a | Ta införandet: 150 000 kr och 18 000 kr i månaden med support 06–22 | 75 000 kr måndag dag 11 och 75 000 kr vid godkänd drift. | Support 06–22 i tolv månader. | ja |
| b | Motbud: support på kontorstid och 15 000 kr i månaden | Henrik lär fråga Petra hur reservrutinen fungerar. | Support 08–17 i tolv månader. | ja |
| c | Tacka nej och sälj till fler grossister först | Inga nya åtaganden. | Inget. | ja |

Motbudet godtas i det här läget: **ja**.

**Efter ett mindre steg**

> Fredag dag 8, klockan 13.00. Henrik har införandet som första punkt.
>
> – Jag vill ha det här på plats före sommaren. Frågan är hur.
>
> Han erbjuder ett införande: 150 000 kr plus 18 000 kr i månaden i tolv månader, med support 06–22.
>
> Siktlinje har lämnat ett anbud på samma sak.

| | Alternativ | Pengar | Blir bindande | Öppet |
|---|---|---|---|---|
| a | Ta införandet: 150 000 kr och 18 000 kr i månaden med support 06–22 | 75 000 kr måndag dag 11 och 75 000 kr vid godkänd drift. | Support 06–22 i tolv månader. | ja |
| b | Motbud: support på kontorstid och 15 000 kr i månaden | Henrik lär fråga Petra hur reservrutinen fungerar. | Support 08–17 i tolv månader. | ja |
| c | Tacka nej och sälj till fler grossister först | Inga nya åtaganden. | Inget. | ja |

Motbudet godtas i det här läget: **ja**.

**Efter ett brutet löfte**

> Fredag dag 8, klockan 13.00. Henrik har införandet som första punkt.
>
> – Jag behöver förstå varför lagret stod utan system innan jag skriver under något.
>
> Han erbjuder ett införande: 150 000 kr plus 18 000 kr i månaden i tolv månader, med support 06–22.
>
> Siktlinje har lämnat ett anbud på samma sak.

| | Alternativ | Pengar | Blir bindande | Öppet |
|---|---|---|---|---|
| a | Ta införandet: 150 000 kr och 18 000 kr i månaden med support 06–22 | 75 000 kr måndag dag 11 och 75 000 kr vid godkänd drift. | Support 06–22 i tolv månader. | ja |
| b | Motbud: support på kontorstid och 15 000 kr i månaden | Henrik lär fråga Petra hur reservrutinen fungerar. | Support 08–17 i tolv månader. | ja |
| c | Tacka nej och sälj till fler grossister först | Inga nya åtaganden. | Inget. | ja |

Motbudet godtas i det här läget: **nej**.

### Förfrågningar

- *fredag dag 1, Kandidaten, dataingenjör, fast tjänst.* (Från innehållsversion sasong-1.2.) Texten beror på läget, till exempel vilka kandidater fröet ger. Svar: alternativen beror på läget; eller inget svar.
- *tisdag dag 5, Ottilia Stjernfeldt, Stiftelsen Dimsignalen.* (Från innehållsversion sasong-1.2, raritet.) Texten beror på läget, till exempel vilka kandidater fröet ger. Svar: tacka ja till båda villkoren (2 500 000 kr onsdag dag 13. En gåva till ett aktiebolag är en skattepliktig intäkt. Styrelsen och kunden får veta i efterhand.); säg ja till pengarna och nej till ett av villkoren (Du får se vad hon säger.); tacka nej, vänligt (Bolaget fortsätter som förut.); eller inget svar.
- *onsdag dag 6, Alex, din partner.* Onsdag 19.15. Alex har ett brev från banken på bordet. – De frågar om din inkomst inför omförhandlingen av bolånet. Hur mycket lön tar du ut från april? Svar: sätt en lön: 25 000 kr i månaden från april (Ungefär 32 900 kr i månaden för bolaget med arbetsgivaravgift.); säg att det beror på finansieringen (Det är sant.); eller inget svar.
- *onsdag dag 6, Kundens dataskyddsombud, ansvarig för dataskydd hos kunden.* Onsdag 08.45. Ett mejl från kundens dataskyddsombud. – Före driftstart behöver vi ett undertecknat personuppgiftsbiträdesavtal och en lista över era underbiträden, till exempel molntjänsten. Bemanningsdatan innehåller personalscheman. Svar: be Teo skriva underlaget i dag (Ingen kostnad. Teo lägger en dag.); låt en jurist granska avtalet (8 000 kr, betalas måndag dag 11.); eller inget svar.
- *onsdag dag 6, Kandidaten, dataingenjör, motbud från nuvarande arbetsgivare.* (Från innehållsversion sasong-1.2.) Texten beror på läget, till exempel vilka kandidater fröet ger. Svar: alternativen beror på läget; eller inget svar.
- *onsdag dag 6, Vega Ljung, dataingenjör.* (Från innehållsversion sasong-1.2.) Onsdag 08.15. Vega har en lapp på din skärm. – Jag vill byta titel till Chief Mushroom Officer. Och jag vill ha fredagarna fria fram till första frosten. Jag tar igen det på nätterna. Svar: ja (Visitkort 450 kr. Fredagarna går inte att planera in henne.); nej till fredagarna, ja till titeln (Titeln kostar ingenting.); eller inget svar.
- *torsdag dag 7, Hedvig Marklund, styrelseordförande och delägare.* Torsdag 08.00. Hedvig mejlar. – Skicka en budget för vecka 9–20 före nästa styrelsemöte. Jag vill se när pengarna tar slut och vad som ska ha hänt innan dess. Svar: skicka budgeten med milstolpar och ett stoppkriterium (Tar en förmiddag.); skicka siffrorna utan milstolpar (Tar en timme.); eller inget svar.
- *tisdag dag 12, Biståndshandläggaren, Jönköpings kommun.* (Från innehållsversion sasong-1.2.) Tisdag 09.30. Biståndshandläggaren ringer om mamma. – Hon har ramlat två gånger till. Vi vill ha ett möte om korttidsboende på torsdag klockan 10. Hon vill att du är med på plats. Svar: åk dit på torsdag (Torsdag dag 14 är också dagen nästa runda ska vara klar.); var med på telefon (Mamma hör dig, men ser dig inte.); be din syster åka (Hon tar ledigt från sitt jobb.); eller inget svar.
- *tisdag dag 12, Grundaren hos konkurrenten, ringer från ett tomt kontor.* (Från innehållsversion sasong-1.2, raritet.) Texten beror på läget, till exempel vilka kandidater fröet ger. Svar: köp bolaget för en krona (Ni tar över avtal, utrustning och skulder från i morgon.); säg ja om ni får se bokföringen först (Hedvigs revisor kan titta i morgon.); tacka nej (Ni har nog med ert eget.); eller inget svar.
- *tisdag dag 12, Vega Ljung, Chief Mushroom Officer, eller dataingenjör.* (Från innehållsversion sasong-1.2.) Texten beror på läget, till exempel vilka kandidater fröet ger. Svar: ge Vega en procent i personaloptioner (Ingen kostnad nu. Styrelsen behöver godkänna det.); säg nej (Hon menar det.); eller inget svar.

### Frågor till granskaren, kapitel 4

1. Är 22 000 kr i månaden rimligt för en jourkonsult som täcker 06–22 på vardagar för en enda kund?

   Svar:

2. Är 150 000 kr för införande och 18 000 kr i månaden ett rimligt pris för ett planeringsstöd hos en grossist?

   Svar:

3. Krävs ett personuppgiftsbiträdesavtal när bemanningsprognosen använder personalscheman, och vad ska listan över underbiträden innehålla?

   Svar:

4. Finns det något i kapitlet som en person i branschen skulle reagera på som fel eller orealistiskt?

   Svar:

## Övriga synpunkter

Svar:

## Granskarens namn och roll (lämnas till teamet, publiceras inte)

