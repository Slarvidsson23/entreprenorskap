/**
 * Margit Rehn, 81 år, mentorn. Hon tog över sin pappas beslagsfabrik i Anderstorp 1968 och sålde den
 * 2004. Hon berättar långt och gärna, i gamla historier som nästan är gåtor. Varje historia har en
 * ledtråd i sig och en tolkning (”Vad menar hon?”) som spelaren kan öppna.
 *
 * Margit påverkar inte simuleringen. Vilken historia som kommer beror på scenen, kapitlet och hur
 * många gånger du har frågat, så samma genomspel får samma historier i samma ordning.
 *
 * I den guidade starten talar hon klarspråk: vad du ska göra, varför och vad du ska titta efter.
 */
import type { TrackDef } from "./track";

export type Theme =
  | "borja" | "start" | "styrelse" | "fraga" | "gissa" | "lofte" | "dag" | "kassa" | "nej" | "varning" | "kontroll" | "efter" | "rekrytera" | "hemma" | "slump";

export interface Anecdote {
  id: string;
  theme: Theme;
  title: string;
  text: string[];
  means: string;
  /** Raritet som historien antyder. */
  hint?: string;
}

const A = (theme: Theme, id: string, title: string, text: string[], means: string, hint?: string): Anecdote => ({ id: `${theme}-${id}`, theme, title, text, means, hint });

