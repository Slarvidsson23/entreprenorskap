import { formatKr, kr } from "./core";
import type { TrackDef, Ctx, DealOption, RequestDef } from "./track";
import type { TrackId, WeekSummary } from "./types";

// Tidsregler: dag 0 är torsdag vecka 3. Dag 2, 3, 9, 10 och 16 är helg. Förfallodagar efter dag 14 ligger också på vardagar.
// Kassaposter som beror på omvärlden får `known` satt till den dag grundaren får veta.
// Alla belopp är exklusive moms och ligger i spårets `econ`. Underlaget finns i docs/ekonomiskt-underlag.md.

const f = (n: number) => formatKr(kr(n));
const num = (n: number) => n.toLocaleString("sv-SE").replace(/\s/g, " ");

// ------------------------------------------------------------------
// Livsmedel: en restaurangprodukt i storköksförpackning (hink, 2 kg)
// ------------------------------------------------------------------

const L = {
  start: 48000,
  monday: { label: "Hyra för provkök och emballage", amount: 58000, payee: "provköket och emballageleverantören" },
  running: { label: "Försäkring, frakt och löpande kostnader", amount: 6500 },
  inflow: { label: "Betalning från restaurangpiloten", amount: 36000, payer: "Restaurangen" },
  bridge: 30000,
  kontroll: 2500,
  price: 240, // kr per hink till grossisten
  unitCost: 75, // råvara och produktionstid per hink
  orderA: 400,
  smallerA: 160,
  orderB: 120,
  provB: 3000,
  omprov: 6500,
  extraBatch: 18000,
  dealCover: 45000,
  dealMin: 800,
  counterCover: 18000,
  counterMin: 300,
  rebuy: 240,
  sharedBatch: 9000,
};
const L_ADV = Math.round(L.orderA * L.price * 0.3);

