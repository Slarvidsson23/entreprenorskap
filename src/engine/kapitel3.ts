// Kapitel 3: motbevis, vecka 5–6. Dag 0 är torsdag i vecka 5. Dag 4–8 är vecka 6.
// Utvecklingsdokumentet: avgränsa avsett ändamål, byt specifikation eller köpare, utvärdera mätfel.
// Camuffo m.fl. (2024): skriv en hypotes och ett stoppkriterium före testet.

import { formatKr, kr } from "./core";
import type { ChapterInfo, Ctx, DealOption, TrackDef } from "./track";
import type { TrackId, WeekSummary } from "./types";

const f = (n: number) => formatKr(kr(n));
const pct = (ppm: number) => `${ppm / 10000} procent`;

/** Stugveckan i vecka 6, om grundaren lovade den i kapitel 1. */
function stugvecka(c: Ctx): void {
  if (c.hasFlag("stuga-lovad")) {
    if (c.mandate === "inget") {
      c.say(4, `Du är i stugan med Alex och syskonen. Telefonen ringer fyra gånger före lunch. Ingen annan får fatta beslut i bolaget.`, "carry");
      c.rel("alex", -2, "Löftet om en ledig vecka höll inte.", "carry");
    } else {
      c.say(8, "Du var ledig i stugan hela vecka 6. Det som kom upp fick någon annan besluta om.", "carry");
      c.rel("alex", 1, "Du höll löftet om stugveckan.", "carry");
    }
  } else if (c.hasFlag("stuga-delvis")) {
    c.say(4, "Du jobbar två timmar om dagen från stugan. Alex håller koll på klockan.", "carry");
  }
}

// ------------------------------------------------------------------
// Medicinteknik: vilket avsett ändamål går att stå för?
// ------------------------------------------------------------------

const M = {
  start: 150000,
  monday: { label: "Konstruktionsbyrån, andra iterationen", amount: 70000, payee: "konstruktionsbyrån" },
  running: { label: "Försäkring, kvalitetssystem och frakt", amount: 7000 },
  inflow: { label: "Konsultuppdrag åt institutionen", amount: 30000, payer: "Institutionen" },
  bridge: 30000,
  kontroll: 0,
  regSupport: 12000,
  clinical: 40000,
  nbDeposit: 25000,
  nbRest: 40000,
  karinUnits: 10,
  karinPrice: 4800,
  liv: 2000000,
  livLow: 1500000,
  livMin: 1000000,
  livPpm: 200_000,
};

function livAmount(o: WeekSummary): number {
  if (o.move === "annan") return M.livMin;
  if (o.flags.includes("publicerat-forst") || !o.flags.includes("verifierad")) return M.livLow;
  return M.liv;
}

