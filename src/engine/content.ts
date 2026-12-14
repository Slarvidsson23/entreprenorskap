import { kr } from "./core";
import type { TrackDef, Ctx } from "./track";
import type { TrackId } from "./types";

// ------------------------------------------------------------------
// Livsmedel
// ------------------------------------------------------------------

const livsmedel: TrackDef = {
  id: "livsmedel",
  name: "Livsmedel",
  tagline: "En restaurangprodukt av varierande råvara",
  teaser:
    "Grossisten vill ha hundra burkar. Provbatchen höll. Nästa råvaruparti kommer från en annan odlare.",
  pOk: 0.55,
  motpart: { name: "Mikael", role: "inköpare hos grossisten" },
  specialist: { name: "Samira", role: "produktutvecklare", pron: "hon" },
  competitor: "Åker & Kvarn",
  slot: "produktionspasset",
  base: {
    mondayLabel: "Hyra för provkök och emballage",
    runningLabel: "Löpande kostnader",
    inflowLabel: "Betalning från restaurangpiloten",
    payer: "Restaurangen",
  },
  extAssumption: "Att nästa råvaruparti håller samma kvalitet",
  extOkText: "Det nya råvarupartiet låg inom specifikationen.",
  extBadText: "Det nya råvarupartiet låg utanför specifikationen.",
  opening: [
    "Klockan är 13.48. Om tolv minuter börjar styrelsemötet.",
    "Mikael på grossisten har skrivit igen. Om du bekräftar före klockan 16 reserverar tillverkaren nästa produktionspass och köper in råvara till hans order. Provbatchen höll. Nästa råvaruparti kommer från en annan odlare.",
    "Samira står vid fönstret med telefonen i handen. Hon drar ett streck med nageln över batchnumret på en burk.",
    "– Om det är mitt namn på provsvaret vill jag veta vad du tänker lova.",
  ],
  hint: {
    ok: "Samira håller upp en burk mot ljuset. – Färgen ser rätt ut. Jag tror att det håller, men jag har inte mätt.",
    bad: "Samira skakar på huvudet. – Odlaren skördade efter regnet. Jag skulle inte lova volym på det här partiet utan ett omprov.",
  },
  kontroll: {
    label: "Beställ ett snabbprov på det nya partiet",
    cost: kr(1500),
    ok: "Snabbprovet kommer 15.40. Det nya partiet ligger inom specifikationen.",
    bad: "Snabbprovet kommer 15.40. Det nya partiet ligger utanför specifikationen. Ett omprov tar tre dagar.",
  },
  motpartCall:
    "Mikael svarar på andra signalen. – Kan du lova volym kan jag få igenom ett förskott på 7 000 kronor på måndag. Men då måste leveransen komma. Han nämner i förbigående att Åker & Kvarn har frågat efter samma produktionspass.",
  afterFour: "Tillverkaren vill att du skriver under ordern på plats efter klockan 16.",
  offers: {
    A: {
      label: "Lova 100 burkar till fredag nästa vecka",
      detail: "Råvara och produktionspass: 9 000 kr i morgon. Du behöver vara kvar hos tillverkaren efter 16.",
      binds: "Order till tillverkaren och leveranslöfte till Mikael.",
    },
    B: {
      label: "Erbjud 30 burkar efter godkänt prov",
      detail: "Provpass och råvara: 3 500 kr. Mikael kan lägga resten av volymen hos någon annan.",
      binds: "Ett villkorat löfte. Leveransen gäller bara om provet godkänns.",
    },
    C: {
      label: "Släpp passet och be Mikael om en introduktion till en förädlare",
      detail: "Ingen kostnad. Passet går till nästa på tillverkarens lista.",
      binds: "Inget, utom att du har bett Mikael om en tjänst.",
    },
  },
  mandateText: {
    inget: "Behåll alla samtal med Mikael själv",
    grans: "Ge Samira mandat att ringa Mikael och lova nytt datum, högst 5 000 kr i nya kostnader",
    fritt: "Ge Samira fria händer att lösa det som dyker upp",
  },
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      c.add({ id: "L-A-1-ravara", day: 1, amount: kr(-9000), label: "Råvara och produktionspass", status: "avtalat", cause: "offer" });
      const p = c.promise("Mikael", "100 burkar fredag dag 8");
      if (k.advance) {
        c.add({ id: "L-A-4-forskott", day: 4, amount: kr(7000), label: "Förskott från grossisten", status: "avtalat", cause: "action:motpart" });
        c.say(4, "Mikaels förskott på 7 000 kr kom in på måndagsmorgonen.", "action:motpart");
      }
      const adv = k.advance ? 7000 : 0;
      if (w.extOk) {
        c.say(8, "100 burkar levererades på fredagen. Mikael fakturerades 24 000 kr med 30 dagars betalning.", "offer");
        c.receivable("Grossisten, 100 burkar", kr(24000 - adv), 38);
        c.rel("motpart", 2, "Leveransen kom som du lovat.", "offer");
        p.status = "hållet";
        c.move("hela");
      } else {
        c.add({ id: "L-A-5-omprov", day: 5, amount: kr(-2000), label: "Omprov på nytt råvaruparti", status: "bokfört", cause: "world" });
        c.say(5, "Det nya partiet låg utanför specifikationen. Ett omprov bokades.", "world");
        if (mandate === "grans") {
          c.say(5, "Samira ringde Mikael samma dag och erbjöd 40 burkar tisdag dag 12. Mikael tackade ja.", "mandate");
          c.say(12, "40 burkar levererades. Mikael fakturerades 9 600 kr.", "mandate");
          c.receivable("Grossisten, 40 burkar", kr(Math.max(0, 9600 - adv)), 42);
          if (adv > 9600) c.add({ id: "L-A-12-aterbet", day: 12, amount: kr(-(adv - 9600)), label: "Återbetalning av överskjutande förskott", status: "avtalat", cause: "mandate" });
          c.rel("motpart", -1, "Leveransen blev mindre, men han fick veta i tid.", "mandate");
          p.status = "omförhandlat";
          c.medal("Tidigt besked");
          c.medal("Mandat som höll");
          c.move("mindre");
        } else if (mandate === "fritt") {
          c.add({ id: "L-A-6-extraparti", day: 6, amount: kr(-6000), label: "Extra råvaruparti, beställt av Samira", status: "bokfört", cause: "mandate" });
          c.say(6, "Samira beställde ett extra parti från den gamla odlaren för att rädda hela volymen. Ingen hade satt någon beloppsgräns.", "mandate");
          c.say(12, "100 burkar levererades tisdag, fyra dagar sent. Mikael fakturerades 24 000 kr.", "mandate");
          c.receivable("Grossisten, 100 burkar", kr(24000 - adv), 42);
          c.rel("motpart", -1, "Leveransen var sen men komplett, och han fick veta i tid.", "mandate");
          p.status = "omförhandlat";
          c.medal("Tidigt besked");
          c.move("hela");
        } else {
          c.say(8, "Leveransen uteblev. Mikael fick veta det från sitt eget lager innan du hann ringa.", "mandate");
          c.rel("motpart", -3, "Han hörde om den uteblivna leveransen från någon annan än dig.", "mandate");
          c.rel("specialist", -1, "Samira fick förklara provsvaret för Mikael utan att ha mandat att lova något.", "mandate");
          p.status = "brutet";
          if (k.advance) {
            c.add({ id: "L-A-11-aterbet", day: 11, amount: kr(-7000), label: "Förskottet återbetalat till grossisten", status: "avtalat", cause: "offer" });
            c.say(11, "Mikael bad att få tillbaka förskottet.", "offer");
          }
          c.say(11, "Mikael vill att din nästa referenskund själv ringer honom innan han lägger en ny order.", "offer");
          c.move("annan");
        }
      }
    } else if (offer === "B") {
      c.add({ id: "L-B-1-prov", day: 1, amount: kr(-3500), label: "Provpass och råvara", status: "avtalat", cause: "offer" });
      const p = c.promise("Mikael", "30 burkar efter godkänt prov");
      c.say(4, "Mikael lade resterande 70 burkar hos en annan leverantör.", "offer");
      if (w.extOk) {
        c.say(8, "30 burkar levererades. Mikael fakturerades 7 200 kr med betalning dag 18.", "offer");
        c.rel("motpart", 1, "Du lovade det du kunde hålla.", "offer");
      } else {
        c.add({ id: "L-B-5-omprov", day: 5, amount: kr(-2000), label: "Omprov på nytt råvaruparti", status: "bokfört", cause: "world" });
        if (mandate !== "inget") {
          c.say(5, "Provet underkändes. Samira ringde Mikael samma dag och flyttade leveransen till tisdag dag 12. Han noterade det och gick vidare.", "mandate");
          c.medal("Tidigt besked");
        } else {
          c.say(8, "Provet underkändes. Du ringde Mikael på fredagen och flyttade leveransen till dag 12.", "mandate");
          c.rel("motpart", -1, "Han fick beskedet samma dag som leveransen skulle ha kommit.", "mandate");
        }
        c.say(12, "30 burkar levererades efter omprovet. Mikael fakturerades 7 200 kr.", "offer");
      }
      c.receivable("Grossisten, 30 burkar", kr(7200), w.extOk ? 18 : 22);
      p.status = "hållet";
      c.move("mindre");
    } else {
      c.say(1, "Tillverkarens produktionspass gick till Åker & Kvarn.", "offer");
      if (c.relNow("motpart") >= 2) {
        c.say(5, "Mikael introducerade dig för en förädlare som köper insatsvara. Mötet är bokat till onsdag dag 13.", "offer");
      } else {
        c.say(5, "Mikael svarade vänligt på din fråga. Någon introduktion blev det inte än.", "offer");
      }
      c.move("annan");
    }
  },
};

