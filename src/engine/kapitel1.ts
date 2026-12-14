// Kapitel 1: behov, vecka 1–2. Dag 0 är torsdag i vecka 1.
// Utvecklingsdokumentet: välj användningsproblem, köpare eller behovsägare och vad som behöver provas.
// Fredagens möte i kapitel 1 avgör inbetalningen dag 11 i kapitel 2 (se baseFor i content.ts).

import { formatKr, kr } from "./core";
import type { ChapterInfo, Ctx, DealOption, TrackDef } from "./track";
import type { TrackId } from "./types";

const f = (n: number) => formatKr(kr(n));

// ------------------------------------------------------------------
// Medicinteknik: vilket problem löser hjälpmedlet?
// ------------------------------------------------------------------

const M = {
  start: 60000,
  monday: { label: "Konstruktionsbyrån, förstudie och skisser", amount: 45000, payee: "konstruktionsbyrån" },
  running: { label: "Försäkring och kvalitetssystem", amount: 7000 },
  inflow: { label: "Regionens innovationscheck", amount: 50000, payer: "Regionen" },
  bridge: 30000,
  kontroll: 0,
  mockups: 14000,
  remake: 6000,
  sensor: 16000,
  giftcards: 2500,
  partner: 150000,
  partnerHalf: 75000,
  counter: 120000,
  counterHalf: 60000,
  provisional: 18000,
};

