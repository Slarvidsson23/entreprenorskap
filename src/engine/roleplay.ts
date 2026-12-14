/**
 * Rollövningen "Pengar, kontroll och nästa bevis". En fristående scen ur medicintekniks kapitel 3:
 * Liv Noréns syndikat erbjuder pengar mot styrelseplats och vetorätt. Två sidor är spelbara
 * (grundaren och Liv). Fyra andra perspektiv får eget underlag och låser en bedömning.
 *
 * Allt är deterministiskt: samma frö ger samma dolda gränser och samma 90 dagar.
 * Pengar i öre. Dag 0 är mötet. Likviddagen är dag 14.
 */
import { formatKr, kr, rng, type Ore } from "./core";

export type RoleId = "grundare" | "liv" | "angel" | "medinvesterare" | "innovationsstod" | "styrelse" | "ledare";
export const PLAYABLE: RoleId[] = ["grundare", "liv"];
export const OBSERVERS: RoleId[] = ["angel", "medinvesterare", "innovationsstod", "styrelse", "ledare"];

/** Det som kan förhandlas. "original" är Livs erbjudande som det står. */
export type Point = "information" | "etapper" | "reserverat" | "original" | "avsta";
export type LivNeed = "rekrytering" | "nasta-runda" | "insyn";
export type FounderNeed = "anstallning" | "kontroll" | "tid";

export const AMOUNT = kr(1_500_000);
export const STAKE_PPM = 200_000; // 20 %
export const START_CASH = kr(150_000);
export const MONTHLY_COST = kr(70_000);
export const COLLEAGUE = kr(55_000); // en regulatorisk kollega till Amal, per månad med avgifter
export const EVALUATION = kr(40_000);

export interface RoleWorld {
  seed: number;
  livNeed: LivNeed; // vad syndikatet måste ha för att gå in
  founderNeed: FounderNeed; // vad grundaren inte kan släppa
  evalPasses: boolean; // klarar den kliniska utvärderingen sitt kriterium på dag 45?
  overrun: boolean; // går konstruktionsbyrån över budget i vecka 6?
}

export function roleWorld(seed: number): RoleWorld {
  const r = rng(seed * 7919 + 31);
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  return {
    seed,
    livNeed: pick<LivNeed>(["rekrytering", "nasta-runda", "insyn"]),
    founderNeed: pick<FounderNeed>(["anstallning", "kontroll", "tid"]),
    evalPasses: r() < 0.65,
    overrun: r() < 0.5,
  };
}

export const ROLE_NAMES: Record<RoleId, string> = {
  grundare: "Grundaren",
  liv: "Liv Norén, syndikatet",
  angel: "Aktiv affärsängel",
  medinvesterare: "Mindre medinvesterare",
  innovationsstod: "Innovationsstöd",
  styrelse: "Styrelseledamot",
  ledare: "Erfaren företagsledare",
};

/** Underlaget alla ser. */
export const SHARED: string[] = [
  "Bolaget utvecklar ett mätverktyg för rehabilitering. Ett första användartest hos Nordrehab är gjort: åtta av tio patienter genomförde övningarna med verktyget.",
  "Kassan är 150 000 kr. Bolaget kostar ungefär 70 000 kr i månaden.",
  "Planen för de kommande tre månaderna: teknisk dokumentation för CE-märkning, en klinisk utvärdering för 40 000 kr med beslut dag 45, och en regulatorisk kollega till Amal från vecka 4, 55 000 kr i månaden.",
  "Liv Noréns syndikat erbjuder 1 500 000 kr för 20 procent av bolaget. Det värderar bolaget till 7 500 000 kr efter investeringen. Villkor: en plats i styrelsen och vetorätt över budget, nya anställningar och nästa kapitalrunda. Pengarna kommer på likviddagen, dag 14.",
];

