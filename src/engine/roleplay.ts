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

export interface Forward {
  events: { day: number; text: string; amount?: Ore }[];
  cash: { day: number; balance: Ore }[];
  founders: number; // ppm efter 90 dagar
  rightUsed: string; // tillfället då en rättighet i avtalet används
  colleagueHired: boolean;
  evaluationDone: boolean;
}

/** Spola fram 90 dagar: likviddag, styrelsemöte, budgetavvikelse och ett tillfälle då avtalet används. */
export function forward(t: Terms, w: RoleWorld): Forward {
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

  // Saldo dag för dag vid händelserna.
  events.sort((a, b) => a.day - b.day);
  let bal = START_CASH;
  for (const e of events) {
    if (e.amount) {
      bal += e.amount;
      points.push({ day: e.day, balance: bal });
    }
  }
  return { events, cash: points, founders, rightUsed, colleagueHired: colleague, evaluationDone: evaluated };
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