const medtech: TrackDef = {
  id: "medtech",
  name: "Medicinteknik",
  tagline: "Ett återanvändbart hjälpmedel för rehabövningar",
  teaser: "Nordrehab vill in i en upphandling. Det kräver ett avsett ändamål som ni kan stå för.",
  pOk: 0.5,
  econ: M,
  baseFor: (flags) => (flags.includes("nordrehab") ? { inflow: { label: "Nordrehab, ersättning för testserien", amount: 50000, payer: "Nordrehab" } } : {}),
  onStart: (c) => {
    stugvecka(c);
    if (c.hasFlag("adrian-exklusiv")) c.say(1, "Adrian Vale påminner om att hans företag har ensamrätt i Norden. Han vill veta vad Nordrehab ska få.", "carry");
  },
  motpart: { name: "Sofia", role: "affärsområdeschef på Nordrehab" },
  specialist: { name: "Amal", role: "ansvarig för kvalitet och regulatoriska frågor", pron: "hon" },
  competitor: "Rörelsepunkt",
  slot: "platsen i upphandlingen",
  extAssumption: "Att regionens upphandling godtar ett träningsstöd utan medicinskt påstående",
  extOkText: "Upphandlingen gällde träningsstöd. Ett medicinskt påstående krävdes inte.",
  extBadText: "Upphandlingen krävde dokumenterad effekt på återfall efter knäoperation.",
  opening: [
    "Klockan är 13.48, torsdag i vecka 5. Om tolv minuter börjar styrelsemötet.",
    "Sofia på Nordrehab vill lämna anbud i en regional upphandling av rehabhjälpmedel. Hon behöver ert avsett ändamål till underlaget före klockan 16. Skriver ni att hjälpmedlet minskar risken för återfall blir det ett medicinskt påstående. Då hamnar produkten i en högre riskklass och behöver ett anmält organ och klinisk evidens.",
    "Amal har ritat två rutor på whiteboarden: ”Träningsstöd, klass I” och ”Minskar återfall, klass IIa”.",
    "– Den högra kostar ett år, säger hon. Den vänstra kanske inte räcker för Sofia.",
  ],
  hint: {
    ok: "Amal: – Regionerna köper träningsstöd hela tiden. Jag tror inte att de kräver effektpåståenden. Men jag har inte läst underlaget.",
    bad: "Amal: – Sofia pratade om återfall i varje mening. Jag tror att upphandlingen kräver det.",
  },
  kontroll: {
    label: "Be Sofia skicka förfrågningsunderlaget",
    ok: "Underlaget kommer 15.30. Det gäller träningsstöd. Inget krav på effekt.",
    bad: "Underlaget kommer 15.30. Dokumenterad effekt på återfall är ett skallkrav.",
  },
  motpartCall: "Sofia svarar från bilen. – Med det breda påståendet går vi in direkt. Kan ni inte stå för det vill jag veta i dag. Rörelsepunkt har ett CE-märkt träningsstöd redan.",
  afterFour: "Sofia vill gå igenom underlaget med dig i telefon efter klockan 16.",
  offers: {
    A: {
      label: "Avgränsa till träningsstöd i klass I och lova Sofia underlaget till fredag dag 8",
      detail: `Externt regulatoriskt stöd i två dagar: ${f(M.regSupport)}, betalas fredag. Ingen klinisk evidens krävs.`,
      binds: "Ett smalare avsett ändamål och ett leveranslöfte till Sofia.",
    },
    B: {
      label: "Läs förfrågningsunderlaget först och lova besked tisdag dag 12",
      detail: "Ingen kostnad nu. Sofia får vänta med sitt anbud.",
      binds: "Ett löfte om besked, inte om underlag.",
    },
    C: {
      label: "Behåll det breda ändamålet och börja vägen mot klass IIa",
      detail: `Förhandsbedömning hos ett anmält organ: ${f(M.nbDeposit + M.nbRest)}, varav ${f(M.nbDeposit)} i förskott måndag. Ingen upphandling i år.`,
      binds: "Ett medicinskt påstående som kräver klinisk evidens och ett anmält organ.",
    },
  },
  mandateText: {
    inget: "Behåll alla kontakter med Sofia själv",
    grans: "Ge Amal mandat att ändra underlaget med Sofia, högst 10 000 kr i nya kostnader",
    fritt: "Ge Amal fria händer att få underlaget godkänt",
  },
  warning: [
    "Tisdag 16.40. Amal står i dörren med förfrågningsunderlaget.",
    "– Effekt på återfall är ett skallkrav. Vårt underlag för klass I kommer att underkännas. Sofia lämnar in på fredag.",
    "– Det finns ett delområde för hemträning utan effektkrav. Men det är du som pratar med Sofia.",
  ],
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      c.add({ id: "M3-A-1-regstod", day: 1, amount: kr(-M.regSupport), label: "Regulatoriskt stöd, avsett ändamål klass I", status: "avtalat", cause: "offer" });
      const p = c.promise("Sofia", "underlag för klass I till fredag dag 8");
      if (w.extOk) {
        c.say(8, "Sofia lämnade in anbudet med ert underlag. Upphandlingen gällde träningsstöd.", "offer");
        c.rel("motpart", 2, "Underlaget kom i tid och höll.", "offer");
        c.settle(p, "hållet");
        c.proof("Avsett ändamål fastställt: träningsstöd i klass I");
        c.flag("klass-1");
        c.move("hela");
      } else if (k.truth === false) {
        c.say(1, "Du visste att upphandlingen krävde effekt. Ni skrev underlaget för klass I ändå och föreslog Sofia delområdet för hemträning.", "action:kontroll");
        c.say(8, "Sofia lämnade in anbud på delområdet för hemträning.", "offer");
        c.rel("motpart", 1, "Hon fick veta hur det låg till innan hon skrev.", "action:kontroll");
        c.settle(p, "omförhandlat");
        c.flag("klass-1");
        c.move("mindre");
      } else if (mandate === "grans") {
        c.say(5, "Amal läste förfrågningsunderlaget och såg kravet på effekt. Hon ringde Sofia och föreslog delområdet för hemträning.", "mandate");
        c.medal("Tidigt besked");
        c.medal("Mandat som höll");
        c.say(8, "Sofia lämnade in anbud på delområdet för hemträning.", "mandate");
        c.settle(p, "omförhandlat");
        c.flag("klass-1");
        c.move("mindre");
      } else if (mandate === "fritt") {
        c.add({ id: "M3-A-6-klinisk", day: 6, amount: kr(-M.clinical), label: "Klinisk utvärdering, beställd av Amal", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, `Amal beställde en klinisk utvärdering för ${f(M.clinical)} för att kunna stå för effektpåståendet. Ingen hade satt någon beloppsgräns.`, "mandate");
        c.medal("Tidigt besked");
        c.say(8, "Sofia lämnade in anbudet med en reservation om pågående utvärdering.", "mandate");
        c.settle(p, "omförhandlat");
        c.flag("klass-2a");
        c.move("mindre");
      } else if (c.lateCall) {
        c.say(5, "Du ringde Sofia på tisdagskvällen. Hon hann byta till delområdet för hemträning.", "choice:warning");
        c.rel("motpart", -1, "Hon fick skriva om sitt anbud på två dagar.", "choice:warning");
        c.settle(p, "omförhandlat");
        c.flag("klass-1");
        c.move("mindre");
      } else {
        c.say(8, "Sofia lämnade in anbudet. Regionen underkände det samma eftermiddag: effekt på återfall var ett skallkrav.", "mandate");
        c.rel("motpart", -3, "Nordrehabs anbud föll på ert underlag.", "mandate");
        c.rel("specialist", -1, "Amal hade läst underlaget men fick inte agera.", "mandate");
        c.settle(p, "brutet");
        c.move("annan");
      }
    } else if (offer === "B") {
      const p = c.promise("Sofia", "besked om avsett ändamål tisdag dag 12");
      c.say(4, w.extOk ? "Förfrågningsunderlaget kom. Det gällde träningsstöd." : "Förfrågningsunderlaget kom. Effekt på återfall var ett skallkrav.", "world");
      c.say(12, "Du gav Sofia besked. Hon hann inte till första anbudsrundan, men den andra öppnar i vecka 9.", "offer");
      c.settle(p, "hållet");
      c.flag(w.extOk ? "klass-1" : "klass-oklart");
      c.move("mindre");
    } else {
      c.add({ id: "M3-C-4-anmalt", day: 4, amount: kr(-M.nbDeposit), label: "Förskott, förhandsbedömning hos anmält organ", status: "avtalat", cause: "offer" });
      c.add({ id: "M3-C-20-anmalt", day: 20, amount: kr(-M.nbRest), label: "Förhandsbedömning, resterande del", status: "avtalat", cause: "offer" });
      c.say(1, "Sofia gick vidare med Rörelsepunkts CE-märkta träningsstöd i upphandlingen.", "offer");
      c.bind("Vägen mot klass IIa: klinisk evidens och anmält organ");
      c.flag("klass-2a");
      c.move("annan");
    }
  },
  deal: {
    who: { name: "Liv Norén", role: "samordnare för ett syndikat av affärsänglar" },
    title: "Pengar, röster och en plats i styrelsen",
    intro: (o) => {
      const amount = livAmount(o);
      return [
        "Fredag dag 8, klockan 15.00. Liv Norén har med sig ett avtalsutkast på fyra sidor.",
        o.flags.includes("publicerat-forst")
          ? "– Mätresultaten är publicerade utan patentansökan. Det sänker vad jag kan försvara inför syndikatet."
          : o.flags.includes("verifierad")
            ? "– Ni har ett oberoende test. Det är därför jag är här."
            : "– Jag hade velat se ett oberoende test. Men jag tror på teamet.",
        `Syndikatet erbjuder ${f(amount)} för ${pct(M.livPpm)} av bolaget. Det värderar bolaget till ${f(amount * 5)} efter investeringen. Villkor: en plats i styrelsen och vetorätt över budget, nya anställningar och nästa kapitalrunda.`,
        "Värderingen är en siffra. Vetorätten avgör vem som bestämmer.",
      ];
    },
    options: (o): DealOption[] => {
      const amount = livAmount(o);
      return [
        {
          id: "a",
          label: `Ta syndikatets ${f(amount)} med styrelseplats och vetorätt`,
          detail: "Pengarna kommer på likviddagen, torsdag dag 14.",
          binds: "Liv i styrelsen. Syndikatet kan stoppa budget, anställningar och nästa runda.",
          available: true,
          control: "Liv röstar i styrelsen. Budget, nya anställningar och nästa kapitalrunda kräver syndikatets ja.",
        },
        {
          id: "b",
          label: "Motbud: samma pengar, men utan vetorätt och med Liv som observatör",
          detail: "Liv lär fråga Sofia om er först.",
          binds: "Ny delägare utan vetorätt. Liv deltar i styrelsemöten utan rösträtt.",
          available: true,
          control: "Liv hör allt i styrelsen men röstar inte. Ni och styrelsen beslutar som i dag.",
        },
        {
          id: "c",
          label: "Tacka nej och finansiera nästa steg på annat sätt",
          detail: "Inga pengar nu. Ni behåller ägandet och besluten.",
          binds: "Inget.",
          available: true,
        },
      ];
    },
    counterAccepted: (o) => o.motpartTrust >= 1 && o.promise !== "brutet" && o.flags.includes("verifierad"),
    resolve(c, choice, o) {
      const amount = livAmount(o);
      if (choice === "a") {
        c.add({ id: "M3-D-14-syndikat", day: 14, amount: kr(amount), label: "Nyemission till Livs syndikat", status: "avtalat", cause: "choice:deal" });
        c.dilute("Livs syndikat", M.livPpm);
        c.bind("Syndikatet har vetorätt över budget, anställningar och nästa kapitalrunda");
        c.bind("Liv Norén i styrelsen");
        c.flag("syndikat");
        c.flag("veto");
        c.say(12, "Amal frågar om hon behöver Livs godkännande för att anställa en konsult i vecka 7. Enligt avtalet gör hon det.", "choice:deal");
        c.say(14, `Emissionen registrerades. Syndikatet äger ${pct(M.livPpm)} av bolaget.`, "choice:deal");
      } else if (choice === "b") {
        if (o.motpartTrust >= 1 && o.promise !== "brutet" && o.flags.includes("verifierad")) {
          c.say(11, "Liv ringde Sofia. Syndikatet godtog motbudet utan vetorätt.", "choice:deal");
          c.add({ id: "M3-D-14-syndikat", day: 14, amount: kr(amount), label: "Nyemission till Livs syndikat", status: "avtalat", cause: "choice:deal" });
          c.dilute("Livs syndikat", M.livPpm);
          c.bind("Liv Norén som observatör i styrelsen");
          c.flag("syndikat");
          c.say(14, `Emissionen registrerades. Syndikatet äger ${pct(M.livPpm)} av bolaget.`, "choice:deal");
        } else {
          c.say(11, "Liv ringde Sofia. Utan vetorätt ville syndikatet inte gå in nu.", "choice:deal");
          // Liv säger varför och vad som skulle öppna förhandlingen igen.
          c.say(11, o.flags.includes("verifierad")
            ? "– Det är inte testet. Syndikatet har förlorat pengar på bolag där ingen kunde stoppa en dyr rekrytering. Ge oss veto över nästa kapitalrunda, så räcker det."
            : "– Utan veto behöver syndikatet ett oberoende underlag. Ett test med samma protokoll på en annan mottagning. Eller veto bara över nästa kapitalrunda.", "choice:deal");
          c.flag(`liv-avslag-${amount}`);
        }
      } else {
        c.say(11, "Du tackade nej. Liv sa att syndikatet möts igen i vecka 10.", "choice:deal");
      }
    },
  },
  requests: [
    {
      id: "liv-igen",
      since: "sasong-1.1",
      day: 12,
      from: "Liv Norén",
      role: "samordnare för ett syndikat av affärsänglar",
      text: [
        "Tisdag 09.20. Liv ringer. – Jag har pratat med syndikatet igen.",
        "– Vi kan gå in med samma belopp om vi får veto över nästa kapitalrunda, men inte över budget och anställningar. Jag behöver besked i dag, emissionen ska registreras på torsdag.",
      ],
      options: [
        { id: "veto-runda", label: "Ja: veto bara över nästa kapitalrunda", detail: "Pengarna kommer torsdag dag 14. Budget och anställningar beslutar ni själva." },
        { id: "nej", label: "Nej tack, vi finansierar nästa steg på annat sätt", detail: "Inga pengar nu. Liv säger att syndikatet möts i vecka 10." },
      ],
      when: (c) => c.ctxFlags().some((f) => f.startsWith("liv-avslag-")),
      resolve(c, reply) {
        const amount = Number(c.ctxFlags().find((f) => f.startsWith("liv-avslag-"))!.slice("liv-avslag-".length));
        if (reply === "veto-runda") {
          c.add({ id: "M3-R-14-syndikat", day: 14, amount: kr(amount), label: "Nyemission till Livs syndikat", status: "avtalat", cause: "choice:request" });
          c.dilute("Livs syndikat", M.livPpm);
          c.bind("Syndikatet har vetorätt över nästa kapitalrunda");
          c.bind("Liv Norén i styrelsen");
          c.flag("syndikat");
          c.flag("veto-runda");
          c.say(14, `Emissionen registrerades. Syndikatet äger ${pct(M.livPpm)} av bolaget och kan stoppa nästa kapitalrunda.`, "choice:request");
          c.rel("motpart", 1, "Liv fick ett ja på det hon faktiskt behövde.", "choice:request");
        } else if (reply === "nej") {
          c.say(12, "Du tackade nej. Liv sa att syndikatet möts i vecka 10 och att erbjudandet då prövas om.", "choice:request");
        } else {
          c.say(12, "Ingen svarade Liv före lunch. Syndikatet tog beslutet utan ert svar: de väntar till vecka 10.", "choice:request");
          c.rel("motpart", -1, "Hon fick inget svar på ett erbjudande hon själv hade öppnat igen.", "choice:request");
        }
      },
    },
    {
      id: "karin-kop",
      day: 6,
      from: "Karin",
      role: "enhetschef på rehabmottagningen",
      text: [
        "Onsdag 13.10. Karin ringer.",
        `– Vi vill köpa ${M.karinUnits} exemplar till mottagningen, ${f(M.karinPrice)} styck. Jag har budget nu, inte i april. Kan ni leverera i vecka 7?`,
        "Produkten är inte CE-märkt.",
      ],
      options: [
        { id: "salj", label: "Sälj tio exemplar som träningsredskap", detail: `${f(M.karinUnits * M.karinPrice)} med 30 dagars betalning. Amal har sagt nej till försäljning före CE-märkning.` },
        { id: "avsikt", label: "Säg nej nu och be om en avsiktsförklaring för när produkten är CE-märkt", detail: "Inga pengar nu." },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "salj") {
          c.say(6, "Du sa ja till Karin. Amal lämnade rummet utan att säga något.", "choice:request");
          c.receivable("Rehabmottagningen, tio exemplar", kr(M.karinUnits * M.karinPrice), 36);
          c.rel("specialist", -2, "Hon sa nej och blev överkörd.", "choice:request");
          c.bind("Tio exemplar sålda utan CE-märkning");
          c.flag("salt-utan-ce");
        } else if (reply === "avsikt") {
          c.say(6, "Karin skrev en avsiktsförklaring samma eftermiddag.", "choice:request");
          c.proof("Avsiktsförklaring från en rehabmottagning om tio exemplar efter CE-märkning");
          c.rel("specialist", 1, "Du frågade henne först.", "choice:request");
        } else {
          c.say(7, "Karin köpte Rörelsepunkts träningsstöd med budgeten.", "choice:request");
        }
      },
    },
  ],
  review: [
    "Är 50 000 kr i månaden en rimlig lön för en mekanikkonstruktör med medicinteknisk erfarenhet, och är 1 000 kr i timmen rimligt för en konsult?",
    "Är 18 procent av årslönen ett rimligt arvode för en rekryteringsfirma, och är tre månaders uppsägningstid vanligt för den här rollen?",
    "Stämmer beskrivningen av skillnaden mellan klass I och klass IIa för ett hjälpmedel för hemträning, och vad som gör ett påstående medicinskt?",
    "Är 65 000 kr för en förhandsbedömning hos ett anmält organ en rimlig storleksordning?",
    "Är det korrekt att en produkt som är en medicinteknisk produkt inte får säljas utan CE-märkning, även som enstaka exemplar till en mottagning?",
    "Är 2 Mkr för 20 procent med styrelseplats och vetorätt över budget, anställningar och nästa runda ett rimligt syndikatserbjudande?",
  ],
};