export const ANECDOTES: Anecdote[] = [
  // ---- Säsong 0: att börja ----
  A("borja", "gangjarn", "Pappa och gångjärnen", [
    "Pappa fick sin stroke en tisdag i oktober 1968. På onsdagen satt jag vid hans skrivbord i Anderstorp med en låda gångjärn som ingen ville ha. De var för tunga, sa alla.",
    "Jag frågade inte varför de var tunga. Jag frågade vem som klagade. Det var snickarna på husfabriken i Härnösand, inte de som köpte husen.",
    "Så jag åkte till Härnösand. Det tog två dagar med Amazonen, och jag fick punktering i Sollefteå. Det var den bästa punkteringen i mitt liv.",
  ], "Ta reda på vems problemet är, och träffa den personen. Inte den som pratar om problemet."),
  A("borja", "tva", "Två saker att säga", [
    "När Åke friade sa han att han hade två saker att säga och att den andra var viktigast. Den första handlade om hans mor i tolv minuter. Den andra var frågan.",
    "Jag har tänkt på det i femtio år. Kan du inte säga vad ditt bolag gör med två meningar, då vet du inte vilken av dem som är den viktiga.",
    "Säg den andra först.",
  ], "Börja med det viktigaste. Kan du inte säga det kort vet du inte än vad det är."),
  A("borja", "ljungdahl", "Herr Ljungdahl på Sparbanken", [
    "Herr Ljungdahl på Sparbanken i Värnamo frågade 1969 hur mycket jag behövde. Jag sa ett belopp.",
    "Han frågade hur mycket jag behövde om allt gick fel. Jag sa ett annat belopp. Han lånade ut det andra.",
    "Jag var arg i en vecka. Sedan gick allt fel i mars, och jag var inte arg längre.",
  ], "Räkna på hur stor bufferten behöver vara om det går fel, inte om det går som planerat."),
  A("borja", "atta", "Klockan åtta", [
    "Vi hade en regel hemma: ingen fick prata om fabriken efter klockan åtta. Åke höll den. Jag höll den nästan.",
    "Det jag lärde mig var att den som är hemma inte behöver veta allt. Men de måste få veta när det är allvar. Annars slutar de fråga.",
    "Och när de har slutat fråga är det för sent att börja berätta.",
  ], "Bestäm med dem hemma vad de ska få veta. Det viktigaste är att de får veta när det är allvar."),
  A("borja", "boken", "Meningen i kassaboken", [
    "Jag skrev en mening på insidan av min första kassabok: Jag skriver aldrig under något jag inte har läst två gånger.",
    "Jag bröt den en natt 1977. Det kostade mig nästan fabriken. Den historien får du en annan gång.",
    "Ett löfte till dig själv är det enda löfte som ingen annan påminner dig om. Därför är det det svåraste.",
  ], "Ingen håller dig till löftet du ger dig själv. Välj ett du kan hålla."),

  // ---- Kapitlets början ----
  A("start", "mandag", "Gullans måndagar", [
    "Varje torsdag satte sig Gullan med kassaboken och räknade fram till måndag. Inte till månadens slut. Till måndag.",
    "Hon sa att månadens slut var en dröm och måndagen var en räkning. Hon hade rätt i fyrtio år.",
    "Jag har aldrig sett en fabrik gå under den sista dagen i en månad. Det är alltid en måndag.",
  ], "Titta på det som förfaller närmast. Det är där pengarna tar slut."),
  A("start", "helge", "Morbror Helges kaffe", [
    "Styrelsen var pappa, morbror Helge och en revisor som hette Sten. Morbror Helge kom alltid tolv minuter för tidigt och drack kaffe i kontoret.",
    "Jag trodde att han var artig. Han kom för att fråga Gullan hur det egentligen gick.",
    "Läs det som står i boken innan någon annan gör det.",
  ], "Läs siffrorna innan mötet. Annars vet styrelsen mer än du."),
  A("start", "hallen", "Telefonen i hallen", [
    "Vi hade en svart telefon med fingerskiva i hallen. När den ringde efter fem visste jag att det var något.",
    "Ingen ringer en beslagsfabrik efter fem för att säga tack.",
    "Den som behöver dig efter klockan fem har behövt dig sedan lunch. Ring före.",
  ], "Om något kan bli ett problem senare i dag, hör av dig innan det blir det."),
  A("start", "ladorna", "De röda lådorna", [
    "1972 hade vi en order på skruv till ett båtvarv på Orust. Allt var klart utom en sak: färgen på lådorna. Jag tänkte att den lilla saken löser sig.",
    "Det var den som inte löste sig. Varvet fick inte ha röda lådor på kajen, på grund av ett gammalt gräl med hamnkaptenen.",
    "Fråga om den lilla saken först. Den stora frågar alla om.",
  ], "Det som ser oviktigt ut men som ingen har kontrollerat stoppar ofta affären."),
  A("start", "torsdag", "Torsdagar", [
    "Torsdagar är farliga. Man tror att veckan nästan är slut, och så lovar man saker till fredag.",
    "Pappa sa: på torsdagar lovar vi ingenting till fredag. Vi lovar till tisdag.",
    "Folk tyckte att vi var långsamma. Vi var aldrig sena.",
  ], "Lova inte för snabbt. Det är bättre att lova senare och hålla det."),

  // ---- Styrelsen ----
  A("styrelse", "siffran", "Hur mycket och när", [
    "Morbror Helge frågade alltid samma sak: hur mycket, och när. Han frågade aldrig varför. Varför kunde jag berätta efteråt.",
    "Kom du utan siffran fick du komma tillbaka i morgon.",
    "Kom du med siffran och ett förslag fick du ett ja innan kaffet hann kallna.",
  ], "Ge styrelsen en exakt siffra, ett datum och ett förslag. Då kan de besluta."),
  A("styrelse", "sten", "Sten och de goda nyheterna", [
    "Revisorn Sten blev nervös av goda nyheter. Han sa att goda nyheter är det man säger när man inte har räknat klart.",
    "1979 sa jag till styrelsen att allt såg bra ut. I april fick jag förklara varför det inte gjorde det.",
    "Sten sa ingenting. Han behövde inte.",
  ], "Säg inte att planen håller om du inte har räknat. Styrelsen minns det."),
  A("styrelse", "protokoll", "Protokollet", [
    "Allt som inte står i protokollet har inte hänt, sa pappa. Jag tyckte att det var byråkrati.",
    "Sedan lånade morbror Helge ut pengar till mig per telefon en natt 1982. När han dog två år senare fanns lånet ingenstans. Hans barn trodde att jag hade fått pengarna.",
    "Det tog fyra år att reda ut. Kusinerna pratar inte med mig än.",
  ], "Se till att lån och beslut skrivs ner, också när det går fort."),
  A("styrelse", "sist", "Den som frågar sist", [
    "I en styrelse är det den som frågar sist som bestämmer. Det tog mig tio år att förstå.",
    "Den som pratar först vill bli hörd. Den som frågar sist vill veta.",
    "Svara den sista ordentligt.",
  ], "Lyssna efter den som ställer frågor, inte den som pratar mest. Där fattas besluten."),
  A("styrelse", "press", "Pressen 1974", [
    "1974 behövde jag 40 000 kronor till en ny press. Jag gick runt i tre veckor innan jag frågade styrelsen.",
    "När jag frågade sa morbror Helge: varför kom du inte för tre veckor sedan? Då hade vi kunnat köpa den begagnad i Vaggeryd.",
    "Det var första gången jag förstod att en styrelse inte bara är något man redovisar för.",
  ], "Be styrelsen om hjälp tidigt. De kan mer än du tror, men bara om de vet i tid."),

  // ---- Före klockan 16 ----
  A("fraga", "tanaka", "Tanaka-sans fråga", [
    "Tanaka-san från Osaka besökte oss 1981. Han ställde en enda fråga på hela dagen, efter lunch: vad gör ni när det går fel?",
    "Jag svarade i tjugo minuter. Han skrev ner en mening. Sedan beställde han.",
    "Långt senare frågade jag vad han hade skrivit. Det var: hon vet vad som går fel.",
  ], "Den bästa frågan handlar om vad som händer när något går snett. Svaret visar om planen håller."),
  A("fraga", "erling", "Det tror jag", [
    "Vi hade en svetsare som hette Erling. När jag frågade om något skulle hålla svarade han alltid: det tror jag.",
    "En dag frågade jag hur han visste. Han sa: det vet jag inte, men jag har en känsla.",
    "Från den dagen frågade jag två saker. Tror du det? Och har du provat det? Det är inte samma fråga.",
  ], "En bedömning är inte ett prov. Fråga om någon har kontrollerat det, eller bara tror."),
  A("fraga", "mistlur", "Mistluren", [
    "Åkes morfar var fyrvaktare. Han blåste i sin mistlur varje gång det blev dimma, i trettio år. Sedan aldrig mer, för då kom radiofyrarna.",
    "Åke sa att det fanns folk som samlade på mistlurar. Rika människor, som skrev vykort till dem som hade en. Jag trodde aldrig på det.",
    "Men om du har en mistlur i hallen: svara på posten.",
  ], "En fråga kan komma från ett oväntat håll. Svara på den. Det kostar ett frimärke.", "ottilia"),
  A("fraga", "fagerstrom", "Bröderna Fagerström", [
    "Bröderna Fagerström i Gislaved ringde aldrig sina kunder. De väntade på att kunderna skulle ringa dem.",
    "Jag ringde. Inte för att sälja. För att fråga hur gångjärnen satt efter en vinter. Det tog en halvtimme varje fredag.",
    "Fagerströms finns inte längre.",
  ], "Prata med kunden själv, särskilt när du inte har något att sälja."),
  A("fraga", "halvtimmar", "Fem halvtimmar", [
    "En dag har färre halvtimmar än man tror. Jag räknade en gång. På en vanlig dag hade jag fem som var mina. Resten var andras.",
    "Så jag skrev upp på morgonen vad de fem skulle användas till.",
    "Den som inte bestämmer det själv får det bestämt åt sig.",
  ], "Tiden före ett beslut är kort. Välj det som kan ändra beslutet, inte det som känns bra."),

  // ---- Förutsägelser ----
  A("gissa", "vadet", "Vadet om Båstad", [
    "Åke och jag slog vad varje nyår om hur många gångjärn vi skulle sälja. Den som kom närmast fick välja semesterort.",
    "Åke vann sju år i rad. Han sa en lägre siffra än jag, varje gång.",
    "Jag var för optimistisk i sju år, och vi var i Båstad i sju år. Jag tycker inte om Båstad.",
  ], "Skriv ner vad du tror och jämför med utfallet. Då ser du åt vilket håll du brukar ha fel."),
  A("gissa", "radion", "Mannen på radion", [
    "Det finns en man på radion som har sagt ”regn i morgon, sjuttio procent” i fyrtio år.",
    "Jag har räknat. Det regnar ungefär sju gånger av tio när han säger det.",
    "Han är den enda man jag litar på helt. Han vet hur säker han är.",
  ], "Säkerheten du anger ska stämma i längden. Sjuttio procent ska vara rätt ungefär sju gånger av tio."),
  A("gissa", "pontus", "Pontus den förste", [
    "Pontus den förste visste alltid när Åke skulle komma hem, tio minuter innan bilen syntes. Alla trodde att han var synsk.",
    "Det var han inte. Han hörde Amazonen vid kyrkan.",
    "Det som ser ut som en känsla är ofta något man har hört utan att veta om det. Fråga dig vad du har hört.",
  ], "Försök säga vad din känsla bygger på. Då kan du kontrollera den."),
  A("gissa", "blyerts", "Blyerts och bläck", [
    "Gullan skrev prognosen i blyerts och utfallet i bläck. Varje månad suddade hon ut prognosen när bläcket kom.",
    "En dag frågade jag varför hon inte sparade prognosen. Hon blev tyst. Sedan började hon spara dem.",
    "Efter ett år såg vi att vi alltid räknade med betalningar en vecka för tidigt.",
  ], "Spara din bedömning innan du vet hur det gick. Annars lär du dig inget av den."),
  A("gissa", "lastbilen", "Det minst säkra", [
    "När allt ser säkert ut, fråga vilket som är minst säkert. Det finns alltid ett.",
    "1986 var det att lastbilen skulle komma på fredag. Den kom på måndag.",
    "Allt annat stämde, och det hjälpte inte ett dugg.",
  ], "Leta upp det antagande som är svagast. Det är oftast där det brister."),

  // ---- Beskedet ----
  A("lofte", "goteborg", "Fredagen i Göteborg", [
    "Varuhuset i Göteborg ville ha 4 000 beslag till en fredag. Jag sa ja innan jag hade frågat Erling om pressen klarade det. Den klarade 3 100.",
    "Jag körde själv de sista 900 i Amazonen på lördagen.",
    "Inköparen sa tack. Sedan köpte hon aldrig mer av oss. Hon sa att hon inte kunde planera med någon som sa ja så fort.",
  ], "Lova det du kan hålla med det du vet. Ett för stort ja kan kosta mer än ett nej."),
  A("lofte", "nyckel", "Erlings nyckel", [
    "Jag gav Erling en nyckel till fabriken 1975 och sa: du får beställa stål för upp till 5 000 kronor utan att fråga mig.",
    "Han beställde aldrig för mer än 4 800. Men han beställde i tid, varje gång, också när jag var i Osaka.",
    "Ett mandat är en nyckel och en gräns. Utan gränsen vågar ingen använda nyckeln.",
  ], "Ge den som gör jobbet rätt att besluta, med en tydlig gräns. Då behöver ingen vänta på dig."),
  A("lofte", "dagis", "Hämtningen 1971", [
    "Jag missade en hämtning på dagis 1971. En gång.",
    "Min son minns det fortfarande. Han är 56 år.",
    "Han minns inte en enda av de tusentals gånger jag kom i tid.",
  ], "Ett löfte hemma väger tungt. Säg till i tid om du inte kan hålla det."),
  A("lofte", "kronan", "Samtalet från Gislaved", [
    "Bröderna Fagerström ringde mig en kväll 1994. De skulle lägga ner och ville sälja allt till mig för en krona.",
    "De ringde inte för att jag var störst. De ringde för att deras kunder hade sagt att jag höll det jag lovade.",
    "Jag sa ja. Sedan hittade jag skulderna. Läs bokföringen först, men se till att få samtalet.",
  ], "Den som håller sina löften får erbjudanden som andra inte får. Granska innan du köper.", "kronan"),
  A("lofte", "mars", "Till mars", [
    "Det finns nästan alltid ett tredje svar mellan ja och nej. Jag kallar det ”ja, till det här”.",
    "Tanaka-san sa aldrig nej. Han sa: det här kan vi göra till mars.",
    "Och så gjorde han det till mars.",
  ], "Ett mindre åtagande som du kan hålla kan vara bättre än både ja och nej."),

  // ---- Vanliga dagar ----
  A("dag", "hundrast", "Pontus den fjärde", [
    "Pontus den fjärde och jag går till hundrastgården halv sju. Där står landshövdingens fru, en biskop som har gått i pension och en man som äger halva Gnosjö.",
    "Ingen pratar om affärer. Alla vet allt om varandras hundar.",
    "Om du har en hund: gå tidigt, och prata om hunden. Resten kommer av sig självt.",
  ], "De som bestämmer finns också i vardagen. Där byggs förtroende, inte försäljning.", "hund"),
  A("dag", "lordag", "Lördagar", [
    "Vi hade aldrig öppet på lördagar. Pappa sa att den som jobbar sju dagar gör sex dagars arbete.",
    "Det har jag aldrig kunnat bevisa.",
    "Men jag har aldrig sett motsatsen heller.",
  ], "Vila är en del av arbetet. Den som aldrig stannar ser inte vad som händer."),
  A("dag", "posten", "Tre högar", [
    "Gullan öppnade posten klockan nio varje dag och sorterade den i tre högar: pengar in, pengar ut och övrigt.",
    "Övrigt var alltid den viktigaste. Där låg klagomålen och inbjudningarna.",
    "En gång låg där ett brev från en dam i Fiskebäckskil som jag aldrig svarade på.",
  ], "Läs det som inte ser viktigt ut. Där kommer det oväntade.", "ottilia"),
  A("dag", "termos", "Termosen", [
    "Jag hade alltid en termos i bilen. Inte för kaffets skull.",
    "För att kunna stanna en halvtimme till hos en kund utan att säga att jag var trött.",
    "Det är i den halvtimmen man får höra det de inte sa på mötet.",
  ], "Det viktigaste kommer ofta efter det formella. Ge det tid."),
  A("dag", "onsdag", "En onsdag i maj", [
    "Det hände ingenting en onsdag i maj 1983. Jag minns den för att jag satt med Gullan och gick igenom alla avtal vi hade.",
    "Vi hittade tre som löpte ut samma vecka i september.",
    "Den onsdagen räddade hösten.",
  ], "En lugn dag är bra för att se framåt: vad förfaller, vad löper ut, vad har du lovat."),

  // ---- Kassan ----
  A("kassa", "1992", "September 1992", [
    "I september 1992 höjde Riksbanken räntan till femhundra procent. Femhundra. Jag hade en checkkredit.",
    "Jag ringde banken på morgonen innan den öppnade, och vi kom överens om något. De som ringde på eftermiddagen fick inte samma villkor.",
    "Den som ringer först får välja.",
  ], "Ring den du är skyldig innan betalningen går tillbaka. Då har du något att förhandla med."),
  A("kassa", "lonerna", "Lönerna 1977", [
    "En gång kunde jag inte betala lönerna på utsatt dag. Det var 1977.",
    "Jag gick runt på golvet klockan sju och sa det till var och en, innan de hann se det. Erling sa: okej, fredag då.",
    "Ingen slutade. Om jag hade väntat till tio hade hälften gått hem.",
  ], "Om du inte kan betala, säg det själv innan den som drabbas märker det."),
  A("kassa", "bastad", "Kontot som hette Båstad", [
    "Åke och jag hade ett sparkonto som hette Båstad. Jag tog pengar från det till fabriken två gånger utan att fråga.",
    "Första gången sa han ingenting. Andra gången sa han ingenting heller.",
    "Men han bytte namn på kontot till Gnosjö. Det var värre.",
  ], "Pengar hemifrån till bolaget är ett beslut för två. Prata först."),
  A("kassa", "faktura", "Den sålda fakturan", [
    "Herr Ljungdahl lärde mig att man kan sälja en faktura. Man får pengarna i dag men lite mindre. Jag tyckte att det var fusk.",
    "Han sa: det är inte fusk, det är dyrt.",
    "Gör det när det är billigare än alternativet. Inte för att det är bekvämt.",
  ], "Att sälja en faktura kostar en avgift. Jämför den med vad de andra lösningarna kostar."),
  A("kassa", "dubbel", "Pengarna som kom två gånger", [
    "En gång betalade husfabriken i Härnösand samma faktura två gånger. 23 000 kronor för mycket. Gullan såg det på morgonen.",
    "Jag ville vänta. Vi behövde pengarna. Gullan ringde dem ändå, klockan nio.",
    "Deras ekonomichef köpte av oss i trettio år efter det. Han sa att han aldrig behövde räkna efter.",
  ], "Ärlighet när ingen ser på bygger förtroende som håller länge.", "dubbel"),

  // ---- Förfrågningar ----
  A("nej", "skylten", "Skylten i fikarummet", [
    "Ett nej i tid är bättre än ett ja som kommer för sent, sa pappa. Han sa det så ofta att vi satte upp det på en skylt i fikarummet.",
    "Någon ändrade det till: ett nej i tid är bättre än ett kaffe som kommer för sent.",
    "Det var också sant.",
  ], "Svara i tid, även om svaret är nej. Tystnad blir också ett svar."),
  A("nej", "tre", "Tre svar", [
    "Det finns tre svar: ja, nej och inget.",
    "Det tredje är det dyraste.",
    "Den som inte får svar hittar på ett själv, och det är aldrig det man hade velat ge.",
  ], "Om du inte svarar fattar någon annan beslutet åt dig."),
  A("nej", "hannover", "Mässan i Hannover", [
    "1984 blev vi bjudna till en mässa i Hannover. Monter, flyg och hotell. Jag sa ja för att det kändes viktigt.",
    "Vi fick två kunder och en förkylning.",
    "Det jag borde ha frågat var: vem kommer dit som vi inte kan träffa här hemma?",
  ], "Fråga vad ett erbjudande ger som du inte kan få på annat sätt, innan du säger ja."),
  A("nej", "gullan", "Gullans fråga", [
    "Gullan ställde samma fråga varje gång någon ville något av oss: vad kostar det om vi säger ja, och vad kostar det om vi säger nej?",
    "De flesta tänker bara på den första.",
    "Gullan tänkte på den andra först. Hon blev aldrig överraskad.",
  ], "Jämför vad båda svaren kostar, i pengar, tid och relationer."),
  A("nej", "eftermiddag", "En eftermiddag", [
    "Den som ber dig om något ber om din tid, också när de säger att de ber om pengar.",
    "Pengar kan man få tillbaka.",
    "Jag har aldrig fått tillbaka en eftermiddag.",
  ], "Räkna med tiden ett ja kostar, inte bara pengarna."),

  // ---- Tisdagens varning ----
  A("varning", "lastbil", "Lastbilen 1986", [
    "Lastbilen till Göteborg var sen 1986. Jag visste det på tisdagen. Jag ringde inte förrän på fredagen, för jag hoppades.",
    "Inköparen sa: om jag hade vetat på tisdagen hade jag kunnat flytta kampanjen. Nu kan jag ingenting.",
    "Hopp är ingen plan.",
  ], "Säg till så fort du vet att något blir fel. Den andra behöver tid att planera om."),
  A("varning", "obekvam", "Obekväma samtal", [
    "De obekväma samtalen blir inte bekvämare av att vänta.",
    "De blir bara längre.",
    "Det längsta samtal jag har haft varade i tre timmar och kunde ha tagit tio minuter i mars.",
  ], "Ett svårt samtal blir svårare ju längre du skjuter på det."),
  A("varning", "telex", "Telexet för fyrtio kronor", [
    "När vi var sena till Osaka 1983 skickade jag ett telex till Tanaka-san mitt i natten. Det kostade fyrtio kronor.",
    "Han svarade: tack för att ni sa det själva.",
    "Han beställde dubbelt så mycket året efter. Jag har aldrig fått så mycket för fyrtio kronor.",
  ], "Att själv berätta om en försening kan stärka förtroendet."),
  A("varning", "vanta", "Vänta och se", [
    "Pappa kallade det vänta och se-metoden.",
    "Han sa att den fungerade ungefär en gång av fem.",
    "Och att det var just den gången man kom ihåg.",
  ], "Att vänta och hoppas fungerar ibland. Det är därför det är frestande, och därför det är farligt."),
  A("varning", "klockan5", "Klockan fem i dag", [
    "Det hjälper att tänka på den som får beskedet.",
    "Vad gör hen klockan fem i dag om hen vet? Och vad gör hen om hen inte vet?",
    "Om svaret är olika ska du ringa.",
  ], "Tänk på vad den andra kan göra om hen vet i dag, jämfört med om hen får veta senare."),

  // ---- Fredagens möte ----
  A("kontroll", "sidan4", "Sidan fyra", [
    "1988 sålde jag tjugo procent till en man från Jönköping. Han ville ha en plats i styrelsen. Det var allt, sa han.",
    "Sedan ville han säga ja till varje inköp över 10 000 kronor. Det stod på sidan fyra.",
    "Jag hade läst sidan fyra. En gång.",
  ], "Läs vad pengarna ger den andra rätt att bestämma, inte bara hur mycket du får."),
  A("kontroll", "ensamratt", "Ensamrätten", [
    "Varuhuset ville ha ensamrätt i Västsverige i fem år. Det lät som en ära.",
    "Det betydde att jag inte fick sälja till någon annan i Göteborg, och att de kunde köpa hur lite de ville.",
    "De köpte lite.",
  ], "Ensamrätt ger motparten makt. Fråga vad du får i gengäld, till exempel en lägsta volym."),
  A("kontroll", "borgen", "Borgen vid köksbordet", [
    "Herr Ljungdahl ville att jag skulle gå i borgen för ett lån 1973. Åke läste papperet vid köksbordet.",
    "Han sa: det är vårt hus de pratar om.",
    "Jag hade inte tänkt på det som vårt hus. Jag hade tänkt på det som en underskrift.",
  ], "En personlig borgen betyder att hushållet står för skulden. Prata hemma först."),
  A("kontroll", "snabba", "De snabbaste pengarna", [
    "De snabbaste pengarna är oftast de dyraste. Inte i ränta. I villkor.",
    "Den som har bråttom att ge dig pengar har en anledning.",
    "Fråga vilken.",
  ], "Fråga varför pengarna kommer så snabbt, och vad som står i villkoren."),
  A("kontroll", "bilden", "Bilden före och efter", [
    "När man tar in pengar ska man rita en bild: vem bestämmer vad i dag, och vem bestämmer vad efteråt.",
    "Jag ritade den på en servett 1988. Det var för sent.",
    "Om bilden blir annorlunda ska man veta att det är priset, inte en detalj.",
  ], "Jämför vem som bestämmer före och efter. Den förändringen är en del av priset."),

  // ---- Efteråt ----
  A("efter", "ake", "Åkes anteckningsbok", [
    "Åke skrev ner tre saker varje kväll: vad som hände, vad han trodde skulle hända och vad han skulle göra annorlunda. Han gjorde det i fyrtio år.",
    "Jag läste böckerna efter att han dog.",
    "De sista tio åren hade han nästan alltid rätt om vad som skulle hända.",
  ], "Skriv ner vad du trodde och vad som hände. Med tiden blir du bättre på att bedöma."),
  A("efter", "otur", "Otur och dåliga beslut", [
    "Pappa skilde på otur och dåliga beslut. Otur var när stålet blev dyrt. Dåliga beslut var när vi hade köpt för lite innan.",
    "Han sa att den som kallar allt för otur inte lär sig något.",
    "Och den som kallar allt för dåliga beslut blir galen.",
  ], "Skilj på det du kunde påverka och det du inte kunde. Lär av det första."),
  A("efter", "1990", "Det bästa beslutet", [
    "Det bästa beslut jag har fattat gick åt skogen. 1990 sa jag nej till en stor order som jag inte kunde leverera.",
    "Kunden gick till Fagerströms, som levererade. Jag var arg i ett år.",
    "Sedan fick Fagerströms reklamationerna.",
  ], "Ett bra beslut kan få en dålig utgång. Bedöm beslutet efter vad du visste då."),
  A("efter", "igen", "Samma fråga", [
    "När något har gått bra ska man fråga samma sak som när något har gått dåligt: vad gjorde vi, och skulle vi göra det igen med det vi vet nu?",
    "Det är lättare att glömma när det gick bra.",
    "Jag glömde det 1985. Det var tur. Det visste jag inte då.",
  ], "Granska också det som gick bra. Det kan ha varit tur."),
  A("efter", "kartonger", "Skokartongerna", [
    "Gullan sparade alla kvitton i skokartonger, en kartong per år. Jag tyckte att det var onödigt.",
    "2004, när vi sålde, ville köparen se tjugo år bakåt.",
    "Vi hade allt. Det höjde priset rejält.",
  ], "Det du dokumenterar nu blir ditt bevis senare."),

  // ---- Rekrytering ----
  A("rekrytera", "dorrstangare", "Dörrstängaren", [
    "Jag anställde Erling 1974 för att han kom en kvart för tidigt till intervjun och lagade vår dörrstängare medan han väntade.",
    "Han sa ingenting om det.",
    "Jag såg det först när han hade gått.",
  ], "Se vad personen gör, inte bara vad hen säger. Ett arbetsprov visar mer än en intervju."),
  A("rekrytera", "formannen", "Hon frågade förmannen", [
    "Den bästa jag någonsin anställde frågade inte mig om jobbet. Hon frågade Erling om han trivdes.",
    "Han sa ja. Då ville hon börja. Hon sa att den som har det bra på golvet har en chef som lyssnar.",
    "Om de som jobbar hos dig trivs, fråga dem om de känner någon. Fråga mig också, så berättar jag om henne.",
  ], "De riktigt bra väljer arbetsplats efter hur de som redan arbetar där har det.", "vega"),
  A("rekrytera", "charm", "Den trevligaste", [
    "1979 anställde jag en försäljare som var den trevligaste människa jag har träffat. Han kunde prata med vem som helst om vad som helst.",
    "Han sålde ingenting på ett år.",
    "Han var för trevlig för att fråga efter ordern.",
  ], "Ett bra intryck i intervjun är inte samma sak som att kunna jobbet."),
  A("rekrytera", "uppsagning", "Uppsägningstiden", [
    "Ingen räknar med uppsägningstiden. Man hittar rätt person i oktober och tror att hen börjar i november. Hen börjar i februari.",
    "Under tiden gör samma människa som förut dubbelt så mycket.",
    "Och nu vet hen att hjälpen är på väg men inte här. Det är det tyngsta.",
  ], "Räkna med uppsägningstiden. Den som bär arbetet under tiden behöver avlastning ändå."),
  A("rekrytera", "verktyg", "Verktygsmakaren", [
    "När jag inte visste om jag behövde en person till tog jag in en pensionerad verktygsmakare tre dagar i veckan i två månader.",
    "Efter två månader visste jag att jag inte behövde en till person.",
    "Jag behövde en annan sorts person.",
  ], "Pröva behovet innan du anställer. Ibland är det en annan roll du behöver."),

  // ---- Hemma ----
  A("hemma", "kylskap", "Listan på kylskåpet", [
    "Vi hade en lista på kylskåpet: vem hämtar, vem lagar mat, vem ringer mamma.",
    "När fabriken brann, och det gjorde den lite 1981, var listan det enda som fungerade.",
    "Brandkåren tyckte att den var bra. De hade en likadan.",
  ], "Skriv ner vem som gör vad hemma. Det håller när allt annat är kaos."),
  A("hemma", "svarven", "Åkes svarv", [
    "Åke hade en snickarverkstad i garaget i tjugo år. Han tjänade aldrig en krona på den.",
    "När hans svarv gick sönder lagade jag den en söndag.",
    "Det var den bästa investering jag har gjort. Han pratade om den söndagen i sitt tal på min sjuttioårsdag.",
  ], "Det som är viktigt för den du lever med är också en del av din ekonomi."),
  A("hemma", "onsdagar", "Onsdagarna i Värnamo", [
    "Min mamma blev sjuk 1985, och jag åkte till Värnamo varje onsdag i två år.",
    "Fabriken klarade sig på onsdagar.",
    "Det visade sig att den klarade sig bättre, för då fick Erling bestämma.",
  ], "Om du behöver vara borta, ge någon annan rätt att besluta. Det kan stärka bolaget."),
  A("hemma", "sangkanten", "Sängkanten", [
    "De viktigaste samtalen i mitt äktenskap hölls på sängkanten. Aldrig vid köksbordet.",
    "Vid köksbordet pratade vi om pengar.",
    "På sängkanten pratade vi om vad pengarna var till.",
  ], "Prata hemma om varför du gör det här, inte bara om vad det kostar."),
  A("hemma", "midsommar", "Till midsommar", [
    "Åke frågade mig 1970: hur länge ska vi hålla på om det inte går? Jag sa: till midsommar.",
    "Det gick inte, och vi höll på ändå.",
    "Men vi pratade om det på midsommar. Det var det som räknades.",
  ], "Ett datum att prata om igen gör osäkerheten lättare att bära, för er båda."),

  // ---- Det oväntade ----
  A("slump", "sju", "Sju mistlurar", [
    "Det finns sju mistlurar kvar från Kockums. Jag vet var fyra är.",
    "En dam i Fiskebäckskil vet var alla sju är. Hon skrev till mig en gång. Jag svarade aldrig.",
    "Jag ångrar det. Jag hörde efteråt att hon ger bort pengar till dem som svarar.",
  ], "Ett oväntat erbjudande kan vara värt att undersöka. Fråga vad det binder dig till.", "ottilia"),
  A("slump", "regnrock", "Damen i gul regnrock", [
    "En dam i gul regnrock ville en gång ge mig en halv miljon om fabriken började tillverka fyrlyktor.",
    "Jag sa att jag skulle fundera.",
    "Hon väntade inte. Hon väntar aldrig.",
  ], "Ett erbjudande med villkor och kort tid kräver att du vet vad du vill innan det kommer."),
  A("slump", "tur", "Tur är tur", [
    "Folk säger att tur är när förberedelse möter tillfälle. Det är inte sant.",
    "Tur är tur.",
    "Men förberedelse gör att man märker den.",
  ], "Det oväntade blir en möjlighet om du har koll på läget."),
  A("slump", "gava", "Gåvan", [
    "Ingenting är gratis. Inte ens gåvor.",
    "En gåva kostar alltid att man ska vara tacksam.",
    "Ibland kostar den att man ska byta namn på något.",
  ], "Läs villkoren för en gåva lika noga som villkoren för ett lån."),
  A("slump", "papegoja", "Papegojan", [
    "En sådan person kommer kanske en gång i livet. De kan allt och vill ha något konstigt.",
    "Det var Elsa Lindqvist 1978. Hon ville ha en papegoja på kontoret. Den hette Konsulten.",
    "Ge dem det konstiga och bestäm vad de inte får. I den ordningen.",
  ], "Bestäm vad du kan ge och vad som inte går att förhandla om, innan förhandlingen börjar.", "vega"),
];