const livsmedel: TrackDef = {
  id: "livsmedel",
  name: "Livsmedel",
  tagline: "En restaurangprodukt av varierande råvara",
  teaser: `Grossisten vill ha ${L.orderA} hinkar. Provbatchen höll. Nästa råvaruparti kommer från en annan odlare.`,
  pOk: 0.55,
  econ: L,
  baseFor: (flags) => {
    if (!flags.includes("k1-klar")) return {};
    if (flags.includes("restaurang-rorligt")) return { inflow: { label: "Restaurangerna, första månaden", amount: 26000, payer: "Restaurangerna" } };
    if (flags.includes("restaurangavtal")) return { inflow: { label: "Restaurangerna, första månaden", amount: 36000, payer: "Restaurangerna" } };
    return { inflow: { label: "Försäljning i gårdsbutiker", amount: 9000, payer: "Gårdsbutikerna" } };
  },
  onStart: (c) => {
    if (c.hasFlag("mikael-smakat")) c.rel("motpart", 1, "Han minns provsmakningen i vecka 1.", "carry");
  },
  review: [
    "Är 400 hinkar till en grossist som provar en ny leverantör en rimlig första order?",
    "Är ett regionalt distributionsavtal med 45 000 kr i bidrag mot ensamrätt i tolv månader och 800 hinkar i månaden ett trovärdigt erbjudande?",
    "Är förseningsersättning på 450 kr och dröjsmålsränta rätt sätt att beskriva kostnaden för ett uppskjutet förfall mellan företag?",
  ],
  motpart: { name: "Mikael", role: "inköpare hos grossisten" },
  specialist: { name: "Samira", role: "produktutvecklare", pron: "hon" },
  competitor: "Åker & Kvarn",
  slot: "produktionspasset",
  extAssumption: "Att nästa råvaruparti håller samma kvalitet",
  extOkText: "Det nya råvarupartiet låg inom specifikationen.",
  extBadText: "Det nya råvarupartiet låg utanför specifikationen.",
  opening: [
    "Klockan är 13.48. Om tolv minuter börjar styrelsemötet.",
    `Mikael på grossisten har skrivit igen. Om du bekräftar före klockan 16 reserverar tillverkaren nästa produktionspass och köper in råvara till hans order: ${L.orderA} hinkar à 2 kilo, ${f(L.price)} per hink. Provbatchen höll. Nästa råvaruparti kommer från en annan odlare.`,
    "Samira står vid fönstret med telefonen i handen. Hon drar ett streck med nageln över batchnumret på en hink.",
    "– Om det är mitt namn på provsvaret vill jag veta vad du tänker lova.",
  ],
  hint: {
    ok: "Samira håller upp ett provglas mot ljuset. – Färgen ser rätt ut. Jag tror att det håller, men jag har inte mätt.",
    bad: "Samira skakar på huvudet. – Odlaren skördade efter regnet. Jag skulle inte lova volym på det här partiet utan ett omprov.",
  },
  kontroll: {
    label: `Beställ ett snabbprov på det nya partiet (${f(L.kontroll)})`,
    ok: "Snabbprovet kommer 15.40. Det nya partiet ligger inom specifikationen.",
    bad: "Snabbprovet kommer 15.40. Det nya partiet ligger utanför specifikationen. Ett omprov tar tre dagar.",
  },
  motpartCall: `Mikael svarar på andra signalen. – Kan du lova volym kan jag få igenom ett förskott på 30 procent, ${f(L_ADV)}, på måndag. Men då måste leveransen komma. Han nämner i förbigående att Åker & Kvarn har frågat efter samma produktionspass.`,
  afterFour: "Tillverkaren vill att du skriver under ordern på plats efter klockan 16.",
  offers: {
    A: {
      label: `Lova ${L.orderA} hinkar till fredag nästa vecka`,
      detail: `Råvara och produktionstid: ${f(L.orderA * L.unitCost)} i morgon. Fakturan på ${f(L.orderA * L.price)} betalas efter 30 dagar. Du behöver vara kvar hos tillverkaren efter 16.`,
      binds: "Order till tillverkaren och leveranslöfte till Mikael.",
    },
    B: {
      label: `Erbjud ${L.orderB} hinkar efter godkänt prov`,
      detail: `Provpass och råvara: ${f(L.provB + L.orderB * L.unitCost)}. Faktura ${f(L.orderB * L.price)}. Mikael kan lägga resten hos någon annan.`,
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
    grans: "Ge Samira mandat att ringa Mikael och lova nytt datum, högst 10 000 kr i nya kostnader",
    fritt: "Ge Samira fria händer att lösa det som dyker upp",
  },
  warning: [
    "Tisdag 16.40. Samira ringer från provköket.",
    `– Det nya partiet ligger utanför specifikationen. Omprovet tar tre dagar. Mikael räknar med ${L.orderA} hinkar på fredag.`,
    "Hon väntar på att du ska säga något. Hon har inget mandat att ringa honom själv.",
  ],
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      c.add({ id: "L-A-1-ravara", day: 1, amount: kr(-L.orderA * L.unitCost), label: "Råvara och produktionstid", status: "avtalat", cause: "offer" });
      const p = c.promise("Mikael", `${L.orderA} hinkar fredag dag 8`);
      if (k.advance) {
        c.add({ id: "L-A-4-forskott", day: 4, amount: kr(L_ADV), label: "Förskott från grossisten, 30 procent", status: "avtalat", cause: "action:motpart" });
        c.say(4, `Mikaels förskott på ${f(L_ADV)} kom in på måndagsmorgonen.`, "action:motpart");
      }
      const adv = k.advance ? L_ADV : 0;
      const small = L.smallerA * L.price;
      if (w.extOk) {
        c.say(8, `${L.orderA} hinkar levererades på fredagen. Mikael fakturerades ${f(L.orderA * L.price)} med 30 dagars betalning.`, "offer");
        c.receivable(`Grossisten, ${L.orderA} hinkar`, kr(L.orderA * L.price - adv), 39);
        c.rel("motpart", 2, "Leveransen kom som du lovat.", "offer");
        c.settle(p, "hållet");
        c.move("hela");
      } else {
        c.add({ id: "L-A-5-omprov", day: 5, amount: kr(-L.omprov), label: "Omprov på nytt råvaruparti", status: "bokfört", cause: "world", known: 5 });
        c.say(5, `Det nya partiet låg utanför specifikationen. Ett omprov bokades för ${f(L.omprov)}.`, "world");
        if (mandate === "grans") {
          c.say(5, `Samira ringde Mikael samma dag och erbjöd ${L.smallerA} hinkar tisdag dag 12. Mikael tackade ja.`, "mandate");
          c.rel("motpart", -1, "Leveransen blev mindre, men han fick veta i tid.", "mandate");
          c.settle(p, "omförhandlat");
          c.medal("Tidigt besked");
          c.medal("Mandat som höll");
          c.move("mindre");
          c.say(12, `${L.smallerA} hinkar levererades. Mikael fakturerades ${f(small)}.`, "mandate");
          c.receivable(`Grossisten, ${L.smallerA} hinkar`, kr(Math.max(0, small - adv)), 42);
        } else if (mandate === "fritt") {
          c.add({ id: "L-A-6-extraparti", day: 6, amount: kr(-L.extraBatch), label: "Extra råvaruparti, beställt av Samira", status: "bokfört", cause: "mandate", known: 6 });
          c.say(6, `Samira beställde ett extra parti från den gamla odlaren för ${f(L.extraBatch)} för att rädda hela volymen. Ingen hade satt någon beloppsgräns.`, "mandate");
          c.rel("motpart", -1, "Leveransen blir sen men komplett, och han fick veta i tid.", "mandate");
          c.settle(p, "omförhandlat");
          c.medal("Tidigt besked");
          c.move("hela");
          c.say(12, `${L.orderA} hinkar levererades tisdag, fyra dagar sent. Mikael fakturerades ${f(L.orderA * L.price)}.`, "mandate");
          c.receivable(`Grossisten, ${L.orderA} hinkar`, kr(L.orderA * L.price - adv), 42);
        } else if (c.lateCall) {
          c.say(5, `Du ringde Mikael på tisdagskvällen och erbjöd ${L.smallerA} hinkar tisdag dag 12. Han tackade ja och frågade varför han inte hört något tidigare.`, "choice:warning");
          c.rel("motpart", -1, "Han fick veta tre dagar före leveransen, men inte från den som såg felet.", "choice:warning");
          c.settle(p, "omförhandlat");
          c.move("mindre");
          c.say(12, `${L.smallerA} hinkar levererades. Mikael fakturerades ${f(small)}.`, "choice:warning");
          c.receivable(`Grossisten, ${L.smallerA} hinkar`, kr(Math.max(0, small - adv)), 42);
        } else {
          c.say(8, "Leveransen uteblev. Mikael fick veta det från sitt eget lager innan du hann ringa.", "mandate");
          c.rel("motpart", -3, "Han hörde om den uteblivna leveransen från någon annan än dig.", "mandate");
          c.rel("specialist", -1, "Samira fick förklara provsvaret för Mikael utan att ha mandat att lova något.", "mandate");
          c.settle(p, "brutet");
          if (k.advance) {
            c.add({ id: "L-A-11-aterbet", day: 11, amount: kr(-L_ADV), label: "Förskottet återbetalat till grossisten", status: "avtalat", cause: "offer", known: 8 });
            c.say(11, `Mikael bad att få tillbaka förskottet på ${f(L_ADV)}.`, "offer");
          }
          c.say(11, "Mikael vill att din nästa referenskund själv ringer honom innan han lägger en ny order.", "offer");
          c.move("annan");
        }
      }
    } else if (offer === "B") {
      c.add({ id: "L-B-1-prov", day: 1, amount: kr(-(L.provB + L.orderB * L.unitCost)), label: "Provpass och råvara", status: "avtalat", cause: "offer" });
      const p = c.promise("Mikael", `${L.orderB} hinkar efter godkänt prov`);
      c.say(4, `Mikael lade resterande ${L.orderA - L.orderB} hinkar hos en annan leverantör.`, "offer");
      if (w.extOk) {
        c.say(8, `${L.orderB} hinkar levererades. Mikael fakturerades ${f(L.orderB * L.price)} med 30 dagars betalning.`, "offer");
        c.rel("motpart", 1, "Du lovade det du kunde hålla.", "offer");
      } else {
        c.add({ id: "L-B-5-omprov", day: 5, amount: kr(-L.omprov), label: "Omprov på nytt råvaruparti", status: "bokfört", cause: "world", known: 5 });
        if (mandate !== "inget") {
          c.say(5, "Provet underkändes. Samira ringde Mikael samma dag och flyttade leveransen till tisdag dag 12. Han noterade det och gick vidare.", "mandate");
          c.medal("Tidigt besked");
        } else {
          c.say(5, `Provet underkändes. Ett omprov bokades för ${f(L.omprov)}.`, "world");
          c.say(8, "Du ringde Mikael på fredagen och flyttade leveransen till dag 12.", "mandate");
          c.rel("motpart", -1, "Han fick beskedet samma dag som leveransen skulle ha kommit.", "mandate");
        }
        c.say(12, `${L.orderB} hinkar levererades efter omprovet. Mikael fakturerades ${f(L.orderB * L.price)}.`, "offer");
      }
      c.receivable(`Grossisten, ${L.orderB} hinkar`, kr(L.orderB * L.price), w.extOk ? 39 : 42);
      c.settle(p, "hållet");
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
  deal: {
    who: { name: "Jonas Wik", role: "regional livsmedelsdistributör" },
    title: "Distributören vill ha ensamrätt",
    intro: (o) => [
      "Fredag dag 8, klockan 14.00. Jonas Wik driver en distribution med tolv kylbilar i regionen. Han har bokat en halvtimme.",
      o.promise === "hållet" && o.offer === "A"
        ? "– Mikael säger att ni levererade det ni lovade. Det är ovanligt i den här branschen."
        : o.promise === "brutet"
          ? "– Jag hörde att en leverans till grossisten uteblev förra veckan. Jag vill förstå vad som hände innan vi pratar volym."
          : "– Jag har ätit er produkt på två restauranger. Jag vill veta om ni klarar volym.",
      `Han lägger fram ett avtal: distributören betalar emballage och frakt för första kvartalet, ${f(L.dealCover)}, mot att ni lovar minst ${num(L.dealMin)} hinkar i månaden och ger honom ensamrätt i regionen i tolv månader.`,
    ],
    options: (o): DealOption[] => [
      {
        id: "a",
        label: "Teckna avtalet med ensamrätt",
        detail: o.promise === "brutet" ? `${f(L.dealCover)}, men först efter ett godkänt omprov som ni betalar (${f(L.omprov)}).` : `${f(L.dealCover)} på måndag dag 11.`,
        binds: `Minst ${num(L.dealMin)} hinkar i månaden och regional ensamrätt i tolv månader.`,
        available: true,
      },
      {
        id: "b",
        label: `Motbud: ingen ensamrätt, ${L.counterMin} hinkar i månaden`,
        detail: `${f(L.counterCover)} i bidrag till frakten om han godtar. Jonas lär fråga Mikael om er först.`,
        binds: `Minst ${L.counterMin} hinkar i månaden, ingen ensamrätt.`,
        available: true,
      },
      {
        id: "c",
        label: "Tacka nej och sälj själv till restaurangerna",
        detail: "Inga pengar nu. Ni behåller alla kanaler öppna.",
        binds: "Inget.",
        available: true,
      },
    ],
    counterAccepted: (o) => o.motpartTrust >= 1 && o.promise !== "brutet",
    resolve(c, choice, o) {
      if (choice === "a") {
        if (o.promise === "brutet") {
          c.add({ id: "L-D-11-omprov", day: 11, amount: kr(-L.omprov), label: "Omprov inför distributionsavtal", status: "avtalat", cause: "choice:deal" });
          c.add({ id: "L-D-14-frakt", day: 14, amount: kr(L.dealCover), label: "Distributörens bidrag till emballage och frakt", status: "avtalat", cause: "choice:deal" });
          c.say(13, "Omprovet godkändes. Jonas skrev under på onsdagen.", "choice:deal");
        } else {
          c.add({ id: "L-D-11-frakt", day: 11, amount: kr(L.dealCover), label: "Distributörens bidrag till emballage och frakt", status: "avtalat", cause: "choice:deal" });
          c.say(11, `Distributörens ${f(L.dealCover)} kom in. Första leveransen ska gå om tre veckor.`, "choice:deal");
        }
        c.bind(`Minst ${num(L.dealMin)} hinkar i månaden till distributören`);
        c.bind("Ensamrätt för distributören i regionen i tolv månader");
        c.flag("ensamratt");
        if (c.hasFlag("delat-parti")) {
          c.say(12, "Samira räknar på produktionen. – Med partiet vi delar med Åker & Kvarn klarar vi första månaden. Sedan behöver vi en egen odlare.", "choice:deal");
        } else {
          c.say(12, `Samira räknar på produktionen. – ${num(L.dealMin)} hinkar i månaden är åtta pass. Vi har aldrig kört mer än tre.`, "choice:deal");
          c.rel("specialist", -1, "Hon fick höra om volymlöftet efteråt.", "choice:deal");
        }
      } else if (choice === "b") {
        if (o.motpartTrust >= 1 && o.promise !== "brutet") {
          c.say(11, "Jonas ringde Mikael. Han godtog motbudet utan ensamrätt.", "choice:deal");
          c.add({ id: "L-D-12-frakt", day: 12, amount: kr(L.counterCover), label: "Distributörens bidrag till frakt", status: "avtalat", cause: "choice:deal" });
          c.bind(`Minst ${L.counterMin} hinkar i månaden till distributören`);
        } else {
          c.say(11, "Jonas ringde Mikael. Efter samtalet ville han inte gå vidare utan ensamrätt.", "choice:deal");
        }
      } else {
        c.say(11, "Du tackade nej. Jonas sa att dörren står öppen om ni kan visa jämn kvalitet i tre månader.", "choice:deal");
      }
      if (o.promise === "hållet" && o.motpartTrust >= 2 && choice !== "a") {
        c.say(13, `Mikael beställde ${L.rebuy} hinkar till. Han fakturerades ${f(L.rebuy * L.price)} med 30 dagars betalning.`, "offer");
        c.receivable(`Grossisten, återköp ${L.rebuy} hinkar`, kr(L.rebuy * L.price), 43);
        c.proof("Första återköpet: samma kund beställde igen efter leverans");
      } else if (o.promise === "hållet" && o.motpartTrust >= 2) {
        c.say(13, "Mikael frågade om han fortfarande kan köpa direkt av er, nu när distributören har ensamrätt i regionen. Avtalet säger nej.", "choice:deal");
        c.rel("motpart", -1, "Ensamrätten stängde hans direkta väg till er.", "choice:deal");
      }
    },
  },
  requests: [
    {
      id: "aker-kvarn",
      day: 6,
      from: "Rebecka Ekman",
      role: "grundare av Åker & Kvarn",
      text: [
        "Onsdag 10.15. Rebecka Ekman på Åker & Kvarn ringer. Ni konkurrerar om samma produktionspass, men hon låter avspänd.",
        `– Vi köper ett helt råvaruparti från odlaren i Halland. Det är för stort för oss. Vill ni ta halva? ${f(L.sharedBatch)} var, betalning måndag dag 11. Jag behöver svar i dag.`,
      ],
      options: [
        { id: "dela", label: "Dela partiet med Åker & Kvarn", detail: `${f(L.sharedBatch)} måndag dag 11. Ni får råvara från en odlare med jämnare kvalitet.` },
        { id: "avsta", label: "Tacka nej", detail: "Inga pengar ut. Rebecka letar en annan partner." },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "dela") {
          c.say(6, "Du sa ja till Rebecka. Hon skickar avtalet i kväll.", "choice:request");
          c.add({ id: "L-R-11-parti", day: 11, amount: kr(-L.sharedBatch), label: "Halvt råvaruparti, delat med Åker & Kvarn", status: "avtalat", cause: "choice:request" });
          c.flag("delat-parti");
        } else if (reply === "avsta") {
          c.say(6, "Du tackade nej. Rebecka sa att hon förstod.", "choice:request");
        } else {
          c.say(7, "Rebecka hörde av sig igen på torsdagen. Hon hade delat partiet med en bagare i stället.", "choice:request");
        }
      },
    },
  ],
};