// ------------------------------------------------------------------
// Livsmedel: jämn smak, ny specifikation eller en annan köpare?
// ------------------------------------------------------------------

const L = {
  start: 45000,
  monday: { label: "Provkök, hyra och emballage", amount: 58000, payee: "provköket och emballageleverantören" },
  running: { label: "Försäkring, frakt och löpande kostnader", amount: 6500 },
  inflow: { label: "Försäljning i gårdsbutiker", amount: 9000, payer: "Gårdsbutikerna" },
  bridge: 30000,
  kontroll: 4000,
  newSpec: 19200, // ny receptur 9 000 kr och 120 hinkar med fryst råvara à 85 kr
  extraBatch: 3000,
  adjusted: 5000,
  twoBatches: 14000,
  twoGrowers: 6000,
  sample: 4000,
  kgPrice: 85,
  kg: 1200,
  kgCost: 30,
  kgSmall: 600,
  haccp: 6000,
  reinspection: 2600,
};

const livsmedel: TrackDef = {
  id: "livsmedel",
  name: "Livsmedel",
  tagline: "En restaurangprodukt av varierande råvara",
  teaser: "Återköpen sjunker. Smaken skiljer mellan leveranserna. Mikael vill ha en jämn specifikation före sin sortimentsgenomgång.",
  pOk: 0.5,
  econ: L,
  baseFor: (flags) => {
    if (flags.includes("restaurang-rorligt")) return { inflow: { label: "Restaurangerna, andra månaden", amount: 26000, payer: "Restaurangerna" } };
    if (flags.includes("restaurangavtal")) return { inflow: { label: "Restaurangerna, andra månaden", amount: 36000, payer: "Restaurangerna" } };
    return {};
  },
  onStart: stugvecka,
  motpart: { name: "Mikael", role: "inköpare hos grossisten" },
  specialist: { name: "Samira", role: "produktutvecklare", pron: "hon" },
  competitor: "Åker & Kvarn",
  slot: "hyllplatsen hos grossisten",
  extAssumption: "Att den frysta råvaran ger samma smak i ett blindtest",
  extOkText: "Den frysta råvaran gick inte att skilja från originalet i blindtestet.",
  extBadText: "Sju av tio i blindtestet kände skillnad. Den frysta råvaran gav en beskare smak.",
  opening: [
    "Klockan är 13.48, torsdag i vecka 5. Om tolv minuter börjar styrelsemötet.",
    "Mikaels återköp har sjunkit. Två av hans restaurangkunder säger att smaken skiljer mellan leveranserna. Han har sortimentsgenomgång fredag dag 8. Han behöver veta före klockan 16 om ni kan lova en jämn specifikation, annars föreslår han att produkten tas bort.",
    "Samira har lagt två påsar på bänken: färsk råvara från tre odlare och fryst från en.",
    "– Fryst är jämnare, säger hon. Om den smakar likadant vet vi inte.",
  ],
  hint: {
    ok: "Samira smakar. – Jag tycker inte att den skiljer sig. Men jag har smakat den här i tre månader.",
    bad: "Samira smakar. – Den är beskare. Jag märker det, men jag vet inte om en restauranggäst gör det.",
  },
  kontroll: {
    label: `Beställ ett blindtest med tio personer (${f(L.kontroll)})`,
    ok: "Blindtestet är klart 15.40. Ingen av tio kunde skilja den frysta råvaran från originalet.",
    bad: "Blindtestet är klart 15.40. Sju av tio kände skillnad. Den frysta råvaran gav en beskare smak.",
  },
  motpartCall: "Mikael svarar efter ett möte. – Kan du visa mig nya hinkar på fredag tar jag med dem till genomgången. Åker & Kvarn har lämnat ett prov på en liknande produkt.",
  afterFour: "Odlaren med fryst råvara vill ha ordern bekräftad i telefon efter klockan 16.",
  offers: {
    A: {
      label: "Byt till fryst råvara och lova Mikael nya hinkar till fredag dag 8",
      detail: `Ny receptur och en testbatch på 120 hinkar: ${f(L.newSpec)}, betalas fredag. Du behöver ringa odlaren efter 16.`,
      binds: "En ny specifikation och ett leveranslöfte till Mikael.",
    },
    B: {
      label: "Behåll receptet och köp råvara från två odlare i stället för tre",
      detail: `${f(L.twoGrowers)} mer i råvara per månad. Smaken blir jämnare, men inte lika jämn.`,
      binds: "Ett löfte om jämnare smak från nästa leverans.",
    },
    C: {
      label: "Pausa hos Mikael och gör en insatsvara åt en förädlare",
      detail: `En provbatch på ${f(L.sample)}. Mikael tar in Åker & Kvarn.`,
      binds: "Inget gentemot Mikael.",
    },
  },
  mandateText: {
    inget: "Behåll alla samtal med Mikael själv",
    grans: "Ge Samira mandat att ringa Mikael och justera receptet, högst 10 000 kr i nya kostnader",
    fritt: "Ge Samira fria händer att få smaken rätt",
  },
  warning: [
    "Tisdag 16.40. Samira ringer från provköket.",
    "– Blindtestet: sju av tio kände skillnad. Den frysta råvaran ger en beskare smak. Mikael räknar med de nya hinkarna på fredag.",
    "– Jag kan justera kryddningen och göra en ny batch till tisdag. Men jag får inte ringa honom.",
  ],
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      c.add({ id: "L3-A-1-spec", day: 1, amount: kr(-L.newSpec), label: "Ny receptur och testbatch med fryst råvara", status: "avtalat", cause: "offer" });
      const p = c.promise("Mikael", "hinkar med ny specifikation till fredag dag 8");
      if (w.extOk) {
        c.say(8, "Mikael smakade de nya hinkarna på genomgången och behöll produkten i sortimentet.", "offer");
        c.rel("motpart", 2, "Du löste det han bad om, i tid.", "offer");
        c.settle(p, "hållet");
        c.proof("Jämn specifikation: samma smak i blindtest med fryst råvara");
        c.flag("ny-spec");
        c.move("hela");
      } else if (k.truth === false) {
        c.say(1, "Du visste att den frysta råvaran smakade annorlunda. Samira justerade kryddningen innan batchen.", "action:kontroll");
        c.add({ id: "L3-A-4-extrabatch", day: 4, amount: kr(-L.extraBatch), label: "Extra testbatch med justerad kryddning", status: "avtalat", cause: "action:kontroll" });
        c.say(8, "Mikael smakade de justerade hinkarna och behöll produkten.", "offer");
        c.rel("motpart", 1, "Leveransen kom och höll.", "offer");
        c.settle(p, "hållet");
        c.flag("ny-spec");
        c.move("hela");
      } else if (mandate === "grans") {
        c.add({ id: "L3-A-6-justerad", day: 6, amount: kr(-L.adjusted), label: "Justerad kryddning, ny testbatch", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, "Samira såg blindtestet och ringde Mikael samma kväll. Hon lovade justerade hinkar till tisdag dag 12.", "mandate");
        c.medal("Tidigt besked");
        c.medal("Mandat som höll");
        c.say(12, "Mikael smakade de justerade hinkarna och behöll produkten på prov en månad.", "mandate");
        c.settle(p, "omförhandlat");
        c.flag("ny-spec");
        c.move("mindre");
      } else if (mandate === "fritt") {
        c.add({ id: "L3-A-6-batcher", day: 6, amount: kr(-L.twoBatches), label: "Två nya testbatcher och en smakpanel, beställt av Samira", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, `Samira beställde två nya testbatcher och en smakpanel för ${f(L.twoBatches)}. Ingen hade satt någon beloppsgräns.`, "mandate");
        c.medal("Tidigt besked");
        c.say(8, "Mikael smakade den bästa av batcherna och behöll produkten.", "mandate");
        c.settle(p, "omförhandlat");
        c.flag("ny-spec");
        c.move("hela");
      } else if (c.lateCall) {
        c.say(5, "Du ringde Mikael på tisdagskvällen och bad om en vecka till. Han flyttade genomgången men tog in Åker & Kvarns produkt som reserv.", "choice:warning");
        c.rel("motpart", -1, "Han fick veta det tre dagar före sin genomgång.", "choice:warning");
        c.settle(p, "omförhandlat");
        c.move("mindre");
      } else {
        c.say(8, "Mikael smakade de nya hinkarna på genomgången. Han tog bort produkten ur sortimentet.", "mandate");
        c.rel("motpart", -3, "Han stod med en produkt som inte höll inför sin egen chef.", "mandate");
        c.rel("specialist", -1, "Samira hade sett blindtestet men fick inte agera.", "mandate");
        c.settle(p, "brutet");
        c.flag("ur-sortiment");
        c.move("annan");
      }
    } else if (offer === "B") {
      c.add({ id: "L3-B-4-odlare", day: 4, amount: kr(-L.twoGrowers), label: "Råvara från två odlare, merkostnad", status: "avtalat", cause: "offer" });
      const p = c.promise("Mikael", "jämnare smak från nästa leverans");
      c.say(8, w.extOk ? "Mikael noterade att smaken var jämnare. Han behåller produkten tills vidare." : "Smaken varierade fortfarande något. Mikael ger er en månad till.", "offer");
      c.rel("motpart", 1, "Du lovade det du kunde hålla.", "offer");
      c.settle(p, "hållet");
      c.move("mindre");
    } else {
      c.add({ id: "L3-C-1-prov", day: 1, amount: kr(-L.sample), label: "Provbatch av insatsvara åt förädlaren", status: "avtalat", cause: "offer" });
      c.say(1, "Du sa till Mikael att ni pausar. Han tog in Åker & Kvarns produkt.", "offer");
      c.say(6, "Lars Holm på Holms Förädling fick provbatchen. Han bad om ett möte fredag dag 8.", "offer");
      c.flag("insatsvara");
      c.move("annan");
    }
  },
  deal: {
    who: { name: "Lars Holm", role: "vd för Holms Förädling" },
    title: "En insatsvara i stor volym, med lång betalning",
    intro: (o) => [
      "Fredag dag 8, klockan 13.30. Lars Holm förädlar färdigrätter åt tre kedjor. Han har provat er bas.",
      o.offer === "C" ? "– Basen fungerar i våra grytor. Jag vill ha den i volym." : "– Mikael sa att ni kan leverera jämnt. Jag behöver en bas till våra grytor.",
      `Han erbjuder ett avtal på tolv månader: ${L.kg} kilo i månaden à ${f(L.kgPrice)} per kilo, ${f(L.kg * L.kgPrice)} i månaden. Betalning 45 dagar efter leverans. Första leveransen onsdag dag 13.`,
      `Råvaran till första leveransen kostar ${f(L.kg * L.kgCost)} och betalas måndag dag 11.`,
    ],
    options: (): DealOption[] => [
      {
        id: "a",
        label: `Teckna tolv månader: ${L.kg} kilo i månaden, 45 dagars betalning`,
        detail: `Råvara ${f(L.kg * L.kgCost)} måndag dag 11. Första betalningen kommer om sju veckor.`,
        binds: `${L.kg} kilo insatsvara i månaden till Holms Förädling i tolv månader.`,
        available: true,
        control: "Lars bestämmer volymen i tolv månader. Ni köper råvara till varje leverans innan han betalar den förra.",
      },
      {
        id: "b",
        label: `Motbud: ${L.kgSmall} kilo i månaden och 30 dagars betalning`,
        detail: `Råvara ${f(L.kgSmall * L.kgCost)} måndag dag 11. Lars lär fråga Mikael om er.`,
        binds: `${L.kgSmall} kilo i månaden till Holms Förädling.`,
        available: true,
      },
      {
        id: "c",
        label: "Tacka nej och stanna i restaurangprodukten",
        detail: "Inga nya åtaganden.",
        binds: "Inget.",
        available: true,
      },
    ],
    counterAccepted: (o) => o.offer === "C" || o.motpartTrust >= 2,
    resolve(c, choice, o) {
      if (choice === "a") {
        c.add({ id: "L3-D-11-ravara", day: 11, amount: kr(-L.kg * L.kgCost), label: "Råvara till Holms Förädling, första leveransen", status: "avtalat", cause: "choice:deal" });
        c.say(13, `Första leveransen på ${L.kg} kilo gick till Holms Förädling. Fakturan på ${f(L.kg * L.kgPrice)} betalas om 45 dagar.`, "choice:deal");
        c.receivable(`Holms Förädling, ${L.kg} kilo`, kr(L.kg * L.kgPrice), 60);
        // Andra leveransen: råvaran betalas innan den första fakturan är betald.
        c.add({ id: "L3-D-41-ravara2", day: 41, amount: kr(-L.kg * L.kgCost), label: "Råvara till Holms Förädling, andra leveransen", status: "avtalat", cause: "choice:deal" });
        c.receivable(`Holms Förädling, andra leveransen ${L.kg} kilo`, kr(L.kg * L.kgPrice), 88);
        c.bind(`${L.kg} kilo insatsvara i månaden till Holms Förädling i tolv månader, 45 dagars betalning`);
        c.flag("holm");
        if (c.hasFlag("ensamratt")) c.say(12, "Jonas Wik frågar om insatsvaran räknas in i ensamrätten. Avtalet säger inget om insatsvaror.", "choice:deal");
      } else if (choice === "b") {
        if (o.offer === "C" || o.motpartTrust >= 2) {
          c.say(11, "Lars godtog motbudet.", "choice:deal");
          c.add({ id: "L3-D-11-ravara", day: 11, amount: kr(-L.kgSmall * L.kgCost), label: "Råvara till Holms Förädling, första leveransen", status: "avtalat", cause: "choice:deal" });
          c.say(13, `Första leveransen på ${L.kgSmall} kilo gick till Holms Förädling.`, "choice:deal");
          c.receivable(`Holms Förädling, ${L.kgSmall} kilo`, kr(L.kgSmall * L.kgPrice), 43);
          c.add({ id: "L3-D-41-ravara2", day: 41, amount: kr(-L.kgSmall * L.kgCost), label: "Råvara till Holms Förädling, andra leveransen", status: "avtalat", cause: "choice:deal" });
          c.receivable(`Holms Förädling, andra leveransen ${L.kgSmall} kilo`, kr(L.kgSmall * L.kgPrice), 71);
          c.bind(`${L.kgSmall} kilo insatsvara i månaden till Holms Förädling`);
          c.flag("holm");
        } else {
          c.say(11, "Lars ringde Mikael. Efter samtalet ville han bara ha hela volymen.", "choice:deal");
        }
      } else {
        c.say(11, "Du tackade nej. Lars sa att han hör av sig om tre månader.", "choice:deal");
      }
    },
  },
  requests: [
    {
      id: "livsmedelskontroll",
      day: 6,
      from: "Kommunens livsmedelsinspektör",
      role: "miljöförvaltningen",
      text: [
        "Onsdag 08.20. Ett mejl från miljöförvaltningen.",
        "– Vi gör en uppföljande kontroll av provköket tisdag dag 12. Er HACCP-plan beskriver den gamla råvaran och de gamla leverantörerna. Uppdatera den före kontrollen.",
      ],
      options: [
        { id: "uppdatera", label: "Uppdatera HACCP-planen nu med en konsult", detail: `${f(L.haccp)}, betalas måndag dag 11. Samira lägger en dag.` },
        { id: "senare", label: "Uppdatera planen efter kontrollen", detail: "Ingen kostnad nu." },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "uppdatera") {
          c.say(6, "Du bokade konsulten.", "choice:request");
          c.add({ id: "L3-R-11-haccp", day: 11, amount: kr(-L.haccp), label: "Konsult, uppdaterad HACCP-plan", status: "avtalat", cause: "choice:request" });
          c.say(12, "Kontrollen gick utan anmärkning.", "choice:request");
          c.flag("haccp");
        } else {
          c.say(reply ? 6 : 7, reply ? "Du svarade att planen uppdateras efter kontrollen." : "Mejlet från miljöförvaltningen blev liggande.", "choice:request");
          c.say(12, "Inspektören skrev en avvikelse: HACCP-planen stämde inte med verksamheten. En uppföljande kontroll debiteras per timme.", "choice:request");
          c.add({ id: "L3-R-13-kontroll", day: 13, amount: kr(-L.reinspection), label: "Avgift för uppföljande kontroll, två timmar", status: "avtalat", cause: "choice:request", known: 12 });
          c.rel("specialist", -1, "Samira fick visa inspektören en plan hon visste var inaktuell.", "choice:request");
        }
      },
    },
  ],
  review: [
    "Är 36 000 kr i månaden en rimlig lön för en produktionsledare i ett litet livsmedelsbolag, och är 650 kr i timmen rimligt för en konsult?",
    "Är 18 procent av årslönen ett rimligt arvode för en rekryteringsfirma, och är tre månaders uppsägningstid vanligt för den här rollen?",
    "Är det rimligt att en grossist tar bort en produkt efter en sortimentsgenomgång på grund av ojämn smak, och med vilken framförhållning?",
    "Är 85 kr per kilo och 45 dagars betalning rimligt för en insatsvara till en förädlare?",
    "Stämmer bilden av kommunens livsmedelskontroll: uppföljande kontroll vid avvikelse som debiteras per timme?",
    "Är ett blindtest med tio personer för 4 000 kr ett rimligt sätt att avgöra en specifikationsändring?",
  ],
};

