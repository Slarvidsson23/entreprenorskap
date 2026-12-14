/**
 * Övningsmotorn. Ett lager runt scenerna: varje uppgift har ett lärandemål, ett underlag med källor,
 * stöd i tre nivåer, ett låst försök och en bedömning av resonemanget före utfallet.
 *
 * Bedömningen är regelbaserad och deterministisk: samma svar ger samma omdöme, och ingen språkmodell
 * behövs. Varje kommentar pekar på ett kriterium och, när det går, på formuleringen den gäller.
 * Inget här påverkar säsongens kassa eller sparfil.
 */

export type Score = 0 | 1 | 2;
export type Source = "antagande" | "en persons utsaga" | "observerat" | "avtalat" | "spelantagande";

export interface Fact {
  text: string;
  source: Source;
  who?: string;
}

export interface Field {
  id: string;
  label: string;
  kind: "text" | "long" | "number" | "choice" | "status";
  options?: { id: string; label: string }[];
  placeholder?: string;
}

export interface Criterion {
  id: string;
  label: string;
  score: Score;
  comment: string;
  quote?: string; // formuleringen kommentaren gäller
}

export interface Assessment {
  criteria: Criterion[];
  total: number;
  max: number;
  followUp?: string; // motpartens följdfråga: om det viktigaste som saknas
  retell?: string; // så återger mottagaren det hen hörde
  reply?: string[]; // motpartens svar eller utfallet
  next: string; // vad som är bra att öva härnäst
}

export type Answer = Record<string, string>;

export interface Task {
  id: string;
  title: string;
  goal: string; // lärandemålet, i en mening
  entrecomp: string[]; // kompetensområden i EntreComp
  minutes: number;
  intro: string[];
  facts: Fact[];
  fields: Field[];
  /** Stöd i tre nivåer: ett genomgånget exempel, en ledtråd, och ett exempel som visas först efter eget försök. */
  show: string[];
  hint: string;
  examples: string[]; // två godtagbara svar
  misconception: string; // ett vanligt missförstånd
  guided: boolean; // false: stöd visas först efter första försöket
  assess(a: Answer): Assessment;
  next?: string; // id för en senare, närbesläktad uppgift
}

// ---------------- Textregler ----------------

const SENT = /[^.!?]+[.!?]?/g;
export const sentences = (s: string) => (s.match(SENT) ?? []).map((x) => x.trim()).filter((x) => x.length > 1);
export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean);
const norm = (s: string | undefined) => (s ?? "").trim();

/** Påståenden om utfall som ingenting i scenen stöder. */
const UNSUPPORTED = /\b(säkert|garanter\w*|definitivt|utan tvekan|alltid|aldrig|kommer att bli bättre|blir bättre|blir mycket bättre|revolutioner\w*|banbrytande|bäst på marknaden)\b/i;
const TIME = /(\d+\s*(minuter|min|timmar|tim|dagar|veckor|vecka))|måndag|tisdag|onsdag|torsdag|fredag|vecka \d+|dag \d+|i morgon|nästa vecka|före klockan|innan|senast|\d{1,2}[.:]\d{2}/i;
const ASK = /\?|kan du|kan ni|vill du|vill ni|skulle du|ber (dig|er) om|behöver (vi|jag) (från )?(dig|er)|får vi|får jag/i;
const UNCERTAIN = /\b(vet (ännu )?inte|vet inte än|osäker\w*|pröva|testa|ta reda på|undersöka|om det|antar|tror)\b/i;

function quote(s: string, re: RegExp): string | undefined {
  const m = s.match(re);
  if (!m || m.index === undefined) return undefined;
  const sent = sentences(s).find((x) => re.test(x));
  return sent ?? m[0];
}

function crit(id: string, label: string, score: Score, comment: string, q?: string): Criterion {
  return { id, label, score, comment, ...(q ? { quote: q } : {}) };
}

function sum(criteria: Criterion[], extra: Omit<Assessment, "criteria" | "total" | "max" | "next"> & { next?: string } = {}): Assessment {
  const low = [...criteria].sort((a, b) => a.score - b.score)[0];
  return {
    criteria,
    total: criteria.reduce((a, c) => a + c.score, 0),
    max: criteria.length * 2,
    next: extra.next ?? (low && low.score < 2 ? `Öva på: ${low.label.toLowerCase()}.` : "Pröva samma arbetssätt i en ny situation."),
    ...extra,
  };
}

/** Konkret: nämner något ur scenen (ett av orden), eller en siffra, och är mer än några ord. */
function concrete(text: string, keys: RegExp, label: string, id: string, what: string): Criterion {
  const t = norm(text);
  if (!t) return crit(id, label, 0, `${what} saknas.`);
  if (keys.test(t) && words(t).length >= 4) return crit(id, label, 2, `${what} är konkret och går att känna igen i scenen.`);
  return crit(id, label, 1, `${what} finns men är vag. Använd något ur scenen: en person, en rapport, en siffra.`, t.length > 80 ? t.slice(0, 80) + "…" : t);
}

/** En mening som lovar ett utfall, utan att säga att det ska prövas. "Vi ska pröva om det blir bättre" är inget löfte. */
function unsupportedClaim(t: string): string | undefined {
  return sentences(t).find((x) => UNSUPPORTED.test(x) && !/\b(pröva|testa|ta reda på|undersöka|se) om\b|\bhuruvida\b|\bom (det|den|jämförelsen|prognosen|modellen)\b/i.test(x));
}

function evidence(text: string, id = "belagg", label = "Belägg"): Criterion {
  const t = norm(text);
  const q = unsupportedClaim(t);
  if (q) return crit(id, label, 0, "Här lovas ett utfall som inget i scenen stöder. Skriv vad ni ska pröva i stället för vad som blir.", q);
  if (UNCERTAIN.test(t)) return crit(id, label, 2, "Du skiljer på det ni vet och det som ska prövas.");
  return crit(id, label, 1, "Inget påstående saknar stöd, men det framgår inte vad ni ännu inte vet.");
}

function nextStep(text: string, id = "nasta", label = "Begärt nästa steg"): Criterion {
  const t = norm(text);
  if (!t) return crit(id, label, 0, "Det framgår inte vad du ber mottagaren om.");
  const ask = ASK.test(t);
  const when = TIME.test(t);
  if (ask && when) return crit(id, label, 2, "Mottagaren vet vad du ber om och när.");
  return crit(id, label, 1, ask ? "Du ber om något, men inte när. Lägg till en tid eller en dag." : "Det finns en tid, men ingen fråga. Säg vad du ber mottagaren göra.", t.length > 80 ? t.slice(0, 80) + "…" : t);
}

function brevity(text: string, maxSent: number, id = "kort", label = "Kort nog"): Criterion {
  const n = sentences(norm(text)).length;
  if (n === 0) return crit(id, label, 0, "Formuleringen saknas.");
  if (n <= maxSent) return crit(id, label, 2, `${n} ${n === 1 ? "mening" : "meningar"}. Det går att säga i ett telefonsamtal.`);
  return crit(id, label, 1, `${n} meningar. Stryk det mottagaren inte behöver för att svara.`);
}

// ---------------- Mottagare för pitchmotorn ----------------

export interface Recipient {
  id: string;
  name: string;
  role: string;
  needs: string; // vad pitchen behöver få fram
  fields: Field[];
  keys: Record<string, RegExp>; // vad som räknas som konkret i varje fält
  questions: Record<string, string>; // följdfråga när ett kriterium saknas
  retellAbout: (a: Answer) => string;
}

const F = (id: string, label: string, placeholder = "", kind: Field["kind"] = "text"): Field => ({ id, label, kind, placeholder });

