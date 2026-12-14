import type { CashEvent, Ore } from "./core";
import type {
  Cause,
  CounterpartMove,
  DealChoice,
  Knowledge,
  Mandate,
  Offer,
  PersonKey,
  ProfileId,
  PromiseRecord,
  TrackId,
  WeekSummary,
  World,
} from "./types";

/** Det gränssnitt ett spår använder för att skriva följder. */
export interface Ctx {
  world: World;
  track: TrackId;
  /** Kapitlets planerade inbetalning, i kronor. */
  inflow: { label: string; amount: number; payer: string };
  k: Knowledge;
  offer: Offer;
  mandate: Mandate;
  profile: ProfileId;
  lateCall: boolean;
  add(e: CashEvent): void;
  say(day: number, text: string, cause: Cause): void;
  rel(p: PersonKey, delta: number, reason: string, cause: Cause): void;
  relNow(p: PersonKey): number;
  promise(to: string, text: string): PromiseRecord;
  settle(p: PromiseRecord, status: PromiseRecord["status"]): void;
  receivable(label: string, amount: Ore, due: number): void;
  /** En post som återkommer varje månad (28 dagar), med första förfallet `firstDay`. Positiv för intäkter. */
  recurring(label: string, perMonth: Ore, firstDay: number, months: number, cause?: string): void;
  debt(label: string, amount: Ore, due: number, lender?: "hedvig" | "privat" | "almi" | "bank"): void;
  medal(name: string): void;
  proof(text: string): void;
  bind(text: string): void;
  dilute(owner: string, postPpm: number): void;
  /** Ändra hushållets buffert (öre). Negativt när hushållet betalar något. Gäller från den dag följden skrivs. */
  household(delta: Ore): void;
  /** Hushållets buffert just nu. */
  householdNow(): Ore;
  /** Bolagets saldo vid slutet av dagen `day`, givet det som hänt hittills. */
  balanceAt(day: number): Ore;
  move(m: CounterpartMove): void;
  flag(name: string): void;
  hasFlag(name: string): boolean;
  /** Alla flaggor just nu, för följder som bär ett värde i flaggans namn. */
  ctxFlags(): string[];
  /** Kreditera en fordran som ännu inte är betald. Returnerar false om den inte finns. */
  dropReceivable(label: string): boolean;
  chapter: number;
}

/** Alla belopp i ett spår, i kronor. Texterna hämtar sina siffror härifrån. */
export interface Econ {
  start: number;
  monday: { label: string; amount: number; payee: string; salary?: boolean };
  running: { label: string; amount: number };
  inflow: { label: string; amount: number; payer: string };
  bridge: number; // styrelsens bryggmandat vid tidigt besked
  kontroll: number;
  [key: string]: unknown;
}

export interface OfferText {
  label: string;
  detail: string;
  binds: string;
}

export interface DealOption {
  id: DealChoice;
  label: string;
  detail: string;
  binds: string;
  available: boolean;
  why?: string;
  /** Vem som bestämmer vad efter beslutet: styrelseplats, veto, ensamrätt, borgen, informationsrätt. */
  control?: string;
}

export interface DealDef {
  who: { name: string; role: string };
  title: string;
  intro(o: WeekSummary): string[];
  options(o: WeekSummary): DealOption[];
  counterAccepted(o: WeekSummary): boolean;
  /** Frågan i förutsägelse 2 när alternativ B inte är ett motbud. Svaret jämförs med counterAccepted. */
  predict?: { question: string; yes: string; no: string };
  resolve(c: Ctx, choice: DealChoice, o: WeekSummary): void;
}

/** En förfrågan som en annan person skickar av sig själv, med egen tidsfrist. */
export interface RequestDef {
  id: string;
  day: number;
  from: string;
  role: string;
  text: string[];
  options: { id: string; label: string; detail: string }[];
  /** Innehållsversionen som scenen infördes i. Äldre sparfiler spelas upp utan den. */
  since?: string;
  /** Innehållsversionen som scenen ersattes i. Nyare genomspel får den inte. */
  until?: string;
  /** Text som beror på läget, till exempel kandidater som bestäms av fröet. Ersätter `text`. */
  textFor?(c: Ctx): string[];
  /** Alternativ som beror på läget. Ersätter `options`. */
  optionsFor?(c: Ctx): { id: string; label: string; detail: string }[];
  /** Visas förfrågan i den här omgången? Får bara bero på val och omvärld fram till `day`. */
  when(c: Ctx): boolean;
  /** Följder av svaret. `reply` är null om spelaren inte svarade. Följder dateras till `day` eller senare. */
  resolve(c: Ctx, reply: string | null): void;
}

export interface TrackDef {
  id: TrackId;
  name: string;
  tagline: string;
  teaser: string;
  pOk: number;
  econ: Econ;
  motpart: { name: string; role: string };
  specialist: { name: string; role: string; pron: "hon" | "han" | "hen" };
  competitor: string;
  slot: string;
  extAssumption: string;
  extOkText: string;
  extBadText: string;
  opening: string[];
  hint: { ok: string; bad: string };
  kontroll: { label: string; ok: string; bad: string };
  motpartCall: string;
  afterFour: string;
  offers: Record<Offer, OfferText>;
  mandateText: Record<Mandate, string>;
  warning: string[];
  resolve(c: Ctx): void;
  deal: DealDef;
  requests: RequestDef[];
  /** Körs dag 0 innan något annat, med det som följt med från tidigare kapitel. */
  onStart?(c: Ctx): void;
  /** Grundflödena kan bero på avtal och beslut från tidigare kapitel. */
  baseFor?(flags: string[]): Partial<Pick<Econ, "monday" | "running" | "inflow">>;
  /** Frågor till sakkunnig granskning av kapitlet. */
  review?: string[];
}

export interface ChapterInfo {
  n: number;
  title: string;
  weeks: string;
  theme: string;
  /** Förfrågningar som gäller alla spår i kapitlet. */
  requests: RequestDef[];
  /** Dagar då Hedvig inte går att nå. */
  hedvigAway: number[];
  hedvigAwayText: string;
}
