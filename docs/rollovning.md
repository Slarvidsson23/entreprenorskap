# Rollövning: Pengar, kontroll och nästa bevis

En fristående scen på cirka 15 minuter, byggd på Liv Noréns finansieringsmöte i medicinteknik, kapitel 3. Den startas från spelets startsida och påverkar inte säsongen.

## Upplägg

1. **Underlag.** Alla ser kassan (150 000 kr), användartestet, planen och erbjudandet: 1 500 000 kr för 20 procent, styrelseplats och vetorätt över budget, anställningar och nästa kapitalrunda. Varje roll har dessutom ett eget kort.
2. **Två frågor.** Spelaren väljer två av fem frågor. Svaren beror på vem som frågar.
3. **Lås en bedömning.** Viktigaste osäkerhet, vad som skulle ändra beslutet och vad den andra sidan inte kan släppa.
4. **Förhandla om en punkt.** Ändrad informationsrätt, utbetalning i etapper eller reserverat godkännande. Motparten kan säga nej och förklara vad som saknas. Det finns alltid en väg vidare: ta de ursprungliga villkoren eller avstå och låna av Almi mot borgen.
5. **90 dagar framåt.** Likviddag, styrelsemöte, budgetavvikelse, klinisk utvärdering, nästa runda och ett tillfälle då en rättighet i avtalet används.
6. **Byt roll och spela om samma läge.** Samma frö, samma dolda gränser. I par läser båda den andra sidans kort först.
7. **Avsluta** med frågan: *Vilken fråga hade gjort det möjligt att ge ett bättre besked första gången?*

## Roller

| Roll | Spelbar | Eget underlag |
|---|---|---|
| Grundaren | ja | Privat buffert, största tidsberoende eller det grundaren inte kan släppa (dolt, beror på fröet). |
| Liv Norén, syndikatet | ja | Mandat upp till 1,5 Mkr och det syndikatet måste ha (dolt, beror på fröet). |
| Aktiv affärsängel (Ester) | eget beslut | 200 000 kr: investera nu och introducera grundaren för en klinikchef, reservera pengarna tills utvärderingen håller, eller avstå med ett villkor för att komma tillbaka. |
| Mindre medinvesterare | eget beslut | 50 000 spelkronor: allt nu, hälften nu och hälften sparat till nästa runda, eller avstå. Ser sin exponering och vad som händer vid en runda till lägre värdering. |
| Innovationsstöd (Noor) | eget beslut | Finansiera utvärderingen med 40 000 kr mot redovisning, hänvisa till Almi, eller avvakta med villkor om ett mätbart kriterium. Ett negativt resultat räknas som ett lyckat stödutfall. |
| Styrelseledamot (Hedvig) | eget beslut | Skriver beslutet: vd:s beloppsgräns, rapportdag och villkor för omprövning. Ett beslut utan villkor ger två rimliga tolkningar när utvärderingen inte håller. |
| Erfaren företagsledare | eget beslut | Mandat till Amal, extern projektledare för 30 000 kr i månaden, eller att grundaren behåller besluten. |

## Dolda gränser

| Syndikatet måste ha | Punkter Liv godtar |
|---|---|
| Skydd mot dyra anställningar före verifieringen | utbetalning i etapper |
| Rätt att säga nej till nästa runda till lägre värdering | reserverat godkännande |
| Insyn: plats vid bordet och månadsrapport | informationsrätt, etapper |

| Grundaren kan inte släppa | Datorns grundare tar upp | Godtar Livs ursprungliga villkor |
|---|---|---|
| Att ingen kan stoppa Amals kollega | etapper | nej |
| Att ingen enskild investerare kan låsa nästa runda | informationsrätt | nej |
| Att pengarna kommer före dag 60 | reserverat godkännande | ja |

Modellen ligger i `src/engine/roleplay.ts` och testas i `tests/roleplay.test.ts`.

## Att titta efter

| Bedömning | Synligt bevis |
|---|---|
| Ekonomisk realism | Spelaren kan peka ut när kapitalet kommer, vad det finansierar och vad som kan flytta likviddagen. |
| Rollförståelse | Spelaren kan ange vem som fattar nästa beslut och vilka uppgifter den andra rollen saknade. |
| Omprövning | Spelaren kan säga vilket bevis som ändrade beskedet, eller motiverade att avstå. |
| Engagemang | Spelaren ber om en omgång till för att pröva ett villkor. |