// ------------------------------------------------------------------
// Medicinteknik
// ------------------------------------------------------------------

const medtech: TrackDef = {
  id: "medtech",
  name: "Medicinteknik",
  tagline: "Ett återanvändbart hjälpmedel för rehabövningar",
  teaser:
    "Testpartnern håller en verifieringsplats. Delprovet stödjer ett avgränsat krav. Vilken dokumentversion som gäller har ingen skrivit ner.",
  pOk: 0.5,
  motpart: { name: "Alma", role: "samordnare hos testpartnern" },
  specialist: { name: "Amal", role: "ansvarig för kvalitet och regulatoriska frågor", pron: "hon" },
  competitor: "Rörelsepunkt",
  slot: "verifieringsplatsen",
  base: {
    mondayLabel: "Delbetalning till konstruktionsbyrån",
    runningLabel: "Löpande kostnader",
    inflowLabel: "Industripartnerns andra betalning",
    payer: "Industripartnern",
  },
  extAssumption: "Att er dokumentversion är den partnern kräver",
  extOkText: "Er dokumentversion var den partnern krävde.",
  extBadText: "Partnern krävde en annan dokumentversion än den ni hade.",
  opening: [
    "Klockan är 13.48. Om tolv minuter börjar styrelsemötet.",
    "Alma hos testpartnern håller en verifieringsplats nästa vecka, inom ramen för utvecklingsavtalet. Hon behöver besked före klockan 16. Delprovet ni gjort stödjer ett avgränsat krav. Vilken dokumentversion partnern kräver för hela testet har ingen skrivit ner.",
    "Amal har lagt två utskrifter bredvid varandra på bordet. Versionsnumren skiljer sig på andra decimalen.",
    "– Jag skriver inte under på något jag inte har sett, säger hon.",
  ],
  hint: {
    ok: "Amal bläddrar i utskrifterna. – Ändringarna mellan versionerna är redaktionella. Jag tror att vår duger. Men det är partnern som bestämmer.",
    bad: "Amal pekar på en rad. – Riskanalysen ändrades i den nya versionen. Är det den de kräver räcker inte vår.",
  },
  kontroll: {
    label: "Be Alma skicka partnerns kravlista",
    cost: 0,
    ok: "Kravlistan kommer 15.35. Den anger samma version som er.",
    bad: "Kravlistan kommer 15.35. Den anger den nyare versionen, med ändrad riskanalys.",
  },
  motpartCall:
    "Alma låter stressad men vänlig. – Har vi avtalet kan avgiften faktureras efter testet. Men platsen förbrukas om underlaget inte är komplett. Rörelsepunkt har frågat om samma vecka.",
  afterFour: "Almas chef vill skriva under bokningen med dig efter klockan 16.",
  offers: {
    A: {
      label: "Säkra verifieringsplatsen för hela testet",
      detail: "Bokningsavgift 10 000 kr, om inget annat avtalas. Du behöver vara med när Almas chef skriver under efter 16.",
      binds: "Bokningen hos testpartnern och ett löfte om komplett underlag.",
    },
    B: {
      label: "Boka ett smalare delprov för det avgränsade kravet",
      detail: "4 000 kr. Stödjer bara det krav ni nästan redan visat. Nästa investerare vill se mer.",
      binds: "Ett mindre delprov som ni vet att ni kan genomföra.",
    },
    C: {
      label: "Släpp platsen",
      detail: "Ingen kostnad. Nästa lediga plats är om sex veckor.",
      binds: "Inget.",
    },
  },
  mandateText: {
    inget: "Behåll alla kontakter med testpartnern själv",
    grans: "Ge Amal mandat att ta kontakt med Alma och ändra underlaget, högst 5 000 kr i nya kostnader",
    fritt: "Ge Amal fria händer att säkra testet",
  },
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      if (k.advance) {
        c.add({ id: "M-A-20-avgift", day: 20, amount: kr(-10000), label: "Bokningsavgift, faktureras efter testet", status: "avtalat", cause: "action:motpart" });
        c.say(1, "Bokningsavgiften på 10 000 kr faktureras efter testet, enligt utvecklingsavtalet.", "action:motpart");
      } else {
        c.add({ id: "M-A-1-avgift", day: 1, amount: kr(-10000), label: "Bokningsavgift verifieringsplats", status: "avtalat", cause: "offer" });
      }
      const p = c.promise("Alma", "komplett underlag till testet dag 8");
      const fixed = w.extOk || k.truth === false || mandate !== "inget";
      if (mandate === "fritt") {
        c.add({ id: "M-A-4-granskning", day: 4, amount: kr(-4000), label: "Extern granskning, beställd av Amal", status: "bokfört", cause: "mandate" });
        c.say(4, "Amal beställde en extern granskning av underlaget för säkerhets skull. Ingen hade satt någon beloppsgräns.", "mandate");
      }
      if (w.extOk) {
        c.say(8, "Verifieringen genomfördes mot er version. Utfallet godkändes.", "offer");
      } else if (fixed) {
        if (k.truth === false) {
          c.say(1, "Du visste vilken version partnern krävde. Fredagen gick åt till att ta fram den med Amal.", "action:kontroll");
        } else {
          c.say(1, "Amal jämförde partnerns krav med er version och såg skillnaden. Hon skickade den nya versionen till Alma samma dag.", "mandate");
          if (mandate === "grans") c.medal("Mandat som höll");
          c.medal("Tidigt besked");
        }
        c.say(8, "Verifieringen genomfördes mot den nya versionen. Utfallet godkändes.", "offer");
      }
      if (w.extOk || fixed) {
        c.add({ id: "M-A-13-etapp", day: 13, amount: kr(25000), label: "Etappbetalning från industripartnern", status: "avtalat", cause: "offer" });
        c.say(13, "Godkänd verifiering utlöste etappbetalningen på 25 000 kr.", "offer");
        c.rel("motpart", 1, "Platsen hon höll åt er användes som planerat.", "offer");
        p.status = "hållet";
        c.move("hela");
      } else {
        c.say(8, "Dokumentversionen stämde inte med partnerns krav. Platsen förbrukades.", "world");
        c.say(8, "Nästa lediga plats är dag 42. Etappbetalningen flyttas med den.", "world");
        c.rel("motpart", -2, "En plats hon höll åt er kunde inte användas.", "offer");
        c.rel("specialist", -1, "Amal fick veta felet av Alma, inte av dig.", "mandate");
        c.say(12, "Liv Norén frågar per mejl om milstolpen fortfarande håller före hennes syndikatmöte.", "world");
        p.status = "brutet";
        c.move("vantar");
      }
    } else if (offer === "B") {
      c.add({ id: "M-B-1-delprov", day: 1, amount: kr(-4000), label: "Smalare delprov", status: "avtalat", cause: "offer" });
      const p = c.promise("Alma", "underlag till delprovet dag 8");
      c.say(1, "Rörelsepunkt bokade den större verifieringsplatsen.", "offer");
      c.say(8, "Delprovet genomfördes och stödjer det avgränsade kravet.", "offer");
      c.rel("motpart", 1, "Ni kom med det ni sa att ni skulle komma med.", "offer");
      c.say(12, "Liv Norén skriver att hennes syndikat vill se hela testet före nästa runda.", "offer");
      p.status = "hållet";
      c.move("mindre");
    } else {
      c.say(1, "Rörelsepunkt bokade platsen. Daniel Berg tackade Alma samma eftermiddag.", "offer");
      c.say(4, "Nästa lediga plats hos testpartnern är om sex veckor.", "offer");
      c.move("annan");
    }
  },
};