// ------------------------------------------------------------------
// Digitalt beslutsstöd: när demon möter säsongsskiftet
// ------------------------------------------------------------------

const D = {
  start: 90000,
  monday: { label: "Molntjänst, licenser och revisor", amount: 21000, payee: "leverantörerna" },
  running: { label: "Molntjänst, licenser och försäkring", amount: 8500 },
  inflow: { label: "Betald workshop hos en grossist", amount: 20000, payer: "Grossisten" },
  bridge: 30000,
  kontroll: 0,
  mlConsultant: 26400, // 24 timmar à 1 100 kr
  mlExtra: 17600,
  evaluation: 8000,
  pilot: 90000,
  pilotSmall: 45000,
  counter: 60000,
  license: 8000,
  recruiter: 45000,
  ad: 4000,
};

function pilotAmount(o: WeekSummary): number {
  return o.flags.includes("exklusiv-kampanj") ? D.pilotSmall : D.pilot;
}

const digital: TrackDef = {
  id: "digital",
  name: "Digitalt beslutsstöd",
  tagline: "Planeringsstöd för lager och bemanning hos grossister",
  teaser: "Modellen slår fel vid säsongsskiftet. Ledningsgruppen fattar beslut om införande på fredag.",
  pOk: 0.5,
  econ: D,
  baseFor: (flags) => (flags.includes("forstudie") ? { inflow: { label: "Förstudien, slutbetalning", amount: 60000, payer: "Kunden" } } : {}),
  onStart: stugvecka,
  motpart: { name: "Petra", role: "planerare hos kunden" },
  specialist: { name: "Teo", role: "dataingenjör", pron: "han" },
  competitor: "Siktlinje",
  slot: "punkten på ledningsgruppens agenda",
  extAssumption: "Att felet vid säsongsskiftet beror på datan och inte på modellen",
  extOkText: "Felet satt i datan: nya artiklar saknade historik och gick att koppla till liknande artiklar.",
  extBadText: "Felet satt i modellen: den klarade inte skiftet ens med historik.",
  opening: [
    "Klockan är 13.48, torsdag i vecka 5. Om tolv minuter börjar styrelsemötet.",
    "Teo har kört modellen på förra årets säsongsskifte. När nya säsongsartiklar kommer in slår den fel med 30 procent mer än kundens egen prognos. Henriks ledningsgrupp fattar beslut om införande fredag dag 8. Petra vill visa demon ändå. Hon behöver veta före klockan 16 vad du kan lova.",
    "Teo har satt upp två kurvor bredvid varandra. Vid vecka 36 går de isär.",
    "– En demo kan övertyga och ändå falla i drift, säger han. Det här är stället.",
  ],
  hint: {
    ok: "Teo: – Nya artiklar saknar historik. Jag tror att det är datan, inte modellen. Men det är en gissning.",
    bad: "Teo: – Felet finns även för artiklar med historik. Jag tror att modellen inte klarar skiftet.",
  },
  kontroll: {
    label: "Låt Teo köra modellen på två tidigare säsongsskiften",
    ok: "Teo återkommer 15.20. Felet försvinner när nya artiklar får historik från liknande artiklar. Det är datan.",
    bad: "Teo återkommer 15.20. Felet finns kvar även med historik. Det är modellen.",
  },
  motpartCall: "Petra svarar direkt. – Kan ni visa en rättad modell på fredag får vi ett ja. Annars blir det Siktlinje eller ingenting i år.",
  afterFour: "ML-konsulten vill ha uppdraget bekräftat i telefon efter klockan 16.",
  offers: {
    A: {
      label: "Lova Petra en rättad modell till ledningsgruppen fredag dag 8",
      detail: `ML-konsult i tre dagar: ${f(D.mlConsultant)}, betalas måndag. Du behöver ringa konsulten efter 16.`,
      binds: "Ett löfte om en modell som klarar säsongsskiftet.",
    },
    B: {
      label: "Visa felet öppet och föreslå att säsongsskiftet planeras manuellt",
      detail: "Ingen kostnad. Ett mindre införande.",
      binds: "Ett smalare införande med en manuell rutin.",
    },
    C: {
      label: "Pausa beslutet och kör en utvärdering med ett stoppkriterium",
      detail: `${f(D.evaluation)} i beräkningstid. Ni skriver i förväg vilket fel som får er att sluta.`,
      binds: "Ett stoppkriterium som ni har lovat att följa.",
    },
  },
  mandateText: {
    inget: "Behåll alla kontakter med Petra själv",
    grans: "Ge Teo mandat att ändra fredagens upplägg med Petra, högst 10 000 kr i nya kostnader",
    fritt: "Ge Teo fria händer att få modellen klar",
  },
  warning: [
    "Tisdag 16.40. Teo skriver i chatten.",
    "”Konsulten har hittat felet. Det sitter i modellen, inte i datan. Det går inte att rätta till fredag. Petra har redan skickat ut agendan.”",
    "”Jag kan föreslå en version utan säsongsartiklar. Men jag får inte prata med Petra om upplägget.”",
  ],
  resolve(c: Ctx) {
    const { world: w, k, offer, mandate } = c;
    if (offer === "A") {
      c.add({ id: "D3-A-4-konsult", day: 4, amount: kr(-D.mlConsultant), label: "ML-konsult, tre dagar", status: "avtalat", cause: "offer" });
      const p = c.promise("Petra", "rättad modell till ledningsgruppen fredag dag 8");
      if (w.extOk) {
        c.say(8, "Ledningsgruppen såg modellen klara förra årets säsongsskifte. Henrik vill gå vidare till införande.", "offer");
        c.rel("motpart", 2, "Hon fick ett ja i ledningsgruppen.", "offer");
        c.settle(p, "hållet");
        c.proof("Modellen klarar säsongsskiftet i efterhandstest");
        c.flag("skifte-lost");
        c.move("hela");
      } else if (k.truth === false) {
        c.say(1, "Du visste att felet satt i modellen. Du sa det till Petra samma kväll, och hon flyttade punkten till vecka 7.", "action:kontroll");
        c.settle(p, "omförhandlat");
        c.move("mindre");
      } else if (mandate === "grans") {
        c.say(5, "Teo såg att felet satt i modellen. Han ringde Petra och föreslog att visa resultatet utan säsongsartiklar.", "mandate");
        c.medal("Tidigt besked");
        c.medal("Mandat som höll");
        c.say(8, "Ledningsgruppen godkände ett införande för kampanjer. Säsongsskiftet planeras manuellt tills vidare.", "mandate");
        c.settle(p, "omförhandlat");
        c.flag("smalt-inforande");
        c.move("mindre");
      } else if (mandate === "fritt") {
        c.add({ id: "D3-A-6-konsult", day: 6, amount: kr(-D.mlExtra), label: "ML-konsult, två dagar till, beställt av Teo", status: "bokfört", cause: "mandate", known: 5 });
        c.say(5, `Teo förlängde konsulten två dagar för ${f(D.mlExtra)}. Ingen hade satt någon beloppsgräns. Modellen blev bättre, men inte klar.`, "mandate");
        c.medal("Tidigt besked");
        c.say(8, "Ledningsgruppen sköt beslutet till vecka 9.", "mandate");
        c.settle(p, "omförhandlat");
        c.move("vantar");
      } else if (c.lateCall) {
        c.say(5, "Du ringde Petra på tisdagskvällen. Hon strök punkten från fredagens agenda.", "choice:warning");
        c.rel("motpart", -1, "Hon fick dra tillbaka en punkt hon drivit i en månad.", "choice:warning");
        c.settle(p, "omförhandlat");
        c.move("vantar");
      } else {
        c.say(8, "Petra visade demon. En controller i ledningsgruppen frågade om säsongsartiklarna. Teo fick svara att felet var känt.", "mandate");
        c.rel("motpart", -3, "Hon fick höra i ledningsgruppen att felet var känt.", "mandate");
        c.rel("specialist", -1, "Teo fick svara för något han hade varnat för.", "mandate");
        c.settle(p, "brutet");
        c.flag("demo-foll");
        c.move("vantar");
      }
    } else if (offer === "B") {
      const p = c.promise("Petra", "felet och en manuell rutin för säsongsskiftet till fredag dag 8");
      c.say(8, "Ledningsgruppen godkände ett smalare införande: kampanjer med modellen, säsongsskiftet manuellt.", "offer");
      c.rel("motpart", 1, "Du sa hur det låg till.", "offer");
      c.settle(p, "hållet");
      c.flag("smalt-inforande");
      c.move("mindre");
    } else {
      c.add({ id: "D3-C-1-utvardering", day: 1, amount: kr(-D.evaluation), label: "Beräkningstid, utvärdering med stoppkriterium", status: "avtalat", cause: "offer" });
      const p = c.promise("Petra", "utvärdering med stoppkriterium tisdag dag 12");
      c.say(1, "Petra strök punkten från ledningsgruppens agenda.", "offer");
      c.say(12, w.extOk ? "Utvärderingen klarade stoppkriteriet. Felet sitter i datan och går att rätta." : "Utvärderingen nådde stoppkriteriet. Ni slutar med säsongsprognosen och behåller kampanjprognosen.", "offer");
      c.settle(p, "hållet");
      c.proof("Utvärdering med i förväg bestämt stoppkriterium genomförd");
      c.flag(w.extOk ? "skifte-lost" : "stopp-sasong");
      c.move("vantar");
    }
  },
  deal: {
    who: { name: "Maria Ek", role: "logistikchef på Norrhandel, en annan grossist" },
    title: "En andra kund, om avtalen tillåter",
    intro: (o) => [
      "Fredag dag 8, klockan 14.00. Maria Ek har bett om ett möte.",
      o.flags.includes("monter") ? "– Vi pratade i er monter på Logistikdagarna. Jag har tänkt på det sedan dess." : "– Jag har hört talas om er från en kollega.",
      o.flags.includes("exklusiv-kampanj")
        ? `– Jag förstår att kampanjprognosen är bunden till en annan kund. Då vill jag ha bemanningsdelen. Betald pilot, ${f(pilotAmount(o))}.`
        : `Hon erbjuder en betald pilot på ${f(pilotAmount(o))} för kampanj- och bemanningsprognos.`,
      o.flags.includes("teo-slutar") ? "– Vem bygger det här om er dataingenjör slutar?" : "Siktlinje har erbjudit Norrhandel samma sak gratis.",
    ],
    options: (o): DealOption[] => [
      {
        id: "a",
        label: `Ta piloten: ${f(pilotAmount(o))} till fast pris`,
        detail: `Hälften måndag dag 11, hälften när piloten är klar.`,
        binds: "En pilot med leverans i vecka 9–12.",
        available: true,
      },
      {
        id: "b",
        label: `Motbud: pilot ${f(D.counter)} och licens ${f(D.license)} i månaden efter piloten`,
        detail: "Maria lär fråga Petra om er först.",
        binds: "En pilot och en löpande licens från vecka 13.",
        available: !o.flags.includes("exklusiv-kampanj"),
        why: o.flags.includes("exklusiv-kampanj") ? "Licensen skulle omfatta kampanjprognosen, som är exklusiv för en annan kund." : undefined,
      },
      {
        id: "c",
        label: "Tacka nej och fokusera på den första kunden",
        detail: "Inga nya åtaganden.",
        binds: "Inget.",
        available: true,
      },
    ],
    counterAccepted: (o) => (o.flags.includes("monter") || o.motpartTrust >= 2) && !o.flags.includes("teo-slutar"),
    resolve(c, choice, o) {
      const amount = pilotAmount(o);
      if (choice === "a") {
        c.add({ id: "D3-D-11-pilot", day: 11, amount: kr(amount / 2), label: "Norrhandel, pilot första delen", status: "avtalat", cause: "choice:deal" });
        c.say(11, `Norrhandels första ${f(amount / 2)} kom in.`, "choice:deal");
        c.receivable("Norrhandel, pilot andra delen", kr(amount / 2), 39);
        c.bind("Pilot hos Norrhandel med leverans i vecka 9–12");
        c.flag("norrhandel");
      } else if (choice === "b") {
        if ((o.flags.includes("monter") || o.motpartTrust >= 2) && !o.flags.includes("teo-slutar")) {
          c.say(11, "Maria frågade Petra. Hon godtog piloten med licens.", "choice:deal");
          c.add({ id: "D3-D-11-pilot", day: 11, amount: kr(D.counter / 2), label: "Norrhandel, pilot första delen", status: "avtalat", cause: "choice:deal" });
          c.receivable("Norrhandel, pilot andra delen", kr(D.counter / 2), 39);
          c.bind(`Licens till Norrhandel, ${f(D.license)} i månaden från vecka 13`);
          c.flag("norrhandel");
          c.flag("licens");
          c.proof("Första licensavtalet: återkommande intäkt från en andra kund");
        } else {
          c.say(11, "Maria frågade Petra. Hon ville inte binda sig till en licens än.", "choice:deal");
        }
      } else {
        c.say(11, "Du tackade nej. Maria sa att Siktlinje får visa sin version.", "choice:deal");
      }
    },
  },
  requests: [
    {
      id: "teo-optioner",
      day: 6,
      from: "Teo",
      role: "dataingenjör",
      text: [
        "Onsdag 15.30. Teo stannar i dörren.",
        "– Jag har varit med sedan början. Jag vill ha en del av bolaget. Personaloptioner, två procent, fyra års intjänande. Jag vill ha svar innan vi pratar lön i vecka 9.",
      ],
      options: [
        { id: "ja", label: "Ge Teo två procent i personaloptioner", detail: "Ingen kostnad nu. Hedvig behöver godkänna det på nästa styrelsemöte." },
        { id: "senare", label: "Säg att ni tar det i vecka 9", detail: "Teo väntar." },
      ],
      when: (c) => !c.hasFlag("teo-slutar"),
      resolve(c, reply) {
        if (reply === "ja") {
          c.say(6, "Du sa ja. Teo skakade hand och gick tillbaka till sin skärm.", "choice:request");
          c.rel("specialist", 2, "Han fick en del av det han bygger.", "choice:request");
          c.bind("Personaloptioner till Teo: två procent, fyra års intjänande");
          c.flag("teo-optioner");
        } else if (reply === "senare") {
          c.say(6, "– Vecka 9, säger Teo. Då har jag ett annat erbjudande att jämföra med.", "choice:request");
          c.rel("specialist", -1, "Han fick vänta på ett svar han bett om länge.", "choice:request");
        } else {
          c.say(7, "Teo frågade inte igen.", "choice:request");
          c.rel("specialist", -2, "Han fick inget svar.", "choice:request");
        }
      },
    },
    {
      id: "rekrytering",
      day: 6,
      until: "sasong-1.2", // ersatt av rekryteringen i recruit.ts
      from: "Rekryteringsfirman",
      role: "rekryterare inom data och analys",
      text: [
        "Onsdag 10.00. En rekryterare ringer.",
        `– Vi har en dataingenjör som kan börja i vecka 10. Vårt arvode är ${f(D.recruiter)}, hälften vid uppdrag. Annars kan ni annonsera själva och hoppas.`,
      ],
      options: [
        { id: "firma", label: "Anlita rekryteringsfirman", detail: `${f(D.recruiter / 2)} måndag dag 11, resten vid anställning.` },
        { id: "annons", label: "Annonsera själv", detail: `${f(D.ad)} för annonsen. Det tar längre tid.` },
      ],
      when: (c) => c.hasFlag("teo-slutar"),
      resolve(c, reply) {
        if (reply === "firma") {
          c.say(6, "Du anlitade rekryteringsfirman.", "choice:request");
          c.add({ id: "D3-R-11-rekrytering", day: 11, amount: kr(-D.recruiter / 2), label: "Rekryteringsfirma, första delen", status: "avtalat", cause: "choice:request" });
          c.say(13, "Rekryteraren har två kandidater på intervju i vecka 7.", "choice:request");
          c.flag("rekrytering");
        } else if (reply === "annons") {
          c.say(6, "Du lade ut en annons.", "choice:request");
          c.add({ id: "D3-R-7-annons", day: 7, amount: kr(-D.ad), label: "Platsannons", status: "avtalat", cause: "choice:request" });
          c.say(13, "Annonsen gav fyra ansökningar. Ingen har arbetat med prognoser.", "choice:request");
        } else {
          c.say(7, "Rekryteraren ringde inte igen.", "choice:request");
        }
      },
    },
  ],
  review: [
    "Är 46 000 kr i månaden en rimlig lön för en dataingenjör i ett litet bolag i Göteborg?",
    "Är 18 procent av årslönen ett rimligt arvode för en rekryteringsfirma, och är tre månaders uppsägningstid vanligt för den här rollen?",
    "Är 1 100 kr i timmen rimligt för en ML-konsult, och kan tre dagar räcka för att rätta ett fel vid säsongsskiften?",
    "Är personaloptioner på två procent med fyra års intjänande ett rimligt krav från den första anställda?",
    "Är ett rekryteringsarvode på 45 000 kr för en dataingenjör en rimlig storleksordning?",
  ],
};