// ------------------------------------------------------------------
// Medicinteknik: ett återanvändbart hjälpmedel för rehabövningar
// ------------------------------------------------------------------

const M = {
  start: 82000,
  monday: { label: "Delbetalning till konstruktionsbyrån, tre prototyper", amount: 95000, payee: "konstruktionsbyrån" },
  running: { label: "Försäkring, kvalitetssystem och frakt", amount: 7000 },
  inflow: { label: "Industripartnerns andra betalning", amount: 75000, payer: "Industripartnern" },
  bridge: 30000,
  kontroll: 0,
  verification: 85000,
  deposit: 40000,
  milestone: 150000,
  review: 24000,
  subtest: 22000,
  adrian: 400000,
  adrianLow: 200000,
  ester: 800000,
  esterPpm: 100_000,
  esterLow: 400000,
  esterLowPpm: 60_000,
};
const pct = (ppm: number) => `${ppm / 10000} procent`;
const postMoney = (amount: number, ppm: number) => Math.round((amount * 1_000_000) / ppm);

function esterTerms(o: WeekSummary): { amount: number; ppm: number } | null {
  if (o.move === "hela") return { amount: M.ester, ppm: M.esterPpm };
  if (o.move === "mindre" || o.flags.includes("delade-data")) return { amount: M.esterLow, ppm: M.esterLowPpm };
  return null;
}