// ------------------------------------------------------------------
// Digitalt beslutsstöd
// ------------------------------------------------------------------

const digital: TrackDef = {
  id: "digital",
  name: "Digitalt beslutsstöd",
  tagline: "Planeringsstöd för lager och bemanning hos grossister",
  teaser:
    "Integratören kan börja på måndag. Piloten på syntetiska data är klar. Vem som får godkänna riktiga data vet du inte säkert.",
  pOk: 0.45,
  motpart: { name: "Petra", role: "planerare hos kunden" },
  specialist: { name: "Teo", role: "dataingenjör", pron: "han" },
  competitor: "Siktlinje",
  slot: "integratörens tid",
  base: {
    mondayLabel: "Lön till Teo, deltid",
    runningLabel: "Molntjänst och löpande kostnader",
    inflowLabel: "Kundens första delbetalning för förstudien",
    payer: "Kunden",
  },
  extAssumption: "Att kunden kan lämna ut data utan nya avtal",
  extOkText: "Kunden kunde lämna ut lagerdata inom befintliga avtal.",
  extBadText: "Kunden krävde ett personuppgiftsbiträdesavtal innan data fick lämnas ut.",
  opening: [
    "Klockan är 13.48. Om tolv minuter börjar styrelsemötet.",
    "Integratören kan reservera två veckor från måndag, men bara om du bekräftar före klockan 16. Piloten på syntetiska data är klar, och felen är mindre än i kundens nuvarande prognos. Nästa steg kräver kundens riktiga lagerdata. Exporten innehåller också schemat för personalen.",
    "Vem hos kunden som får godkänna åtkomsten vet du inte säkert.",
    "Teo har skrivit i chatten: ”Om vi kör på riktiga data vill jag veta vem som har sagt ja. Skriftligt.”",
  ],
  hint: {
    ok: "Teo svarar efter en minut. – Petra sa att exporten redan används av en annan leverantör. Då finns det nog ett avtal. Men jag har inte sett det.",
    bad: "Teo svarar efter en minut. – Personalschemat ligger i samma export. Jag tror inte att de får lämna ut den utan ett PUB-avtal.",
  },
  kontroll: {
    label: "Fråga Petra vem som godkänner dataåtkomsten",
    cost: 0,
    ok: "Petra återkommer 15.30. Dataskyddsombudet säger att det befintliga avtalet räcker för lagerdata. Personalschemat filtreras bort.",
    bad: "Petra återkommer 15.30. Dataskyddsombudet vill ha ett personuppgiftsbiträdesavtal innan någon data lämnas ut.",
  },
  motpartCall:
    "Petra svarar från en korridor. – Startar ni på måndag kan jag attestera andra delen av förstudien direkt, 12 000 kronor. Men dataåtkomsten är inte mitt beslut. Hon nämner att Siktlinje har varit där och visat något liknande.",
  afterFour: "Integratörens projektledare vill gå igenom startplanen i telefon efter klockan 16.",
  offers: {
    A: {
      label: "Reservera integratören och lova start på måndag",
      detail: "12 000 kr för första veckan, betalas måndag. Du behöver ringa integratörens projektledare efter 16.",
      binds: "Integratörens två veckor och ett startlöfte till Petra.",
    },
    B: {
      label: "Kör en avgränsad analys på aggregerade data",
      detail: "2 000 kr. Inga personuppgifter och ingen integration. Integratören tar ett annat uppdrag.",
      binds: "En liten leverans som inte kräver nya avtal.",
    },
    C: {
      label: "Släpp integratörens tid",
      detail: "Ingen kostnad. Integratören går vidare till nästa kund.",
      binds: "Inget.",
    },
  },
  mandateText: {
    inget: "Behåll alla kontakter med kunden själv",
    grans: "Ge Teo mandat att kontakta kundens dataskyddsombud och ändra startplanen, högst 5 000 kr i nya kostnader",
    fritt: "Ge Teo fria händer att få igång integrationen",
  },
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      c.add({ id: "D-A-4-integrator", day: 4, amount: kr(-12000), label: "Integratören, första veckan", status: "avtalat", cause: "offer" });
      const p = c.promise("Petra", "start måndag dag 4");
      if (mandate === "fritt") {
        c.add({ id: "D-A-5-extra", day: 5, amount: kr(-6000), label: "Extra integratörsdagar, beställda av Teo", status: "bokfört", cause: "mandate" });
        c.say(5, "Teo beställde extra integratörsdagar för att hinna ikapp. Ingen hade satt någon beloppsgräns.", "mandate");
      }
      if (w.extOk) {
        c.say(4, "Dataåtkomsten godkändes. Integrationen startade på måndagen.", "offer");
        if (k.advance) c.add({ id: "D-A-7-forstudie2", day: 7, amount: kr(12000), label: "Förstudien, andra delen", status: "avtalat", cause: "action:motpart" });
        c.say(12, "Demon på riktiga data visade färre felbeställningar än kundens nuvarande prognos.", "offer");
        c.add({ id: "D-A-14-licens", day: 14, amount: kr(15000), label: "Pilotlicens, första månaden", status: "avtalat", cause: "offer" });
        c.rel("motpart", 2, "Hon kunde visa sin chef ett resultat på riktiga data.", "offer");
        p.status = "hållet";
        c.move("hela");
      } else if (mandate !== "inget" || k.truth === false) {
        if (k.truth === false) {
          c.say(1, "Du visste att det krävdes ett PUB-avtal. Teo skrev ett utkast på fredagen.", "action:kontroll");
        } else {
          c.say(1, "Teo frågade kundens dataskyddsombud direkt och fick veta att ett PUB-avtal krävs. Han skickade ett utkast samma dag.", "mandate");
          if (mandate === "grans") c.medal("Mandat som höll");
          c.medal("Tidigt besked");
        }
        c.say(7, "Avtalet undertecknades. Integrationen startade på torsdagen, tre dagar sent.", "offer");
        if (k.advance) c.add({ id: "D-A-8-forstudie2", day: 8, amount: kr(12000), label: "Förstudien, andra delen", status: "avtalat", cause: "action:motpart" });
        c.receivable("Pilotlicens, första månaden", kr(15000), 19);
        c.rel("motpart", 0, "Hon fick veta varför det dröjde innan hennes chef frågade.", "mandate");
        p.status = "omförhandlat";
        c.move("hela");
      } else {
        c.say(5, "Integratören stod still. Kundens dataskyddsombud krävde ett PUB-avtal och en konsekvensbedömning innan något fick lämnas ut.", "world");
        c.say(6, "Petras chef frågade henne varför en konsult väntade på data hon inte fått lämna ut.", "offer");
        c.rel("motpart", -2, "Hon fick frågan från sin chef innan hon hört något från er.", "offer");
        c.rel("specialist", -1, "Teo hade frågat vem som sagt ja. Ingen svarade.", "mandate");
        p.status = "brutet";
        c.move("vantar");
      }
    } else if (offer === "B") {
      c.add({ id: "D-B-1-analys", day: 1, amount: kr(-2000), label: "Avgränsad analys", status: "avtalat", cause: "offer" });
      const p = c.promise("Petra", "avgränsad analys dag 8");
      c.say(4, "Integratören tog ett uppdrag hos Siktlinje.", "offer");
      c.say(8, "Den avgränsade analysen visade var kundens prognos slår fel vid kampanjer.", "offer");
      c.add({ id: "D-B-14-analys", day: 14, amount: kr(6000), label: "Betalning för avgränsad analys", status: "avtalat", cause: "offer" });
      c.rel("motpart", 1, "Hon kunde visa något för sin chef utan att lämna ut personuppgifter.", "offer");
      p.status = "hållet";
      c.move("mindre");
    } else {
      c.say(1, "Siktlinje bokade integratörens två veckor.", "offer");
      c.say(8, "Petra frågar om ni fortfarande är intresserade av nästa steg.", "offer");
      c.move("annan");
    }
  },
};

export const TRACKS: Record<TrackId, TrackDef> = { livsmedel, medtech, digital };
export const TRACK_ORDER: TrackId[] = ["digital", "livsmedel", "medtech"];