export const RECIPIENTS: Recipient[] = [
  {
    id: "petra", name: "Petra", role: "planerare hos grossisten, användare",
    needs: "Problemet i en situation hon känner igen, och vad ett litet test innebär för hennes tid och arbete.",
    fields: [F("problem", "Problemet, i hennes vardag", "Kampanjprognosen träffar fel och…"), F("know", "Vad ni vet och inte vet", "Vi vet ännu inte om…"), F("ask", "Vad du ber henne om, och när", "Kan du avsätta 20 minuter på tisdag och…"), F("back", "Vad hon får tillbaka", "En jämförelse av…")],
    keys: { problem: /prognos|kampanj|försäljning|utfall|planer|lager|beställ/i, back: /jämför|rapport|svar|resultat|underlag|lista/i },
    questions: {
      malgrupp: "Vilket problem menar du? Jag har många.",
      belagg: "Hur vet ni det? Vi har inte testat något ihop än.",
      nasta: "Vad vill du att jag gör, och när?",
      genomforbart: "Vilken export behöver du, och vem ska jämföra utfallet?",
      kort: "Kan du säga det kortare? Jag har ett möte om fem minuter.",
    },
    retellAbout: (a) => `Problemet är att ${lcFirst(norm(a.problem)) || "prognoserna inte räcker"}. Ni ber mig om det här: ${lcFirst(norm(a.ask)) || "det vet jag inte"}.`,
  },
  {
    id: "henrik", name: "Henrik Ås", role: "inköpschef hos grossisten, köpare",
    needs: "Kostnad, avgränsning, vem som ansvarar och hur resultatet kan leda till ett köpbeslut.",
    fields: [F("problem", "Vad förstudien ska avgöra", "Om jämförelsen av två kampanjperioder…"), F("cost", "Kostnad och avgränsning", "120 000 kr i två delar, två perioder, sex veckor"), F("ask", "Beslutet du ber om, och när", "Ett ja till del ett före fredag"), F("back", "Underlaget han får, och vem som ansvarar", "Teo levererar en rapport vecka 4…")],
    keys: { problem: /prognos|kampanj|period|jämför|avgör/i, cost: /\d/, back: /rapport|underlag|ansvar|levererar|Teo|vecka|dag/i },
    questions: {
      malgrupp: "Vad är det jag köper, egentligen?",
      belagg: "Vad bygger ni det på? Petras test är inte gjort än.",
      nasta: "Vad vill du att jag skriver under på, och när?",
      genomforbart: "Vilket underlag får jag för att säga ja till nästa steg, och när?",
      kort: "Ge mig siffran och datumet först.",
    },
    retellAbout: (a) => `En förstudie som ska avgöra: ${lcFirst(norm(a.problem)) || "något om prognoser"}. Kostnad: ${norm(a.cost) || "det sa ni inte"}.`,
  },
  {
    id: "ester", name: "Ester Berglund", role: "affärsängel",
    needs: "Kund, problem, lösning, vad som är belagt, vad pengarna prövar och vilken återkoppling hon får.",
    fields: [F("problem", "Kund och problem", "Planerare på medelstora grossister…"), F("know", "Vad som är belagt, och hur", "Petra har visat… / Vi har inte…"), F("ask", "Vad pengarna prövar och hur mycket", "200 000 kr för att pröva om…"), F("back", "Vad som skulle få er att stoppa, och hennes insyn", "Om jämförelsen inte…, en rapport varje månad")],
    keys: { problem: /grossist|planerar|kund|prognos|patient|restaurang|grossisten|mottagning/i, ask: /\d/, back: /stopp|avbryt|om .* inte|rapport|månad|kriteri/i },
    questions: {
      malgrupp: "Vem är kunden, och vem betalar?",
      belagg: "Vad av det här har ni sett, och vad tror ni?",
      nasta: "Hur mycket, och vad händer när pengarna är slut?",
      genomforbart: "Vilket fynd skulle få er att stoppa, och räcker kapitalet fram till det beskedet?",
      kort: "Börja med kunden. Resten kan vi ta sen.",
    },
    retellAbout: (a) => `Kunden och problemet: ${lcFirst(norm(a.problem)) || "oklart"}. Pengarna ska pröva: ${lcFirst(norm(a.ask)) || "något jag inte förstod"}.`,
  },
  {
    id: "teo", name: "Teo", role: "dataingenjör, möjlig medarbetare på heltid",
    needs: "Uppdrag, resurser, rådighet, arbetstid och vad ett bra jobb ser ut som.",
    fields: [F("problem", "Uppdraget", "Du ansvarar för datan i förstudien hos…"), F("know", "Resurser och arbetstid", "Heltid från januari, en frilansare vid behov"), F("ask", "Vad du får bestämma själv", "Du får säga nej till… upp till…"), F("back", "Hur ett bra jobb ser ut om 90 dagar", "Två kunder i drift utan att…")],
    keys: { problem: /data|förstudie|kund|drift|support|modell/i, know: /\d|heltid|deltid|procent|timmar/i, ask: /nej|beslut|mandat|upp till|\d/i, back: /\d+ dagar|kund|drift|leverans|vecka/i },
    questions: {
      malgrupp: "Vad är mitt jobb, mer exakt?",
      belagg: "Hur vet du att det blir så? Förra gången ändrades allt på en dag.",
      nasta: "När vill du ha svar, och vad händer om jag säger nej?",
      genomforbart: "Vad får jag tacka nej till om kundens supportkrav ändras?",
      kort: "Säg det enkelt. Vad gör jag på måndag?",
    },
    retellAbout: (a) => `Mitt uppdrag: ${lcFirst(norm(a.problem)) || "något med datan"}. Det får jag bestämma själv: ${lcFirst(norm(a.ask)) || "inget, vad jag förstår"}.`,
  },
  {
    id: "hedvig", name: "Hedvig Marklund", role: "styrelsens ordförande",
    needs: "Vilket beslut som behövs nu, alternativen, den ekonomiska effekten och när saken ska prövas om.",
    fields: [F("problem", "Beslutet som behövs nu", "Ett ja till förstudien med…"), F("know", "Alternativen och vad de gör med kassan", "A: +120 000 kr i två delar. C: inget, kassan räcker till vecka…"), F("ask", "Vad du ber styrelsen om", "Mandat att skriva under upp till…"), F("back", "När du ringer henne före nästa möte", "Om kassan går under 20 000 kr eller…")],
    keys: { problem: /beslut|ja|nej|avtal|förstudie|mandat/i, know: /\d/, back: /\d|om .* (under|över|inte)|ringer|samma dag/i },
    questions: {
      malgrupp: "Vilket beslut vill du att vi fattar i dag?",
      belagg: "Vad bygger du siffrorna på?",
      nasta: "Vad är det du ber om, exakt?",
      genomforbart: "Vid vilken avvikelse ringer du mig innan nästa möte?",
      kort: "Beslutet först, bakgrunden sen.",
    },
    retellAbout: (a) => `Beslutet gäller: ${lcFirst(norm(a.problem)) || "det har jag inte förstått"}. Du ber styrelsen om: ${lcFirst(norm(a.ask)) || "det sa du inte"}.`,
  },
];

const lcFirst = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1).replace(/[.!?]+$/, "") : "");

/** Bedöm en pitch till en mottagare: målgrupp och problem, belägg, begärt nästa steg, genomförbart och kort nog. */
export function assessPitch(r: Recipient, a: Answer): Assessment {
  const all = [a.problem, a.know, a.ask, a.back, a.text].map(norm).filter(Boolean).map((x) => (/[.!?]$/.test(x) ? x : x + ".")).join(" ");
  const text = norm(a.text) || [a.problem, a.know, a.ask, a.back].map(norm).filter(Boolean).join(". ");
  const c: Criterion[] = [];
  c.push(concrete(a.problem, r.keys.problem ?? /\w/, "Mottagare och problem", "malgrupp", "Problemet"));
  c.push(evidence(all));
  c.push(nextStep([a.ask, a.text].map(norm).join(" ")));
  const backKey = r.keys.back ?? /\w/;
  const back = norm(a.back);
  const feasible: Criterion = !back
    ? crit("genomforbart", "Genomförbart och avgränsat", 0, `Det saknas det ${r.name.split(" ")[0]} behöver: ${r.needs.toLowerCase()}`)
    : backKey.test(back) && (!r.keys.cost || r.keys.cost.test(norm(a.cost)))
      ? crit("genomforbart", "Genomförbart och avgränsat", 2, "Det går att leverera med det teamet har, och mottagaren vet vad som kommer.")
      : crit("genomforbart", "Genomförbart och avgränsat", 1, `Gör det mer exakt. ${r.name.split(" ")[0]} behöver: ${r.needs.toLowerCase()}`, back);
  c.push(feasible);
  c.push(brevity(text, 4));
  const worst = [...c].sort((x, y) => x.score - y.score)[0];
  const vague = c.find((x) => x.id === "malgrupp")!.score < 2;
  return sum(c, {
    followUp: worst.score < 2 ? `${r.name.split(" ")[0]}: – ${r.questions[worst.id]}` : `${r.name.split(" ")[0]}: – Bra. När hör jag av dig nästa gång?`,
    retell: vague ? `${r.name.split(" ")[0]} återger: ”Ett verktyg som ska göra något bättre, tror jag.”` : `${r.name.split(" ")[0]} återger: ”${r.retellAbout(a)}”`,
  });
}

// ---------------- Uppgifterna ----------------

const PETRA_FACTS: Fact[] = [
  { text: "Petra är planerare hos en grossist. Hon vill visa en jämförelse mot deras nuvarande kampanjprognos på ledningsmötet fredag nästa vecka.", source: "en persons utsaga", who: "Petra" },
  { text: "Hennes chef Henrik Ås bestämmer om förstudier.", source: "en persons utsaga", who: "Petra" },
  { text: "Exporten innehåller två års kampanjdata. Teo tror att något år saknas, men har inte räknat veckorna.", source: "en persons utsaga", who: "Teo" },
  { text: "Datan behöver tvättas: 16 timmar för en frilansare, 18 000 kr.", source: "spelantagande" },
  { text: "Kassan är 72 000 kr. På måndag dag 4 förfaller 42 000 kr för utvecklingsmiljö, molntjänst och försäkring.", source: "observerat" },
  { text: "En konkurrent, Siktlinje, har erbjudit Petra en gratis pilot.", source: "en persons utsaga", who: "Petra" },
];