/** Det bara en roll ser. Grundarens och Livs kort beror på fröet; det är deras dolda gränser. */
export function privateCard(role: RoleId, w: RoleWorld): string[] {
  switch (role) {
    case "grundare":
      return [
        "Din privata gräns: du har 40 000 kr kvar i hushållets buffert och har lovat Alex att inte låna mer av den.",
        w.founderNeed === "anstallning"
          ? "Ditt största tidsberoende: Amal är den enda som kan skriva den tekniska dokumentationen. Hon har sagt att hon slutar om hon inte får en kollega före vecka 4. Ingen utomstående får kunna stoppa den anställningen."
          : w.founderNeed === "kontroll"
            ? "Det du inte vill släppa: att en enda investerare kan stoppa nästa kapitalrunda. Du har sett ett bolag låsas när en tidig investerare inte ville bli utspädd."
            : "Ditt största tidsberoende: kassan räcker i två månader. Utan pengar före dag 60 måste du säga upp konsulten och skjuta CE-märkningen ett halvår.",
      ];
    case "liv":
      return [
        "Ditt mandat från syndikatet: upp till 1 500 000 kr i den här rundan. Du ska kunna förklara för sju medlemmar varför pengarna är skyddade.",
        w.livNeed === "rekrytering"
          ? "Det syndikatet måste ha: skydd mot att pengarna går till dyra anställningar innan produkten är verifierad. Syndikatet förlorade 800 000 kr på ett bolag som anställde fem personer före sitt första test. Utbetalning i etapper räcker också."
          : w.livNeed === "nasta-runda"
            ? "Det syndikatet måste ha: rätt att säga nej till nästa kapitalrunda om den sker till lägre värdering. Budget och anställningar kan ni släppa."
            : "Det syndikatet måste ha: insyn. En plats i styrelsen eller som observatör, och en månadsrapport. Vetorätten är förhandlingsbar.",
        "Om ni inte kommer överens: syndikatet möts igen om sex veckor. Två andra bolag konkurrerar om samma pengar.",
      ];
    case "angel":
      return [
        "Du är Ester Berglund, tidigare laboratoriechef. Du kan gå in med 200 000 kr på samma villkor som syndikatet, eller vänta.",
        "Du har två timmar att läsa testprotokollet. Du kan erbjuda en introduktion till en klinikchef i Region Uppsala.",
        "Uppgift: skriv din investeringstes och två omständigheter som skulle ändra ditt beslut.",
      ];
    case "medinvesterare":
      return [
        "Du har satt av 50 000 spelkronor till bolaget, för insats och en eventuell följdinsats tillsammans.",
        "Du får månadsrapporten men sitter inte i styrelsen. Om syndikatet får veto över nästa runda kan en följdinsats från dig bli beroende av deras ja.",
        "Uppgift: bestäm hur mycket du går in med nu och hur mycket du sparar.",
      ];
    case "innovationsstod":
      return [
        "Du är Noor på innovationskontoret. Din projektbudget räcker till verifieringsmedel på upp till 50 000 kr, mot redovisade kostnader.",
        "Du kan erbjuda att finansiera den kliniska utvärderingen, hänvisa till Almi eller avvakta med villkor.",
        "Uppgift: formulera testet som en hypotes med ett mätbart beslutskriterium, en ansvarig och en tidsgräns.",
      ];
    case "styrelse":
      return [
        "Du är Hedvig Marklund, ordförande. Styrelsens beslutsram: vd får besluta om utgifter upp till 100 000 kr. Allt över det och alla anställningar går till styrelsen.",
        "Nästa styrelsemöte är dag 30. Där ska budgeten för kvartalet beslutas.",
        "Uppgift: skriv beslutet du vill att styrelsen fattar om avtalet: mandat, beloppsgräns, rapportdatum och villkor för omprövning.",
      ];
    case "ledare":
      return [
        "Du har byggt ett medicintekniskt bolag från fyra till fyrtio anställda.",
        "Teamets arbetsbelastning: Amal arbetar 55 timmar i veckan. Konstruktionsbyrån levererar sent var tredje gång. Grundaren säljer, söker pengar och skriver rapporter.",
        "Uppgift: bedöm om leveransen håller de kommande 90 dagarna utan att grundaren går in i varje beslut.",
      ];
  }
}

export interface Question {
  id: string;
  text: string;
  /** Svaret beror på vem som frågar och på fröet. */
  answer(w: RoleWorld, asker: RoleId): string;
}

