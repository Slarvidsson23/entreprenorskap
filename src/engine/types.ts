import type { CashEvent, DayBalance, Ore } from "./core";

export type TrackId = "livsmedel" | "medtech" | "digital";
export type ProfileId = "forskare" | "bransch";
export type PreBoard = "prognos" | "specialist" | "alex";
export type Board = "tidig" | "optimistisk" | "vanta";
export type ActionId = "motpart" | "genomgang" | "kontroll" | "alex" | "noor" | "kollega";
export type Offer = "A" | "B" | "C";
export type Mandate = "inget" | "grans" | "fritt";
export type Home = "ringt" | "sms" | "inget";
export type LifeId = "heltid" | "deltid" | "studier" | "omsorg";
export type PersonKey = "hedvig" | "alex" | "motpart" | "specialist";
export type CounterpartMove = "hela" | "mindre" | "vantar" | "annan";
/** Sätt att lösa en dag då kassan inte räcker. */
export type CrisisChoice = "anstand" | "hedvig" | "privat" | "faktura" | "paminnelse";
export type WarningChoice = "ring" | "vanta";
export type DealChoice = "a" | "b" | "c";

export interface Prediction2 {
  counter: "ja" | "nej"; // tror du att motbudet godtas?
  cash14: "lag" | "mellan" | "hog"; // kassan dag 14: under 25 000 kr, 25 000–100 000 kr, över 100 000 kr
  confidence: number;
}

export interface Prediction {
  cash: "aldrig" | "tidigt" | "senare";
  counterpart: CounterpartMove;
  assumption: "ext" | "betalning" | "hemma" | "inget";
  confidence: number; // 50..90
}

export interface Choices {
  preBoard: PreBoard;
  board: Board;
  actions: ActionId[];
  offer: Offer;
  mandate: Mandate;
  home: Home;
  prediction?: Prediction;
  crises?: Record<number, CrisisChoice>; // per dag; utelämnat: första tillgängliga alternativ (anstånd, annars påminnelse)
  replies?: Record<string, string>; // svar på förfrågningar; utelämnat: inget svar
  warning?: WarningChoice; // utelämnat: vänta (steg 1)
  deal?: DealChoice; // utelämnat: inget möte i vecka 2
  content?: string; // innehållsversion; utelämnat: senaste
  life?: LifeId; // grundarens vardag; utelämnat: heltid
  origin?: Record<string, string>; // valen i säsong 0; utelämnat: snabbstart utan säsong 0
}

/** Läget efter vecka 1, som villkoren i fredagens möte bygger på. */
export interface WeekSummary {
  motpartTrust: number;
  promise: "hållet" | "brutet" | "omförhandlat" | "öppet" | null;
  extOk: boolean;
  move: CounterpartMove;
  offer: Offer;
  specialistTrust: number;
  flags: string[]; // t.ex. "delat-parti", "delade-data", "teo-slutar"
  openReceivables: Ore; // obetalda, osålda kundfordringar som är kända dag 8
}

/** Det som är sant i omvärlden. Bestäms helt av spår och startfrö. */
export interface World {
  seed: number;
  extOk: boolean; // spårets avgörande osäkerhet
  hintCorrect: boolean; // stämmer specialistens magkänsla?
  paymentLate: boolean; // kommer den planerade inbetalningen sent?
}

/** Det grundaren vet klockan 16. */
export interface Knowledge {
  prognos: boolean;
  hint: boolean | null; // specialistens bedömning: true = tror att det håller
  truth: boolean | null; // kontrollerat svar
  advance: boolean; // vet vad motparten kan erbjuda
  competitor: boolean;
  noor: boolean;
  reference: boolean;
  alexArranged: boolean;
  deepTalk: boolean;
}

export type Cause =
  | "preboard"
  | "board"
  | "offer"
  | "mandate"
  | "home"
  | "world"
  | "carry"
  | "choice:crisis"
  | "choice:request"
  | "choice:warning"
  | "choice:deal"
  | `action:${ActionId}`;

export interface Consequence {
  day: number;
  text: string;
  cause: Cause;
}

export interface RelationChange {
  day: number;
  delta: number;
  reason: string;
  cause: Cause;
}

export interface Relation {
  start: number;
  end: number;
  changes: RelationChange[];
}