export const TASKS: Task[] = [
  {
    id: "g1-karta",
    title: "Vem bestämmer vad?",
    goal: "Skilja på den som använder lösningen och den som kan godkänna ett köp.",
    entrecomp: ["Mobilisera andra", "Identifiera möjligheter"],
    minutes: 3,
    intro: ["Klockan är 13.48, torsdag i vecka 1. Du driver ett litet bolag som gör beslutsstöd för grossister. Före klockan 16 vill Petra ha besked.", "Innan du svarar: vem är vem i den här affären?"],
    facts: PETRA_FACTS,
    fields: [
      { id: "approver", label: "Vem kan godkänna att grossisten köper en förstudie?", kind: "choice", options: [{ id: "petra", label: "Petra, planeraren" }, { id: "henrik", label: "Henrik Ås, hennes chef" }, { id: "hedvig", label: "Hedvig, din ordförande" }, { id: "teo", label: "Teo, din dataingenjör" }] },
      { id: "user", label: "Vem använder jämförelsen i sitt arbete?", kind: "choice", options: [{ id: "petra", label: "Petra" }, { id: "henrik", label: "Henrik" }, { id: "teo", label: "Teo" }] },
      F("why", "Vad i underlaget visar det?", "Petra säger att…"),
    ],
    show: ["Exempel från ett annat bolag: Karin är enhetschef och lånar ut fysioterapeuter. Fysioterapeuterna använder hjälpmedlet. Regionens upphandlare bestämmer om köpet. Karin kan säga ja till ett test, men inte till ett köp."],
    hint: "Läs vad Petra säger om sin chef.",
    examples: ["Henrik godkänner, Petra använder. Petra säger själv att Henrik bestämmer om förstudier.", "Användaren är Petra. Köpet går via Henrik, enligt Petra. Det har jag inte hört från honom."],
    misconception: "Att den som är mest intresserad också kan betala.",
    guided: true,
    assess(a) {
      const c: Criterion[] = [
        a.approver === "henrik" ? crit("kopare", "Den som godkänner köpet", 2, "Henrik bestämmer om förstudier, enligt Petra.") : crit("kopare", "Den som godkänner köpet", 0, a.approver === "petra" ? "Petra använder jämförelsen, men hon säger att Henrik bestämmer om förstudier." : "Det gäller kundens beslut, inte ert eget bolags."),
        a.user === "petra" ? crit("anvandare", "Användaren", 2, "Petra ska visa jämförelsen och arbetar med prognoserna.") : crit("anvandare", "Användaren", 0, "Det är Petra som planerar kampanjer och ska använda jämförelsen."),
      ];
      const why = norm(a.why);
      c.push(!why ? crit("underlag", "Underlag", 0, "Säg vad i scenen som visar det.") : /chef|bestämmer|henrik|godkänn|budget/i.test(why) ? crit("underlag", "Underlag", /utsaga|säger|enligt|hört/i.test(why) ? 2 : 1, /utsaga|säger|enligt|hört/i.test(why) ? "Du pekar på det Petra sa, och att det är hennes uppgift." : "Rätt uppgift. Notera också att det är Petras utsaga, inte något du sett.", why) : crit("underlag", "Underlag", 1, "Peka på det Petra säger om sin chef.", why));
      return sum(c);
    },
    next: "g2-kassa",
  },
  {
    id: "g2-kassa",
    title: "Räcker kassan till måndag?",
    goal: "Läsa kassans tidslinje: vad som finns på kontot och vad som förfaller när.",
    entrecomp: ["Ekonomisk och finansiell förståelse"],
    minutes: 4,
    intro: ["Pengarna på kontot är det enda du kan betala med. En faktura du har skickat är inte pengar förrän kunden har betalat."],
    facts: [PETRA_FACTS[4], PETRA_FACTS[3], { text: "Nästa inbetalning, 40 000 kr, väntas måndag dag 11.", source: "avtalat" }],
    fields: [
      { id: "left", label: "Hur mycket finns kvar efter måndagens förfall, om inget annat händer? (kr)", kind: "number" },
      { id: "extra", label: "Ändra en siffra: Teo vill köpa datatvätt före måndag. Hur mycket kostar den i ditt exempel? (kr)", kind: "number", placeholder: "18000" },
      { id: "gap", label: "Hur mycket saknas då före nästa inbetalning? Skriv 0 om pengarna räcker. (kr)", kind: "number" },
      { id: "day", label: "Vilken dag skulle pengarna ta slut?", kind: "choice", options: [{ id: "4", label: "Måndag dag 4" }, { id: "7", label: "Torsdag dag 7" }, { id: "11", label: "Måndag dag 11" }, { id: "inget", label: "De tar inte slut" }] },
    ],
    show: ["Genomräknat: 72 000 kr på kontot. Måndag dag 4 förfaller 42 000 kr. 72 000 − 42 000 = 30 000 kr kvar.", "Med ett tidigt utlägg på 35 000 kr före måndag: 72 000 − 35 000 − 42 000 = −5 000 kr. Det saknas 5 000 kr på måndag, och nästa inbetalning kommer först dag 11."],
    hint: "Dra av allt som ska betalas före eller på måndag från det som finns på kontot.",
    examples: ["30 000 kr kvar. Med 18 000 kr i datatvätt blir det 12 000 kr, så inget saknas.", "30 000 kr. Med 35 000 kr i datatvätt saknas 5 000 kr på måndag dag 4."],
    misconception: "Att räkna med inbetalningen dag 11 som om den redan fanns på måndag.",
    guided: true,
    assess(a) {
      const left = Number(a.left);
      const extra = Number(a.extra || 18000);
      const want = 30000 - extra;
      const gap = Number(a.gap);
      const c: Criterion[] = [
        left === 30000 ? crit("kvar", "Kvar efter förfallet", 2, "72 000 − 42 000 = 30 000 kr.") : left === 70000 || left === 112000 ? crit("kvar", "Kvar efter förfallet", 0, "Du räknade med inbetalningen dag 11. Den finns inte på kontot på måndag.") : crit("kvar", "Kvar efter förfallet", 0, "Utgå från 72 000 kr och dra av 42 000 kr."),
        gap === Math.max(0, -want) ? crit("glapp", "Glappet", 2, want < 0 ? `72 000 − ${extra.toLocaleString("sv-SE")} − 42 000 = ${want.toLocaleString("sv-SE")} kr. Det saknas ${(-want).toLocaleString("sv-SE")} kr.` : `Det blir ${want.toLocaleString("sv-SE")} kr kvar. Inget saknas.`) : gap === Math.abs(want) && want > 0 ? crit("glapp", "Glappet", 1, "Du räknade rätt belopp men det är kvar, inte saknat.") : crit("glapp", "Glappet", 0, `Räkna 30 000 − ${extra.toLocaleString("sv-SE")}.`),
        (want < 0 ? a.day === "4" : a.day === "inget") ? crit("dag", "Dagen", 2, want < 0 ? "Pengarna räcker inte på måndag dag 4, när förfallet ska betalas." : "Pengarna räcker fram till inbetalningen dag 11.") : crit("dag", "Dagen", 0, want < 0 ? "Glappet uppstår den dag förfallet ska betalas: måndag dag 4." : "Med det beloppet räcker pengarna."),
      ];
      return sum(c, { next: c.some((x) => x.score < 2) ? "Öva på att skilja på pengar på kontot och pengar som väntas." : "Nästa: samma räkning i ett annat bolag, utan stöd." });
    },
    next: "g3-fraga",
  },
  {
    id: "g3-fraga",
    title: "En fråga till Petra",
    goal: "Välja den fråga som kan ändra ditt besked mest, och säga vad som skulle få dig att ändra dig.",
    entrecomp: ["Hantera osäkerhet och risk", "Värdera idéer"],
    minutes: 5,
    intro: ["Du har tid för en fråga innan du ger besked. Teo undrar vem som äger frågan hos kunden."],
    facts: PETRA_FACTS,
    fields: [
      { id: "q", label: "Vilken fråga ställer du?", kind: "choice", options: [{ id: "senast", label: "Hur löste ni kampanjprognosen förra gången, och vem bestämde vad som räckte?" }, { id: "data", label: "Hur mycket data har ni?" }, { id: "vill", label: "Vill du ha vår lösning?" }] },
      F("assume", "Ditt antagande just nu", "Jag tror att…"),
      F("change", "Det som skulle få dig att ändra dig", "Om Petra säger att… / Om exporten inte…"),
    ],
    show: ["Exempel från livsmedel. Svagare fråga: ”Gillar ni smaken?” Starkare fråga: ”Vad gjorde ni när en leverantör inte höll fem dagar förra gången?” Den andra frågan visar vad kunden gör i dag och vad som avgör ett köp."],
    hint: "Välj frågan vars svar kan få dig att ge ett annat besked klockan 16.",
    examples: ["Antagande: Henrik räknar med att jämförelsen bygger på riktiga data. Jag ändrar mig om Petra säger att en jämförelse på syntetiska data räcker för ledningsmötet.", "Antagande: exporten är komplett. Jag ändrar mig om Teo hittar att ett år saknas."],
    misconception: "Att en fråga om intresse ger belägg för köp.",
    guided: true,
    assess(a) {
      const q = a.q;
      const c: Criterion[] = [
        q === "senast" ? crit("fraga", "Frågan", 2, "Svaret visar vad kunden gör i dag och vem som avgör vad som räcker.") : q === "data" ? crit("fraga", "Frågan", 1, "Användbar, men den säger inget om vem som avgör eller vad som räcker.") : crit("fraga", "Frågan", 0, "Ett ja till intresse säger lite om ett köp, och svaret ändrar inte ditt besked."),
      ];
      const as = norm(a.assume);
      c.push(!as ? crit("antagande", "Antagandet", 0, "Skriv vad du tror just nu.") : /tror|antar|räknar med/i.test(as) && words(as).length >= 5 ? crit("antagande", "Antagandet", 2, "Antagandet är uttalat som ett antagande.") : crit("antagande", "Antagandet", 1, "Skriv det som något du tror, inte som en fakta.", as));
      const ch = norm(a.change);
      c.push(!ch ? crit("andra", "Vad som ändrar beslutet", 0, "Säg vad som skulle få dig att ändra dig.") : /\bom\b/i.test(ch) && /\d|säger|visar|saknas|inte|hittar/i.test(ch) ? crit("andra", "Vad som ändrar beslutet", 2, "Du har en tydlig signal som skulle ändra ditt besked.") : crit("andra", "Vad som ändrar beslutet", 1, "Gör det till en observation: ”Om X visar Y, så…”.", ch));
      const reply =
        q === "senast"
          ? ["Petra: – Förra året gjorde vi den i Excel. Henrik ville se två kampanjer som vi kunde jämföra med utfallet. Han sa nej till en leverantör som bara hade en demo."]
          : q === "data"
            ? ["Petra: – Två år. Jag vet inte om allt kom med i exporten."]
            : ["Petra: – Det beror på vad det kostar och vad Henrik säger."];
      return sum(c, { reply });
    },
    next: "g4-besked",
  },
  {
    id: "g4-besked",
    title: "Ge Petra besked",
    goal: "Formulera ett besked som mottagaren kan återge: problem, vad ni vet och inte vet, vad du ber om och vad hon får tillbaka.",
    entrecomp: ["Mobilisera andra", "Planering och ledning"],
    minutes: 5,
    intro: ["Klockan är 15.50. Skriv beskedet du ger Petra. Högst tre eller fyra meningar. Fälten hjälper dig att få med det viktiga. Petra återger sedan vad hon hörde och ställer en följdfråga."],
    facts: PETRA_FACTS,
    fields: [...RECIPIENTS[0].fields, { id: "text", label: "Din formulering (lämna tom om fälten räcker)", kind: "long" }],
    show: ["Ett ifyllt exempel: ”Petra, vi vill jämföra era kampanjprognoser med hur försäljningen faktiskt blev under två perioder. Vi vet ännu inte om underlaget räcker för en rättvis jämförelse. Kan du avsätta 20 minuter på tisdag och visa vilken rapport ni använder i dag? Då föreslår vi ett enkelt test och vad ni ska få tillbaka innan ni tar ställning till en förstudie.”"],
    hint: "Skriv vad ni ska pröva, inte vad som blir bättre. Säg vad du ber om och när.",
    examples: [
      "Petra, vi kan visa en jämförelse på syntetiska data till fredag. Riktiga data hinner vi inte tvätta. Kan Henrik se den på mötet och säga vad som krävs för en förstudie?",
      "Vi hinner riktiga data om exporten är komplett. Teo vet det i morgon klockan 10. Kan du vänta på besked till dess?",
    ],
    misconception: "Att en övertygande formulering väger upp ett påstående som inte är belagt.",
    guided: true,
    assess: (a) => assessPitch(RECIPIENTS[0], a),
    next: "g5-utfall",
  },
  {
    id: "g5-utfall",
    title: "Vad drev utfallet?",
    goal: "Skilja på det ditt beslut orsakade och det som kom från omvärlden, och ändra ett villkor i samma läge.",
    entrecomp: ["Lära genom erfarenhet", "Hantera osäkerhet och risk"],
    minutes: 5,
    intro: ["Spelet har räknat fram två veckor med samma omvärld (frö 1), för olika besked: jämförelse på riktiga data till fredag, eller på syntetiska data. Omvärlden är densamma: exporten saknade ett år."],
    facts: [
      { text: "Riktiga data, Teo utan mandat: kassan dag 14 blir 75 500 kr. Jämförelsen saknar julkampanjen. Henrik frågar varför. Löftet till Petra brister.", source: "spelantagande" },
      { text: "Syntetiska data: kassan dag 14 blir 90 500 kr. Petra visar jämförelsen. Henrik ber om samma sak på riktiga data. Löftet hålls.", source: "spelantagande" },
      { text: "Riktiga data, Teo med mandat upp till en gräns: han köper extra timmar och hittar det saknade året i tid. Kassan dag 14 blir 71 000 kr. Löftet hålls.", source: "spelantagande" },
    ],
    fields: [
      { id: "driver", label: "Varför brast löftet med riktiga data?", kind: "choice", options: [{ id: "varld", label: "Exporten saknade ett år. Det kom från omvärlden." }, { id: "beslut", label: "Jag lovade något jag inte hade kontrollerat. Det var mitt beslut." }, { id: "bada", label: "Båda: omvärlden orsakade felet, mitt beslut avgjorde att det blev ett brutet löfte." }] },
      { id: "change", label: "Vilket villkor ändrar du om du spelar om?", kind: "choice", options: [{ id: "mandat", label: "Ge Teo mandat att stoppa och säga till Petra" }, { id: "syntetiskt", label: "Lova syntetiska data i stället" }, { id: "inget", label: "Inget, det var otur" }] },
      F("why", "Varför just det villkoret?", "Då vet Petra…"),
    ],
    show: ["Exempel: en restaurang fick hinkar som höll tre dagar i stället för fem. Råvaran var omvärlden. Att lova fem dagar utan att ha sett dag fem var beslutet."],
    hint: "Fråga dig: vad hade du kunnat veta före klockan 16, och vad kunde ingen veta?",
    examples: ["Båda. Att ett år saknades kunde Teo ha sett om han räknat veckorna. Jag ger honom mandat att stoppa, så att Petra får veta innan mötet.", "Båda. Jag lovar syntetiska data, eftersom jag inte hinner kontrollera exporten före 16."],
    misconception: "Att ett dåligt utfall betyder ett dåligt beslut, eller tvärtom.",
    guided: true,
    assess(a) {
      const c: Criterion[] = [
        a.driver === "bada" ? crit("orsak", "Orsaken", 2, "Omvärlden gav felet. Ditt besked avgjorde om det blev ett brutet löfte.") : a.driver === "beslut" ? crit("orsak", "Orsaken", 1, "Ditt beslut spelade in, men felet i exporten kom från omvärlden.") : crit("orsak", "Orsaken", 0, "Felet kom från omvärlden, men att det blev ett brutet löfte avgjordes av vad du lovade."),
        a.change === "inget" ? crit("villkor", "Villkoret", 0, "Något i ditt beslut gick att ändra: vad du lovade, eller vem som fick säga till.") : crit("villkor", "Villkoret", 2, a.change === "mandat" ? "Med mandat kunde Teo köpa extra timmar och hitta det saknade året. Löftet höll, och det kostade 4 500 kr mer." : "Ett mindre löfte går att hålla med det du vet."),
      ];
      const why = norm(a.why);
      c.push(!why ? crit("motiv", "Motivering", 0, "Säg varför villkoret skulle ändra utfallet.") : /petra|i tid|veta|kontroll|hålla|hinner|mandat|stopp/i.test(why) ? crit("motiv", "Motivering", 2, "Du kopplar villkoret till vad som händer med löftet.") : crit("motiv", "Motivering", 1, "Koppla villkoret till löftet till Petra.", why));
      return sum(c);
    },
    next: "g6-overforing",
  },
  {
    id: "g6-overforing",
    title: "Ny situation: hinkar till restaurangerna",
    goal: "Använda samma kassaräkning i ett annat bolag, utan steg-för-steg-stöd.",
    entrecomp: ["Ekonomisk och finansiell förståelse"],
    minutes: 3,
    intro: ["Du driver nu ett livsmedelsbolag. Nadia vill ha 150 hinkar à 2 kilo från måndag. Försök själv först. Stödet visas efter ditt första försök."],
    facts: [
      { text: "Kassan är 52 000 kr. Måndag dag 4 förfaller 30 000 kr för provkök och emballage.", source: "observerat" },
      { text: "Råvaran kostar 75 kr per hink och betalas på måndag, före leveransen.", source: "avtalat" },
      { text: "Nadia betalar 30 dagar efter leverans. Leveransen är måndag dag 4.", source: "avtalat" },
    ],
    fields: [
      { id: "left", label: "Hur mycket finns kvar på måndag efter förfallet och råvaran? (kr)", kind: "number" },
      { id: "payday", label: "Vilken dag kommer Nadias betalning?", kind: "number", placeholder: "dag" },
      { id: "invoice", label: "Dagen du skickar fakturan till Nadia: vad har hänt med pengarna på kontot?", kind: "choice", options: [{ id: "oforandrat", label: "Ingenting. Pengarna kommer när hon betalar." }, { id: "okat", label: "De har ökat med fakturans belopp." }] },
    ],
    show: ["52 000 − 30 000 − 150 × 75 = 52 000 − 30 000 − 11 250 = 10 750 kr. Betalningen kommer dag 4 + 30 = dag 34. Fakturan är en fordran, inte pengar på kontot."],
    hint: "Råvaran är ett utlägg före leveransen. Betalningen kommer 30 dagar efter leveransen.",
    examples: ["10 750 kr, dag 34, oförändrat.", "Kvar 10 750 kr. Pengarna från Nadia kommer dag 34. Fakturan ändrar inget på kontot."],
    misconception: "Att en skickad faktura är pengar på kontot.",
    guided: false,
    assess(a) {
      const c: Criterion[] = [
        Number(a.left) === 10750 ? crit("kvar", "Kvar på måndag", 2, "52 000 − 30 000 − 11 250 = 10 750 kr.") : Number(a.left) === 22000 ? crit("kvar", "Kvar på måndag", 1, "Du glömde råvaran. 150 hinkar à 75 kr är 11 250 kr, och den betalas före leveransen.") : crit("kvar", "Kvar på måndag", 0, "Räkna 52 000 − 30 000 − 150 × 75."),
        Number(a.payday) === 34 ? crit("dag", "Betalningsdagen", 2, "Leverans dag 4 plus 30 dagar.") : crit("dag", "Betalningsdagen", 0, "Räkna från leveransen, dag 4, och lägg till 30 dagar."),
        a.invoice === "oforandrat" ? crit("fordran", "Faktura och kassa", 2, "En faktura är en fordran tills kunden har betalat.") : crit("fordran", "Faktura och kassa", 0, "En faktura ökar det Nadia är skyldig dig, inte pengarna på kontot."),
      ];
      return sum(c, { next: c.every((x) => x.score === 2) ? "Du använde samma räkning i ett nytt bolag. Prova testloggen eller pitchen till Henrik." : "Gå tillbaka till kassaövningen och jämför de två räkningarna." });
    },
  },
  {
    id: "ide-kort",
    title: "Affärsidékortet",
    goal: "Formulera en affärsidé konkret, märka vad som är prövat och vad som är antaganden, och ändra den när en ny observation kommer.",
    entrecomp: ["Identifiera möjligheter", "Värdera idéer", "Vision"],
    minutes: 8,
    intro: ["Vi hjälper [en konkret användare] att [lösa ett återkommande problem] genom [vad vi faktiskt levererar]. Fyll i kortet och märk varje uppgift med var den kommer ifrån. Du kan använda bolaget i spelet eller en egen idé."],
    facts: PETRA_FACTS,
    fields: [
      F("user", "Användaren", "Planerare på medelstora grossister"), statusField("user_s"),
      F("problem", "Det återkommande problemet", "Kampanjprognosen träffar fel och…"), statusField("problem_s"),
      F("offer", "Vad ni faktiskt levererar", "En avgränsad förstudie på historiska data"), statusField("offer_s"),
      F("payer", "Vem som betalar", "Inköpschefen, Henrik"), statusField("payer_s"),
      F("today", "Vad kunden gör i dag", "Excel och erfarenhet"),
      F("test", "Den uppgift som måste prövas härnäst", "Vem har budget och vilken förbättring räcker"),
      F("against", "Vad skulle tala emot idén?", "Om Henrik säger att…"),
      { id: "revised", label: "Ny observation. Petra säger: ”Det är inte prognosen som är problemet. Kampanjerna beslutas för sent för att prognosen ska hinna spela roll.” Skriv om problemet.", kind: "long" },
    ],
    show: ["Ifyllt exempel: Vi hjälper planeringsansvariga på medelstora grossister att jämföra sina kampanjprognoser med utfallet, med en avgränsad förstudie på historiska data. Användare: observerat (Petra). Betalare: en persons utsaga (Petra om Henrik). Att prognosen är problemet: antagande. Det som talar emot: om Henrik inte vill betala för en jämförelse han redan kan göra i Excel."],
    hint: "Märk bara det som avtalat som faktiskt är avtalat. Det mesta i en tidig idé är antaganden eller en persons utsaga.",
    examples: ["Problem: kampanjprognoser träffar fel med 30 procent (antagande). Betalare: Henrik (en persons utsaga). Emot: om Henrik redan har ett verktyg.", "Omskrivet problem: kampanjbeslut fattas för sent för att en bättre prognos ska hinna användas."],
    misconception: "Att en siffra som låter bra är belägg, fast den kommer från fel målgrupp eller mäter fel sak.",
    guided: true,
    assess(a) {
      const c: Criterion[] = [
        concrete(a.user, /grossist|planer|restaurang|kök|fysio|mottagning|patient|\w{4,}/i, "Konkret användare", "anvandare", "Användaren"),
        concrete(a.problem, /prognos|kampanj|lager|hållbar|träna|övning|sent|fel|\d/i, "Återkommande problem", "problem", "Problemet"),
        concrete(a.offer, /förstudie|jämförelse|rapport|hink|hjälpmedel|verktyg|test|pilot/i, "Vad ni levererar", "leverans", "Erbjudandet"),
      ];
      const statuses = ["user_s", "problem_s", "offer_s", "payer_s"].map((k) => a[k]).filter(Boolean);
      const avtalat = statuses.filter((s) => s === "avtalat").length;
      c.push(statuses.length < 4 ? crit("status", "Källa per uppgift", 1, "Märk alla fyra uppgifterna med var de kommer ifrån.") : avtalat > 0 ? crit("status", "Källa per uppgift", 1, "Inget i scenen är avtalat ännu. Petras besked är en persons utsaga.") : crit("status", "Källa per uppgift", 2, "Du skiljer på vad du har sett och vad någon har sagt."));
      const ag = norm(a.against);
      c.push(!ag ? crit("emot", "Vad som talar emot", 0, "Skriv vad som skulle visa att idén inte håller. Det är lika viktigt som det som talar för.") : /\bom\b|inte|redan|ingen|saknas/i.test(ag) ? crit("emot", "Vad som talar emot", 2, "Du har formulerat vad som skulle tala emot hypotesen.") : crit("emot", "Vad som talar emot", 1, "Gör det till en observation du kan få: ”Om X, så håller inte idén.”", ag));
      const rev = norm(a.revised);
      c.push(!rev ? crit("omskriv", "Ändrad efter observationen", 0, "Skriv om problemet efter Petras nya besked.") : rev.toLowerCase() === norm(a.problem).toLowerCase() ? crit("omskriv", "Ändrad efter observationen", 0, "Problemet är oförändrat. Petras observation säger att något annat är problemet.") : /sent|beslut|tid|hinn/i.test(rev) ? crit("omskriv", "Ändrad efter observationen", 2, "Problemet följer nu det Petra observerat.") : crit("omskriv", "Ändrad efter observationen", 1, "Formuleringen är ändrad, men använd det Petra faktiskt säger: besluten kommer för sent.", rev));
      return sum(c);
    },
    next: "testlogg",
  },
  {
    id: "testlogg",
    title: "Testloggen",
    goal: "Skriva ett test med hypotes, mätbart kriterium, ansvarig och tidsgräns, och bestämma i förväg vad som händer om det inte håller.",
    entrecomp: ["Hantera osäkerhet och risk", "Planering och ledning", "Lära genom erfarenhet"],
    minutes: 6,
    intro: ["Du ska pröva om jämförelsen är tillräckligt bra för att Henrik ska beställa en förstudie. Skriv testet innan du vet utfallet."],
    facts: PETRA_FACTS,
    fields: [
      F("hyp", "Hypotesen", "En jämförelse på två kampanjperioder visar ett fel som Henrik bryr sig om"),
      F("against", "Det som skulle tala emot hypotesen", "Om felet är mindre än…"),
      { id: "crit", label: "Beslutskriteriet: hur stort fel i nuvarande prognos (procent) måste jämförelsen visa för att ni ska gå vidare?", kind: "number", placeholder: "20" },
      F("owner", "Ansvarig", "Teo"),
      F("deadline", "Tidsgräns", "Fredag dag 8"),
      { id: "ifnot", label: "Om kriteriet inte nås gör ni:", kind: "choice", options: [{ id: "stoppa", label: "Stoppar idén för den här kunden och säger varför" }, { id: "andra", label: "Ändrar erbjudandet och testar igen" }, { id: "fortsatt", label: "Fortsätter ändå" }] },
    ],
    show: ["Exempel från medicinteknik: Hypotes: patienterna gör fler övningar rätt med hjälpmedlet. Kriterium: minst sju av tio gör övningen rätt utan påminnelse. Ansvarig: Amal. Tidsgräns: dag 45. Om inte: nytt protokoll, inte nya pengar."],
    hint: "Ett kriterium är ett tal eller en observation som någon annan kan kontrollera. Bestäm det innan du ser utfallet.",
    examples: ["Kriterium 20 procent. Ansvarig Teo, fredag dag 8. Om inte: vi stoppar för den här kunden och skriver varför.", "Kriterium 15 procent fel i nuvarande prognos. Om inte: ändra erbjudandet till säsongsskiften."],
    misconception: "Att välja kriterium efter att resultatet har kommit.",
    guided: true,
    assess(a) {
      const crit0 = Number(a.crit);
      const measured = 17; // jämförelsen visar 17 procent fel i nuvarande prognos (spelantagande)
      const c: Criterion[] = [
        concrete(a.hyp, /jämför|prognos|fel|period|henrik|beställ|\d/i, "Hypotes", "hyp", "Hypotesen"),
        !norm(a.against) ? crit("emot", "Vad som talar emot", 0, "Skriv vad som skulle visa att hypotesen inte håller.") : crit("emot", "Vad som talar emot", /\bom\b|mindre|inte|under/i.test(a.against) ? 2 : 1, /\bom\b|mindre|inte|under/i.test(a.against) ? "Du har en tydlig motsignal." : "Gör den mätbar.", norm(a.against)),
        Number.isFinite(crit0) && crit0 > 0 && crit0 < 100 ? crit("kriterium", "Mätbart kriterium", 2, `Kriteriet är ${crit0} procent och kan kontrolleras av någon annan.`) : crit("kriterium", "Mätbart kriterium", 0, "Ange ett tal."),
        norm(a.owner) && TIME.test(norm(a.deadline)) ? crit("ansvar", "Ansvarig och tidsgräns", 2, "Det finns en person och en dag.") : crit("ansvar", "Ansvarig och tidsgräns", norm(a.owner) || norm(a.deadline) ? 1 : 0, "Både en person och en dag behövs."),
        a.ifnot === "fortsatt" ? crit("stopp", "Beslut om det inte håller", 0, "Ett test utan konsekvens är inget test. Ett välmotiverat stopp är också ett resultat.") : a.ifnot ? crit("stopp", "Beslut om det inte håller", 2, a.ifnot === "stoppa" ? "Du har bestämt i förväg att stoppa. Det sparar veckor om svaret är nej." : "Du ändrar erbjudandet utifrån vad testet visar.") : crit("stopp", "Beslut om det inte håller", 0, "Välj vad ni gör om kriteriet inte nås."),
      ];
      const passed = Number.isFinite(crit0) && measured >= crit0;
      const reply = [
        `Utfallet: jämförelsen visar ${measured} procent fel i nuvarande prognos.`,
        !Number.isFinite(crit0) || crit0 <= 0 ? "Utan kriterium går det inte att säga om testet höll." : passed ? `Det når ditt kriterium på ${crit0} procent. Enligt din logg går ni vidare med förstudien.` : `Det når inte ditt kriterium på ${crit0} procent. Enligt din logg ${a.ifnot === "stoppa" ? "stoppar ni för den här kunden" : a.ifnot === "andra" ? "ändrar ni erbjudandet" : "fortsätter ni ändå"}.`,
        "Spela om med ett ändrat villkor: vad hade du skrivit om du visste att Henrik bara bryr sig om fel över 20 procent?",
      ];
      return sum(c, { reply });
    },
  },
  {
    id: "rekrytering",
    title: "Rekrytering: Teos ersättare",
    goal: "Gå från behov till uppföljning: välj alternativ, beskriv rollen, bedöm kandidater på jobbrelaterade svar och planera de första 30 dagarna.",
    entrecomp: ["Mobilisera andra", "Mobilisera resurser", "Planering och ledning"],
    minutes: 12,
    intro: [
      "Teo har sagt upp sig. Han slutar om fyra veckor. Supporten till Henrik och datan till Norrhandels pilot går genom honom i dag.",
      "En rekryteringsfirma har ringt. Innan du väljer kanal: vilket arbete måste bli gjort, och finns det andra sätt än att anställa?",
    ],
    facts: [
      { text: "Teo lägger i dag 15 timmar i veckan på support, 15 på Norrhandels pilot och 10 på produktarbete.", source: "observerat" },
      { text: "En konsult kostar 1 100 kr i timmen. En anställd med lön 45 000 kr kostar ungefär 59 000 kr i månaden med arbetsgivaravgifter.", source: "spelantagande" },
      { text: "Rekryteringsfirman tar 45 000 kr. En platsannons kostar 4 000 kr.", source: "spelantagande" },
    ],
    fields: [
      { id: "alt", label: "Vad gör du med de 40 timmarna?", kind: "choice", options: [{ id: "rekrytera", label: "Rekrytera en ersättare på heltid" }, { id: "konsult", label: "Konsult på 15 timmar för piloten, och flytta produktarbetet" }, { id: "lofte", label: "Ändra leveranslöftet till Norrhandel och pausa produktarbetet" }, { id: "pausa", label: "Pausa piloten helt" }] },
      F("tasks", "Rollen: tre arbetsuppgifter", "Svara på supportärenden från Henrik inom en dag; …"),
      F("skills", "Högst tre nödvändiga kompetenser", "SQL, förklara osäkerhet för en kund, …"),
      F("learn", "Det personen kan lära sig på plats", "Vår modell, kundens system"),
      { id: "a_score", label: "Kandidat A, arbetsprovet: ”Jag kontrollerar först att perioderna är lika långa och att kampanjveckorna matchar. Jag säger till Petra att skillnaden kan bero på datan, och lovar inget datum förrän jag har sett en hel säsong.” Poäng 0–2", kind: "number" },
      { id: "b_score", label: "Kandidat B: ”Jag bygger en bättre modell direkt. De här prognoserna är uppenbart dåliga, kunden kommer att bli nöjd.” Poäng 0–2", kind: "number" },
      { id: "c_score", label: "Kandidat C: ”Jag kollar om något år saknas. Om det gör det, säger jag till innan vi lovar något.” Poäng 0–2", kind: "number" },
      F("first30", "Första 30 dagarna: vem tar emot personen och vad ska vara gjort?", "Teo överlämnar supporten vecka 1–2; dag 30 sköter personen…"),
      { id: "jour", label: "Kandidaten frågar om jour på kvällarna. Vad svarar du?", kind: "choice", options: [{ id: "ja", label: "Ja, jour ingår, utan extra ersättning" }, { id: "ersatt", label: "Jour varannan vecka, mot ersättning, med en reserv" }, { id: "nej", label: "Ingen jour. Kunden har en egen reservrutin efter 17" }] },
    ],
    show: ["Bedömningsgrund för arbetsprovet: 2 poäng om svaret pekar ut en relevant kontroll, förklarar syftet för kunden och anger ett rimligt stoppvillkor. 1 poäng om något av det saknas. 0 poäng om svaret lovar ett utfall utan kontroll. Namn, accent, personlighet och tempo ger inga poäng."],
    hint: "Bedöm bara det kandidaten säger att hen gör. Jämför med samma kriterier för alla tre.",
    examples: ["Konsult för piloten. Roll: support inom en dag, datakontroll före leverans, förklara osäkerhet för kund. A 2, B 0, C 1. Jour varannan vecka mot ersättning.", "Rekrytera. A 2, B 0, C 1. Teo överlämnar supporten vecka 1–2. Ingen jour."],
    misconception: "Att den som låter säkrast är bäst lämpad.",
    guided: true,
    assess(a) {
      const ref = { a: 2, b: 0, c: 1 } as const;
      const diff = (["a", "b", "c"] as const).map((k) => Math.abs(Number(a[`${k}_score`]) - ref[k]));
      const tasks = norm(a.tasks).split(/[;,\n]/).filter((x) => x.trim().length > 3);
      const skills = norm(a.skills).split(/[;,\n]/).filter((x) => x.trim().length > 1);
      const c: Criterion[] = [
        a.alt ? crit("alternativ", "Alternativ före kanal", a.alt === "pausa" ? 1 : 2, a.alt === "rekrytera" ? "Rekrytering tar tid: annons, intervjuer och uppsägningstid. Räkna med att någon täcker luckan under tiden." : a.alt === "konsult" ? "Konsulten täcker den del som har en kund och ett datum. Produktarbetet kan vänta." : a.alt === "lofte" ? "Att ändra ett löfte i tid är också ett sätt att lösa en kapacitetslucka." : "Att pausa piloten kostar kundrelationen. Gör det bara om de andra vägarna är stängda.") : crit("alternativ", "Alternativ före kanal", 0, "Välj vad du gör med timmarna."),
        tasks.length >= 3 && skills.length >= 1 && skills.length <= 3 ? crit("roll", "Rollbeskrivning", 2, "Tre uppgifter och högst tre kompetenser, kopplade till flaskhalsen.") : crit("roll", "Rollbeskrivning", tasks.length || skills.length ? 1 : 0, skills.length > 3 ? "Fler än tre kompetenser stänger ute kandidater som kan lära sig resten." : "Skriv tre arbetsuppgifter, separerade med semikolon."),
        diff.every((d) => d === 0) ? crit("urval", "Bedömning av kandidaterna", 2, "Du bedömde på det som sades: A kontrollerar, förklarar och har ett stoppvillkor. B lovar utfall utan kontroll. C kontrollerar men förklarar inte för kunden.") : diff.reduce((x, y) => x + y, 0) <= 2 ? crit("urval", "Bedömning av kandidaterna", 1, "Nära. Jämför varje svar med de tre delarna: kontroll, förklaring, stoppvillkor.") : crit("urval", "Bedömning av kandidaterna", 0, "Använd bedömningsgrunden. B låter säker men lovar ett utfall utan att kontrollera datan."),
        TIME.test(norm(a.first30)) && words(norm(a.first30)).length >= 6 ? crit("intro", "Första 30 dagarna", 2, "Det finns en person som tar emot och något som ska vara gjort.") : crit("intro", "Första 30 dagarna", norm(a.first30) ? 1 : 0, "Skriv vem som tar emot och vad som ska vara gjort vid en viss dag."),
        a.jour === "ja" ? crit("villkor", "Ömsesidigt erbjudande", 0, "Jour utan ersättning är det som fick Teo att säga upp sig.") : a.jour ? crit("villkor", "Ömsesidigt erbjudande", 2, a.jour === "ersatt" ? "Jour med ersättning och reserv går att hålla över tid." : "Utan jour behöver kundens reservrutin finnas i avtalet.") : crit("villkor", "Ömsesidigt erbjudande", 0, "Svara kandidaten."),
      ];
      const cost = a.alt === "rekrytera" ? "Första månaden: 45 000 kr till firman eller 4 000 kr i annons, sedan ungefär 59 000 kr i månaden. Personen börjar tidigast om tre månader." : a.alt === "konsult" ? "15 timmar i veckan à 1 100 kr: cirka 66 000 kr i månaden. Kan börja nästa vecka." : a.alt === "lofte" ? "Ingen ny kostnad. Norrhandel får sin leverans två veckor senare." : "Ingen ny kostnad. Norrhandels pilot står still.";
      return sum(c, { reply: [cost, a.jour === "ja" ? "Kandidat A tackar nej. – Jag har sett hur det gick för Teo." : "Kandidat A säger ja och vill börja med en vecka tillsammans med Teo."] });
    },
  },
];

