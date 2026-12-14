// Kapitel 4: nästa finansiering, vecka 7–8. Dag 0 är torsdag i vecka 7. Dag 14 är torsdag i vecka 9.
// Utvecklingsdokumentet: sök verifieringsstöd eller utvecklingspartner med etappvillkor, pilotförskott,
// kredit eller ett nytt leveransupplägg, betald förstudie eller konkret införandebeslut.
// Kaplan och Strömberg (2003): pengar, röster och beslutsrätt kan fördelas var för sig.

import { formatKr, kr } from "./core";
import type { ChapterInfo, Ctx, DealOption, TrackDef } from "./track";
import type { TrackId, WeekSummary } from "./types";

const f = (n: number) => formatKr(kr(n));
const fo = (ore: number) => formatKr(ore);

// ------------------------------------------------------------------
// Medicinteknik: en partner med etappvillkor, eller ett lån
// ------------------------------------------------------------------

const M = {
  start: 200000,
  monday: { label: "Labbplats och kvalitetssystem, kvartal", amount: 45000, payee: "hyresvärden" },
  running: { label: "Försäkring, kvalitetssystem och frakt", amount: 7000 },
  inflow: { label: "Konsultuppdrag åt institutionen", amount: 30000, payer: "Institutionen" },
  bridge: 30000,
  kontroll: 0,
  writer: 20000,
  express: 30000,
  etapp: 200000,
  etappTotal: 600000,
  almi: 200000,
  guarantee: 100000,
};

function etappvillkor(c: Ctx): void {
  c.bind(`Etappavtal med Nordrehab: tre etapper à ${f(M.etapp)}, var och en mot ett godkänt villkor`);
  c.flag("etappavtal");
}