/** Margits sista historia. Den kommer när hon inte har fler. */
export const LAST_STORY: Anecdote = {
  id: "sista",
  theme: "efter",
  title: "Natten i mars 1977",
  text: [
    "Natten i mars 1977. Telexen Bertil började skriva klockan två. Det var Tanaka-san: en order på 60 000 beslag, betalning nittio dagar efter leverans och ett vite på tio procent i veckan om vi var sena.",
    "Åke sov. Jag var ensam på kontoret med en termos. Jag läste den en gång och skrev under, för det var den största order vi hade fått.",
    "Klockan fem läste jag den igen. Vi hade inte stål till mer än 20 000, och banken hade sagt nej i februari.",
    "Jag ringde Osaka klockan sex. Där var det eftermiddag. Tanaka-san sa: jag undrade när du skulle ringa. Han hade skrivit vitet så högt för att se om jag läste.",
    "Vi delade ordern på tre leveranser. Sedan dess har jag aldrig skrivit under något jag inte har läst två gånger.",
    "Det är det enda jag vet säkert. Allt annat har jag redan berättat för dig.",
  ],
  means: "Läs två gånger innan du skriver under. Den som skrev villkoren vet ofta mer än du.",
};

/** Hur många gånger Margit ska ha berättat innan den sista historien kommer. */
export const LAST_AFTER = 12;