/** Underlag att inhämta. Spelaren får ställa två av dem. */
export const QUESTIONS: Question[] = [
  {
    id: "test",
    text: "Vad visade användartestet egentligen?",
    answer: () => "Åtta av tio genomförde övningarna. Testet mätte om verktyget går att använda, inte om patienterna blev bättre. Det är det den kliniska utvärderingen ska visa.",
  },
  {
    id: "liv-skal",
    text: "Varför vill syndikatet ha vetorätt?",
    answer: (w, asker) =>
      asker === "liv"
        ? "Det är din fråga att besvara. Ditt kort säger vad syndikatet måste ha."
        : w.livNeed === "rekrytering"
          ? "Liv: – Vi har förlorat pengar på ett bolag som anställde för tidigt. Det är det vi skyddar oss mot."
          : w.livNeed === "nasta-runda"
            ? "Liv: – Det som oroar oss är en ny runda till lägre värdering. Resten bryr jag mig mindre om."
            : "Liv: – Vi vill förstå vad som händer. Vetorätten är vad våra jurister skriver in som standard.",
  },
  {
    id: "grundare-grans",
    text: "Vad kan grundaren inte släppa?",
    answer: (w, asker) =>
      asker === "grundare"
        ? "Det är din fråga att besvara. Ditt kort säger vad du inte kan släppa."
        : w.founderNeed === "anstallning"
          ? "Grundaren: – Amal måste få en kollega i vecka 4. Den anställningen kan ingen få stoppa."
          : w.founderNeed === "kontroll"
            ? "Grundaren: – Jag vill inte att en enda investerare kan låsa nästa runda."
            : "Grundaren: – Kassan räcker i två månader. Jag behöver pengarna före dag 60.",
  },
  {
    id: "kassa",
    text: "Hur länge räcker kassan utan nya pengar?",
    answer: () => "150 000 kr och 70 000 kr i månaden: drygt två månader. Med Amals kollega från vecka 4 tar pengarna slut i vecka 7.",
  },
  {
    id: "alternativ",
    text: "Finns det andra pengar?",
    answer: () => "Almi kan låna ut 200 000 kr mot personlig borgen, med besked om tre veckor. Verifieringsmedel på 50 000 kr kan täcka utvärderingen, utbetalt efter redovisning.",
  },
];

export const POINTS: Record<Exclude<Point, "original" | "avsta">, { label: string; terms: string }> = {
  information: {
    label: "Ändrad informationsrätt: Liv som observatör med månadsrapport, utan vetorätt",
    terms: "1 500 000 kr dag 14. Liv deltar i styrelsen utan rösträtt och får en månadsrapport. Ingen vetorätt.",
  },
  etapper: {
    label: "Utbetalning i etapper: 750 000 kr nu, 750 000 kr när den kliniska utvärderingen är godkänd",
    terms: "750 000 kr dag 14 och 750 000 kr när utvärderingen klarar sitt kriterium. Liv i styrelsen. Ingen vetorätt över budget och anställningar.",
  },
  reserverat: {
    label: "Reserverat godkännande: veto bara över nästa kapitalrunda",
    terms: "1 500 000 kr dag 14. Liv i styrelsen. Syndikatet kan stoppa nästa kapitalrunda, men inte budget eller anställningar.",
  },
};

/** Vad Liv svarar på grundarens punkt, givet syndikatets dolda behov. */
export function livAnswer(point: Point, w: RoleWorld): { accepted: boolean; reason: string; missing: string } {
  if (point === "original") return { accepted: true, reason: "– Då har vi en överenskommelse.", missing: "" };
  if (point === "avsta") return { accepted: false, reason: "– Jag förstår. Syndikatet möts igen om sex veckor.", missing: "" };
  const ok =
    (point === "information" && w.livNeed === "insyn") ||
    (point === "etapper" && (w.livNeed === "rekrytering" || w.livNeed === "insyn")) ||
    (point === "reserverat" && w.livNeed === "nasta-runda");
  const missing =
    w.livNeed === "rekrytering"
      ? "ett skydd mot att pengarna går till anställningar före verifieringen. Etapper hade räckt."
      : w.livNeed === "nasta-runda"
        ? "rätt att säga nej till en ny runda till lägre värdering. Det är det enda vi behöver veto över."
        : "insyn: en plats vid bordet och en månadsrapport. Vetorätten kan vi släppa.";
  return ok
    ? { accepted: true, reason: "– Det kan jag försvara inför syndikatet. Vi skriver om avtalet.", missing: "" }
    : { accepted: false, reason: `– Det räcker inte för syndikatet. Det som saknas är ${missing}`, missing };
}