const medtech: TrackDef = {
  id: "medtech",
  name: "Medicinteknik",
  tagline: "Ett återanvändbart hjälpmedel för rehabövningar",
  teaser: "En rehabmottagning kan låna ut fem fysioterapeuter i två dagar. Vilket problem hjälpmedlet ska lösa har ingen skrivit ner.",
  pOk: 0.55,
  econ: M,
  motpart: { name: "Karin", role: "enhetschef på en rehabmottagning" },
  specialist: { name: "Amal", role: "ansvarig för kvalitet och regulatoriska frågor", pron: "hon" },
  competitor: "Rörelsepunkt",
  slot: "fysioterapeuternas två testdagar",
  extAssumption: "Att fysioterapeuterna saknar ett stöd för hemträning efter knäoperation",
  extOkText: "Fysioterapeuterna beskrev samma problem: patienterna slutar träna hemma efter två veckor.",
  extBadText: "Fysioterapeuterna beskrev ett annat problem: patienterna tränar, men gör övningarna fel.",
  opening: [
    "Klockan är 13.48, torsdag i vecka 1. Om tolv minuter börjar styrelsemötet.",
    `Karin är enhetschef på en rehabmottagning. Hon kan låna ut fem fysioterapeuter i två dagar nästa vecka. De ska prova en modell av hjälpmedlet med patienter som opererats i knät. Hon behöver besked före klockan 16, annars går tiden till Rörelsepunkt. Modellerna kostar ${f(M.mockups)} att skriva ut.`,
    "Amal har skrivit en rad på whiteboarden: ”Avsett ändamål: ?”",
    "– Det vi skriver nu styr vilka krav som gäller sen, säger hon. Bestäm vilket problem vi löser innan vi lovar något.",
  ],
  hint: {
    ok: "Amal: – Jag har hört två fysioterapeuter säga samma sak. Patienterna slutar träna hemma. Men det är två personer.",
    bad: "Amal: – Karin pratar om att patienterna slutar träna. Fysioterapeuterna jag har pratat med klagar mest på att de tränar fel. Det är ett annat hjälpmedel.",
  },
  kontroll: {
    label: "Ring två fysioterapeuter du inte känner",
    ok: "Båda svarar före 15.40. Patienterna slutar träna hemma efter två veckor. Det är det de vill ha hjälp med.",
    bad: "Båda svarar före 15.40. Patienterna tränar, men gör övningarna fel. Ingen nämner att de slutar.",
  },
  motpartCall: "Karin svarar mellan två patienter. – Bokar ni nu ordnar jag också en patientpanel i vecka 2. Men fysioterapeuterna har bara de här två dagarna. Rörelsepunkt har frågat om samma tid. Nordrehab vill se resultatet på fredag.",
  afterFour: "Karin vill gå igenom upplägget med dig i telefon efter klockan 16.",
  offers: {
    A: {
      label: "Avgränsa till hemträning efter knäoperation och boka fysioterapeuterna",
      detail: `Modeller: ${f(M.mockups)}, betalas fredag. Test måndag och tisdag. Du behöver ringa Karin efter 16.`,
      binds: "Ett avgränsat problem och ett löfte till Karin om modeller till måndag.",
    },
    B: {
      label: "Gör telefonintervjuer med tio fysioterapeuter i stället",
      detail: `${f(M.giftcards)} i presentkort. Inga modeller och ingen avgränsning än.`,
      binds: "En sammanställning till Karin på fredag.",
    },
    C: {
      label: "Avstå testet och skriv klart ansökan om verifieringsmedel",
      detail: "Ingen kostnad. Fysioterapeuternas tid går till Rörelsepunkt.",
      binds: "Inget.",
    },
  },
  mandateText: {
    inget: "Behåll alla kontakter med Karin själv",
    grans: "Ge Amal mandat att ändra testupplägget med Karin, högst 10 000 kr i nya kostnader",
    fritt: "Ge Amal fria händer att få testet att fungera",
  },
  warning: [
    "Tisdag 16.40. Amal ringer från mottagningen.",
    "– Fysioterapeuterna säger att patienterna tränar. De gör bara övningarna fel. Vår modell löser fel problem. Karin ska visa resultatet för Nordrehab på fredag.",
    "– Jag kan lägga om testet, men jag har inte mandat att säga något till Karin.",
  ],
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      c.add({ id: "M1-A-1-modeller", day: 1, amount: kr(-M.mockups), label: "Modeller för användartest", status: "avtalat", cause: "offer" });
      const p = c.promise("Karin", "modeller och test måndag–tisdag, sammanställning dag 8");
      if (w.extOk) {
        c.say(5, "Testet genomfördes. Fyra av fem fysioterapeuter ville låna ut modellen till sina patienter.", "offer");
        c.rel("motpart", 2, "Testet gav henne något att visa Nordrehab.", "offer");
        c.say(8, "Karin presenterade resultatet för Nordrehab.", "offer");
        c.settle(p, "hållet");
        c.proof("Behovet bekräftat: fyra av fem fysioterapeuter ville använda modellen");
        c.flag("behov-bekraftat");
        c.move("hela");
      } else if (k.truth === false) {
        c.say(1, "Du visste att problemet var ett annat. Amal lade om testet till att mäta hur patienterna gör övningarna.", "action:kontroll");
        c.say(5, "Testet genomfördes. Tre av fem fysioterapeuter såg att modellen kunde visa felaktiga rörelser.", "offer");
        c.rel("motpart", 1, "Hon fick ett test som mätte rätt sak.", "offer");
        c.say(8, "Karin presenterade resultatet för Nordrehab.", "offer");
        c.settle(p, "hållet");
        c.flag("behov-omformulerat");
        c.move("hela");
      } else if (mandate === "grans") {
        c.add({ id: "M1-A-6-omgjorda", day: 6, amount: kr(-M.remake), label: "Omgjorda modeller", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, "Amal såg felet första testdagen. Hon lade om andra dagen till hur patienterna gör övningarna och ringde Karin samma kväll.", "mandate");
        c.medal("Tidigt besked");
        c.medal("Mandat som höll");
        c.rel("motpart", 0, "Testet ändrades, men hon fick veta varför.", "mandate");
        c.say(8, "Karin presenterade ett omformulerat behov för Nordrehab.", "offer");
        c.settle(p, "omförhandlat");
        c.flag("behov-omformulerat");
        c.move("hela");
      } else if (mandate === "fritt") {
        c.add({ id: "M1-A-6-sensor", day: 6, amount: kr(-M.sensor), label: "Nya modeller med rörelsesensor, beställda av Amal", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, `Amal beställde nya modeller med rörelsesensor för ${f(M.sensor)}. Ingen hade satt någon beloppsgräns.`, "mandate");
        c.medal("Tidigt besked");
        c.say(8, "Karin presenterade ett omformulerat behov för Nordrehab.", "offer");
        c.settle(p, "omförhandlat");
        c.flag("behov-omformulerat");
        c.move("hela");
      } else if (c.lateCall) {
        c.say(5, "Du ringde Karin på tisdagskvällen och sa att testet visat ett annat problem. Hon flyttade presentationen för Nordrehab en vecka.", "choice:warning");
        c.rel("motpart", -1, "Hon fick planera om med tre dagars varsel.", "choice:warning");
        c.settle(p, "omförhandlat");
        c.flag("behov-omformulerat");
        c.move("mindre");
      } else {
        c.say(8, "Karin presenterade testet för Nordrehab som ett bekräftat behov. Nordrehabs egen fysioterapeut påpekade att patienterna hade gjort övningarna fel.", "mandate");
        c.rel("motpart", -3, "Hon stod för ett resultat inför Nordrehab som inte höll.", "mandate");
        c.rel("specialist", -1, "Amal hade sett felet men fick inte agera.", "mandate");
        c.settle(p, "brutet");
        c.move("vantar");
      }
    } else if (offer === "B") {
      c.add({ id: "M1-B-1-presentkort", day: 1, amount: kr(-M.giftcards), label: "Presentkort till intervjuade fysioterapeuter", status: "avtalat", cause: "offer" });
      const p = c.promise("Karin", "sammanställning av intervjuerna dag 8");
      c.say(1, "Rörelsepunkt fick fysioterapeuternas två testdagar.", "offer");
      c.say(8, w.extOk ? "Intervjuerna pekade på samma problem: patienterna slutar träna hemma." : "Intervjuerna pekade åt två håll: patienter som slutar träna och patienter som tränar fel.", "offer");
      c.rel("motpart", 1, "Du kom med det du sa att du skulle komma med.", "offer");
      c.settle(p, "hållet");
      c.flag(w.extOk ? "behov-bekraftat" : "behov-oklart");
      c.move("mindre");
    } else {
      c.say(1, "Rörelsepunkt fick fysioterapeuternas två testdagar. Daniel Berg tackade Karin samma eftermiddag.", "offer");
      c.say(6, "Ansökan om verifieringsmedel skickades. Beslut väntas om två veckor.", "offer");
      c.flag("behov-oklart");
      c.move("annan");
    }
  },
  deal: {
    who: { name: "Sofia Wikström", role: "affärsområdeschef på Nordrehab, en tillverkare av rehabutrustning" },
    title: "Ett utvecklingsavtal med en industripartner",
    intro: (o) => [
      "Fredag dag 8, klockan 15.00. Sofia Wikström har läst Karins sammanställning.",
      o.promise === "brutet"
        ? "– Vår fysioterapeut säger att testet mätte fel sak. Jag vill ändå höra hur ni tänker."
        : o.move === "hela"
          ? "– Det är mer än vi brukar se i det här skedet. Fysioterapeuterna vill ha det."
          : "– Jag har inte sett något test, men jag har sett er prototyp på en mässa.",
      `Hon erbjuder ett utvecklingsavtal på ${f(M.partner)} i två delar: ${f(M.partnerHalf)} nu och ${f(M.partnerHalf)} i vecka 4. I gengäld får Nordrehab förtur till en exklusiv licens när produkten är klar.`,
    ],
    options: (o): DealOption[] => [
      {
        id: "a",
        label: "Skriv under med Nordrehabs förtur till licens",
        detail: `${f(M.partnerHalf)} måndag dag 11 och ${f(M.partnerHalf)} måndag i vecka 4.`,
        binds: "Nordrehab har förtur till en exklusiv licens.",
        available: true,
      },
      {
        id: "b",
        label: "Motbud: utvecklingsavtal utan förtur till licens",
        detail: `${f(M.counter)} om hon godtar, i två delar. Sofia lär fråga Karin om er först.`,
        binds: "Ett utvecklingsavtal utan förtur.",
        available: o.move !== "annan",
        why: o.move === "annan" ? "Sofia vill se ett test innan hon förhandlar." : undefined,
      },
      {
        id: "c",
        label: "Tacka nej och fortsätt med verifieringsmedel",
        detail: "Inga pengar från Nordrehab. Ni behåller alla vägar till marknaden.",
        binds: "Inget.",
        available: true,
      },
    ],
    counterAccepted: (o) => o.motpartTrust >= 2 && o.promise !== "brutet",
    resolve(c, choice, o) {
      if (choice === "a") {
        c.say(11, `Nordrehabs första ${f(M.partnerHalf)} kom in.`, "choice:deal");
        c.add({ id: "M1-D-11-nordrehab", day: 11, amount: kr(M.partnerHalf), label: "Nordrehab, utvecklingsavtal första delen", status: "avtalat", cause: "choice:deal" });
        c.flag("nordrehab");
        c.flag("nordrehab-fortur");
        c.bind("Nordrehab har förtur till en exklusiv licens");
        if (o.promise === "brutet") c.say(12, "Sofia vill se ett nytt test innan avtalet förlängs efter vecka 4.", "choice:deal");
      } else if (choice === "b") {
        if (o.motpartTrust >= 2 && o.promise !== "brutet") {
          c.say(11, "Sofia ringde Karin. Hon godtog motbudet utan förtur.", "choice:deal");
          c.add({ id: "M1-D-11-motbud", day: 11, amount: kr(M.counterHalf), label: "Nordrehab, utvecklingsavtal första delen", status: "avtalat", cause: "choice:deal" });
          c.flag("nordrehab");
          c.flag("nordrehab-motbud");
        } else {
          c.say(11, "Sofia ringde Karin. Utan förtur ville Nordrehab inte gå vidare nu.", "choice:deal");
        }
      } else {
        c.say(11, "Du tackade nej. Sofia sa att hon hör av sig när ni har ett verifierat test.", "choice:deal");
      }
    },
  },
  requests: [
    {
      id: "patentombud",
      day: 6,
      from: "Lena Sjö",
      role: "patentombud",
      text: [
        "Onsdag 10.30. Lena Sjö, patentombud, ringer.",
        "– Du står med ett föredrag på en konferens i vecka 3. Om du visar mätresultaten innan patentansökan är inlämnad kan de räknas som offentliggjorda. Då kan uppfinningen inte längre patenteras.",
      ],
      options: [
        { id: "skjut", label: "Håll föredraget utan mätresultaten", detail: "Ingen kostnad. Föredraget blir tunnare." },
        { id: "ansok", label: "Lämna in en första patentansökan före föredraget", detail: `${f(M.provisional)} till patentombudet, betalas måndag dag 11.` },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "ansok") {
          c.say(6, "Du bad Lena lämna in en första ansökan. Hon skickar fullmakten i kväll.", "choice:request");
          c.add({ id: "M1-R-11-patent", day: 11, amount: kr(-M.provisional), label: "Patentombud, första ansökan", status: "avtalat", cause: "choice:request" });
          c.flag("patent-ansokt");
          c.proof("Patentansökan inlämnad före första offentliga presentationen");
        } else if (reply === "skjut") {
          c.say(6, "Du strök mätresultaten ur föredraget.", "choice:request");
          c.flag("patent-forst");
        } else {
          c.say(7, "Lena fick inget svar. Föredraget i vecka 3 står kvar med mätresultaten.", "choice:request");
          c.flag("publicerat-forst");
        }
      },
    },
  ],
  review: [
    "Är det rimligt att en rehabmottagning lånar ut fysioterapeuter i två dagar för ett användartest utan avtal om ersättning?",
    "Kräver ett test med patienter av en modell utan elektronik etikprövning eller annan anmälan?",
    "Är beskrivningen av avsett ändamål rätt: att formuleringen tidigt styr vilka krav i MDR som gäller?",
    "Är ett utvecklingsavtal på 150 000 kr med förtur till exklusiv licens ett rimligt upplägg för en industripartner i det här skedet?",
    "Stämmer det att en offentlig presentation före patentansökan kan förstöra möjligheten att få patent i Sverige och Europa?",
  ],
};