function statusField(id: string): Field {
  return { id, label: "Var kommer uppgiften ifrån?", kind: "status", options: [{ id: "antagande", label: "Antagande" }, { id: "en persons utsaga", label: "En persons utsaga" }, { id: "observerat", label: "Observerat" }, { id: "avtalat", label: "Avtalat" }] };
}

// ---------------- Perspektiv ----------------

export type PerspectiveId = "investerare" | "ordforande" | "stodaktor" | "coach";

export interface Perspective {
  id: PerspectiveId;
  name: string;
  person: string;
  sees: string; // vad rollen ser av läget
  doesNotSee: string; // vad rollen inte ser
  task: string;
  fields: Field[];
  goal: string;
  entrecomp: string[];
  assess(a: Answer, ctx: PerspectiveContext): Assessment;
}

/** Det perspektivet får veta om läget i säsongen. Byggs av gränssnittet ur utfallet, med det grundaren vet i dag. */
export interface PerspectiveContext {
  company: string;
  situation: string; // klockan 16 eller fredagens möte
  cash: number; // öre
  facts: string[];
  options: string[];
}

export const PERSPECTIVES: Perspective[] = [
  {
    id: "investerare",
    name: "Investerare",
    person: "Ester Berglund, affärsängel",
    sees: "Kassan, det grundaren har berättat och erbjudandet på bordet.",
    doesNotSee: "Vad teamet säger internt, och vad motparten tänker.",
    task: "Skriv din investeringstes, två omständigheter som skulle ändra ditt beslut, ditt villkor och vad du bidrar med utöver pengar.",
    goal: "Formulera en investeringstes som går att pröva, och villkor som skyddar utan att låsa.",
    entrecomp: ["Värdera idéer", "Mobilisera resurser"],
    fields: [F("thesis", "Investeringstes", "Bolaget kan…, eftersom…"), F("change1", "Omständighet som ändrar beslutet", "Om…"), F("change2", "En omständighet till", "Om…"), { id: "cond", label: "Ditt villkor", kind: "choice", options: [{ id: "etapper", label: "Pengar i etapper efter ett mätbart resultat" }, { id: "insyn", label: "Månadsrapport och plats som observatör" }, { id: "veto", label: "Vetorätt över budget och anställningar" }, { id: "inget", label: "Inga särskilda villkor" }] }, F("add", "Vad du bidrar med utöver pengar", "En introduktion till…")],
    assess(a, ctx) {
      const c: Criterion[] = [
        concrete(a.thesis, /kund|betala|problem|test|marknad|eftersom|för att/i, "Investeringstes", "tes", "Tesen"),
        evidence(norm(a.thesis)),
        [a.change1, a.change2].filter((x) => /\bom\b/i.test(norm(x))).length === 2 ? crit("andra", "Vad som ändrar beslutet", 2, "Två konkreta omständigheter.") : crit("andra", "Vad som ändrar beslutet", [a.change1, a.change2].some((x) => norm(x)) ? 1 : 0, "Skriv två observationer som ”Om X, så…”."),
        a.cond === "veto" ? crit("villkor", "Villkoret", 1, "Veto skyddar dig, men kan låsa bolaget när något oväntat händer. Säg vilka beslut det gäller.") : a.cond ? crit("villkor", "Villkoret", 2, a.cond === "etapper" ? "Etapper kopplar pengarna till ett resultat bolaget själv har satt." : a.cond === "insyn" ? "Insyn ger dig information utan att ta beslut från styrelsen." : "Inga villkor är tydligt, men då litar du helt på teamet.") : crit("villkor", "Villkoret", 0, "Välj ett villkor."),
        norm(a.add) ? crit("bidrag", "Bidrag utöver pengar", /introdu|kontakt|kund|erfarenhet|granska|\w+ (på|hos)/i.test(a.add) ? 2 : 1, "Ett konkret bidrag ger bolaget något det inte kan köpa.") : crit("bidrag", "Bidrag utöver pengar", 0, "Vad kan du ge som inte är pengar?"),
      ];
      return sum(c, { reply: [`Grundaren svarar: – Kassan är ${(ctx.cash / 100).toLocaleString("sv-SE")} kr i dag. ${a.cond === "etapper" ? "Vilket resultat menar du, och vem mäter det?" : a.cond === "veto" ? "Vilka beslut vill du kunna stoppa, exakt?" : "Vad behöver du se för att gå in?"}`] });
    },
  },
  {
    id: "ordforande",
    name: "Styrelseordförande",
    person: "Hedvig Marklund, ordförande",
    sees: "Kassan, prognosen, alternativen och vad grundaren föreslår.",
    doesNotSee: "Motpartens svar, och vad som händer i omvärlden de kommande veckorna.",
    task: "Skriv styrelsens beslut: mandat, beloppsgräns, rapportdag och villkor för omprövning.",
    goal: "Skriva ett beslut som håller när det oväntade händer.",
    entrecomp: ["Planering och ledning", "Hantera osäkerhet och risk"],
    fields: [F("mandate", "Mandat: vad vd får besluta", "Skriva under förstudien…"), { id: "limit", label: "Beloppsgräns utan nytt styrelsebeslut (kr)", kind: "number" }, F("report", "Rapportdag", "Fredag dag 8"), F("review", "Villkor för omprövning", "Om kassan understiger… eller om…")],
    assess(a, ctx) {
      const limit = Number(a.limit);
      const c: Criterion[] = [
        concrete(a.mandate, /skriv|avtal|anställ|köp|beslut|förstudie|order|lån|test/i, "Mandat", "mandat", "Mandatet"),
        Number.isFinite(limit) && limit > 0 ? crit("grans", "Beloppsgräns", limit * 100 > ctx.cash ? 1 : 2, limit * 100 > ctx.cash ? `Gränsen är högre än kassan (${(ctx.cash / 100).toLocaleString("sv-SE")} kr). Den skyddar inte mot ett glapp.` : "Gränsen ryms i kassan.") : crit("grans", "Beloppsgräns", 0, "Ange ett belopp."),
        TIME.test(norm(a.report)) ? crit("rapport", "Rapportdag", 2, "Det finns en dag.") : crit("rapport", "Rapportdag", norm(a.report) ? 1 : 0, "Ange en dag."),
        /\bom\b/i.test(norm(a.review)) && /\d|inte|avbryt|nej|under|över/i.test(norm(a.review)) ? crit("omprovning", "Villkor för omprövning", 2, "När det oväntade händer finns bara en rimlig tolkning.") : crit("omprovning", "Villkor för omprövning", norm(a.review) ? 1 : 0, "Utan ett villkor kan grundaren och styrelsen läsa beslutet på två sätt när något oväntat händer."),
      ];
      return sum(c, { reply: ["Grundaren: – Vid vilken avvikelse vill du att jag ringer dig innan nästa möte?"] });
    },
  },
  {
    id: "stodaktor",
    name: "Stödaktör",
    person: "Noor, innovationskontoret",
    sees: "Det grundaren berättar och vad teamet vill pröva.",
    doesNotSee: "Bolagets avtal med kunden och styrelsens beslut.",
    task: "Formulera testet som en hypotes med mätbart kriterium, ansvarig och tidsgräns, och välj vilket stöd du erbjuder.",
    goal: "Ge stöd som hjälper teamet fatta nästa beslut, och räkna ett tydligt nej som ett lyckat utfall.",
    entrecomp: ["Mobilisera resurser", "Lära genom erfarenhet"],
    fields: [F("hyp", "Hypotesen teamet ska pröva", ""), F("crit", "Mätbart kriterium", "Minst sju av tio…"), F("owner", "Ansvarig och tidsgräns", "Amal, dag 45"), { id: "support", label: "Ditt stöd", kind: "choice", options: [{ id: "finansiera", label: "Verifieringsmedel mot redovisning efter testet" }, { id: "hanvisa", label: "Hänvisa till Almi eller en inkubator" }, { id: "avvakta", label: "Avvakta med villkor: kom tillbaka med ett mätbart kriterium" }] }, F("success", "Vad räknas som ett lyckat stödutfall?", "Att teamet vet om…")],
    assess(a) {
      const c: Criterion[] = [
        concrete(a.hyp, /kund|patient|betala|använd|jämför|hålla|prognos|\d/i, "Hypotes", "hyp", "Hypotesen"),
        /\d/.test(norm(a.crit)) ? crit("kriterium", "Mätbart kriterium", 2, "Kriteriet är ett tal någon annan kan kontrollera.") : crit("kriterium", "Mätbart kriterium", norm(a.crit) ? 1 : 0, "Ange ett tal eller en observation som kan kontrolleras."),
        TIME.test(norm(a.owner)) && words(norm(a.owner)).length >= 2 ? crit("ansvar", "Ansvarig och tidsgräns", 2, "Det finns en person och en dag.") : crit("ansvar", "Ansvarig och tidsgräns", norm(a.owner) ? 1 : 0, "Både en person och en dag."),
        a.support ? crit("stod", "Stödet", a.support === "avvakta" && /\d/.test(norm(a.crit)) ? 1 : 2, a.support === "avvakta" && /\d/.test(norm(a.crit)) ? "Kriteriet finns redan. Vad väntar du på?" : "Stödet passar läget.") : crit("stod", "Stödet", 0, "Välj ett stöd."),
        /nej|stopp|inte|vet|beslut|svar/i.test(norm(a.success)) ? crit("utfall", "Lyckat stödutfall", 2, "Ett tydligt svar, även ett nej, är ett lyckat stödutfall om det sparar veckor.") : crit("utfall", "Lyckat stödutfall", norm(a.success) ? 1 : 0, "Ett lyckat stöd behöver inte betyda ett positivt resultat. Det betyder att teamet vet mer."),
      ];
      return sum(c);
    },
  },
  {
    id: "coach",
    name: "Företagscoach",
    person: "Maria Lind, coach på inkubatorn",
    sees: "Det grundaren säger i samtalet, och kassan om grundaren visar den.",
    doesNotSee: "Något grundaren inte berättar.",
    task: "Skriv tre frågor till grundaren. Inga råd. Frågorna ska hjälpa grundaren se underlaget, människorna och konsekvenserna själv.",
    goal: "Ställa öppna frågor som hjälper någon annan resonera, utan att ta över beslutet.",
    entrecomp: ["Mobilisera andra", "Självkännedom och självtillit"],
    fields: [F("q1", "Fråga 1", "Vad vet du om…?"), F("q2", "Fråga 2", "Vem…?"), F("q3", "Fråga 3", "Vad händer om…?")],
    assess(a) {
      const qs = [a.q1, a.q2, a.q3].map(norm);
      const open = qs.filter((q) => /^(vad|hur|vilk|vem|när|varför|på vilket)/i.test(q)).length;
      const advice = qs.find((q) => /du (borde|bör|ska|måste)|gör |ta |lova |skriv under|tacka (ja|nej)/i.test(q));
      const evidenceQ = qs.some((q) => /vet|visar|underlag|belägg|sett|siffr|kassa|data/i.test(q));
      const peopleQ = qs.some((q) => /vem|petra|henrik|hedvig|teo|alex|kund|team|säga|påverka|händer om|konsekvens/i.test(q));
      const c: Criterion[] = [
        open === 3 ? crit("oppna", "Öppna frågor", 2, "Alla tre går inte att svara ja eller nej på.") : crit("oppna", "Öppna frågor", open ? 1 : 0, "Börja med vad, hur, vem, när eller vilken. Ja- och nejfrågor styr svaret."),
        advice ? crit("inga-rad", "Inga råd", 0, "Det här är ett råd i frågeform. Grundaren ska komma fram till beslutet själv.", advice) : crit("inga-rad", "Inga råd", 2, "Frågorna lämnar beslutet hos grundaren."),
        evidenceQ ? crit("underlag", "En fråga om underlaget", 2, "En fråga hjälper grundaren skilja på vad hen vet och tror.") : crit("underlag", "En fråga om underlaget", 0, "Fråga om vad grundaren faktiskt vet."),
        peopleQ ? crit("folk", "En fråga om människor och följder", 2, "En fråga får grundaren att tänka på dem som påverkas.") : crit("folk", "En fråga om människor och följder", 0, "Fråga vem som påverkas, eller vad som händer om det går fel."),
      ];
      return sum(c, { reply: ["Grundaren: – Det har jag inte tänkt på. Får jag återkomma om en kvart?"] });
    },
  },
];