/** Vilken punkt en datorstyrd grundare tar upp, och om den godtar Livs ursprungliga villkor. */
export function founderPolicy(w: RoleWorld): { point: Point; acceptsOriginal: boolean; why: string } {
  if (w.founderNeed === "anstallning")
    return { point: "etapper", acceptsOriginal: false, why: "Grundaren kan inte ge någon veto över Amals kollega. Utan det går grundaren hellre till Almi." };
  if (w.founderNeed === "kontroll")
    return { point: "information", acceptsOriginal: false, why: "Grundaren vill inte att en investerare kan låsa nästa runda." };
  return { point: "reserverat", acceptsOriginal: true, why: "Kassan räcker två månader. Grundaren tar hellre villkoren än inga pengar." };
}

/** Vad Liv godtar när grundaren spelas av datorn och Liv av spelaren: det spelaren väljer. */
export type LivReply = "ja" | "nej-ursprungligt" | "nej-avsta";

export interface Terms {
  deal: boolean;
  point: Point;
  tranche2: boolean; // etapper: andra utbetalningen villkorad
  vetoBudget: boolean; // budget och anställningar
  vetoRound: boolean; // nästa kapitalrunda
  boardSeat: boolean;
  observer: boolean;
  monthly: boolean;
}

export function termsFor(point: Point, deal: boolean): Terms {
  if (!deal) return { deal: false, point, tranche2: false, vetoBudget: false, vetoRound: false, boardSeat: false, observer: false, monthly: false };
  switch (point) {
    case "information":
      return { deal, point, tranche2: false, vetoBudget: false, vetoRound: false, boardSeat: false, observer: true, monthly: true };
    case "etapper":
      return { deal, point, tranche2: true, vetoBudget: false, vetoRound: false, boardSeat: true, observer: false, monthly: true };
    case "reserverat":
      return { deal, point, tranche2: false, vetoBudget: false, vetoRound: true, boardSeat: true, observer: false, monthly: false };
    default:
      return { deal, point: "original", tranche2: false, vetoBudget: true, vetoRound: true, boardSeat: true, observer: false, monthly: false };
  }
}

/** Ett beslut för en roll som inte förhandlar: ängeln, medinvesteraren, innovationsstödet, styrelsen och ledaren. */
export interface ObserverDecision {
  role: RoleId;
  choice: string;
  limit?: string; // styrelsen: beloppsgräns
  report?: string; // styrelsen: rapportdag
  review?: string; // styrelsen: villkor för omprövning
}