// ------------------------------------------------------------------
// Livsmedel: vem köper, och håller produkten där den ska stå?
// ------------------------------------------------------------------

const L = {
  start: 52000,
  monday: { label: "Provkök och emballage, första månaden", amount: 30000, payee: "provköket" },
  running: { label: "Försäkring, frakt och löpande kostnader", amount: 6500 },
  inflow: { label: "Bidrag från regionens livsmedelsprogram", amount: 25000, payer: "Regionen" },
  bridge: 30000,
  kontroll: 3200,
  price: 240,
  unitCost: 75,
  orderA: 150,
  orderB: 50,
  advance: 10800,
  replace: 3000,
  replaceAll: 9500,
  extraRun: 3500,
  driving: 1200,
  courier: 600,
  monthly: 36000,
  counterPrice: 260,
  counterVolume: 100,
};

const livsmedel: TrackDef = {
  id: "livsmedel",
  name: "Livsmedel",
  tagline: "En restaurangprodukt av varierande råvara",
  teaser: "En kökschef vill sätta produkten på tre menyer från måndag. Ingen vet om den håller fem dagar i en restaurangkyl.",
  pOk: 0.55,
  econ: L,
  motpart: { name: "Nadia", role: "kökschef för tre restauranger" },
  specialist: { name: "Samira", role: "produktutvecklare", pron: "hon" },
  competitor: "Åker & Kvarn",
  slot: "menyplatsen",
  extAssumption: "Att produkten håller fem dagar i restaurangernas kylar",
  extOkText: "Produkten höll sju dagar i restaurangernas kylar.",
  extBadText: "Produkten började skilja sig efter tre dagar i restaurangernas kylar.",
  opening: [
    "Klockan är 13.48, torsdag i vecka 1. Om tolv minuter börjar styrelsemötet.",
    `Nadia är kökschef för tre restauranger. Hon vill sätta er produkt på menyn i alla tre från måndag: ${L.orderA} hinkar à 2 kilo, ${f(L.price)} per hink. Hon behöver besked före klockan 16 för att hinna trycka menyerna. Provbatchen höll tre dagar i ert eget kylskåp. Restaurangerna lagrar i fem.`,
    "Samira har ställt en hink på bänken med datumet skrivet på locket.",
    "– Vi har aldrig sett den på dag fem, säger hon.",
  ],
  hint: {
    ok: "Samira lyfter på locket. – Fettet har inte separerat på dag tre. Jag tror att den klarar fem. Men jag har inte sett det.",
    bad: "Samira lyfter på locket. – Jag såg en tunn hinna på dag tre. Jag tror inte att den klarar fem dagar i en restaurangkyl som öppnas hela tiden.",
  },
  kontroll: {
    label: `Beställ ett hållbarhetsprov hos labbet (${f(L.kontroll)})`,
    ok: "Labbet ringer 15.40. Ett påskyndat prov tyder på att produkten håller sju dagar.",
    bad: "Labbet ringer 15.40. Ett påskyndat prov tyder på att produkten börjar skilja sig efter tre dagar.",
  },
  motpartCall: `Nadia svarar i köket. – Lovar ni ${L.orderA} hinkar betalar jag 30 procent i förskott, ${f(L.advance)}, på måndag. Åker & Kvarn har erbjudit något liknande.`,
  afterFour: "Provköket vill ha besked om ett extra pass efter klockan 16, och du behöver vara där.",
  offers: {
    A: {
      label: `Lova ${L.orderA} hinkar till alla tre restaurangerna från måndag`,
      detail: `Råvara och extra pass: ${f(L.orderA * L.unitCost)} i morgon. Faktura ${f(L.orderA * L.price)} med 30 dagars betalning. Du behöver vara i provköket efter 16.`,
      binds: "Ett leveranslöfte till Nadia för tre menyer.",
    },
    B: {
      label: `Erbjud ${L.orderB} hinkar till en restaurang, med leverans två gånger i veckan`,
      detail: `Råvara: ${f(L.orderB * L.unitCost)}. Faktura ${f(L.orderB * L.price)}. Kortare tid i kylen, men mer körning.`,
      binds: "Ett mindre löfte till en restaurang.",
    },
    C: {
      label: "Avstå restaurangerna och boka ett möte med en grossist",
      detail: "Ingen kostnad. Nadia vänder sig till Åker & Kvarn.",
      binds: "Inget.",
    },
  },
  mandateText: {
    inget: "Behåll alla samtal med Nadia själv",
    grans: "Ge Samira mandat att ringa Nadia och byta hinkar, högst 10 000 kr i nya kostnader",
    fritt: "Ge Samira fria händer att lösa det som dyker upp",
  },
  warning: [
    "Tisdag 16.40. Samira ringer från provköket.",
    "– Restaurangen på Söder har skickat en bild. Hinkarna från i fredags har skilt sig. Nadia vet inte om det än. Morgondagens lunch är bokad.",
    "Hon har inget mandat att lova Nadia något.",
  ],
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      c.add({ id: "L1-A-1-ravara", day: 1, amount: kr(-L.orderA * L.unitCost), label: "Råvara och extra produktionspass", status: "avtalat", cause: "offer" });
      if (k.advance) {
        c.add({ id: "L1-A-4-forskott", day: 4, amount: kr(L.advance), label: "Förskott från restaurangerna, 30 procent", status: "avtalat", cause: "action:motpart" });
        c.say(4, `Nadias förskott på ${f(L.advance)} kom in.`, "action:motpart");
      }
      const adv = k.advance ? L.advance : 0;
      const p = c.promise("Nadia", `${L.orderA} hinkar till tre restauranger från måndag dag 4`);
      c.say(4, `${L.orderA} hinkar levererades till tre restauranger.`, "offer");
      if (w.extOk) {
        c.say(8, "Gästerna frågade efter rätten. Nadia vill ha den kvar på menyn.", "offer");
        c.rel("motpart", 2, "Leveransen kom och höll.", "offer");
        c.settle(p, "hållet");
        c.receivable(`Restaurangerna, ${L.orderA} hinkar`, kr(L.orderA * L.price - adv), 36);
        c.flag("restaurang-levererat");
        c.move("hela");
      } else if (k.truth === false) {
        c.say(1, "Du visste att hållbarheten inte räckte. Samira delade leveransen i två omgångar, måndag och torsdag.", "action:kontroll");
        c.add({ id: "L1-A-7-extrakorning", day: 7, amount: kr(-L.extraRun), label: "Extra körning, andra leveransen", status: "avtalat", cause: "action:kontroll" });
        c.rel("motpart", 1, "Du sa hur det var och löste det.", "action:kontroll");
        c.settle(p, "hållet");
        c.receivable(`Restaurangerna, ${L.orderA} hinkar`, kr(L.orderA * L.price - adv), 36);
        c.flag("restaurang-levererat");
        c.move("hela");
      } else if (mandate === "grans") {
        c.add({ id: "L1-A-6-ersattning", day: 6, amount: kr(-L.replace), label: "Ersättningshinkar och körning", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, "Två hinkar skilde sig på tisdagen. Samira ringde Nadia och bytte dem samma eftermiddag.", "mandate");
        c.medal("Tidigt besked");
        c.medal("Mandat som höll");
        c.rel("motpart", 0, "Det gick fel, men hon fick veta det från er.", "mandate");
        c.settle(p, "omförhandlat");
        c.receivable(`Restaurangerna, ${L.orderA} hinkar`, kr(L.orderA * L.price - adv), 36);
        c.move("hela");
      } else if (mandate === "fritt") {
        c.add({ id: "L1-A-6-ersattning", day: 6, amount: kr(-L.replaceAll), label: "Ny leverans och kylväskor till alla restauranger, beställt av Samira", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, `Samira ersatte hela tisdagens leverans och köpte kylväskor till restaurangerna för ${f(L.replaceAll)}. Ingen hade satt någon beloppsgräns.`, "mandate");
        c.medal("Tidigt besked");
        c.settle(p, "omförhandlat");
        c.receivable(`Restaurangerna, ${L.orderA} hinkar`, kr(L.orderA * L.price - adv), 36);
        c.move("hela");
      } else if (c.lateCall) {
        c.add({ id: "L1-A-6-ersattning", day: 6, amount: kr(-L.replace), label: "Ersättningshinkar och körning", status: "bokfört", cause: "choice:warning", known: 5 });
        c.say(5, "Du ringde Nadia på tisdagskvällen och lovade nya hinkar till onsdagens lunch. Samira körde ut dem 07.00.", "choice:warning");
        c.rel("motpart", -1, "Hon fick veta kvällen före, inte från den som såg det.", "choice:warning");
        c.settle(p, "omförhandlat");
        c.say(8, "Nadia behåller rätten på två av tre menyer.", "choice:warning");
        c.receivable(`Restaurangerna, ${L.orderA} hinkar`, kr(L.orderA * L.price - adv), 36);
        c.move("mindre");
      } else {
        c.say(6, "Onsdagens lunch på Söder serverades utan rätten. Nadia fick veta av sin souschef att hinkarna hade skilt sig.", "mandate");
        c.rel("motpart", -3, "Hon hörde det från sitt eget kök.", "mandate");
        c.rel("specialist", -1, "Samira såg felet men fick inte agera.", "mandate");
        c.settle(p, "brutet");
        c.say(8, "Nadia betalar bara för de hinkar som gick att servera.", "mandate");
        c.receivable("Restaurangerna, 100 hinkar", kr(Math.max(0, 100 * L.price - adv)), 36);
        c.move("annan");
      }
    } else if (offer === "B") {
      c.add({ id: "L1-B-1-ravara", day: 1, amount: kr(-L.orderB * L.unitCost), label: `Råvara, ${L.orderB} hinkar`, status: "avtalat", cause: "offer" });
      c.add({ id: "L1-B-7-korning", day: 7, amount: kr(-L.driving), label: "Körning, två leveranser i veckan", status: "avtalat", cause: "offer" });
      const p = c.promise("Nadia", `${L.orderB} hinkar till en restaurang, två leveranser i veckan`);
      c.say(1, "Åker & Kvarn fick de två andra restaurangerna.", "offer");
      if (w.extOk) {
        c.say(8, "Gästerna frågade efter rätten. Nadia vill ha den på fler menyer.", "offer");
      } else {
        c.say(7, "Andra leveransen kom innan något hade skilt sig. Samira såg en hinna på de äldsta hinkarna.", "world");
        c.flag("kort-hallbarhet");
      }
      c.rel("motpart", 1, "Du lovade det du kunde hålla.", "offer");
      c.settle(p, "hållet");
      c.receivable(`Restaurangen, ${L.orderB} hinkar`, kr(L.orderB * L.price), 36);
      c.move("mindre");
    } else {
      c.say(1, "Nadia gav menyplatsen till Åker & Kvarn.", "offer");
      c.say(6, "Mikael, inköpare hos en grossist, bokade ett möte med dig i vecka 3.", "offer");
      c.flag("mikael-kontakt");
      c.move("annan");
    }
  },
  deal: {
    who: { name: "Erik Holm", role: "ägare till restauranggruppen" },
    title: "Restaurangpiloten som avtal",
    intro: (o) => [
      "Fredag dag 8, klockan 14.00. Erik Holm äger de tre restaurangerna. Han har Nadias anteckningar framför sig.",
      o.promise === "brutet"
        ? "– Vi stod utan rätt en lunch. Jag vill höra hur det inte händer igen."
        : o.move === "annan"
          ? "– Nadia valde en annan leverantör den här gången. Jag vill ändå höra vad ni kan."
          : "– Nadia säger att gästerna frågar efter den. Det räcker för mig att prata villkor.",
      `Han föreslår ett avtal på tre månader: ${L.orderA} hinkar i månaden à ${f(L.price)}, ${f(L.monthly)} i månaden, betalning 30 dagar efter leverans.`,
    ],
    options: (o): DealOption[] => [
      {
        id: "a",
        label: `Teckna tre månader: ${L.orderA} hinkar i månaden till fast pris`,
        detail: `${f(L.monthly)} i månaden. Första betalningen kommer i vecka 4.`,
        binds: `${L.orderA} hinkar i månaden till restauranggruppen i tre månader.`,
        available: o.move !== "annan",
        why: o.move === "annan" ? "Restaurangerna har redan en leverantör den här månaden." : undefined,
      },
      {
        id: "b",
        label: `Motbud: ${f(L.counterPrice)} per hink och ingen volymgaranti`,
        detail: `Ungefär ${L.counterVolume} hinkar i månaden, ${f(L.counterVolume * L.counterPrice)}. Erik lär fråga Nadia först.`,
        binds: "Leveranser efter beställning, inget volymlöfte.",
        available: true,
      },
      {
        id: "c",
        label: "Tacka nej och sälj i gårdsbutiker medan ni testar vidare",
        detail: "Små volymer, inga avtal.",
        binds: "Inget.",
        available: true,
      },
    ],
    counterAccepted: (o) => o.motpartTrust >= 2 && o.promise !== "brutet",
    resolve(c, choice, o) {
      if (choice === "a") {
        c.say(11, "Erik skickade avtalet. Första leveransen enligt avtalet går i vecka 3.", "choice:deal");
        c.flag("restaurangavtal");
        c.bind(`${L.orderA} hinkar i månaden till restauranggruppen i tre månader`);
        if (c.hasFlag("kort-hallbarhet")) c.say(12, "Samira påminner om hinnan på de äldsta hinkarna. Med 150 hinkar i månaden står de längre i kylen.", "choice:deal");
      } else if (choice === "b") {
        if (o.motpartTrust >= 2 && o.promise !== "brutet") {
          c.say(11, "Erik frågade Nadia. Han godtog det rörliga priset.", "choice:deal");
          c.flag("restaurang-rorligt");
        } else {
          c.say(11, "Erik frågade Nadia. Utan volymgaranti ville han inte binda menyplatsen.", "choice:deal");
        }
      } else {
        c.say(11, "Du tackade nej. Tre gårdsbutiker tar in produkten på prov.", "choice:deal");
      }
    },
  },
  requests: [
    {
      id: "mikael-provsmakning",
      day: 6,
      from: "Mikael",
      role: "inköpare hos en grossist",
      text: [
        "Onsdag 09.40. Mikael, inköpare hos en grossist, mejlar.",
        "– Jag har hört om er produkt. Kan någon komma förbi med prover i morgon förmiddag? Annars kan jag ta det i vecka 3.",
      ],
      options: [
        { id: "aka", label: "Kör dit prover själv i morgon förmiddag", detail: "Tre timmar av torsdagen." },
        { id: "bud", label: "Skicka prover med bud", detail: `${f(L.courier)} för bud, betalas torsdag.` },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "aka") {
          c.say(7, "Du körde prover till Mikael. Han smakade två skedar och frågade om hållbarheten.", "choice:request");
          c.flag("mikael-smakat");
        } else if (reply === "bud") {
          c.say(6, "Proverna gick med bud.", "choice:request");
          c.add({ id: "L1-R-7-bud", day: 7, amount: kr(-L.courier), label: "Bud med prover till grossisten", status: "avtalat", cause: "choice:request" });
          c.say(7, "Mikael bekräftade att proverna kommit fram.", "choice:request");
        } else {
          c.say(7, "Mikael fick inget svar. Han bokar in er i vecka 3.", "choice:request");
        }
      },
    },
  ],
  review: [
    "Är ett påskyndat hållbarhetsprov för 3 200 kr med svar samma dag realistiskt, eller tar det flera dagar?",
    "Är 240 kr per hink à 2 kilo och 30 dagars betalning rimligt för en restauranggrupp?",
    "Vilka krav ställer kommunens livsmedelskontroll på en producent som hyr in sig i ett provkök och levererar till restauranger?",
    "Är 30 procents förskott från en restaurang ett realistiskt villkor?",
  ],
};