export interface PromiseRecord {
  to: string;
  text: string;
  status: "hållet" | "brutet" | "omförhandlat" | "öppet";
  settledDay?: number;
}

export interface Receivable {
  id: string; // stabilt över kapitelgränser
  label: string;
  amount: Ore;
  due: number;
  known: number;
  grant?: boolean; // beviljat bidrag, inte en kundfaktura: går inte att sälja
  sold?: { day: number; net: Ore; fee: Ore }; // såld till ett finansbolag
}

/** Ett lån. Återbetalningen blir en kassapost med `ref` = id när förfallodagen ligger inom kapitlet. */
export interface Debt {
  id: string;
  label: string;
  amount: Ore;
  due: number; // ursprunglig förfallodag
  day: number; // dagen lånet blev känt
  lender: "hedvig" | "privat" | "almi" | "bank";
  scheduled?: boolean; // återbetalningen finns redan som kassapost
}

/** Det som följer med från ett kapitel till nästa. Dagar är räknade i det nya kapitlet. */
export interface Carry {
  chapter: number;
  cash: Ore;
  relations: Record<PersonKey, number>;
  motpartName: string | null;
  events: CashEvent[];
  receivables: Receivable[];
  debts: Debt[];
  people: Record<string, number>; // senaste relationen med varje motpart, efter namn
  flags: string[];
  binds: { text: string; day: number; chapter: number }[];
  proofs: { text: string; day: number; chapter: number }[];
  captable: Record<string, number>;
  privateCash: Ore;
}

export interface Outcome {
  chapter: number;
  base: { monday: { label: string; amount: number; payee: string }; running: { label: string; amount: number }; inflow: { label: string; amount: number; payer: string } };
  world: World;
  knowledge: Knowledge;
  start: Ore;
  horizon: number;
  events: CashEvent[];
  receivables: Receivable[];
  series: DayBalance[];
  firstUnpaid: { day: number; shortfall: Ore } | null;
  lowest: DayBalance;
  consequences: Consequence[];
  relations: Record<PersonKey, Relation>;
  promises: PromiseRecord[];
  medals: string[];
  counterpartMove: CounterpartMove;
  needAfter16: boolean;
  postponed: boolean;
  failedAssumptions: Prediction["assumption"][];
  medalDays: Record<string, number>;
  binds: { text: string; day: number; chapter: number }[];
  proofs: { text: string; day: number; chapter: number }[];
  captable: Record<string, number>;
  privateCash: Ore; // kvar av hushållets buffert
  privateStart: Ore;
  crises: CrisisRecord[];
  debts: Debt[];
  recurring: { label: string; perMonth: Ore; firstDay: number; months: number }[];
  people: Record<string, number>;
  requests: RequestRecord[];
  flags: string[];
  needsWarning: boolean;
  week1: WeekSummary;
  dealAccepted: boolean | null; // godtogs motbudet (b)? null om inget motbud
}

export interface CrisisOption {
  id: CrisisChoice;
  available: boolean;
  amount: Ore; // pengar in, eller belopp som skjuts upp
  cost: Ore; // avgift, ränta eller rabatt
  why?: string;
  detail: string;
}

export interface CrisisRecord {
  day: number;
  gap: Ore;
  balanceBefore: Ore; // saldo vid föregående dags slut
  outflows: { label: string; amount: Ore }[];
  options: CrisisOption[];
  choice: CrisisChoice;
}

export interface RequestRecord {
  id: string;
  day: number;
  from: string;
  role: string;
  text: string[];
  options: { id: string; label: string; detail: string }[];
  reply: string | null;
}

/** Prognos efter spelets två veckor: vad som händer med lån, fordringar och fasta kostnader fram till `day`. */
export interface Outlook {
  day: number;
  start: Ore; // kassa dag 14
  lines: { label: string; amount: Ore; day: number; kind: "avtalat" | "fordran" | "lan" | "fast" }[];
  end: Ore;
  lowest: { day: number; balance: Ore }; // största finansieringsbehovet om negativt
  firstGap: { day: number; balance: Ore } | null; // första dag då saldot vid dagens slut är negativt
  days: { day: number; balance: Ore }[]; // saldo vid dagens slut, dagar med poster
}