const medtech: TrackDef = {
  id: "medtech",
  name: "Medicinteknik",
  tagline: "Ett återanvändbart hjälpmedel för rehabövningar",
  teaser:
    "Testpartnern håller en verifieringsplats. Delprovet stödjer ett avgränsat krav. Vilken dokumentversion som gäller har ingen skrivit ner.",
  pOk: 0.5,
  econ: M,
  baseFor: (flags) => {
    if (!flags.includes("k1-klar")) return {};
    if (flags.includes("nordrehab")) return { inflow: { label: "Nordrehabs andra betalning", amount: flags.includes("nordrehab-motbud") ? 60000 : 75000, payer: "Nordrehab" } };
    return { inflow: { label: "Konsultuppdrag åt institutionen", amount: 30000, payer: "Institutionen" } };
  },
  review: [
    "Är 85 000 kr för ett användbarhetstest med femton patienter och mätning hos en testpartner rimligt?",
    "Är det realistiskt att en testplats förbrukas om dokumentationen inte motsvarar partnerns kravlista?",
    "Är 800 000 kr för 10 procent (8 Mkr efter investeringen) rimligt för ett medicintekniskt bolag med en verifierad milstolpe men utan CE-märkning?",
    "Är 400 000 kr i utvecklingskapital mot exklusiv nordisk distribution i 24 månader ett trovärdigt erbjudande från en distributör?",
  ],
  motpart: { name: "Alma", role: "samordnare hos testpartnern" },
  specialist: { name: "Amal", role: "ansvarig för kvalitet och regulatoriska frågor", pron: "hon" },
  competitor: "Rörelsepunkt",
  slot: "verifieringsplatsen",
  extAssumption: "Att er dokumentversion är den partnern kräver",
  extOkText: "Er dokumentversion var den partnern krävde.",
  extBadText: "Partnern krävde en annan dokumentversion än den ni hade.",
  opening: [
    "Klockan är 13.48. Om tolv minuter börjar styrelsemötet.",
    `Alma hos testpartnern håller en verifieringsplats nästa vecka: användbarhetstest med femton patienter och mätning i deras labb, ${f(M.verification)}. Hon behöver besked före klockan 16. Delprovet ni gjort stödjer ett avgränsat krav. Vilken dokumentversion partnern kräver för hela testet har ingen skrivit ner.`,
    "Amal har lagt två utskrifter bredvid varandra på bordet. Versionsnumren skiljer sig på andra decimalen.",
    "– Jag skriver inte under på något jag inte har sett, säger hon.",
  ],
  hint: {
    ok: "Amal bläddrar i utskrifterna. – Ändringarna mellan versionerna är redaktionella. Jag tror att vår duger. Men det är partnern som bestämmer.",
    bad: "Amal pekar på en rad. – Riskanalysen ändrades i den nya versionen. Är det den de kräver räcker inte vår.",
  },
  kontroll: {
    label: "Be Alma skicka partnerns kravlista",
    ok: "Kravlistan kommer 15.35. Den anger samma version som er.",
    bad: "Kravlistan kommer 15.35. Den anger den nyare versionen, med ändrad riskanalys.",
  },
  motpartCall: `Alma låter stressad men vänlig. – Har vi avtalet kan hela kostnaden faktureras efter testet, i stället för ${f(M.deposit)} i förskott. Men platsen förbrukas om underlaget inte är komplett. Rörelsepunkt har frågat om samma vecka.`,
  afterFour: "Almas chef vill skriva under bokningen med dig efter klockan 16.",
  offers: {
    A: {
      label: "Säkra verifieringsplatsen för hela testet",
      detail: `${f(M.verification)}, varav ${f(M.deposit)} i förskott i morgon om inget annat avtalas. Godkänt test utlöser industripartnerns etappbetalning på ${f(M.milestone)}. Du behöver vara med när Almas chef skriver under efter 16.`,
      binds: "Bokningen hos testpartnern och ett löfte om komplett underlag.",
    },
    B: {
      label: "Boka ett smalare delprov för det avgränsade kravet",
      detail: `${f(M.subtest)}. Stödjer bara det krav ni nästan redan visat. Utlöser ingen etappbetalning.`,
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
    grans: "Ge Amal mandat att ta kontakt med Alma och ändra underlaget, högst 10 000 kr i nya kostnader",
    fritt: "Ge Amal fria händer att säkra testet",
  },
  warning: [
    "Tisdag 16.40. Amal står i dörren med en utskrift.",
    "– Alma skickade partnerns checklista för fredagen. Den anger den nyare versionen. Vår riskanalys räcker inte.",
    "– Jag kan ta fram den nya till torsdag. Men det är du som har pratat med Alma.",
  ],
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      if (k.advance) {
        c.add({ id: "M-A-20-avgift", day: 20, amount: kr(-M.verification), label: "Verifieringstestet, faktureras efter testet", status: "avtalat", cause: "action:motpart" });
        c.say(1, `Hela kostnaden på ${f(M.verification)} faktureras efter testet, med betalning onsdag dag 20.`, "action:motpart");
      } else {
        c.add({ id: "M-A-1-forskott", day: 1, amount: kr(-M.deposit), label: "Förskott för verifieringsplatsen", status: "avtalat", cause: "offer" });
        c.add({ id: "M-A-20-rest", day: 20, amount: kr(-(M.verification - M.deposit)), label: "Verifieringstestet, resterande del", status: "avtalat", cause: "offer" });
      }
      const p = c.promise("Alma", "komplett underlag till testet dag 8");
      const fixed = w.extOk || k.truth === false || mandate !== "inget" || c.lateCall;
      if (mandate === "fritt") {
        c.add({ id: "M-A-4-granskning", day: 4, amount: kr(-M.review), label: "Extern regulatorisk granskning, beställd av Amal", status: "bokfört", cause: "mandate", known: 4 });
        c.say(4, `Amal beställde en extern granskning av underlaget för ${f(M.review)}, för säkerhets skull. Ingen hade satt någon beloppsgräns.`, "mandate");
      }
      if (w.extOk) {
        c.say(8, "Verifieringen genomfördes mot er version. Utfallet godkändes.", "offer");
      } else if (fixed) {
        if (k.truth === false) {
          c.say(1, "Du visste vilken version partnern krävde. Fredagen gick åt till att ta fram den med Amal.", "action:kontroll");
        } else if (mandate !== "inget") {
          c.say(1, "Amal jämförde partnerns krav med er version och såg skillnaden. Hon skickade den nya versionen till Alma samma dag.", "mandate");
          if (mandate === "grans") c.medal("Mandat som höll");
          c.medal("Tidigt besked");
        } else {
          c.say(5, "Du ringde Alma på tisdagskvällen och bad om att få lämna den nya versionen på torsdag. Hon flyttade om sitt schema.", "choice:warning");
          c.rel("motpart", -1, "Hon fick planera om med två dagars varsel.", "choice:warning");
        }
        c.say(8, "Verifieringen genomfördes mot den nya versionen. Utfallet godkändes.", "offer");
      }
      if (w.extOk || fixed) {
        c.rel("motpart", 1, "Platsen hon höll åt er användes.", "offer");
        c.proof("Verifierad milstolpe: oberoende test godkänt mot i förväg fastställda krav");
        c.flag("verifierad");
        c.settle(p, c.lateCall && !w.extOk && k.truth !== false && mandate === "inget" ? "omförhandlat" : "hållet");
        c.move("hela");
        c.add({ id: "M-A-13-etapp", day: 13, amount: kr(M.milestone), label: "Etappbetalning från industripartnern", status: "avtalat", cause: "offer", known: 8 });
        c.say(13, `Godkänd verifiering utlöste etappbetalningen på ${f(M.milestone)}.`, "offer");
      } else {
        c.say(8, "Dokumentversionen stämde inte med partnerns krav. Platsen förbrukades.", "world");
        c.say(8, "Nästa lediga plats är dag 42. Etappbetalningen flyttas med den.", "world");
        c.rel("motpart", -2, "En plats hon höll åt er kunde inte användas.", "offer");
        c.rel("specialist", -1, "Amal hade sett felet men fick inte agera.", "mandate");
        c.settle(p, "brutet");
        c.move("vantar");
        c.say(12, "Liv Norén frågar per mejl om milstolpen fortfarande håller före hennes syndikatmöte.", "world");
      }
    } else if (offer === "B") {
      c.add({ id: "M-B-1-delprov", day: 1, amount: kr(-M.subtest), label: "Smalare delprov", status: "avtalat", cause: "offer" });
      const p = c.promise("Alma", "underlag till delprovet dag 8");
      c.say(1, "Rörelsepunkt bokade den större verifieringsplatsen.", "offer");
      c.say(8, "Delprovet genomfördes och stödjer det avgränsade kravet.", "offer");
      c.rel("motpart", 1, "Ni kom med det ni sa att ni skulle komma med.", "offer");
      c.settle(p, "hållet");
      c.move("mindre");
      c.say(12, "Liv Norén skriver att hennes syndikat vill se hela testet före nästa runda.", "offer");
    } else {
      c.say(1, "Rörelsepunkt bokade platsen. Daniel Berg tackade Alma samma eftermiddag.", "offer");
      c.say(4, "Nästa lediga plats hos testpartnern är om sex veckor.", "offer");
      c.move("annan");
    }
  },
  deal: {
    who: { name: "Adrian Vale", role: "affärsutvecklare hos en nordisk distributör av rehabutrustning" },
    title: "Kapital nu, men från vem?",
    intro: (o) => {
      const ester = esterTerms(o);
      return [
        "Fredag dag 8, klockan 15.00. Två erbjudanden ligger på bordet efter veckans test.",
        `Adrian Vale erbjuder ${f(o.move === "vantar" ? M.adrianLow : M.adrian)} i utvecklingskapital mot exklusiv distribution i Norden i 24 månader. ${o.move === "vantar" ? "Efter den missade verifieringen vill han se ett nytt test innan resten kommer." : "Hans företag säljer redan till regionernas hjälpmedelscentraler."}`,
        ester
          ? `Ester Berglund, tidigare laboratoriechef och affärsängel, har läst ${o.move === "hela" ? "testprotokollet" : "underlaget"}. Hon erbjuder ${f(ester.amount)} för ${pct(ester.ppm)} av bolaget. Det värderar bolaget till ${f(postMoney(ester.amount, ester.ppm))} efter investeringen. Hon vill ha en månadsrapport.`
          : "Ester Berglund, affärsängel, vill se ett oberoende verifierat resultat innan hon investerar.",
        "Amal har frågat vem som äger frågan om produktansvar om Adrian säljer under eget namn.",
      ];
    },
    options: (o): DealOption[] => {
      const ester = esterTerms(o);
      return [
        {
          id: "a",
          label: "Ta Adrians utvecklingskapital",
          detail: o.move === "vantar" ? `${f(M.adrianLow)} nu, resten efter ett nytt godkänt test.` : `${f(M.adrian)} på måndag dag 11.`,
          binds: "Exklusiv distribution i Norden i 24 månader.",
          available: true,
          control: "Adrian bestämmer var och hur produkten säljs i Norden i två år. Ingen ägarandel, ingen styrelseplats.",
        },
        {
          id: "b",
          label: ester ? `Ta in Ester: ${f(ester.amount)} för ${pct(ester.ppm)}` : "Ta in Ester som delägare",
          detail: "Pengarna kommer på likviddagen, torsdag dag 14. Hon får en månadsrapport.",
          binds: "Ny delägare med rätt till information varje månad.",
          control: "Ester får en månadsrapport och röstar på bolagsstämman med sin andel. Hon sitter inte i styrelsen.",
          available: !!ester,
          why: ester ? undefined : "Ester vill se ett oberoende verifierat resultat först.",
        },
        {
          id: "c",
          label: "Tacka nej till båda och sök verifieringsmedel",
          detail: "Inga pengar nu. Ni behåller ägandet och alla distributionsvägar.",
          binds: "Inget.",
          available: true,
        },
      ];
    },
    counterAccepted: (o) => !!esterTerms(o),
    predict: { question: "Vill Ester investera med det underlag ni har efter veckans test?", yes: "Ja, hon investerar", no: "Nej, hon vill se mer först" },
    resolve(c, choice, o) {
      if (choice === "a") {
        const amount = o.move === "vantar" ? M.adrianLow : M.adrian;
        c.add({ id: "M-D-11-adrian", day: 11, amount: kr(amount), label: "Utvecklingskapital från distributören", status: "avtalat", cause: "choice:deal" });
        c.say(11, `Adrians ${f(amount)} kom in på måndagen.`, "choice:deal");
        c.bind("Exklusiv distribution i Norden för Adrians företag i 24 månader");
        c.flag("adrian-exklusiv");
        c.say(12, "Daniel Berg på Rörelsepunkt hör av sig. De söker en partner för privatkliniker i Danmark. Avtalet med Adrian gäller hela Norden.", "choice:deal");
        c.rel("specialist", -1, "Frågan om produktansvar lämnades öppen i avtalet.", "choice:deal");
      } else if (choice === "b") {
        const ester = esterTerms(o)!;
        c.add({ id: "M-D-14-ester", day: 14, amount: kr(ester.amount), label: "Nyemission till Ester Berglund", status: "avtalat", cause: "choice:deal" });
        c.dilute("Ester Berglund", ester.ppm);
        c.say(12, "Ester ringer Amal och frågar hur riskanalysen uppdateras. Amal frågar dig efteråt vad hon får berätta.", "choice:deal");
        c.say(14, `Emissionen registrerades. Ester äger ${pct(ester.ppm)} av bolaget. Första månadsrapporten ska lämnas om fyra veckor.`, "choice:deal");
        c.bind("Månadsrapport till Ester Berglund");
        c.flag("ester");
      } else {
        c.say(11, "Du tackade nej till båda. Adrian sa att han hör av sig om ett kvartal.", "choice:deal");
        if (c.profile === "forskare") c.say(12, "Noor skickar ansökningsmallen för nästa steg i verifieringsprogrammet. Beslut tas om sex veckor.", "choice:deal");
      }
    },
  },
  requests: [
    {
      id: "rorelsepunkt",
      day: 6,
      from: "Daniel Berg",
      role: "grundare av Rörelsepunkt",
      text: [
        "Onsdag 11.20. Daniel Berg på Rörelsepunkt skriver. Ni konkurrerar om testpartnerns platser.",
        "– Vi har användbarhetsdata från samma klinik, på en angränsande patientgrupp. Ni får läsa den om ni introducerar mig för Alma. Hon svarar inte på mina mejl.",
      ],
      options: [
        { id: "introducera", label: "Introducera Daniel för Alma", detail: "Ni får hans data. Alma får ännu en förfrågan om samma platser." },
        { id: "avsta", label: "Tacka nej", detail: "Ni behåller er kontakt med Alma för er själva." },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "introducera") {
          c.say(6, "Du skrev ett kort mejl till Alma och Daniel. Daniel skickade sin datamängd samma kväll.", "choice:request");
          c.flag("delade-data");
          if (c.relNow("motpart") >= 2) c.rel("motpart", 0, "Hon tog introduktionen som en tjänst.", "choice:request");
          else c.rel("motpart", -1, "Hon fick ännu en förfrågan om samma platser.", "choice:request");
        } else if (reply === "avsta") {
          c.say(6, "Du tackade nej. Daniel svarade med en tumme upp.", "choice:request");
        } else {
          c.say(7, "Daniel fick inget svar. Han hittade en annan väg in till kliniken.", "choice:request");
        }
      },
    },
  ],
};