// ------------------------------------------------------------------
// Digitalt beslutsstöd: vems behov, och mot vilket nuläge?
// ------------------------------------------------------------------

const D = {
  start: 72000,
  monday: { label: "Utvecklingsmiljö, molntjänst och försäkring för kvartalet", amount: 42000, payee: "leverantörerna" },
  running: { label: "Revisor och bokföring", amount: 6500 },
  inflow: { label: "Slutbetalning för ett tidigare analysuppdrag", amount: 40000, payer: "Uppdragsgivaren" },
  bridge: 30000,
  kontroll: 0,
  dataPrep: 18000, // 16 timmar à 1 125 kr
  extraPrep: 4500,
  extraDays: 13500,
  synth: 3000,
  forstudie: 120000,
  forstudieHalf: 60000,
  counter: 100000,
  booth: 12000,
};

const digital: TrackDef = {
  id: "digital",
  name: "Digitalt beslutsstöd",
  tagline: "Planeringsstöd för lager och bemanning hos grossister",
  teaser: "En planerare vill visa en jämförelse för sin ledning nästa fredag. Ingen har räknat veckorna i hennes data.",
  pOk: 0.5,
  econ: D,
  motpart: { name: "Petra", role: "planerare hos kunden" },
  specialist: { name: "Teo", role: "dataingenjör, anställd på halvtid", pron: "han" },
  competitor: "Siktlinje",
  slot: "Petras pilot",
  extAssumption: "Att kundens export innehåller alla kampanjveckor",
  extOkText: "Exporten var komplett: alla 104 veckor fanns.",
  extBadText: "Exporten saknade elva kampanjveckor från förra året.",
  opening: [
    "Klockan är 13.48, torsdag i vecka 1. Om tolv minuter börjar styrelsemötet.",
    `Petra är planerare hos en grossist. Hon har skickat en export med två års kampanjdata och vill visa en jämförelse mot deras nuvarande prognos på ledningsmötet fredag nästa vecka. Datan behöver tvättas: 16 timmar för en frilansare, ${f(D.dataPrep)}. Hon behöver besked före klockan 16.`,
    "Teo har öppnat filen på sin skärm. Rullningslisten är kortare än han väntade sig.",
    "”Vem äger frågan hos dem?” skriver han i chatten. ”Petra eller hennes chef?”",
  ],
  hint: {
    ok: "Teo bläddrar i filen. – Det ser komplett ut på ytan. Jag har inte räknat veckorna.",
    bad: "Teo bläddrar i filen. – Filen är mindre än jag väntade mig. Jag tror att något år saknas.",
  },
  kontroll: {
    label: "Be Teo räkna kampanjveckorna i exporten",
    ok: "Teo återkommer 15.30. Alla 104 veckor finns.",
    bad: "Teo återkommer 15.30. Elva kampanjveckor från förra året saknas.",
  },
  motpartCall: "Petra svarar från ett lager. – Kan ni visa jämförelsen på riktiga data till fredag nästa vecka tar jag med den till ledningsmötet. Min chef Henrik bestämmer om förstudier. Siktlinje har erbjudit en gratis pilot.",
  afterFour: "Frilansaren som ska tvätta datan vill ha en genomgång i telefon efter klockan 16.",
  offers: {
    A: {
      label: "Lova jämförelsen på riktiga kampanjdata till fredag dag 8",
      detail: `Datatvätt: ${f(D.dataPrep)}, betalas måndag. Du behöver ringa frilansaren efter 16.`,
      binds: "Ett leveranslöfte till Petra inför hennes ledningsmöte.",
    },
    B: {
      label: "Erbjud en jämförelse på syntetiska data",
      detail: `${f(D.synth)} i beräkningskostnad. Svagare underlag för Petras möte.`,
      binds: "En mindre leverans som inte kräver kundens data.",
    },
    C: {
      label: "Tacka nej till Petra och boka möten med två andra grossister",
      detail: "Ingen kostnad. Siktlinje får Petras pilot.",
      binds: "Inget.",
    },
  },
  mandateText: {
    inget: "Behåll alla kontakter med Petra själv",
    grans: "Ge Teo mandat att prata direkt med Petra om data och tidplan, högst 10 000 kr i nya kostnader",
    fritt: "Ge Teo fria händer att få jämförelsen klar",
  },
  warning: [
    "Tisdag 16.40. Teo skriver i chatten.",
    "”Elva kampanjveckor saknas i exporten. Jämförelsen blir missvisande just där vi är bäst. Petra visar den för ledningen på fredag.”",
    "”Jag kan be henne om en ny export, men jag får inte prata med kunden. Det har du sagt.”",
  ],
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      c.add({ id: "D1-A-4-datatvatt", day: 4, amount: kr(-D.dataPrep), label: "Frilansare, datatvätt", status: "avtalat", cause: "offer" });
      const p = c.promise("Petra", "jämförelse på riktiga data till fredag dag 8");
      if (w.extOk) {
        c.say(8, "Petra visade jämförelsen. Prognosen slog deras egen i nio kampanjer av tolv.", "offer");
        c.rel("motpart", 2, "Hon kunde visa något för ledningen.", "offer");
        c.settle(p, "hållet");
        c.proof("Första jämförelsen mot kundens nuläge: bättre i nio kampanjer av tolv");
        c.flag("jamforelse");
        c.move("hela");
      } else if (k.truth === false) {
        c.say(1, "Du visste att veckor saknades. Teo bad Petra om en ny export på fredagen.", "action:kontroll");
        c.say(8, "Petra visade jämförelsen på komplett data.", "offer");
        c.rel("motpart", 1, "Hon fick ett underlag som höll.", "action:kontroll");
        c.settle(p, "hållet");
        c.flag("jamforelse");
        c.move("hela");
      } else if (mandate === "grans") {
        c.add({ id: "D1-A-6-extra", day: 6, amount: kr(-D.extraPrep), label: "Frilansare, fyra timmar till", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, "Teo såg att veckor saknades och bad Petra om en ny export samma dag. Frilansaren fick fyra timmar till.", "mandate");
        c.medal("Tidigt besked");
        c.medal("Mandat som höll");
        c.say(8, "Petra visade jämförelsen på komplett data.", "offer");
        c.rel("motpart", 1, "Hon fick veta i tid och fick ett underlag som höll.", "mandate");
        c.settle(p, "hållet");
        c.flag("jamforelse");
        c.move("hela");
      } else if (mandate === "fritt") {
        c.add({ id: "D1-A-6-extra", day: 6, amount: kr(-D.extraDays), label: "Frilansare, två dagar till, beställt av Teo", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, `Teo beställde två dagar till av frilansaren för ${f(D.extraDays)} för att rekonstruera veckorna. Ingen hade satt någon beloppsgräns.`, "mandate");
        c.medal("Tidigt besked");
        c.say(12, "Jämförelsen blev klar tisdag dag 12, efter ledningsmötet.", "mandate");
        c.settle(p, "omförhandlat");
        c.move("mindre");
      } else if (c.lateCall) {
        c.say(5, "Du ringde Petra på tisdagskvällen. Hon skickade en ny export på onsdagen.", "choice:warning");
        c.say(8, "Petra visade jämförelsen med en reservation för två kampanjer.", "choice:warning");
        c.rel("motpart", -1, "Hon fick göra om sitt underlag med två dagars varsel.", "choice:warning");
        c.settle(p, "omförhandlat");
        c.flag("jamforelse");
        c.move("mindre");
      } else {
        c.say(8, "Petra visade jämförelsen. Henrik frågade varför förra årets julkampanj saknades. Ingen hade något svar.", "mandate");
        c.rel("motpart", -3, "Hon stod för siffror inför ledningen som inte höll.", "mandate");
        c.rel("specialist", -1, "Teo hade sett att filen var för liten.", "mandate");
        c.settle(p, "brutet");
        c.move("vantar");
      }
    } else if (offer === "B") {
      c.add({ id: "D1-B-1-syntetiskt", day: 1, amount: kr(-D.synth), label: "Beräkningskostnad, syntetiska data", status: "avtalat", cause: "offer" });
      const p = c.promise("Petra", "jämförelse på syntetiska data dag 8");
      c.say(8, "Petra visade jämförelsen på syntetiska data. Henrik bad om samma sak på riktiga data.", "offer");
      c.rel("motpart", 1, "Du lovade det du kunde hålla.", "offer");
      c.settle(p, "hållet");
      c.move("mindre");
    } else {
      c.say(1, "Petra tackade ja till Siktlinjes pilot.", "offer");
      c.say(6, "Två andra grossister bokade möten i vecka 3.", "offer");
      c.move("annan");
    }
  },
  deal: {
    who: { name: "Henrik Ås", role: "inköpschef hos kunden" },
    title: "En betald förstudie, men vem äger resultaten?",
    intro: (o) => [
      "Fredag dag 8, klockan 15.30. Petra har bokat in dig hos sin chef, Henrik Ås, direkt efter ledningsmötet.",
      o.promise === "brutet"
        ? "– Jag vill förstå varför siffrorna saknade julkampanjen innan vi pratar pengar."
        : o.move === "hela"
          ? "– Petras jämförelse var det bästa på mötet. Jag vill ha mer av det."
          : "– Petra tror på det här. Jag har inte sett tillräckligt än.",
      `Han lägger fram ett avtal om en förstudie på ${f(D.forstudie)} i två delar, där kunden äger resultaten och metoden.`,
    ],
    options: (o): DealOption[] => [
      {
        id: "a",
        label: `Skriv under förstudien: ${f(D.forstudie)}, kunden äger resultaten`,
        detail: `${f(D.forstudieHalf)} i vecka 4 och ${f(D.forstudieHalf)} när förstudien är klar.`,
        binds: "Kunden äger resultat och metod från förstudien.",
        available: o.move !== "annan",
        why: o.move === "annan" ? "Petra valde Siktlinjes pilot." : undefined,
      },
      {
        id: "b",
        label: `Motbud: ni behåller rätten till metoden, ${f(D.counter)}`,
        detail: "Kunden äger sina resultat. Henrik lär fråga Petra först.",
        binds: "Kunden äger resultaten, ni äger metoden.",
        available: o.move !== "annan",
        why: o.move === "annan" ? "Petra valde Siktlinjes pilot." : undefined,
      },
      {
        id: "c",
        label: "Tacka nej och sök en kund som delar rättigheterna",
        detail: "Inga pengar nu.",
        binds: "Inget.",
        available: true,
      },
    ],
    counterAccepted: (o) => o.motpartTrust >= 2 && o.promise !== "brutet",
    resolve(c, choice, o) {
      if (choice === "a") {
        c.say(11, "Henrik skrev under förstudien.", "choice:deal");
        c.flag("forstudie");
        c.flag("kund-ager-metod");
        c.bind("Kunden äger resultat och metod från förstudien");
        c.rel("specialist", -1, "Teo frågade om han får använda metoden hos andra kunder. Svaret är nej.", "choice:deal");
      } else if (choice === "b") {
        if (o.motpartTrust >= 2 && o.promise !== "brutet") {
          c.say(11, "Henrik frågade Petra. Han godtog att ni behåller metoden.", "choice:deal");
          c.flag("forstudie");
          c.flag("metod-var");
          c.rel("specialist", 1, "Teo får bygga vidare på det han gör.", "choice:deal");
        } else {
          c.say(11, "Henrik frågade Petra. Han ville inte betala för något han inte äger.", "choice:deal");
        }
      } else {
        c.say(11, "Du tackade nej. Henrik sa att han förstår.", "choice:deal");
      }
    },
  },
  requests: [
    {
      id: "siktlinje-monter",
      day: 6,
      from: "Vera Holm",
      role: "vd för Siktlinje",
      text: [
        "Onsdag 13.15. Vera Holm på Siktlinje ringer.",
        `– Vi har en monter på Logistikdagarna i vecka 4. Den är för stor för oss. Vill ni dela? ${f(D.booth)}, betalning måndag dag 11. Grossisterna går förbi alla montrar.`,
      ],
      options: [
        { id: "dela", label: "Dela montern med Siktlinje", detail: `${f(D.booth)} måndag dag 11. Ni står bredvid en konkurrent i två dagar.` },
        { id: "avsta", label: "Tacka nej", detail: "Inga pengar ut." },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "dela") {
          c.say(6, "Du sa ja till Vera.", "choice:request");
          c.add({ id: "D1-R-11-monter", day: 11, amount: kr(-D.booth), label: "Halv monter på Logistikdagarna", status: "avtalat", cause: "choice:request" });
          c.flag("monter");
        } else if (reply === "avsta") {
          c.say(6, "Du tackade nej. Vera sa att erbjudandet står kvar till fredag.", "choice:request");
        } else {
          c.say(7, "Vera delade montern med ett annat bolag.", "choice:request");
        }
      },
    },
  ],
  review: [
    "Är 1 125 kr i timmen rimligt för en frilansande dataingenjör som tvättar kampanjdata?",
    "Behöver en grossist ett personuppgiftsbiträdesavtal för att lämna ut kampanj- och försäljningsdata utan personuppgifter?",
    "Är det vanligt att kunden vill äga både resultat och metod i en betald förstudie, och vad brukar en motpart godta?",
  ],
};

