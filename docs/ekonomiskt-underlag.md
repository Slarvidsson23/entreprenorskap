# Entreprenörskapslyftet – ekonomiskt underlag

Version 0.3 · 2026-12-14 · Skrivet för hand. De värden som gäller står i koden (`econ` i `src/engine/content.ts` och parametrarna överst i `src/engine/sim.ts`) och listas i den genererade `docs/ekonomimodell.md`. Det här dokumentet förklarar var beloppen kommer ifrån och varför de har den storleken.

## Varför beloppen ändrades i steg 3

I steg 1 och 2 var skalan för liten för att vara trovärdig för målgruppen. En startkassa på 11 000 kr, en integratör för 12 000 kr i veckan och en affärsängel som köper 10 % för 150 000 kr känns fel för den som har drivit ett projekt eller arbetat i branschen. Spelaren ska kunna känna igen storleksordningarna, även om bolagen är fiktiva.

Principer:

1. **Samma spänning, större skala.** Måndagens förfall är fortfarande större än startkassan i alla tre spår. Glappet utan styrelsens hjälp är 10 000–13 000 kr, och beskedet klockan 16 kan göra det mycket större.
2. **Varje belopp har en källa eller en uttalad bedömning.** Källa anges där det finns en offentlig siffra. Där priset sätts på offert (provning, konstruktionsbyrå) är beloppet en bedömning och markeras så.
3. **Rätt slags pengar.** Lån, bidrag, fakturor och investeringar beter sig olika i kassan. Ett beviljat bidrag är inte kassa. En faktura går att sälja men kostar. Ett ägarlån ska betalas tillbaka.
4. **Exklusive moms.** Alla belopp i spelet är exklusive moms, som i ett bolags kassaprognos före momsredovisningen.

## Regler och avgifter som gäller alla spår

| Post | Värde i spelet | Källa och bedömning |
|---|---|---|
| Arbetsgivaravgift | 31,42 % | Skatteverket, arbetsgivaravgifter 2026. Den tillfälliga nedsättningen för 19–23-åringar (20,81 % på lön upp till 25 000 kr, april 2026–september 2027) gäller inte Teo, som spelet antar är över 23 år. |
| Förseningsersättning | 450 kr | Lag (2013:155) om ersättning för inkassokostnader m.m.: fast belopp mellan näringsidkare vid sen betalning. |
| Dröjsmålsränta | 10 % per år | Räntelagen: referensränta plus åtta procentenheter. Riksbankens referensränta 2,00 % andra halvåret 2026. |
| Påminnelseavgift | 60 kr | Inkassokostnadslagen. Får tas ut om det avtalats. Spelet antar att det har avtalats. |
| Fakturaköp | 3 % av fakturabeloppet | Fakturabelåning och fakturaköp kostar normalt 1–3 % av fakturabeloppet. Ett nytt bolag utan historik hamnar i den övre delen. Bedömning. |
| Ägarlån | 20 000–60 000 kr, räntefritt, återbetalas efter sex veckor | Vanligt sätt för delägare i ett litet aktiebolag att överbrygga kortare glapp. Taket på 60 000 kr är en bedömning av vad en enskild ordförande kan låna ut på ett samtal. |
| Hushållets buffert | 40 000 kr | Bedömning: en buffert på ett par månaders utgifter för ett hushåll med barn. |
| Verifieringsmedel | 50 000 kr | Universitetens innovationskontor beviljar verifieringsmedel stegvis, till exempel upp till 300 000 kr per projekt hos UU Innovation. Första steget är mindre. Utbetalning sker mot redovisade kostnader, därför hjälper det inte kassan inom två veckor. |

Andra finansieringsformer som spelet inte har med än: Vinnovas Innovativa Startups (upp till 500 000 kr för projekt upp till nio månader) och Almis mikrolån (upp till 200 000 kr). Båda tar längre tid än två veckor från ansökan till pengar och passar därför i en senare del av spelet.

## Livsmedel

En restaurangprodukt i storköksförpackning, sålda via grossist.