const medtech: TrackDef = {
  id: "medtech",
  name: "Medicinteknik",
  tagline: "Ett återanvändbart hjälpmedel för rehabövningar",
  teaser: "Nordrehab erbjuder ett etappavtal. Första etappen betalas när den tekniska dokumentationen är komplett.",
  pOk: 0.5,
  econ: M,
  baseFor: (flags) => (flags.includes("nordrehab") ? { inflow: { label: "Nordrehab, ersättning för testserien", amount: 50000, payer: "Nordrehab" } } : {}),
  onStart: (c) => {
    if (c.hasFlag("klass-2a")) c.say(1, "Sofias etapp 1 gäller den tekniska dokumentationen. Den kliniska utvärderingen för klass IIa ligger i etapp 3.", "carry");
    if (c.hasFlag("veto")) c.say(1, "Enligt syndikatsavtalet ska Liv godkänna nya avtal över 100 000 kr. Hon svarar inom en dag.", "carry");
  },
  motpart: { name: "Sofia", role: "affärsområdeschef på Nordrehab" },
  specialist: { name: "Amal", role: "ansvarig för kvalitet och regulatoriska frågor", pron: "hon" },
  competitor: "Rörelsepunkt",
  slot: "Nordrehabs budget för året",
  extAssumption: "Att konstruktionsbyrån kan leverera materialdata till den tekniska dokumentationen inom en vecka",
  extOkText: "Konstruktionsbyrån levererade materialdatan på tisdagen.",
  extBadText: "Plasten var inte testad för hudkontakt. Ett test tar tre veckor.",
  opening: [
    "Klockan är 13.48, torsdag i vecka 7. Om tolv minuter börjar styrelsemötet.",
    `Sofia på Nordrehab erbjuder ett etappavtal: ${f(M.etappTotal)} i tre etapper à ${f(M.etapp)}. Etapp 1 betalas när den tekniska dokumentationen för klass I är komplett. Nordrehabs budgetår slutar nästa vecka. Hon behöver en underskrift före klockan 16 och dokumentationen till fredag dag 8.`,
    "Amal har lagt en pärm på bordet. Fliken ”Material och biokompatibilitet” är tom.",
    "– Allt annat finns, säger hon. Det här beror på konstruktionsbyrån.",
  ],
  hint: {
    ok: "Amal: – Byrån har levererat materialdata förut. Jag tror att det går. Men vi har aldrig frågat om just den här plasten.",
    bad: "Amal: – Vi har bytt plast sedan prototyp två. Jag tror inte att den är testad för hudkontakt.",
  },
  kontroll: {
    label: "Ring konstruktionsbyrån om materialdatan",
    ok: "Byrån svarar 15.30. Datan finns. De skickar den på tisdag.",
    bad: "Byrån svarar 15.30. Plasten är inte testad för hudkontakt. Ett test tar tre veckor.",
  },
  motpartCall: "Sofia svarar på första signalen. – Kommer dokumentationen på fredag betalar vi etapp 1 i år. Annars hamnar den i nästa budget, i bästa fall i vecka 10.",
  afterFour: "Sofia vill att du skriver under med e-legitimation efter klockan 16, och gå igenom villkoren samtidigt.",
  offers: {
    A: {
      label: "Skriv under etappavtalet och lova dokumentationen till fredag dag 8",
      detail: `Teknisk skribent i fem dagar: ${f(M.writer)}, betalas måndag. Etapp 1, ${f(M.etapp)}, när dokumentationen är godkänd.`,
      binds: "Tre etapper med villkor och ett leveranslöfte till Sofia.",
    },
    B: {
      label: "Skriv under men lova dokumentationen till tisdag dag 12",
      detail: "Ingen extra kostnad. Etapp 1 hamnar i Nordrehabs nästa budgetår.",
      binds: "Tre etapper med villkor.",
    },
    C: {
      label: "Tacka nej och sök Vinnovas stöd till innovativa startups",
      detail: "Ansökan tar två dagar. Beslut om tre månader.",
      binds: "Inget gentemot Nordrehab.",
    },
  },
  mandateText: {
    inget: "Behåll alla kontakter med Sofia själv",
    grans: "Ge Amal mandat att ändra leveransplanen med Sofia, högst 10 000 kr i nya kostnader",
    fritt: "Ge Amal fria händer att få dokumentationen klar",
  },
  warning: [
    "Tisdag 16.40. Amal ringer.",
    "– Byrån har inte testat plasten för hudkontakt. Det tar tre veckor. Dokumentationen blir inte komplett till fredag.",
    "– Sofia vet inte. Jag får inte ringa henne.",
  ],
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      c.add({ id: "M4-A-4-skribent", day: 4, amount: kr(-M.writer), label: "Teknisk skribent, fem dagar", status: "avtalat", cause: "offer" });
      const p = c.promise("Sofia", "teknisk dokumentation för klass I till fredag dag 8");
      etappvillkor(c);
      if (w.extOk) {
        c.say(8, "Den tekniska dokumentationen var komplett. Sofia godkände etapp 1.", "offer");
        c.add({ id: "M4-A-13-etapp1", day: 13, amount: kr(M.etapp), label: "Nordrehab, etapp 1", status: "avtalat", cause: "offer", known: 8 });
        c.rel("motpart", 2, "Hon fick etapp 1 inom sitt budgetår.", "offer");
        c.settle(p, "hållet");
        c.proof("Teknisk dokumentation komplett för klass I");
        c.move("hela");
      } else if (k.truth === false) {
        c.say(1, "Du visste att materialdatan saknades. Du sa det till Sofia innan du skrev under. Hon delade etapp 1 i två delar.", "action:kontroll");
        c.add({ id: "M4-A-13-etapp1", day: 13, amount: kr(M.etapp / 2), label: "Nordrehab, etapp 1 första halvan", status: "avtalat", cause: "action:kontroll" });
        c.rel("motpart", 1, "Hon fick veta innan hon skrev under.", "action:kontroll");
        c.settle(p, "omförhandlat");
        c.move("mindre");
      } else if (mandate === "grans") {
        c.say(5, "Amal fick veta om plasten och ringde Sofia samma kväll. De delade etapp 1: dokumentationen nu, materialdatan om tre veckor.", "mandate");
        c.add({ id: "M4-A-13-etapp1", day: 13, amount: kr(M.etapp / 2), label: "Nordrehab, etapp 1 första halvan", status: "avtalat", cause: "mandate", known: 5 });
        c.medal("Tidigt besked");
        c.medal("Mandat som höll");
        c.settle(p, "omförhandlat");
        c.move("mindre");
      } else if (mandate === "fritt") {
        c.add({ id: "M4-A-6-expresstest", day: 6, amount: kr(-M.express), label: "Expresstest av material, beställt av Amal", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, `Amal beställde ett expresstest av plasten för ${f(M.express)}. Ingen hade satt någon beloppsgräns.`, "mandate");
        c.medal("Tidigt besked");
        c.say(12, "Dokumentationen blev komplett tisdag dag 12. Etapp 1 hamnar i Nordrehabs nästa budgetår.", "mandate");
        c.receivable("Nordrehab, etapp 1", kr(M.etapp), 25);
        c.settle(p, "omförhandlat");
        c.move("mindre");
      } else if (c.lateCall) {
        c.say(5, "Du ringde Sofia på tisdagskvällen. Hon kunde inte flytta budgeten. Etapp 1 skjuts till nästa budgetår.", "choice:warning");
        c.rel("motpart", -1, "Hon fick veta tre dagar innan budgetåret tog slut.", "choice:warning");
        c.settle(p, "omförhandlat");
        c.move("mindre");
      } else {
        c.say(8, "Sofia fick en ofullständig teknisk dokumentation. Nordrehabs kvalitetschef underkände den. Etapp 1 betalas inte i år.", "mandate");
        c.rel("motpart", -3, "Hon fick höra om bristen från sin egen kvalitetschef.", "mandate");
        c.rel("specialist", -1, "Amal visste att fliken var tom.", "mandate");
        c.settle(p, "brutet");
        c.move("vantar");
      }
    } else if (offer === "B") {
      const p = c.promise("Sofia", "teknisk dokumentation för klass I till tisdag dag 12");
      etappvillkor(c);
      if (w.extOk) {
        c.say(12, "Dokumentationen var komplett. Sofia godkände etapp 1 för betalning i nästa budgetår.", "offer");
        c.receivable("Nordrehab, etapp 1", kr(M.etapp), 25);
      } else {
        c.say(12, "Materialdatan saknades. Sofia väntar med etapp 1 tills den finns.", "world");
      }
      c.rel("motpart", 1, "Du lovade det du kunde hålla.", "offer");
      c.settle(p, "hållet");
      c.move("mindre");
    } else {
      c.say(1, "Du tackade nej till Sofia. Hon sa att Nordrehab kommer tillbaka när produkten är CE-märkt.", "offer");
      c.say(6, "Ansökan till Vinnova skickades. Beslut väntas om tre månader.", "offer");
      c.flag("vinnova-sokt");
      c.move("annan");
    }
  },
  deal: {
    who: { name: "Jenny Åberg", role: "finansieringsrådgivare på Almi" },
    title: "Ett lån som någon måste stå för",
    intro: (o) => [
      "Fredag dag 8, klockan 10.00. Jenny Åberg har läst er budget.",
      o.flags.includes("syndikat")
        ? "– Med syndikatet bakom er behöver ni kanske inte lånet. Men det ger er tid utan att någon får fler röster."
        : "– Ni har ett test och en partner. Det räcker för att vi ska kunna låna ut.",
      `Hon erbjuder ett lån på ${f(M.almi)}: åtta procents ränta, ingen amortering de första sex månaderna, och personlig borgen på ${f(M.guarantee)}.`,
      "Ett lån tar inga ägarandelar. Borgen gäller ditt hushåll.",
    ],
    options: (o): DealOption[] => [
      {
        id: "a",
        label: `Ta lånet med personlig borgen på ${f(M.guarantee)}`,
        detail: `${f(M.almi)} onsdag dag 13. Ränta från första dagen.`,
        binds: `Personlig borgen på ${f(M.guarantee)}.`,
        control: "Almi tar inga röster. Om bolaget inte kan betala kan Almi kräva ditt hushåll på upp till borgensbeloppet.",
        available: o.promise !== "brutet" || o.flags.includes("syndikat"),
        why: o.promise !== "brutet" || o.flags.includes("syndikat") ? undefined : "Jenny vill se etappavtalet fungera först.",
      },
      {
        id: "b",
        label: "Motbud: samma lån utan personlig borgen, med pant i bolagets avtal",
        detail: "Jenny lär fråga Sofia om etappavtalet.",
        binds: "Bolagets avtal och fordringar som säkerhet.",
        control: "Almi tar inga röster. Bolagets fordringar är pantsatta och kan inte säljas utan Almis medgivande.",
        available: true,
      },
      {
        id: "c",
        label: "Tacka nej",
        detail: "Ingen ny skuld.",
        binds: "Inget.",
        available: true,
      },
    ],
    counterAccepted: (o) => o.promise !== "brutet" && (o.flags.includes("etappavtal") || o.flags.includes("syndikat") || o.flags.includes("verifierad")),
    resolve(c, choice, o) {
      if (choice === "a") {
        c.add({ id: "M4-D-13-almi", day: 13, amount: kr(M.almi), label: "Lån från Almi", status: "avtalat", cause: "choice:deal" });
        c.debt("Lån från Almi, amorteringsfritt sex månader", kr(M.almi), 186);
        c.bind(`Personlig borgen på ${f(M.guarantee)} för Almis lån`);
        c.flag("borgen");
        c.say(11, "Alex läser borgensförbindelsen vid köksbordet. Hen skriver under som make till borgensmannen.", "choice:deal");
        c.rel("alex", -1, "Borgen gäller hushållet också.", "choice:deal");
      } else if (choice === "b") {
        if (o.promise !== "brutet" && (o.flags.includes("etappavtal") || o.flags.includes("syndikat") || o.flags.includes("verifierad"))) {
          c.say(11, "Jenny ringde Sofia. Almi godtog pant i bolagets avtal i stället för borgen.", "choice:deal");
          c.add({ id: "M4-D-13-almi", day: 13, amount: kr(M.almi), label: "Lån från Almi", status: "avtalat", cause: "choice:deal" });
          c.debt("Lån från Almi, amorteringsfritt sex månader", kr(M.almi), 186);
          c.bind("Bolagets avtal är pantsatta för Almis lån");
        } else {
          c.say(11, "Jenny ringde Sofia. Utan borgen ville Almi inte låna ut nu.", "choice:deal");
        }
      } else {
        c.say(11, "Du tackade nej. Jenny sa att erbjudandet gäller till vecka 12.", "choice:deal");
      }
    },
  },
  requests: [
    {
      id: "lakemedelsverket",
      day: 6,
      from: "Läkemedelsverket",
      role: "tillsynsmyndighet för medicintekniska produkter",
      text: [
        "Onsdag 09.15. Ett brev från Läkemedelsverket.",
        "– Vi har fått uppgifter om att ett hjälpmedel för rehabilitering har sålts till en vårdgivare utan CE-märkning. Redogör för produktens avsedda ändamål och klassning inom två veckor.",
      ],
      options: [
        { id: "aterkalla", label: "Återkalla exemplaren, kreditera fakturan och svara öppet", detail: "Fakturan till rehabmottagningen krediteras." },
        { id: "forklara", label: "Svara att exemplaren är träningsredskap utan medicinskt syfte", detail: "Ingen kostnad nu." },
      ],
      when: (c) => c.hasFlag("salt-utan-ce"),
      resolve(c, reply) {
        if (reply === "aterkalla") {
          c.say(6, "Amal skrev svaret. Karin fick tillbaka pengarna och lämnade tillbaka exemplaren.", "choice:request");
          c.dropReceivable("Rehabmottagningen, tio exemplar");
          c.rel("specialist", 1, "Du gjorde det hon hade sagt från början.", "choice:request");
          c.bind("Ärende hos Läkemedelsverket, besvarat och avslutat");
        } else if (reply === "forklara") {
          c.say(6, "Du skrev svaret själv. Amal läste det och sa ingenting.", "choice:request");
          c.rel("specialist", -1, "Svaret stämmer inte med det hon skrivit i dokumentationen.", "choice:request");
          c.bind("Ärende hos Läkemedelsverket om produktens klassning");
        } else {
          c.say(7, "Brevet ligger obesvarat. Hedvig frågar vad det gäller.", "choice:request");
          c.rel("hedvig", -1, "Hon fick höra om ett myndighetsärende i förbigående.", "choice:request");
          c.bind("Obesvarat ärende hos Läkemedelsverket");
        }
      },
    },
    {
      id: "rorelsepunkt-danmark",
      day: 6,
      from: "Daniel Berg",
      role: "grundare av Rörelsepunkt",
      text: [
        "Onsdag 11.40. Daniel Berg på Rörelsepunkt ringer.",
        "– Vi har en distributör i Danmark som vill ha ett hjälpmedel för hemträning. Vårt passar inte. Ert gör det. Vill ni göra det tillsammans?",
      ],
      options: [
        { id: "ja", label: "Säg ja till ett samarbete i Danmark", detail: "Ett nytt land, en partner som också är konkurrent." },
        { id: "nej", label: "Tacka nej", detail: "Ni behåller fokus på Sverige." },
      ],
      when: (c) => !c.hasFlag("salt-utan-ce"),
      resolve(c, reply) {
        if (reply === "ja") {
          if (c.hasFlag("adrian-exklusiv") || c.hasFlag("nordrehab-fortur")) {
            c.say(6, "Du sa ja till Daniel. Samma eftermiddag påminner en avtalspart om sin ensamrätt i Norden.", "choice:request");
            c.bind("Ett samarbete i Danmark som krockar med en tidigare ensamrätt");
            c.rel("motpart", -1, "Ensamrätten gällde hela Norden.", "choice:request");
          } else {
            c.say(6, "Du sa ja till Daniel. Ni skriver en avsiktsförklaring.", "choice:request");
            c.proof("Avsiktsförklaring om distribution i Danmark");
          }
        } else if (reply === "nej") {
          c.say(6, "Du tackade nej. Daniel sa att han frågar igen till hösten.", "choice:request");
        } else {
          c.say(7, "Daniel hittade en annan partner i Danmark.", "choice:request");
        }
      },
    },
  ],
  review: [
    "Är ett etappavtal på 600 000 kr i tre etapper med godkännande av teknisk dokumentation ett realistiskt upplägg mellan ett startbolag och en tillverkare?",
    "Är biokompatibilitet för material i hudkontakt rätt exempel på något som kan saknas i den tekniska dokumentationen för klass I?",
    "Stämmer bilden av Almis lån: ränta, amorteringsfrihet och krav på personlig borgen?",
    "Hur hanterar Läkemedelsverket en uppgift om försäljning utan CE-märkning, och vad är ett rimligt svar från bolaget?",
  ],
};