/** Temat för en scen. Förfrågningar delas efter vem som hör av sig. */
export function themeFor(phase: string, request?: { id: string; from: string } | null): Theme {
  if (phase === "request" && request) {
    if (request.id.startsWith("rk-") || request.id === "rekrytering" || request.id.startsWith("vega-")) return "rekrytera";
    if (request.id.startsWith("rar-")) return "slump";
    if (/^(Alex|Moster|Hemtjänsten|Biståndshandläggaren|Bengt)/.test(request.from)) return "hemma";
    return "nej";
  }
  const map: Record<string, Theme> = {
    s0: "borja", preboard: "start", board: "styrelse", blocks: "fraga", predict1: "gissa", predict2: "gissa", decide: "lofte",
    day: "dag", crisis: "kassa", warning: "varning", deal: "kontroll", end: "efter", request: "nej",
  };
  return map[phase] ?? "dag";
}

/**
 * Nästa historia för ett tema. `n` är hur många gånger spelaren har frågat om just det temat,
 * `offset` gör att olika kapitel börjar på olika historier.
 */
export function anecdoteFor(theme: Theme, n: number, offset = 0): Anecdote {
  const list = ANECDOTES.filter((a) => a.theme === theme);
  return list[(n + offset) % list.length];
}

/** Hur Margit hör av sig, med en inledning som varierar. */
export const OPENERS = [
  "Margit ringer. Det hörs att hon går utomhus.",
  "Margit svarar på andra signalen. – Jag satt just och tänkte på dig, säger hon. Det är inte sant, men det är vänligt.",
  "Margit har skickat ett vykort. Det är tätskrivet på båda sidor och fortsätter på ett papper i ett kuvert.",
  "Margit ringer från bilen. Pontus den fjärde skäller två gånger i bakgrunden.",
  "– Vet du vad det här påminner mig om, säger Margit. Det är inte en fråga.",
  "Margit sitter redan i ditt kök när du kommer hem. Alex har bjudit på kaffe.",
];