| Post | Värde | Källa och bedömning |
|---|---|---|
| Förpackning | Hink à 2 kg | Storköksförpackningar ligger kring 2–2,6 kg. |
| Pris till grossisten | 240 kr per hink | Rimligt grossistpris för en förädlad produkt i storköksformat (120 kr/kg). Bedömning. |
| Råvara och produktionstid | 75 kr per hink | Ger ett täckningsbidrag på ca 69 % före emballage och frakt, vilket passar en liten producent som hyr in produktion. Bedömning. |
| Order i besked A | 400 hinkar, 96 000 kr | En grossist som provar en ny leverantör beställer några hundra förpackningar. |
| Förskott | 30 % | Vanligt villkor när en köpare vill säkra kapacitet. |
| Snabbprov och omprov | 2 500 kr och 6 500 kr | Laboratorier och livsmedelsinkubatorer som Krinova sätter pris på offert. Beloppen är en bedömning för en mikrobiologisk analys och en sensorisk bedömning. |
| Hyra för provkök och emballage | 58 000 kr | Månadshyra för produktionstid i ett delat kök plus en första emballageorder. Bedömning. |
| Distributörens bidrag | 45 000 kr för ett kvartal | Emballage och frakt för en regional distribution. Motsvarar ungefär 6 % av tre månaders volym à 800 hinkar. |

## Medicinteknik

Ett återanvändbart hjälpmedel för rehabövningar, på väg mot en klinisk utvärdering.

| Post | Värde | Källa och bedömning |
|---|---|---|
| Delbetalning till konstruktionsbyrån | 95 000 kr | Tre funktionsprototyper i en iteration. Konstruktionsbyråer tar 900–1 300 kr i timmen. Bedömning. |
| Verifieringstest | 85 000 kr | Användbarhetstest med femton patienter och mätning hos en testpartner. Pris på offert. Bedömning. |
| Etappbetalning vid godkänt test | 150 000 kr | Industripartnerns betalning när en milstolpe är oberoende verifierad. |
| Extern regulatorisk granskning | 24 000 kr | Två till tre dagar för en konsult inom kvalitet och regulatoriska frågor. |
| Distributörens utvecklingskapital | 400 000 kr | Förskott från en distributör som vill säkra ensamrätt. |
| Esters investering | 800 000 kr för 10 % | Värdering 8 Mkr efter investeringen. Svenska pre-seed-rundor är ofta 2–6 Mkr, och en affärsängel tar sällan hela rundan. 800 000 kr är en rimlig första check. I steg 2 var värderingen 1,5 Mkr, vilket var för lågt. |

## Digitalt beslutsstöd

Planeringsstöd för lager och bemanning hos grossister.

| Post | Värde | Källa och bedömning |
|---|---|---|
| Löner | 67 024 kr | Grundaren 30 000 kr och Teo på halvtid 21 000 kr i månadslön, plus 31,42 % arbetsgivaravgift. |
| Integratören | 1 100 kr i timmen, 35 200 kr i veckan | IT-konsulter tar ungefär 920–2 120 kr i timmen. Takpriser i offentliga ramavtal ligger kring 1 100–1 600 kr för en konsult på mellannivå. En integratör som en liten kund har råd med hamnar i den nedre delen. I steg 2 var veckan 12 000 kr, vilket motsvarar 300 kr i timmen. |
| Förstudie | 120 000 kr i två delar | Två till tre veckors arbete för ett litet team. |
| Integrationsprojekt | 180 000 kr | Ett integrationsprojekt mot en grossists lagersystem kostar i verkligheten 150 000–400 000 kr. Spelet ligger i den nedre delen eftersom kunden tar en risk med ett nytt bolag. |
| Löneökning för Teo | 5 257 kr i december | 4 000 kr mer i månaden plus arbetsgivaravgift. |

## Kontroller i koden

- Testerna kontrollerar att förseningsersättning, ränta, ägarlån, privat lån och fakturaköp räknas enligt tabellen ovan (`tests/engine.test.ts`).
- Saldot är aldrig negativt vid en dags slut efter att spelaren löst krisen.
- En såld faktura blir kassa en gång och försvinner ur fordringarna.
- Beviljade bidrag ligger bland fordringarna men går inte att sälja.

## Öppna frågor till sakkunnig granskning

1. Är 3 % rätt nivå för fakturaköp åt ett bolag som är yngre än ett år, eller ska spelet säga att det inte går alls?
2. Är ett räntefritt ägarlån från ordföranden realistiskt, eller ska det ha ränta och ett skriftligt avtal?
3. Är värderingen 8 Mkr efter investeringen rimlig för ett medicintekniskt bolag med en verifierad milstolpe men utan CE-märkning?
4. Ska löner kunna skjutas upp alls i spelet? I verkligheten kräver det den anställdes samtycke, och det påverkar förtroendet mer än pengarna.