// ------------------------------------------------------------------
// Livsmedel: konsumentförpackning, pilotförskott och kredit
// ------------------------------------------------------------------

const L = {
  start: 60000,
  monday: { label: "Råvara och emballage för nästa period", amount: 40000, payee: "leverantörerna" },
  running: { label: "Försäkring, frakt och löpande kostnader", amount: 6500 },
  inflow: { label: "Försäljning i gårdsbutiker", amount: 9000, payer: "Gårdsbutikerna" },
  bridge: 30000,
  kontroll: 2500,
  jarPrice: 32,
  jarCost: 11,
  jarsA: 4000,
  jarsB: 1000,
  setupA: 35000,
  setupB: 12000,
  advance: 38400,
  spareLids: 4000,
  newSeal: 15000,
  creditShare: 0.8,
  creditShareCounter: 0.7,
  creditFee: 0.02,
};

const livsmedel: TrackDef = {
  id: "livsmedel",
  name: "Livsmedel",
  tagline: "En restaurangprodukt av varierande råvara",
  teaser: "Grossisten vill ha en konsumentförpackning i 40 butiker. Förpackaren har aldrig fyllt er produkt.",
  pOk: 0.5,
  econ: L,
  baseFor: (flags) => {
    if (flags.includes("restaurang-rorligt")) return { inflow: { label: "Restaurangerna, tredje månaden", amount: 26000, payer: "Restaurangerna" } };
    if (flags.includes("restaurangavtal")) return { inflow: { label: "Restaurangerna, tredje månaden", amount: 36000, payer: "Restaurangerna" } };
    return {};
  },
  onStart: (c) => {
    if (c.hasFlag("ur-sortiment")) c.say(1, "Mikael har bett om ett nytt möte trots allt. Hans butiker efterfrågar en konsumentförpackning, och Åker & Kvarn har ingen.", "carry");
  },
  motpart: { name: "Mikael", role: "inköpare hos grossisten" },
  specialist: { name: "Samira", role: "produktutvecklare", pron: "hon" },
  competitor: "Åker & Kvarn",
  slot: "lanseringen i butik",
  extAssumption: "Att förpackaren kan fylla 500-gramsburkar som håller tätt på en vecka",
  extOkText: "Förpackaren fyllde burkarna utan läckage.",
  extBadText: "Burkarna läckte vid locket. Förpackaren behövde en annan tätning, och den tar två veckor.",
  opening: [
    "Klockan är 13.48, torsdag i vecka 7. Om tolv minuter börjar styrelsemötet.",
    `Mikael vill ta in en konsumentförpackning i 40 butiker: 500-gramsburkar à ${f(L.jarPrice)}. Lovar ni ${L.jarsA} burkar till fredag dag 8 betalar grossisten 30 procent i förskott, ${f(L.advance)}, på måndag. Förpackaren har en lucka nästa vecka. Den har aldrig fyllt er produkt.`,
    "Samira håller upp en tom glasburk mot fönstret och vrider på locket.",
    "– Det här locket är gjort för sylt, säger hon. Vår produkt har mer fett.",
  ],
  hint: {
    ok: "Samira: – Förpackaren fyller pesto i samma burk. Jag tror att det håller. Men jag har inte sett det med vår produkt.",
    bad: "Samira: – Fettet kryper upp i gängorna. Jag tror att locket släpper efter några dagar.",
  },
  kontroll: {
    label: `Beställ en testfyllning hos förpackaren (${f(L.kontroll)})`,
    ok: "Förpackaren ringer 15.45. Testburkarna har stått upp och ned i fyra timmar utan läckage.",
    bad: "Förpackaren ringer 15.45. Två av tio testburkar läckte vid locket. De behöver en annan tätning.",
  },
  motpartCall: "Mikael svarar direkt. – Förskottet står. Lovar du dessutom leveransen på fredag kan jag korta betalningen för resten från 60 till 30 dagar.",
  afterFour: "Förpackaren vill ha ordern bekräftad på plats efter klockan 16.",
  offers: {
    A: {
      label: `Lova ${L.jarsA} burkar till 40 butiker till fredag dag 8`,
      detail: `Förpackningsuppställning och streckkoder: ${f(L.setupA)} i morgon. Råvara och burkar: ${f(L.jarsA * L.jarCost)} måndag. Förskott ${f(L.advance)} måndag. Du behöver vara hos förpackaren efter 16.`,
      binds: "Ett leveranslöfte till Mikael för en butikslansering.",
    },
    B: {
      label: `Erbjud ${L.jarsB} burkar till tio butiker tisdag dag 12`,
      detail: `Uppställning ${f(L.setupB)}, råvara och burkar ${f(L.jarsB * L.jarCost)}. Inget förskott.`,
      binds: "Ett mindre löfte och en senare leverans.",
    },
    C: {
      label: "Stanna i storkök och restauranger",
      detail: "Ingen kostnad. Mikael tar in Åker & Kvarn i butikerna.",
      binds: "Inget.",
    },
  },
  mandateText: {
    inget: "Behåll alla samtal med Mikael själv",
    grans: "Ge Samira mandat att ändra leveransen med Mikael, högst 10 000 kr i nya kostnader",
    fritt: "Ge Samira fria händer att få burkarna klara",
  },
  warning: [
    "Tisdag 16.40. Förpackaren ringer, Samira står bredvid.",
    "– Burkarna läcker vid locket. Vi behöver en annan tätning. Den tar två veckor att få hem.",
    "Mikael har bokat transport till centrallagret på fredag. Samira har inget mandat att ringa honom.",
  ],
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      c.add({ id: "L4-A-1-uppstallning", day: 1, amount: kr(-L.setupA), label: "Förpackningsuppställning och streckkoder", status: "avtalat", cause: "offer" });
      c.add({ id: "L4-A-4-burkar", day: 4, amount: kr(-L.jarsA * L.jarCost), label: `Råvara och burkar, ${L.jarsA} st`, status: "avtalat", cause: "offer" });
      c.add({ id: "L4-A-4-forskott", day: 4, amount: kr(L.advance), label: "Förskott från grossisten, 30 procent", status: "avtalat", cause: "offer" });
      const rest = L.jarsA * L.jarPrice - L.advance;
      const due = k.advance ? 39 : 67;
      const p = c.promise("Mikael", `${L.jarsA} burkar till 40 butiker fredag dag 8`);
      if (w.extOk) {
        c.say(8, `${L.jarsA} burkar levererades till Mikaels centrallager.`, "offer");
        c.receivable(`Grossisten, ${L.jarsA} burkar`, kr(rest), due);
        c.rel("motpart", 2, "Lanseringen kunde gå enligt plan.", "offer");
        c.settle(p, "hållet");
        c.proof("Första konsumentförpackningen i butik");
        c.flag("butik");
        c.move("hela");
      } else if (k.truth === false) {
        c.say(1, "Du visste att tätningen inte höll. Mikael gick med på 2 000 burkar med reservlock nu och resten om två veckor.", "action:kontroll");
        c.add({ id: "L4-A-4-reservlock", day: 4, amount: kr(-L.spareLids), label: "Reservlock", status: "avtalat", cause: "action:kontroll" });
        c.say(8, "2 000 burkar levererades.", "offer");
        c.receivable("Grossisten, 2 000 burkar", kr(Math.max(0, 2000 * L.jarPrice - L.advance)), due);
        c.rel("motpart", 1, "Han fick veta innan han bokade transport.", "action:kontroll");
        c.settle(p, "omförhandlat");
        c.flag("butik");
        c.move("mindre");
      } else if (mandate === "grans") {
        c.add({ id: "L4-A-6-reservlock", day: 6, amount: kr(-L.spareLids), label: "Reservlock", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, "Samira hörde om tätningen och ringde Mikael. De delade leveransen: 2 000 burkar med reservlock nu, resten om två veckor.", "mandate");
        c.medal("Tidigt besked");
        c.medal("Mandat som höll");
        c.say(8, "2 000 burkar levererades.", "mandate");
        c.receivable("Grossisten, 2 000 burkar", kr(Math.max(0, 2000 * L.jarPrice - L.advance)), due);
        c.settle(p, "omförhandlat");
        c.flag("butik");
        c.move("mindre");
      } else if (mandate === "fritt") {
        c.add({ id: "L4-A-6-tatning", day: 6, amount: kr(-L.newSeal), label: "Ny tätning med expressleverans, beställt av Samira", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, `Samira beställde en ny tätning med expressleverans för ${f(L.newSeal)}. Ingen hade satt någon beloppsgräns.`, "mandate");
        c.medal("Tidigt besked");
        c.say(12, `${L.jarsA} burkar levererades tisdag dag 12, fyra dagar sent.`, "mandate");
        c.receivable(`Grossisten, ${L.jarsA} burkar`, kr(rest), due);
        c.settle(p, "omförhandlat");
        c.flag("butik");
        c.move("hela");
      } else if (c.lateCall) {
        c.say(5, "Du ringde Mikael på tisdagskvällen. Han flyttade lanseringen två veckor och bad om halva förskottet tillbaka.", "choice:warning");
        c.add({ id: "L4-A-11-aterbet", day: 11, amount: kr(-L.advance / 2), label: "Halva förskottet tillbaka till grossisten", status: "avtalat", cause: "choice:warning", known: 5 });
        c.rel("motpart", -1, "Han fick avboka en transport.", "choice:warning");
        c.settle(p, "omförhandlat");
        c.move("vantar");
      } else {
        c.say(8, "Burkarna läckte på centrallagret. Mikael stoppade lanseringen och krävde tillbaka förskottet.", "mandate");
        c.add({ id: "L4-A-11-aterbet", day: 11, amount: kr(-L.advance), label: "Förskottet tillbaka till grossisten", status: "avtalat", cause: "mandate", known: 8 });
        c.rel("motpart", -3, "Hans lansering stoppades på hans eget lager.", "mandate");
        c.rel("specialist", -1, "Samira visste om tätningen men fick inte agera.", "mandate");
        c.settle(p, "brutet");
        c.move("annan");
      }
    } else if (offer === "B") {
      c.add({ id: "L4-B-1-uppstallning", day: 1, amount: kr(-L.setupB), label: "Förpackningsuppställning", status: "avtalat", cause: "offer" });
      c.add({ id: "L4-B-4-burkar", day: 4, amount: kr(-L.jarsB * L.jarCost), label: `Råvara och burkar, ${L.jarsB} st`, status: "avtalat", cause: "offer" });
      const p = c.promise("Mikael", `${L.jarsB} burkar till tio butiker tisdag dag 12`);
      if (w.extOk) {
        c.say(12, `${L.jarsB} burkar levererades till tio butiker.`, "offer");
        c.receivable(`Grossisten, ${L.jarsB} burkar`, kr(L.jarsB * L.jarPrice), 43);
        c.flag("butik");
      } else {
        c.say(5, "Testfyllningen läckte vid locket. Förpackaren beställde en annan tätning.", "world");
        c.say(12, "Leveransen flyttades två veckor. Mikael noterade det.", "offer");
      }
      c.rel("motpart", 1, "Du lovade det du kunde hålla.", "offer");
      c.settle(p, "hållet");
      c.move("mindre");
    } else {
      c.say(1, "Mikael tog in Åker & Kvarns konsumentförpackning i butikerna.", "offer");
      c.move("annan");
    }
  },
  deal: {
    who: { name: "Anna Berg", role: "företagsrådgivare på banken" },
    title: "Kredit mot fakturor",
    intro: (o) => [
      "Fredag dag 8, klockan 11.00. Anna Berg har bolagets kundreskontra framför sig.",
      o.openReceivables > 0
        ? `– Ni har ${fo(o.openReceivables)} i obetalda fakturor till kunder vi känner. Det går att låna mot.`
        : "– Ni har inga obetalda fakturor just nu. Då har jag inget att belåna.",
      `Hon erbjuder en fakturakredit: banken lånar ut 80 procent av fakturorna i dag mot två procents avgift och personlig borgen. Pengarna betalas tillbaka när kunderna betalar.`,
    ],
    options: (o): DealOption[] => [
      {
        id: "a",
        label: "Ta fakturakrediten med personlig borgen",
        detail: o.openReceivables > 0 ? `${fo(Math.floor(o.openReceivables * L.creditShare))} måndag dag 11. Avgift ${fo(Math.ceil(o.openReceivables * L.creditShare * L.creditFee))}.` : "Inga fakturor att belåna.",
        binds: "Personlig borgen för bankens fakturakredit.",
        available: o.openReceivables > 0,
        why: o.openReceivables > 0 ? undefined : "Det finns inga obetalda kundfakturor att låna mot.",
      },
      {
        id: "b",
        label: "Motbud: 70 procent utan personlig borgen",
        detail: "Anna lär fråga Mikael om er som leverantör.",
        binds: "Fakturorna är pantsatta till banken.",
        available: o.openReceivables > 0,
        why: o.openReceivables > 0 ? undefined : "Det finns inga obetalda kundfakturor att låna mot.",
      },
      {
        id: "c",
        label: "Tacka nej och vänta på att kunderna betalar",
        detail: "Ingen ny skuld.",
        binds: "Inget.",
        available: true,
      },
    ],
    counterAccepted: (o) => o.openReceivables > 0 && o.promise !== "brutet" && o.motpartTrust >= 1,
    resolve(c, choice, o) {
      const take = (share: number, label: string) => {
        const amount = Math.floor(o.openReceivables * share);
        const fee = Math.ceil(amount * L.creditFee);
        c.add({ id: "L4-D-11-kredit", day: 11, amount, label: "Fakturakredit från banken", status: "avtalat", cause: "choice:deal" });
        c.add({ id: "L4-D-11-avgift", day: 11, amount: -fee, label: "Avgift för fakturakredit", status: "avtalat", cause: "choice:deal" });
        c.debt(label, amount, 46);
        c.say(11, `Banken betalade ut ${fo(amount)} mot fakturorna.`, "choice:deal");
      };
      if (choice === "a") {
        take(L.creditShare, "Fakturakredit, återbetalas när kunderna betalar");
        c.bind("Personlig borgen för bankens fakturakredit");
        c.flag("borgen");
        c.rel("alex", -1, "Borgen gäller hushållet också.", "choice:deal");
      } else if (choice === "b") {
        if (o.openReceivables > 0 && o.promise !== "brutet" && o.motpartTrust >= 1) {
          c.say(11, "Anna ringde Mikael. Banken godtog 70 procent utan borgen.", "choice:deal");
          take(L.creditShareCounter, "Fakturakredit, återbetalas när kunderna betalar");
          c.bind("Kundfakturorna är pantsatta till banken");
        } else {
          c.say(11, "Anna ringde Mikael. Utan borgen ville banken inte gå vidare.", "choice:deal");
        }
      } else {
        c.say(11, "Du tackade nej. Anna sa att krediten kan öppnas med en veckas varsel.", "choice:deal");
      }
    },
  },
  requests: [
    {
      id: "samira-anstallning",
      day: 6,
      from: "Samira",
      role: "produktutvecklare",
      text: [
        "Onsdag 16.50. Samira stänger dörren till provköket.",
        "– Jag har jobbat på timmar i åtta veckor. Jag vill ha en fast anställning från vecka 9. 34 000 kr i månaden. Åker & Kvarn har frågat om jag är intresserad.",
      ],
      options: [
        { id: "fast", label: "Erbjud fast anställning från vecka 9", detail: "Ungefär 44 700 kr i månaden med arbetsgivaravgift, från vecka 9." },
        { id: "timlon", label: "Erbjud högre timlön men ingen fast anställning än", detail: "Bolaget behåller flexibiliteten." },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "fast") {
          c.say(6, "Du erbjöd Samira fast anställning. Hon tackade ja.", "choice:request");
          c.rel("specialist", 2, "Hon fick det hon bad om.", "choice:request");
          c.bind("Samira fast anställd från vecka 9, 34 000 kr i månaden");
          c.flag("samira-fast");
        } else if (reply === "timlon") {
          c.say(6, "– Jag tänker på det, säger Samira.", "choice:request");
          c.rel("specialist", -1, "Hon bad om trygghet och fick flexibilitet.", "choice:request");
        } else {
          c.say(7, "Samira har tackat ja till ett möte med Åker & Kvarn.", "choice:request");
          c.rel("specialist", -2, "Hon fick inget svar.", "choice:request");
        }
      },
    },
  ],
  review: [
    "Är 32 kr per 500-gramsburk till grossist och 11 kr i råvara och förpackning rimligt?",
    "Är 35 000 kr för förpackningsuppställning och streckkoder (GS1) en rimlig storleksordning för en första butiksserie?",
    "Stämmer bilden av fakturakredit: 80 procent av fakturorna, två procents avgift och personlig borgen för ett ungt bolag?",
    "Vilka märkningskrav gäller för en konsumentförpackning som inte gäller för storkök?",
  ],
};