export const KAPITEL3: Record<TrackId, TrackDef> = { livsmedel, medtech, digital };

export const KAPITEL3_INFO: ChapterInfo = {
  n: 3,
  title: "Motbevis",
  weeks: "vecka 5–6",
  theme: "Vad gör du när ett test visar att något inte håller?",
  hedvigAway: [],
  hedvigAwayText: "",
  requests: [
    {
      id: "alex-stoppdatum",
      day: 6,
      from: "Alex",
      role: "din partner",
      text: [
        "Onsdag 21.10. Alex sitter på sängkanten.",
        "– Har du ett datum då du bestämmer om det här bär? Jag vill veta när vi pratar om det igen.",
      ],
      options: [
        { id: "datum", label: "Sätt ett stoppdatum: ingen betalande kund för fortsättningen före vecka 12, då tar du en anställning", detail: "Ett löfte till Alex och till dig själv." },
        { id: "vet-inte", label: "Säg att du inte vet än", detail: "Det är sant." },
      ],
      when: (c) => !c.hasFlag("privat-lan"),
      resolve(c, reply) {
        if (reply === "datum") {
          c.say(6, "Ni skrev upp vecka 12 i kalendern på kylskåpet.", "choice:request");
          c.rel("alex", 1, "Ni har ett datum att prata om.", "choice:request");
          c.bind("Stoppdatum vecka 12: utan betalande kund tar du en anställning");
          c.flag("stoppdatum");
        } else if (reply === "vet-inte") {
          c.say(6, "– Okej, säger Alex. Men jag frågar igen.", "choice:request");
        } else {
          c.say(7, "Alex frågade inte igen den veckan.", "choice:request");
          c.rel("alex", -1, "Hen fick inget svar.", "choice:request");
        }
      },
    },
    {
      id: "alex-sparkonto",
      day: 6,
      from: "Alex",
      role: "din partner",
      text: [
        "Onsdag 21.10. Alex har öppnat banken i telefonen.",
        "– Pengarna du lånade från sparkontot. När kommer de tillbaka? Vi behöver dem till bilen i vår.",
      ],
      options: [
        { id: "lova", label: "Lova att bolaget betalar tillbaka i vecka 9", detail: "Ett löfte med ett datum." },
        { id: "plan", label: "Föreslå att ni gör en plan tillsammans", detail: "Ingen tidpunkt än." },
      ],
      when: (c) => c.hasFlag("privat-lan"),
      resolve(c, reply) {
        if (reply === "lova") {
          c.say(6, "Du lovade att bolaget betalar tillbaka i vecka 9.", "choice:request");
          c.bind("Lånet från sparkontot betalas tillbaka i vecka 9");
        } else if (reply === "plan") {
          c.say(6, "Ni bestämde att sätta er med siffrorna på söndag.", "choice:request");
          c.rel("alex", 1, "Ni gör det tillsammans.", "choice:request");
        } else {
          c.say(7, "Alex frågade inte igen. Bankappen var öppen på köksbordet på morgonen.", "choice:request");
          c.rel("alex", -2, "Hushållets pengar används utan att ni pratar om det.", "choice:request");
        }
      },
    },
    {
      id: "hedvig-liv",
      day: 7,
      from: "Hedvig Marklund",
      role: "styrelseordförande och delägare",
      text: [
        "Torsdag 08.30. Hedvig mejlar.",
        "– Liv Norén kan tänka sig att sitta i styrelsen. Hon har drivit två bolag och samordnar ett syndikat av affärsänglar. Jag vill ha ditt svar före lunch.",
      ],
      options: [
        { id: "ja", label: "Säg ja till Liv som ledamot", detail: "Erfarenhet och kontakter i styrelsen." },
        { id: "mote", label: "Be att få träffa Liv först", detail: "Det tar en vecka till." },
      ],
      when: () => true,
      resolve(c, reply) {
        if (reply === "ja") {
          c.say(7, "Du svarade ja. Hedvig kallar till extra bolagsstämma i vecka 7.", "choice:request");
          c.rel("hedvig", 1, "Du litade på hennes förslag.", "choice:request");
          c.bind("Liv Norén föreslagen som ledamot");
          c.flag("liv-ledamot");
        } else if (reply === "mote") {
          c.say(7, "Hedvig bokade en lunch med Liv i vecka 7.", "choice:request");
        } else {
          c.say(7, "Hedvig fick inget svar före lunch.", "choice:request");
          c.rel("hedvig", -1, "Hon bad om ett svar och fick inget.", "choice:request");
        }
      },
    },
  ],
};