export const OBSERVER_CHOICES: Partial<Record<RoleId, { question: string; options: { id: string; label: string; detail: string }[] }>> = {
  angel: {
    question: "Vad gör du med dina 200 000 kr?",
    options: [
      { id: "nu", label: "Investera nu på samma villkor och introducera grundaren för klinikchefen", detail: "200 000 kr dag 14. Din introduktion kostar ditt anseende om teamet lovar mer än det håller." },
      { id: "villkorat", label: "Reservera pengarna och gå in när utvärderingen klarar sitt kriterium", detail: "Pengarna kommer bara om testet håller. Bolaget vet inte förrän dag 45." },
      { id: "avsta", label: "Avstå, och säg vad som skulle få dig att komma tillbaka", detail: "Ett oberoende resultat med samma protokoll. Priset kan ha gått upp då." },
    ],
  },
  medinvesterare: {
    question: "Hur fördelar du dina 50 000 spelkronor?",
    options: [
      { id: "allt", label: "Allt nu: 50 000 kr", detail: "Inget kvar till en följdinsats." },
      { id: "halften", label: "Hälften nu, hälften sparat till nästa runda", detail: "25 000 kr nu. 25 000 kr väntar på ett följdbeslut." },
      { id: "avsta", label: "Avstå nu och följ bolaget via rapporterna", detail: "Du behåller pengarna men får ingen rapport." },
    ],
  },
  innovationsstod: {
    question: "Vad erbjuder du teamet?",
    options: [
      { id: "finansiera", label: "Finansiera den kliniska utvärderingen med 40 000 kr i verifieringsmedel", detail: "Utbetalas mot redovisning efter testet. Ett negativt resultat är också ett resultat." },
      { id: "hanvisa", label: "Hänvisa till Almi för ett lån", detail: "Almi lånar ut 200 000 kr mot personlig borgen. Besked om tre veckor." },
      { id: "avvakta", label: "Avvakta med villkor: kom tillbaka med ett mätbart kriterium", detail: "Inga pengar nu. Teamet behöver skriva om testplanen." },
    ],
  },
  styrelse: {
    question: "Vilket beslut fattar styrelsen om avtalet?",
    options: [],
  },
  ledare: {
    question: "Hur ska arbetet fördelas de kommande 90 dagarna?",
    options: [
      { id: "mandat", label: "Amal får mandat över dokumentationen, upp till 50 000 kr", detail: "Hon beslutar själv. Du får en rapport varje fredag." },
      { id: "projektledare", label: "Anlita en extern projektledare för 30 000 kr i månaden", detail: "Tre månader. Grundaren släpper den dagliga styrningen." },
      { id: "behall", label: "Grundaren behåller besluten tills pengarna är på plats", detail: "Inga nya kostnader. Allt går via grundaren." },
    ],
  },
};

export const BOARD_LIMITS = [["50000", "50 000 kr"], ["100000", "100 000 kr"], ["200000", "200 000 kr"]] as const;
export const BOARD_REPORTS = [["30", "Dag 30, på nästa styrelsemöte"], ["45", "Dag 45, när utvärderingen är klar"]] as const;
export const BOARD_REVIEWS = [["utvardering", "Om utvärderingen inte klarar sitt kriterium"], ["kassa", "Om kassan understiger 300 000 kr"], ["inget", "Inget villkor för omprövning"]] as const;

export interface Forward {
  events: { day: number; text: string; amount?: Ore }[];
  personal: string[]; // det som gäller den egna rollen, inte bolaget
  verdict: string; // en mening om hur rollens beslut föll ut
  cash: { day: number; balance: Ore }[];
  founders: number; // ppm efter 90 dagar
  rightUsed: string; // tillfället då en rättighet i avtalet används
  colleagueHired: boolean;
  evaluationDone: boolean;
}

/** Spola fram 90 dagar: likviddag, styrelsemöte, budgetavvikelse och ett tillfälle då avtalet används.
 *  Med `obs` räknas också en annan rolls beslut in. */