// ------------------------------------------------------------------
// Digitalt beslutsstöd: införandebeslut, drift och support
// ------------------------------------------------------------------

const D = {
  start: 80000,
  monday: { label: "Löner med arbetsgivaravgifter", amount: 67024, payee: "Teo och du", salary: true },
  running: { label: "Molntjänst, licenser och försäkring", amount: 8500 },
  inflow: { label: "Betald workshop hos en grossist", amount: 20000, payer: "Grossisten" },
  bridge: 30000,
  kontroll: 0,
  oncall: 22000,
  tempEnv: 9900,
  routine: 6000,
  rollout: 150000,
  monthly: 18000,
  counterMonthly: 15000,
  lawyer: 8000,
};

function salaries(flags: string[]): number {
  // Grundaren 30 000 kr. Teo 21 000 kr på halvtid, 35 500 kr på 75 procent, 0 kr om han slutat.
  const teo = flags.includes("teo-slutar") ? 0 : flags.includes("teo-75") ? 35500 : 21000;
  return Math.round((30000 + teo) * 1.3142);
}

const digital: TrackDef = {
  id: "digital",
  name: "Digitalt beslutsstöd",
  tagline: "Planeringsstöd för lager och bemanning hos grossister",
  teaser: "Kunden fattar beslut om införande på fredag. Lagret går 06–22. Kundens IT har inte sagt när driftmiljön öppnar.",
  pOk: 0.5,
  econ: D,
  baseFor: (flags) => {
    const s = salaries(flags);
    const monday = { label: flags.includes("teo-slutar") ? "Grundarens lön med arbetsgivaravgift" : "Löner med arbetsgivaravgifter", amount: s, payee: flags.includes("teo-slutar") ? "dig" : "Teo och du", salary: true };
    return flags.includes("forstudie")
      ? { monday, inflow: { label: "Pilotlicens och support, kvartal", amount: 45000, payer: "Kunden" } }
      : { monday };
  },
  onStart: (c) => {
    if (c.hasFlag("teo-slutar")) c.say(1, "Teo har slutat. Hans skrivbord är tomt. Rekryteringen pågår.", "carry");
  },
  motpart: { name: "Petra", role: "planerare hos kunden" },
  specialist: { name: "Teo", role: "dataingenjör", pron: "han" },
  competitor: "Siktlinje",
  slot: "införandebeslutet",
  extAssumption: "Att kundens IT-avdelning öppnar en driftmiljö före måndag dag 11",
  extOkText: "Kundens IT öppnade driftmiljön onsdag dag 6.",
  extBadText: "Kundens IT hade frysperiod till dag 18. Ingen ny miljö öppnades före dess.",
  opening: [
    "Klockan är 13.48, torsdag i vecka 7. Om tolv minuter börjar styrelsemötet.",
    `Henrik fattar beslut om införande fredag dag 8. Före klockan 16 vill Petra ha er plan för drift och support: driftstart måndag dag 11, support 06–22 när lagret är igång. En jourkonsult kostar ${f(D.oncall)} i månaden. Kundens IT ska öppna en driftmiljö, men har inte sagt när.`,
    "Teo har skrivit ett jourschema på en post-it. Det har bara hans namn på sig.",
    "– Jag kan inte vara jour ensam, säger han. Inte på riktigt.",
  ],
  hint: {
    ok: "Teo: – IT-chefen svarade på mitt mejl inom en timme förra veckan. Jag tror att de hinner. Men jag har inget datum.",
    bad: "Teo: – IT har en frysperiod inför kvartalsskiftet. Jag tror inte att de öppnar något nytt före dag 11.",
  },
  kontroll: {
    label: "Fråga kundens IT-chef när driftmiljön öppnas",
    ok: "IT-chefen svarar 15.25. Miljön är klar onsdag dag 6.",
    bad: "IT-chefen svarar 15.25. Frysperiod till dag 18. Inga nya miljöer före dess.",
  },
  motpartCall: "Petra svarar i lagret. Det låter truckar i bakgrunden. – Lovar ni driftstart dag 11 med jour säger Henrik ja. Siktlinje lovar samma sak från vecka 10.",
  afterFour: "Jourkonsulten vill ha avtalet bekräftat i telefon efter klockan 16.",
  offers: {
    A: {
      label: "Lova driftstart måndag dag 11 med support 06–22",
      detail: `Jourkonsult från måndag: ${f(D.oncall)} i månaden. Du behöver ringa jourkonsulten efter 16.`,
      binds: "Ett löfte om driftstart och support som kräver jour.",
    },
    B: {
      label: "Lova driftstart dag 11 med support på kontorstid och en manuell reservrutin",
      detail: `Reservrutin och utbildning av lagrets arbetsledare: ${f(D.routine)}.`,
      binds: "Support 08–17 och en reservrutin.",
    },
    C: {
      label: "Föreslå att införandet väntar till vecka 12",
      detail: "Ingen kostnad. Henrik får vänta.",
      binds: "Inget.",
    },
  },
  mandateText: {
    inget: "Behåll alla kontakter med Petra själv",
    grans: "Ge Teo mandat att ändra startplanen med Petra och kundens IT, högst 10 000 kr i nya kostnader",
    fritt: "Ge Teo fria händer att få driften igång",
  },
  warning: [
    "Tisdag 16.40. Teo skriver i chatten.",
    "”Kundens IT har frysperiod till dag 18. Ingen driftmiljö före dess. Petra har redan sagt till lagret att vi startar på måndag.”",
    "”Jag kan prata med IT-chefen om ett nytt datum. Men jag får inte ändra något med Petra.”",
  ],
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      c.add({ id: "D4-A-4-jour", day: 4, amount: kr(-D.oncall), label: "Jourkonsult, första månaden", status: "avtalat", cause: "offer" });
      const p = c.promise("Petra", "driftstart måndag dag 11 med support 06–22");
      c.flag("jour");
      if (w.extOk) {
        c.say(11, "Driftstart. Lagret körde sin första plan från modellen.", "offer");
        c.say(13, "Första natten larmade modellen om en felbeställning. Jourkonsulten tog det på tio minuter.", "offer");
        c.rel("motpart", 2, "Lagret fick det hon lovat dem.", "offer");
        c.settle(p, "hållet");
        c.proof("I drift hos första kunden, med jour");
        c.flag("i-drift");
        c.move("hela");
      } else if (k.truth === false) {
        c.say(1, "Du visste att IT hade frysperiod. Du föreslog Petra driftstart dag 18 redan på torsdagen.", "action:kontroll");
        c.rel("motpart", 1, "Hon kunde planera lagret efter rätt datum.", "action:kontroll");
        c.settle(p, "omförhandlat");
        c.move("mindre");
      } else if (mandate === "grans") {
        c.say(5, "Teo fick veta om frysperioden och ringde Petra. Driftstart flyttades till dag 18 innan lagret planerat om.", "mandate");
        c.medal("Tidigt besked");
        c.medal("Mandat som höll");
        c.settle(p, "omförhandlat");
        c.move("mindre");
      } else if (mandate === "fritt") {
        c.add({ id: "D4-A-6-tillfallig", day: 6, amount: kr(-D.tempEnv), label: "Tillfällig molnmiljö utanför kundens IT, beställd av Teo", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, `Teo satte upp en tillfällig miljö utanför kundens IT för ${f(D.tempEnv)}. Ingen hade satt någon beloppsgräns.`, "mandate");
        c.say(11, "Kundens säkerhetsansvarige stoppade den tillfälliga miljön på måndagen. Lagret körde den gamla planen.", "mandate");
        c.medal("Tidigt besked");
        c.rel("motpart", -1, "Hon fick förklara för IT varför kunddata låg utanför deras miljö.", "mandate");
        c.settle(p, "omförhandlat");
        c.move("vantar");
      } else if (c.lateCall) {
        c.say(5, "Du ringde Petra på tisdagskvällen. Hon fick ringa lagret och stoppa omplaneringen.", "choice:warning");
        c.rel("motpart", -1, "Lagret hade redan planerat om.", "choice:warning");
        c.settle(p, "omförhandlat");
        c.move("mindre");
      } else {
        c.say(11, "Måndag 06.00 stod lagret redo. Det fanns ingen driftmiljö. Petra fick köra den gamla planen och förklara för Henrik.", "mandate");
        c.rel("motpart", -3, "Hon stod på lagret klockan sex utan system.", "mandate");
        c.rel("specialist", -1, "Teo visste om frysperioden.", "mandate");
        c.settle(p, "brutet");
        c.move("vantar");
      }
    } else if (offer === "B") {
      c.add({ id: "D4-B-1-rutin", day: 1, amount: kr(-D.routine), label: "Reservrutin och utbildning av arbetsledare", status: "avtalat", cause: "offer" });
      const p = c.promise("Petra", "driftstart dag 11 med support på kontorstid");
      if (w.extOk) {
        c.say(11, "Driftstart på kontorstid. Arbetsledaren använde reservrutinen en natt.", "offer");
        c.proof("I drift hos första kunden");
        c.flag("i-drift");
      } else {
        c.say(11, "Driftmiljön var inte klar. Lagret körde reservrutinen hela veckan.", "world");
      }
      c.rel("motpart", 1, "Hon fick en plan som höll även när IT inte gjorde det.", "offer");
      c.settle(p, "hållet");
      c.move("mindre");
    } else {
      c.say(1, "Petra sa att Henrik inte väntar till vecka 12 utan att titta på Siktlinje.", "offer");
      c.move("annan");
    }
  },
  deal: {
    who: { name: "Henrik Ås", role: "inköpschef hos kunden" },
    title: "Införandebeslutet",
    intro: (o: WeekSummary) => [
      "Fredag dag 8, klockan 13.00. Henrik har införandet som första punkt.",
      o.promise === "brutet"
        ? "– Jag behöver förstå varför lagret stod utan system innan jag skriver under något."
        : o.move === "hela"
          ? "– Petra säger att jouren fungerar. Då är jag beredd att bestämma i dag."
          : "– Jag vill ha det här på plats före sommaren. Frågan är hur.",
      `Han erbjuder ett införande: ${f(D.rollout)} plus ${f(D.monthly)} i månaden i tolv månader, med support 06–22.`,
      o.flags.includes("teo-slutar") ? "– Och vem har jour om er dataingenjör har slutat?" : "Siktlinje har lämnat ett anbud på samma sak.",
    ],
    options: (): DealOption[] => [
      {
        id: "a",
        label: `Ta införandet: ${f(D.rollout)} och ${f(D.monthly)} i månaden med support 06–22`,
        detail: `${f(D.rollout / 2)} måndag dag 11 och ${f(D.rollout / 2)} vid godkänd drift.`,
        binds: "Support 06–22 i tolv månader.",
        available: true,
        control: "Henrik kan kräva svar 06–22 alla vardagar. Någon hos er måste ha jour, och det avgör avtalet, inte ni.",
      },
      {
        id: "b",
        label: `Motbud: support på kontorstid och ${f(D.counterMonthly)} i månaden`,
        detail: "Henrik lär fråga Petra hur reservrutinen fungerar.",
        binds: "Support 08–17 i tolv månader.",
        available: true,
        control: "Ni bestämmer bemanningen. Kunden har en egen reservrutin utanför kontorstid.",
      },
      {
        id: "c",
        label: "Tacka nej och sälj till fler grossister först",
        detail: "Inga nya åtaganden.",
        binds: "Inget.",
        available: true,
      },
    ],
    counterAccepted: (o) => o.motpartTrust >= 2 && o.promise !== "brutet" && !o.flags.includes("teo-slutar"),
    resolve(c, choice, o) {
      if (choice === "a") {
        c.add({ id: "D4-D-11-inforande", day: 11, amount: kr(D.rollout / 2), label: "Införande, första delen", status: "avtalat", cause: "choice:deal" });
        c.say(11, `Kundens ${f(D.rollout / 2)} kom in.`, "choice:deal");
        c.receivable("Införande, andra delen", kr(D.rollout / 2), 32);
        c.bind(`Support 06–22 i tolv månader, ${f(D.monthly)} i månaden`);
        c.flag("inforande");
        // Den återkommande intäkten och vad den kostar att leverera.
        c.recurring("Support och licens, Henrik", kr(D.monthly), 41, 12);
        if (c.hasFlag("jour")) {
          c.recurring("Jourkonsult 06–22", kr(-D.oncall), 32, 11);
        } else {
          c.bind("Jour 06–22 måste ordnas före vecka 9");
          c.recurring("Jourkonsult 06–22, från vecka 9", kr(-D.oncall), 18, 12);
          c.rel("specialist", -1, "Teo ser sitt namn på varje rad i jourschemat.", "choice:deal");
          if (c.hasFlag("teo-slutar")) c.say(12, "Ingen har jour efter 17 när driften startar. Petra frågar vem hon ska ringa på kvällen. Du skriver ditt eget nummer.", "choice:deal");
        }
      } else if (choice === "b") {
        if (o.motpartTrust >= 2 && o.promise !== "brutet" && !o.flags.includes("teo-slutar")) {
          c.say(11, "Henrik frågade Petra om reservrutinen. Han godtog kontorstid.", "choice:deal");
          c.add({ id: "D4-D-11-inforande", day: 11, amount: kr(D.rollout / 2), label: "Införande, första delen", status: "avtalat", cause: "choice:deal" });
          c.receivable("Införande, andra delen", kr(D.rollout / 2), 32);
          c.bind(`Support 08–17 i tolv månader, ${f(D.counterMonthly)} i månaden`);
          c.flag("inforande");
          c.recurring("Support och licens, Henrik", kr(D.counterMonthly), 41, 12);
          if (c.hasFlag("jour")) {
            c.recurring("Jourkonsult 06–22, uppsagd efter en månad", kr(-D.oncall), 32, 1);
            c.say(13, "Jourkonsulten behövs inte på kontorstid. Avtalet sägs upp efter en månad.", "choice:deal");
          }
          c.proof("Första införandeavtalet med återkommande intäkt");
        } else {
          c.say(11, "Henrik frågade Petra. Utan jour ville han inte ta beslutet.", "choice:deal");
        }
      } else {
        c.say(11, "Du tackade nej. Henrik sa att Siktlinje får visa sitt anbud.", "choice:deal");
        c.rel("motpart", -1, "Hon hade drivit införandet i två månader.", "choice:deal");
      }
    },
  },
  requests: [
    {
      id: "dataskyddsombud",
      day: 6,
      from: "Kundens dataskyddsombud",
      role: "ansvarig för dataskydd hos kunden",
      text: [
        "Onsdag 08.45. Ett mejl från kundens dataskyddsombud.",
        "– Före driftstart behöver vi ett undertecknat personuppgiftsbiträdesavtal och en lista över era underbiträden, till exempel molntjänsten. Bemanningsdatan innehåller personalscheman.",
      ],
      options: [
        { id: "teo", label: "Be Teo skriva underlaget i dag", detail: "Ingen kostnad. Teo lägger en dag." },
        { id: "jurist", label: "Låt en jurist granska avtalet", detail: `${f(D.lawyer)}, betalas måndag dag 11.` },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "jurist") {
          c.say(6, "Juristen granskade avtalet. Dataskyddsombudet godkände det på torsdagen.", "choice:request");
          c.add({ id: "D4-R-11-jurist", day: 11, amount: kr(-D.lawyer), label: "Jurist, personuppgiftsbiträdesavtal", status: "avtalat", cause: "choice:request" });
          c.flag("pub");
        } else if (reply === "teo") {
          c.say(6, "Teo skrev underlaget. Dataskyddsombudet bad om två kompletteringar.", "choice:request");
          c.rel("specialist", -1, "Ännu en dag utanför det han anställdes för.", "choice:request");
          c.flag("pub");
        } else {
          c.say(7, "Dataskyddsombudet skrev till Henrik att underlaget saknas.", "choice:request");
          c.rel("motpart", -1, "Henrik frågade henne varför avtalet inte var på plats.", "choice:request");
        }
      },
    },
  ],
  review: [
    "Är 22 000 kr i månaden rimligt för en jourkonsult som täcker 06–22 på vardagar för en enda kund?",
    "Är 150 000 kr för införande och 18 000 kr i månaden ett rimligt pris för ett planeringsstöd hos en grossist?",
    "Krävs ett personuppgiftsbiträdesavtal när bemanningsprognosen använder personalscheman, och vad ska listan över underbiträden innehålla?",
  ],
};