// ------------------------------------------------------------------
// Digitalt beslutsstöd: planeringsstöd för grossister
// ------------------------------------------------------------------

const D = {
  start: 55000,
  // Grundaren 30 000 kr och Teo på halvtid 21 000 kr i månadslön, plus 31,42 procent arbetsgivaravgift.
  monday: { label: "Löner med arbetsgivaravgifter", amount: 67024, payee: "Teo och du", salary: true },
  running: { label: "Molntjänst, licenser och försäkring", amount: 8500 },
  inflow: { label: "Kundens första delbetalning för förstudien", amount: 60000, payer: "Kunden" },
  bridge: 30000,
  kontroll: 0,
  integratorWeek: 35200, // 32 timmar à 1 100 kr
  studyPart2: 60000,
  license: 15000,
  extraDays: 26400, // 24 timmar à 1 100 kr
  analysisCost: 4500,
  analysisPrice: 25000,
  deal: 180000,
  dealLow: 90000,
  counter: 120000,
  teoRaise: 5257, // 4 000 kr mer i månaden plus arbetsgivaravgift, för december
};

const digital: TrackDef = {
  id: "digital",
  name: "Digitalt beslutsstöd",
  tagline: "Planeringsstöd för lager och bemanning hos grossister",
  teaser:
    "Integratören kan börja på måndag. Piloten på syntetiska data är klar. Vem som får godkänna riktiga data vet du inte säkert.",
  pOk: 0.45,
  econ: D,
  baseFor: (flags) => {
    if (!flags.includes("k1-klar")) return {};
    if (flags.includes("forstudie")) return { inflow: { label: "Kundens första delbetalning för förstudien", amount: flags.includes("metod-var") ? 50000 : 60000, payer: "Kunden" } };
    return { inflow: { label: "Betald workshop hos en annan grossist", amount: 20000, payer: "Grossisten" } };
  },
  review: [
    "Krävs ett personuppgiftsbiträdesavtal och en konsekvensbedömning när en lagerexport också innehåller personalscheman?",
    "Är 1 100 kr i timmen för en integratör och 180 000 kr för ett integrationsprojekt rimliga nivåer?",
    "Är det vanligt att en kund kräver exklusivitet på en funktion i 18 månader mot ett betalt projekt?",
  ],
  motpart: { name: "Petra", role: "planerare hos kunden" },
  specialist: { name: "Teo", role: "dataingenjör, anställd på halvtid", pron: "han" },
  competitor: "Siktlinje",
  slot: "integratörens tid",
  extAssumption: "Att kunden kan lämna ut data utan nya avtal",
  extOkText: "Kunden kunde lämna ut lagerdata inom befintliga avtal.",
  extBadText: "Kunden krävde ett personuppgiftsbiträdesavtal innan data fick lämnas ut.",
  opening: [
    "Klockan är 13.48. Om tolv minuter börjar styrelsemötet.",
    "Integratören kan reservera två veckor från måndag, 32 timmar i veckan à 1 100 kr, men bara om du bekräftar före klockan 16. Piloten på syntetiska data är klar, och felen är mindre än i kundens nuvarande prognos. Nästa steg kräver kundens riktiga lagerdata. Exporten innehåller också schemat för personalen.",
    "Vem hos kunden som får godkänna åtkomsten vet du inte säkert.",
    "Teo har skrivit i chatten: ”Om vi kör på riktiga data vill jag veta vem som har sagt ja. Skriftligt.”",
  ],
  hint: {
    ok: "Teo svarar efter en minut. – Petra sa att exporten redan används av en annan leverantör. Då finns det nog ett avtal. Men jag har inte sett det.",
    bad: "Teo svarar efter en minut. – Personalschemat ligger i samma export. Jag tror inte att de får lämna ut den utan ett PUB-avtal.",
  },
  kontroll: {
    label: "Fråga Petra vem som godkänner dataåtkomsten",
    ok: "Petra återkommer 15.30. Dataskyddsombudet säger att det befintliga avtalet räcker för lagerdata. Personalschemat filtreras bort.",
    bad: "Petra återkommer 15.30. Dataskyddsombudet vill ha ett personuppgiftsbiträdesavtal innan någon data lämnas ut.",
  },
  motpartCall: `Petra svarar från en korridor. – Startar ni på måndag kan jag attestera andra delen av förstudien direkt, ${f(D.studyPart2)}. Men dataåtkomsten är inte mitt beslut. Hon nämner att Siktlinje har varit där och visat något liknande.`,
  afterFour: "Integratörens projektledare vill gå igenom startplanen i telefon efter klockan 16.",
  offers: {
    A: {
      label: "Reservera integratören och lova start på måndag",
      detail: `${f(D.integratorWeek)} i förskott för första veckan, betalas måndag. Du behöver ringa integratörens projektledare efter 16.`,
      binds: "Integratörens två veckor och ett startlöfte till Petra.",
    },
    B: {
      label: "Kör en avgränsad analys på aggregerade data",
      detail: `${f(D.analysisCost)} i beräkningskostnad. Fast pris till kunden: ${f(D.analysisPrice)}. Inga personuppgifter och ingen integration.`,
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
    grans: "Ge Teo mandat att kontakta kundens dataskyddsombud och ändra startplanen, högst 10 000 kr i nya kostnader",
    fritt: "Ge Teo fria händer att få igång integrationen",
  },
  warning: [
    "Tisdag 16.40. Teo skriver i chatten.",
    "”Integratören har suttit still sedan i går. Kundens dataskyddsombud vill ha ett PUB-avtal innan något lämnas ut. Petra vet inte om det än.”",
    "”Jag kan skriva ett utkast i kväll. Men jag kan inte prata med kunden om avtal. Det har du sagt.”",
  ],
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      c.add({ id: "D-A-4-integrator", day: 4, amount: kr(-D.integratorWeek), label: "Integratören, förskott första veckan", status: "avtalat", cause: "offer" });
      const p = c.promise("Petra", "start måndag dag 4");
      if (mandate === "fritt") {
        c.add({ id: "D-A-5-extra", day: 5, amount: kr(-D.extraDays), label: "Extra integratörsdagar, beställda av Teo", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, `Teo beställde tre extra integratörsdagar för ${f(D.extraDays)} för att hinna ikapp. Ingen hade satt någon beloppsgräns.`, "mandate");
      }
      if (w.extOk) {
        c.say(4, "Dataåtkomsten godkändes. Integrationen startade på måndagen.", "offer");
        c.settle(p, "hållet");
        if (k.advance) c.add({ id: "D-A-7-forstudie2", day: 7, amount: kr(D.studyPart2), label: "Förstudien, andra delen", status: "avtalat", cause: "action:motpart", known: 4 });
        c.say(12, "Demon på riktiga data visade färre felbeställningar än kundens nuvarande prognos.", "offer");
        c.add({ id: "D-A-14-licens", day: 14, amount: kr(D.license), label: "Pilotlicens, första månaden", status: "avtalat", cause: "offer", known: 12 });
        c.rel("motpart", 2, "Hon kunde visa sin chef ett resultat på riktiga data.", "offer");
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
        if (k.advance) c.add({ id: "D-A-8-forstudie2", day: 8, amount: kr(D.studyPart2), label: "Förstudien, andra delen", status: "avtalat", cause: "action:motpart", known: 7 });
        c.receivable("Pilotlicens, första månaden", kr(D.license), 19);
        c.rel("motpart", 0, "Hon fick veta varför det dröjde innan hennes chef frågade.", "mandate");
        c.settle(p, "omförhandlat");
        c.move("hela");
      } else if (c.lateCall) {
        c.say(5, "Du ringde Petra på tisdagskvällen. Hon bad dataskyddsombudet om ett snabbt besked. Teo skrev utkastet samma kväll.", "choice:warning");
        c.say(8, "Avtalet undertecknades. Integrationen startade på fredagen, fyra dagar sent.", "choice:warning");
        if (k.advance) c.add({ id: "D-A-11-forstudie2", day: 11, amount: kr(D.studyPart2), label: "Förstudien, andra delen", status: "avtalat", cause: "action:motpart", known: 8 });
        c.receivable("Pilotlicens, första månaden", kr(D.license), 22);
        c.rel("motpart", -1, "Hon fick frågan från sin chef samma dag som du ringde.", "choice:warning");
        c.settle(p, "omförhandlat");
        c.move("hela");
      } else {
        c.say(5, "Integratören stod still. Kundens dataskyddsombud krävde ett PUB-avtal och en konsekvensbedömning innan något fick lämnas ut.", "world");
        c.say(6, "Petras chef frågade henne varför en konsult väntade på data hon inte fått lämna ut.", "offer");
        c.rel("motpart", -2, "Hon fick frågan från sin chef innan hon hört något från er.", "offer");
        c.rel("specialist", -1, "Teo hade frågat vem som sagt ja. Ingen svarade.", "mandate");
        c.settle(p, "brutet");
        c.move("vantar");
      }
    } else if (offer === "B") {
      c.add({ id: "D-B-1-analys", day: 1, amount: kr(-D.analysisCost), label: "Beräkningskostnad, avgränsad analys", status: "avtalat", cause: "offer" });
      const p = c.promise("Petra", "avgränsad analys dag 8");
      c.say(4, "Integratören tog ett uppdrag hos Siktlinje.", "offer");
      c.say(8, "Den avgränsade analysen visade var kundens prognos slår fel vid kampanjer.", "offer");
      c.add({ id: "D-B-14-analys", day: 14, amount: kr(D.analysisPrice), label: "Betalning för avgränsad analys", status: "avtalat", cause: "offer", known: 8 });
      c.rel("motpart", 1, "Hon kunde visa något för sin chef utan att lämna ut personuppgifter.", "offer");
      c.settle(p, "hållet");
      c.move("mindre");
    } else {
      c.say(1, "Siktlinje bokade integratörens två veckor.", "offer");
      c.say(8, "Petra frågar om ni fortfarande är intresserade av nästa steg.", "offer");
      c.move("annan");
    }
  },
  deal: {
    who: { name: "Henrik Ås", role: "inköpschef hos kunden" },
    title: "Kunden vill ha funktionen för sig själv",
    intro: (o) => [
      "Fredag dag 8, klockan 13.00. Petra har bokat in dig hos sin chef, Henrik Ås. Han har tio minuter.",
      o.move === "vantar"
        ? "– Vi har haft en konsult som väntat på data i en vecka. Jag vill ha ordning på avtalen innan vi pratar om mer."
        : "– Petra säger att prognosen slår vår egen vid kampanjer. Jag vill att den bara finns hos oss.",
      `Han erbjuder ett betalt integrationsprojekt på ${f(o.move === "vantar" ? D.dealLow : D.deal)}, mot att funktionen för kampanjprognoser blir exklusiv för dem i 18 månader${o.move === "vantar" ? ", och först när PUB-avtalet är undertecknat" : ""}.`,
      o.flags.includes("teo-slutar")
        ? "– Och vem bygger den, nu när Teo ska börja hos Siktlinje? frågar han."
        : "Siktlinje bygger något liknande. Två andra grossister har frågat er om samma funktion.",
    ],
    options: (o): DealOption[] => {
      const amount = o.move !== "vantar" ? D.deal : D.dealLow;
      return [
        {
          id: "a",
          label: "Acceptera projektet med exklusivitet",
          detail: `${f(amount / 2)} på måndag dag 11 och ${f(amount / 2)} efter godkänd leverans.`,
          binds: "Kampanjprognosen exklusiv för kunden i 18 månader.",
          available: true,
        },
        {
          id: "b",
          label: "Motbud: betalt specialarbete, ni behåller produkträttigheterna",
          detail: `${f(D.counter)} om han godtar: hälften på måndag, hälften efter leverans. Henrik lär fråga Petra först.`,
          binds: "Specialarbete åt kunden. Funktionen får säljas till andra.",
          available: true,
        },
        {
          id: "c",
          label: "Tacka nej och sälj funktionen till fler",
          detail: "Inga pengar nu. Petra har lagt sitt namn på förslaget.",
          binds: "Inget.",
          available: true,
        },
      ];
    },
    counterAccepted: (o) => o.motpartTrust >= 1 && o.move !== "vantar" && !o.flags.includes("teo-slutar"),
    resolve(c, choice, o) {
      const amount = o.move !== "vantar" ? D.deal : D.dealLow;
      if (choice === "a") {
        c.add({ id: "D-D-11-projekt", day: 11, amount: kr(amount / 2), label: "Integrationsprojekt, första delen", status: "avtalat", cause: "choice:deal" });
        c.say(11, `Kundens ${f(amount / 2)} kom in.`, "choice:deal");
        c.receivable("Integrationsprojekt, andra delen", kr(amount / 2), 29);
        c.bind("Kampanjprognosen exklusiv för kunden i 18 månader");
        c.flag("exklusiv-kampanj");
        c.say(13, "Vera Holm på Siktlinje frågar om ni kan leverera kampanjprognosen till en annan grossist via dem. Avtalet hindrar det.", "choice:deal");
        c.rel("specialist", -1, "Teo fick veta att det han byggt inte får säljas till fler.", "choice:deal");
      } else if (choice === "b") {
        if (o.motpartTrust >= 1 && o.move !== "vantar" && !o.flags.includes("teo-slutar")) {
          c.say(11, "Henrik frågade Petra. Han godtog motbudet: specialarbete, och ni behåller rättigheterna.", "choice:deal");
          c.add({ id: "D-D-11-special", day: 11, amount: kr(D.counter / 2), label: "Specialarbete, första delen", status: "avtalat", cause: "choice:deal" });
          c.receivable("Specialarbete, andra delen", kr(D.counter / 2), 29);
          c.rel("specialist", 1, "Teo får bygga något som går att sälja igen.", "choice:deal");
        } else {
          c.say(
            11,
            o.flags.includes("teo-slutar")
              ? "Henrik ville inte betala för specialarbete när den som skulle bygga det är på väg att sluta."
              : "Henrik frågade Petra. Han ville inte betala för något som konkurrenterna också kan köpa.",
            "choice:deal",
          );
        }
      } else {
        c.say(11, "Du tackade nej. Henrik sa att han förstår, men att budgeten nu går till Siktlinje.", "choice:deal");
        c.rel("motpart", -1, "Hon hade lagt sitt namn på förslaget.", "choice:deal");
      }
      if (o.move === "hela" && choice !== "a") {
        c.say(13, "En av de två andra grossisterna bokar en demo av kampanjprognosen.", "choice:deal");
      }
    },
  },
  requests: [
    {
      id: "siktlinje",
      day: 6,
      from: "Vera Holm",
      role: "vd för Siktlinje",
      text: [
        "Onsdag 09.05. Vera Holm på Siktlinje ringer.",
        "– Vi har erbjudit Teo en heltidstjänst från januari. Han har inte svarat än. Jag ville att du skulle höra det från mig och inte från honom.",
      ],
      options: [
        { id: "hoj", label: "Erbjud Teo 75 procent och 4 000 kr mer i månaden", detail: `${f(D.teoRaise)} extra för december, med arbetsgivaravgift. Från januari mer.` },
        { id: "prata", label: "Prata med Teo om mandat och vad han vill bygga", detail: "Ingen kostnad. Utfallet beror på hur han har haft det hittills." },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "hoj") {
          c.say(6, "Du ringde Teo samma förmiddag och erbjöd 75 procent och 4 000 kr mer i månaden. Han tackade nej till Siktlinje.", "choice:request");
          c.add({ id: "D-R-11-lon", day: 11, amount: kr(-D.teoRaise), label: "Löneökning för Teo, december, med arbetsgivaravgift", status: "avtalat", cause: "choice:request" });
          c.rel("specialist", 2, "Du agerade innan han behövde välja.", "choice:request");
          c.flag("teo-75");
          c.bind("Teo på 75 procent från januari");
        } else if (reply === "prata") {
          const trust = c.relNow("specialist");
          c.say(6, "Du och Teo tog en lång lunch. Han berättade vad han vill bygga och vad han saknar.", "choice:request");
          if (trust >= 1) {
            c.say(7, "Teo tackade nej till Siktlinje.", "choice:request");
            c.rel("specialist", 1, "Han fick säga vad han behöver.", "choice:request");
          } else {
            c.say(7, "Teo tackade ja till Siktlinje. Han slutar den 31 december.", "choice:request");
            c.flag("teo-slutar");
            c.bind("Teo slutar den 31 december. Ni behöver rekrytera.");
          }
        } else {
          const trust = c.relNow("specialist");
          if (trust >= 2) {
            c.say(7, "Teo berättade själv om erbjudandet från Siktlinje. Han tackade nej.", "choice:request");
          } else {
            c.say(7, "Teo tackade ja till Siktlinje. Han slutar den 31 december. Du fick veta det av Vera.", "choice:request");
            c.flag("teo-slutar");
            c.bind("Teo slutar den 31 december. Ni behöver rekrytera.");
          }
        }
      },
    },
  ],
};