export function forward(t: Terms, w: RoleWorld, obs?: ObserverDecision): Forward {
  const events: Forward["events"] = [];
  let cash = START_CASH;
  const points: { day: number; balance: Ore }[] = [{ day: 0, balance: cash }];
  const add = (day: number, text: string, amount?: Ore) => {
    events.push({ day, text, amount });
    if (amount) cash += amount;
  };
  let founders = 1_000_000;
  let rightUsed = "";
  let colleague = false;
  let evaluated = false;

  if (t.deal) {
    const first = t.tranche2 ? AMOUNT / 2 : AMOUNT;
    add(14, `Likviddag. Syndikatet betalar ${formatKr(first)}.`, first);
    founders = 1_000_000 - STAKE_PPM;
  } else {
    add(14, "Ingen likviddag. Ni söker Almis lån och verifieringsmedel. Beskeden kommer om tre veckor.");
    add(35, "Almi lånar ut 200 000 kr mot din personliga borgen.", kr(200_000));
  }
  // Månadskostnader.
  for (const d of [30, 60, 90]) add(d, "Månadens kostnader: lokal, konstruktionsbyrå och löner.", -MONTHLY_COST);

  // Amals kollega i vecka 4 (dag 21).
  if (t.vetoBudget) {
    if (w.livNeed === "rekrytering") {
      add(21, "Du vill anställa Amals kollega. Liv använder vetorätten: inga anställningar före utvärderingen.");
      rightUsed = "Liv stoppade anställningen av Amals kollega med vetorätten över anställningar.";
      if (w.founderNeed === "anstallning") add(35, "Amal säger upp sig. Den tekniska dokumentationen står still.");
    } else {
      add(21, "Liv godkänner anställningen av Amals kollega på ett extra styrelsemöte.");
      rightUsed = "Liv godkände anställningen. Vetorätten användes, men för att säga ja.";
      colleague = true;
    }
  } else if (t.deal) {
    add(21, "Amals kollega börjar. Ingen utanför styrelsen behöver godkänna det.");
    colleague = true;
  } else {
    add(21, "Kassan räcker inte till en anställning innan Almis besked. Amal fortsätter ensam.");
  }
  if (colleague) for (const d of [30, 60, 90]) add(d, "Lön till Amals kollega med avgifter.", -COLLEAGUE);

  // Styrelsemöte dag 30 och budgetavvikelse.
  add(30, t.boardSeat ? "Styrelsemöte. Liv röstar om kvartalsbudgeten." : t.observer ? "Styrelsemöte. Liv deltar som observatör och ställer frågor om budgeten." : "Styrelsemöte utan syndikatet.");
  if (w.overrun) {
    add(42, "Konstruktionsbyrån går 60 000 kr över budget för den andra iterationen.", -kr(60_000));
    if (t.monthly && !rightUsed) rightUsed = "Liv läste avvikelsen i månadsrapporten och bad om en ny tidsplan. Hon kunde inte stoppa något, men styrelsen fick frågan tidigt.";
  }

  // Klinisk utvärdering, beslut dag 45.
  {
    add(20, "Den kliniska utvärderingen startar.", -EVALUATION);
    evaluated = true;
    add(45, w.evalPasses ? "Utvärderingen klarar sitt kriterium." : "Utvärderingen klarar inte sitt kriterium. Ett nytt protokoll behövs.");
    if (t.tranche2) {
      if (w.evalPasses) {
        add(52, "Andra etappen: syndikatet betalar 750 000 kr.", AMOUNT / 2);
        if (!rightUsed) rightUsed = "Andra etappen betalades ut när utvärderingen klarade kriteriet. Avtalet gjorde jobbet utan att någon behövde rösta.";
      } else if (!rightUsed) rightUsed = "Andra etappen på 750 000 kr betalas inte. Villkoret i avtalet slog till av sig självt.";
    }
  }

  // Nästa kapitalrunda dag 80.
  if (t.vetoRound) {
    const low = !w.evalPasses;
    add(80, low ? "En ny investerare erbjuder pengar till lägre värdering. Syndikatet säger nej med sin vetorätt." : "Nästa runda förbereds. Syndikatet godkänner villkoren.");
    if (!rightUsed || low) rightUsed = low ? "Syndikatet använde vetorätten över nästa kapitalrunda och stoppade en runda till lägre värdering." : rightUsed || "Syndikatet godkände nästa runda. Vetorätten blev aldrig ett hinder.";
  }
  if (!rightUsed) rightUsed = t.deal ? "Ingen rättighet i avtalet behövde användas under 90 dagar." : "Utan avtal fanns inga rättigheter att använda. Din borgen är rättigheten som Almi har.";

  const personal: string[] = [];
  let verdict = "";
  if (obs) {
    const ch = obs.choice;
    switch (obs.role) {
      case "angel": {
        if (ch === "nu") {
          add(14, "Ester Berglund investerar 200 000 kr på samma villkor.", kr(200_000));
          founders -= Math.round((200_000 * 1_000_000) / 7_700_000);
          add(30, "Ester introducerar grundaren för klinikchefen i Region Uppsala.");
          add(75, w.evalPasses ? "Klinikchefen vill pröva verktyget på två mottagningar." : "Klinikchefen vill vänta på ett nytt protokoll. Hon frågar Ester varför hon rekommenderade bolaget.");
          personal.push(`Din andel: ${((200_000 / 7_700_000) * 100).toLocaleString("sv-SE", { maximumFractionDigits: 1 })} procent för 200 000 kr.`);
          verdict = w.evalPasses ? "Pengarna och introduktionen kom när de behövdes. Testet höll." : "Du gick in före beviset. Introduktionen kostade dig anseende hos klinikchefen.";
        } else if (ch === "villkorat") {
          if (w.evalPasses) {
            add(52, "Utvärderingen höll. Ester investerar 200 000 kr.", kr(200_000));
            founders -= Math.round((200_000 * 1_000_000) / 7_700_000);
            verdict = "Du fick beviset innan du betalade. Bolaget fick vänta på pengarna i sju veckor.";
          } else {
            add(45, "Utvärderingen höll inte. Esters reserverade pengar går inte in.");
            verdict = "Villkoret skyddade dina pengar. Bolaget fick klara sig utan dem.";
          }
          personal.push("Dina 200 000 kr var bundna fram till dag 45.");
        } else {
          add(60, w.evalPasses ? "Ester hör av sig. Med det nya resultatet vill hon investera, men till en högre värdering." : "Ester väntar fortfarande på ett oberoende resultat.");
          verdict = w.evalPasses ? "Du väntade och betalar mer för samma andel." : "Du avstod och slapp ett test som inte höll.";
          personal.push("Inga pengar bundna. Ingen insyn.");
        }
        break;
      }
      case "medinvesterare": {
        const now = ch === "allt" ? 50_000 : ch === "halften" ? 25_000 : 0;
        if (now) add(14, `Du investerar ${formatKr(kr(now))}.`, kr(now));
        const share = (now / (7_500_000 + now)) * 100;
        if (now) personal.push(`Din andel: ${share.toLocaleString("sv-SE", { maximumFractionDigits: 2 })} procent. Du får månadsrapporten.`);
        const low = !w.evalPasses;
        if (low) {
          if (t.vetoRound) add(80, "Syndikatet stoppar en ny runda till lägre värdering. Bolaget behöver låna i stället.");
          personal.push(
            ch === "halften"
              ? t.vetoRound ? "Din sparade följdinsats på 25 000 kr väntar. Rundan blev stoppad av syndikatet, inte av dig." : "En ny runda till lägre värdering. Du kan följa med med dina sparade 25 000 kr och behålla din andel."
              : ch === "allt" ? "En ny runda till lägre värdering. Du har inget kvar att följa med, och din andel späds ut." : "Du kan gå in i den nya rundan till det lägre priset.",
          );
        } else {
          personal.push(ch === "halften" ? "Nästa runda sker till högre värdering. Dina sparade 25 000 kr köper en mindre andel än de första." : ch === "allt" ? "Nästa runda sker till högre värdering. Hela din insats gick in till det lägre priset." : "Du står utanför. Nästa runda är dyrare.");
        }
        verdict = `Exponering: ${formatKr(kr(now))} insatt, ${formatKr(kr(50_000 - now))} kvar.`;
        break;
      }
      case "innovationsstod": {
        if (ch === "finansiera") {
          add(60, "Testet är redovisat. Verifieringsmedlen betalas ut.", kr(40_000));
          verdict = w.evalPasses
            ? "Stödet betalade ett test som höll. Nästa finansiär kan läsa protokollet."
            : "Testet höll inte, men svaret kom dag 45 i stället för efter en hel runda. Stödet sparade teamet veckor och pengar.";
        } else if (ch === "hanvisa") {
          if (!t.deal) verdict = "Hänvisningen till Almi blev bolagets finansiering. Grundaren gick i borgen.";
          else {
            add(35, "Almi hör av sig. Lånet behövs inte längre.");
            verdict = "Hänvisningen behövdes inte, eftersom syndikatet gick in.";
          }
        } else {
          add(28, "Teamet skickar en ny testplan med ett mätbart kriterium: minst sju av tio patienter förbättras på en validerad skala.");
          verdict = "Ditt villkor gjorde testet bättre, men det kostade två veckor.";
        }
        break;
      }
      case "styrelse": {
        const limit = Number(obs.limit ?? 100000);
        if (w.overrun) {
          if (limit < 60_000) add(43, "Avvikelsen på 60 000 kr är över vd:s gräns. Konstruktionsbyrån pausar i en vecka medan styrelsen beslutar.");
          else add(43, "Vd godkänner avvikelsen inom sin gräns. Styrelsen får veta i nästa rapport.");
        }
        add(Number(obs.report ?? 30), obs.report === "45" ? "Lägesrapport till styrelsen: utvärderingen, kassan och avvikelserna på samma papper." : "Lägesrapport till styrelsen. Utvärderingen är inte klar än.");
        if (!w.evalPasses) {
          if (obs.review === "utvardering") add(46, "Styrelsen prövar om planen, enligt sitt eget villkor. Ingen behöver argumentera för det.");
          else if (obs.review === "kassa") add(46, "Utvärderingen höll inte, men kassan är över 300 000 kr. Villkoret för omprövning är inte uppfyllt.");
          else add(46, "Utvärderingen höll inte. Grundaren läser beslutet som att budgeten gäller. Liv läser det som att planen ska prövas om. Båda har stöd i texten.");
        }
        verdict = obs.review === "inget"
          ? w.evalPasses
            ? "Beslutet saknade ett villkor för omprövning. Den här gången behövdes det inte, eftersom utvärderingen höll."
            : "Beslutet saknade ett villkor för omprövning. När det oväntade hände fanns två rimliga tolkningar."
          : obs.review === "kassa" && !w.evalPasses
            ? "Villkoret gällde kassan, men det som gick fel var testet. Beslutet sa inget om det."
            : limit < 60_000 && w.overrun ? "Den låga gränsen stoppade arbetet en vecka. Den skyddade kassan men inte tidsplanen." : "Beslutet hade mandat, gräns, rapportdag och villkor. Det höll när det oväntade hände.";
        break;
      }
      case "ledare": {
        if (ch === "projektledare") {
          for (const d of [30, 60, 90]) add(d, "Extern projektledare.", -kr(30_000));
          verdict = "Leveransen höll utan grundaren. Det kostade 90 000 kr.";
        } else if (ch === "mandat") {
          if (w.overrun) add(42, "Amal godkänner en del av avvikelsen inom sitt mandat och skjuter resten till fredagsrapporten.");
          verdict = colleague ? "Amal och hennes kollega höll dokumentationen igång medan grundaren sökte pengar." : "Amal hade mandatet men ingen kollega. Hon höll, men det syns i timmarna.";
        } else {
          add(60, "Tre beslut väntade på grundaren medan hen var på investerarmöten. Dokumentationen är två veckor sen.");
          verdict = "Ingenting kostade extra, men allt gick via grundaren.";
        }
        break;
      }
    }
  }

  // Saldo dag för dag vid händelserna.
  events.sort((a, b) => a.day - b.day);
  let bal = START_CASH;
  for (const e of events) {
    if (e.amount) {
      bal += e.amount;
      points.push({ day: e.day, balance: bal });
    }
  }
  return { events, cash: points, founders, rightUsed, colleagueHired: colleague, evaluationDone: evaluated, personal, verdict };
}

/** Bedömningen spelaren låser före förhandlingen. */
export interface Assessment {
  uncertainty: "test" | "kassa" | "kontroll" | "team";
  changer: string;
  otherLimit: LivNeed | FounderNeed | "vet-inte";
}

export function scoreAssessment(role: RoleId, a: Assessment, w: RoleWorld): { hit: boolean; truth: string } {
  if (role === "liv") return { hit: a.otherLimit === w.founderNeed, truth: FOUNDER_NEED[w.founderNeed] };
  return { hit: a.otherLimit === w.livNeed, truth: LIV_NEED[w.livNeed] };
}

export const LIV_NEED: Record<LivNeed, string> = {
  rekrytering: "skydd mot dyra anställningar före verifieringen",
  "nasta-runda": "rätt att säga nej till nästa runda till lägre värdering",
  insyn: "insyn: plats vid bordet och månadsrapport",
};
export const FOUNDER_NEED: Record<FounderNeed, string> = {
  anstallning: "att ingen kan stoppa Amals kollega",
  kontroll: "att ingen enskild investerare kan låsa nästa runda",
  tid: "att pengarna kommer före dag 60",
};