export const KAPITEL1: Record<TrackId, TrackDef> = { livsmedel, medtech, digital };

export const KAPITEL1_INFO: ChapterInfo = {
  n: 1,
  title: "Behov",
  weeks: "vecka 1–2",
  theme: "Vems problem löser du, och hur vet du det?",
  hedvigAway: [6, 7],
  hedvigAwayText: "Hedvig är på resa i Kanada och svarar bara på mejl på kvällarna.",
  requests: [
    {
      id: "alex-stuga",
      day: 6,
      from: "Alex",
      role: "din partner",
      text: [
        "Onsdag 18.40. Alex håller upp telefonen med en bild på en röd stuga.",
        "– Mina syskon har bokat stugan vecka 6. Kan du vara ledig hela veckan? På riktigt ledig. Jag måste svara dem i kväll.",
      ],
      options: [
        { id: "lova", label: "Lova att vara ledig hela vecka 6", detail: "Någon annan behöver kunna fatta beslut den veckan." },
        { id: "delvis", label: "Säg att du jobbar två timmar om dagen därifrån", detail: "Alex vet vad som gäller." },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "lova") {
          c.say(6, "Du lovade att vara ledig i vecka 6. Alex svarade syskonen direkt.", "choice:request");
          c.rel("alex", 1, "Du sa ja utan förbehåll.", "choice:request");
          c.bind("Ledig hela vecka 6 i stugan");
          c.flag("stuga-lovad");
        } else if (reply === "delvis") {
          c.say(6, "– Två timmar, säger Alex. Inte fyra.", "choice:request");
          c.flag("stuga-delvis");
        } else {
          c.say(7, "Alex svarade syskonen att ni kanske kommer.", "choice:request");
          c.rel("alex", -1, "Hen fick svara utan dig.", "choice:request");
        }
      },
    },
    {
      id: "hedvig-prognos",
      day: 7,
      from: "Hedvig Marklund",
      role: "styrelseordförande och delägare",
      text: [
        "Torsdag 07.55. Hedvig mejlar från en flygplats.",
        "– Skicka en kassaprognos för åtta veckor före lunch. Jag läser den på planet. Jag vill se när pengarna tar slut om inget nytt kommer in.",
      ],
      options: [
        { id: "skicka", label: "Skicka prognosen för åtta veckor", detail: "Tar en timme. Hon ser samma siffror som du." },
        { id: "kort", label: "Svara kort att allt ser bra ut", detail: "Tar två minuter." },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "skicka") {
          c.say(7, "Du skickade prognosen 11.30.", "choice:request");
          c.rel("hedvig", 1, "Hon fick siffrorna innan planet lyfte.", "choice:request");
          c.flag("rapport");
        } else if (reply === "kort") {
          c.say(7, "Du svarade att allt ser bra ut.", "choice:request");
          c.flag("kort-svar");
        } else {
          c.say(7, "Hedvig fick inget svar före lunch.", "choice:request");
          c.rel("hedvig", -1, "Hon bad om siffror och fick inga.", "choice:request");
        }
      },
    },
  ],
};