// ---------------- Den guidade starten: klarspråk ----------------

export interface Guide {
  gora: string;
  varfor: string;
  titta: string;
}

/** Vad du ska göra, varför och vad du ska titta efter, i varje scen. Margit talar klarspråk här. */
export function guideFor(phase: string, t: TrackDef, extra: { blocks?: number; from?: string } = {}): Guide | null {
  const m = t.motpart.name;
  const s = t.specialist.name;
  switch (phase) {
    case "preboard":
      return {
        gora: "Välj en sak att göra före styrelsemötet. Den tar tolv minuter.",
        varfor: "Om tolv minuter frågar styrelsen om kassan. Det du tar reda på nu avgör om du kan svara med siffror.",
        titta: "Läs ”Vem är vem” och kassan bredvid texten. Hur mycket finns på kontot, och vad förfaller på måndag?",
      };
    case "board":
      return {
        gora: "Säg till styrelsen hur läget är.",
        varfor: "Hedvig kan ge dig ett ägarlån, men bara om hon vet att det behövs. Säger du att planen håller när den inte gör det, minns hon det.",
        titta: "Saknas pengar på måndag? Det står i rutan ovanför, om du öppnade kassaprognosen.",
      };
    case "blocks":
      return {
        gora: `Välj upp till ${extra.blocks ?? 3} saker före klockan 16. Varje sak tar en halvtimme.`,
        varfor: `Klockan 16 ska du ge ${m} besked. Det du gör nu avgör vad du vet då.`,
        titta: `Det mest osäkra är: ${t.extAssumption.charAt(0).toLowerCase() + t.extAssumption.slice(1)}. Kan något av samtalen ta reda på det?`,
      };
    case "predict1":
      return {
        gora: "Skriv ner vad du tror, innan du bestämmer dig.",
        varfor: "Du får se din bedömning igen när följderna har märkts. Då ser du om du brukar vara för säker eller för osäker.",
        titta: "Det finns inget rätt svar nu. Välj det troligaste och sätt en siffra som säger hur säker du är.",
      };
    case "decide":
      return {
        gora: `Välj tre saker: vad du lovar ${m}, vad ${s} får göra utan dig och hur hämtningen ska lösas.`,
        varfor: "Det du lovar blir bindande. Lovar du mer än du har kontrollerat och något går fel, blir det ett brutet löfte.",
        titta: "Läs ”Blir bindande” under varje alternativ. Kan du hålla det med det du vet nu?",
      };
    case "day":
      return {
        gora: "Läs vad som har hänt och gå vidare till nästa dag.",
        varfor: "Spelet räknar fram följderna av dina beslut, dag för dag. Kassan bredvid texten ändras.",
        titta: "Vad vet du nu som du inte visste i går?",
      };
    case "crisis":
      return {
        gora: "Välj hur du löser dagen då pengarna inte räcker.",
        varfor: "Varje lösning kostar något: avgifter och ränta, en relation eller hushållets sparpengar.",
        titta: "Jämför kostnaden under varje alternativ. Vem märker av beslutet?",
      };
    case "request":
      return {
        gora: `Svara ${extra.from ?? "den som hör av sig"}, eller låt bli.`,
        varfor: "Att inte svara är också ett svar. Den som frågar gör något ändå.",
        titta: "Vad kostar ett ja i pengar och tid? Vad kostar ett nej?",
      };
    case "warning":
      return {
        gora: "Bestäm om du ringer i kväll eller väntar.",
        varfor: `${m} kan planera om, men bara om hen vet.`,
        titta: "Vad kan motparten göra i morgon om hen får veta i kväll?",
      };
    case "predict2":
      return {
        gora: "Läs villkoren och skriv ner vad du tror, innan mötet.",
        varfor: "Villkoren avgör både pengarna och vem som får bestämma.",
        titta: "Hur mycket finns i kassan dag 14 om inga nya pengar kommer?",
      };
    case "deal":
      return {
        gora: "Läs jämförelsen och ge ditt besked.",
        varfor: "Pengar in kan betyda att någon annan får bestämma. Det är en del av priset.",
        titta: "Läs i tur och ordning: kontanterna, vad som blir bindande och vem som bestämmer.",
      };
    case "end":
      return {
        gora: "Läs kapitelbrevet och skriv en mening om varför du valde som du gjorde.",
        varfor: "Du lär dig av att jämföra det du trodde med det som hände.",
        titta: "Vad berodde på dina beslut, och vad kom från omvärlden?",
      };
  }
  return null;
}
