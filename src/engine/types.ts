import type { CashEvent, DayBalance, Ore } from "./core";

export type TrackId = "livsmedel" | "medtech" | "digital";
export type ProfileId = "forskare" | "bransch";
export type PreBoard = "prognos" | "specialist" | "alex";
export type Board = "tidig" | "optimistisk" | "vanta";
export type ActionId = "motpart" | "genomgang" | "kontroll" | "alex" | "noor" | "kollega";
export type Offer = "A" | "B" | "C";
export type Mandate = "inget" | "grans" | "fritt";
export type Home = "ringt" | "sms" | "inget";
export type PersonKey = "hedvig" | "alex" | "motpart" | "specialist";
export type CounterpartMove = "hela" | "mindre" | "vantar" | "annan";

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
  | `action:${ActionId}`;

export interface Consequence {
  day: number;
  text: string;
  cause: Cause;
}

export interface RelationChange {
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
}

export interface Receivable {
  label: string;
  amount: Ore;
  due: number;
}

export interface Outcome {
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
}