export const TRACKS: Record<TrackId, TrackDef> = { livsmedel, medtech, digital };
export const TRACK_ORDER: TrackId[] = ["digital", "livsmedel", "medtech"];

/** Förfrågningar som gäller i alla spår. */
export const COMMON_REQUESTS: RequestDef[] = [
  {
    id: "alex-heltid",
    day: 6,
    from: "Alex",
    role: "din partner",
    text: [
      "Onsdag 18.30. Alex står vid diskbänken med telefonen.",
      "– Jag har fått frågan om att gå upp till heltid från januari. Det är ungefär 9 000 kr mer i månaden efter skatt. Men då tar du tre hämtningar i veckan. Jag måste svara på måndag.",
    ],
    options: [
      { id: "ja", label: "Säg ja: du tar tre hämtningar i veckan", detail: "Hushållets inkomst ökar. Din kalender från januari krymper." },
      { id: "senare", label: "Be att få svara efter fredagens möte", detail: "Alex väntar, men vill ha ett svar före måndag." },
    ],
    when: () => true,
    resolve(c, reply) {
      if (reply === "ja") {
        c.say(6, "Alex svarade ja till heltiden samma kväll.", "choice:request");
        c.rel("alex", 1, "Ni bestämde tillsammans.", "choice:request");
        c.bind("Du hämtar på förskolan tre dagar i veckan från januari");
      } else if (reply === "senare") {
        c.say(6, "– Okej, säger Alex. Men på måndag måste jag svara.", "choice:request");
        c.say(11, "Alex tackade ja till heltiden. Ni hann aldrig prata om det efter fredagen.", "choice:request");
        c.bind("Du hämtar på förskolan tre dagar i veckan från januari");
      } else {
        c.say(7, "Alex frågade inte igen. På måndag tackade hen ja till heltiden.", "choice:request");
        c.rel("alex", -1, "Hen fick fatta beslutet själv.", "choice:request");
        c.bind("Du hämtar på förskolan tre dagar i veckan från januari");
      }
    },
  },
  {
    id: "hedvig-rapport",
    day: 7,
    from: "Hedvig Marklund",
    role: "styrelseordförande och delägare",
    text: [
      "Torsdag 08.10. Hedvig mejlar.",
      "– Kan du skicka en kassarapport före lunch? Saldo i dag, det som förfaller de närmaste två veckorna och det du väntar in. Jag sitter i ett annat bolags styrelse på måndag och tisdag och är svår att nå.",
    ],
    options: [
      { id: "skicka", label: "Skicka rapporten före lunch", detail: "Tar en timme. Hon ser samma siffror som du." },
      { id: "kort", label: "Svara kort att allt är under kontroll", detail: "Tar två minuter." },
    ],
    when: () => true,
    resolve(c, reply) {
      if (reply === "skicka") {
        c.say(7, "Du skickade kassarapporten 11.40.", "choice:request");
        c.rel("hedvig", 1, "Hon fick siffrorna samma dag som hon bad om dem.", "choice:request");
        c.flag("rapport");
      } else if (reply === "kort") {
        c.say(7, "Du svarade att allt är under kontroll.", "choice:request");
        c.flag("kort-svar");
      } else {
        c.say(7, "Hedvig fick inget svar före lunch.", "choice:request");
        c.rel("hedvig", -1, "Hon bad om siffror och fick inga.", "choice:request");
      }
    },
  },
];

/** Personer som inte går att nå vissa dagar. */
export const AWAY: { who: "hedvig"; days: number[]; text: string }[] = [
  { who: "hedvig", days: [11, 12], text: "Hedvig sitter i ett annat bolags styrelse i Göteborg och svarar inte i telefon." },
];