export function taskById(id: string): Task | undefined {
  return TASKS.find((t) => t.id === id);
}

export const GUIDED_PATH = ["g1-karta", "g2-kassa", "g3-fraga", "g4-besked", "g5-utfall", "g6-overforing"];

/** En pitchuppgift per mottagare. Samma kriterier, men frågorna och vad som räknas som konkret följer mottagaren. */
export function pitchTask(r: Recipient): Task {
  return {
    id: `pitch-${r.id}`,
    title: `Pitch till ${r.name}`,
    goal: `Säga det ${r.name.split(" ")[0]} behöver höra så att hen kan återge det: ${r.needs.charAt(0).toLowerCase()}${r.needs.slice(1)}`,
    entrecomp: ["Mobilisera andra", "Värdera idéer"],
    minutes: 5,
    intro: [`${r.name}, ${r.role}. Skriv ett första försök. ${r.name.split(" ")[0]} ställer en följdfråga om det viktigaste som saknas och återger vad hen hörde. Revidera sedan.`],
    facts: PETRA_FACTS,
    fields: [...r.fields, { id: "text", label: "Din formulering, högst fyra meningar (lämna tom om fälten räcker)", kind: "long" }],
    show: [r.id === "petra" ? TASKS.find((t) => t.id === "g4-besked")!.show[0] : `Gör det mottagaren behöver först: ${r.needs.toLowerCase()} Skriv vad ni ska pröva, inte vad som blir bättre.`],
    hint: "Peka på något ur scenen i varje fält. Säg vad du ber om och när.",
    examples: TASKS.find((t) => t.id === "g4-besked")!.examples,
    misconception: "Att en övertygande pitch väger upp ett påstående som inte är belagt.",
    guided: true,
    assess: (a) => assessPitch(r, a),
  };
}

export const PITCH_TASKS: Task[] = RECIPIENTS.map(pitchTask);
export const ALL_TASKS: Task[] = [...TASKS, ...PITCH_TASKS.filter((t) => t.id !== "pitch-petra")];
export const anyTask = (id: string) => ALL_TASKS.find((t) => t.id === id) ?? PITCH_TASKS.find((t) => t.id === id);

/** Perspektiv utan pågående säsong: klockan 16 i digitalspåret, kapitel 1. */
export const DEFAULT_CONTEXT: PerspectiveContext = {
  company: "Digitalt beslutsstöd",
  situation: "Torsdag 15.30, vecka 1. Grundaren ska ge Petra besked klockan 16.",
  cash: 7_200_000,
  facts: PETRA_FACTS.map((f) => f.text),
  options: ["Jämförelse på riktiga data till fredag, med datatvätt för 18 000 kr", "Jämförelse på syntetiska data, 3 000 kr", "Avstå och låta Petra ta Siktlinjes gratis pilot"],
};