export const KAPITEL4: Record<TrackId, TrackDef> = { livsmedel, medtech, digital };

export const KAPITEL4_INFO: ChapterInfo = {
  n: 4,
  title: "Nästa finansiering",
  weeks: "vecka 7–8",
  theme: "Vem betalar för nästa steg, och vad får de bestämma?",
  hedvigAway: [4, 5],
  hedvigAwayText: "Hedvig är på semester och har bett att inte bli störd.",
  requests: [
    {
      id: "alex-lon",
      day: 6,
      from: "Alex",
      role: "din partner",
      text: [
        "Onsdag 19.15. Alex har ett brev från banken på bordet.",
        "– De frågar om din inkomst inför omförhandlingen av bolånet. Hur mycket lön tar du ut från april?",
      ],
      options: [
        { id: "lon", label: "Sätt en lön: 25 000 kr i månaden från april", detail: "Ungefär 32 900 kr i månaden för bolaget med arbetsgivaravgift." },
        { id: "beror", label: "Säg att det beror på finansieringen", detail: "Det är sant." },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "lon") {
          c.say(6, "Alex skrev 25 000 kr i formuläret från banken.", "choice:request");
          c.rel("alex", 1, "Hen har en siffra att räkna med.", "choice:request");
          c.bind("Lön till dig, 25 000 kr i månaden från april");
          c.flag("lon-april");
        } else if (reply === "beror") {
          c.say(6, "– Banken vill ha en siffra, säger Alex.", "choice:request");
        } else {
          c.say(7, "Alex skickade formuläret utan din inkomst.", "choice:request");
          c.rel("alex", -1, "Hen fick fylla i det själv.", "choice:request");
        }
      },
    },
    {
      id: "hedvig-budget",
      day: 7,
      from: "Hedvig Marklund",
      role: "styrelseordförande och delägare",
      text: [
        "Torsdag 08.00. Hedvig mejlar.",
        "– Skicka en budget för vecka 9–20 före nästa styrelsemöte. Jag vill se när pengarna tar slut och vad som ska ha hänt innan dess.",
      ],
      options: [
        { id: "milstolpar", label: "Skicka budgeten med milstolpar och ett stoppkriterium", detail: "Tar en förmiddag." },
        { id: "siffror", label: "Skicka siffrorna utan milstolpar", detail: "Tar en timme." },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "milstolpar") {
          c.say(7, "Du skickade budgeten med tre milstolpar och ett stoppkriterium.", "choice:request");
          c.rel("hedvig", 1, "Hon ser vad som ska ha hänt och när.", "choice:request");
          c.flag("budget");
          if (c.hasFlag("veto")) c.say(7, "Liv vill godkänna budgeten innan den går till styrelsen. Det är hennes rätt enligt avtalet.", "choice:request");
        } else if (reply === "siffror") {
          c.say(7, "Du skickade siffrorna.", "choice:request");
        } else {
          c.say(7, "Hedvig fick ingen budget före styrelsemötet.", "choice:request");
          c.rel("hedvig", -1, "Hon bad om en budget och fick ingen.", "choice:request");
        }
      },
    },
  ],
};
