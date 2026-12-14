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
  k: Knowledge;
  offer: Offer;
  mandate: Mandate;
  profile: ProfileId;
  lateCall: boolean; // grundaren ringde själv efter varningen på tisdagen
  /** Lägger till en kassapost. Utan `known` blir posten känd den dag beslutet fattades. */
  add(e: CashEvent): void;
  /** En följd som blir känd dag `day`. Senare relationsändringar och avgöranden dateras till samma dag. */
  say(day: number, text: string, cause: Cause): void;
  rel(p: PersonKey, delta: number, reason: string, cause: Cause): void;
  relNow(p: PersonKey): number;
  promise(to: string, text: string): PromiseRecord;
  settle(p: PromiseRecord, status: PromiseRecord["status"]): void;
  receivable(label: string, amount: Ore, due: number): void;
  medal(name: string): void;
  proof(text: string): void; // företagsbevis, t.ex. första återköpet
  bind(text: string): void; // åtagande som binder bolaget framåt
  dilute(owner: string, postPpm: number): void;
  move(m: CounterpartMove): void;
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
  why?: string; // varför alternativet är stängt eller villkorat
}

/** Fredagens möte i vecka 2: det andra huvudbeslutet. */
export interface DealDef {
  who: { name: string; role: string };
  title: string;
  intro(o: WeekSummary): string[];
  options(o: WeekSummary): DealOption[];
  counterAccepted(o: WeekSummary): boolean;
  resolve(c: Ctx, choice: DealChoice, o: WeekSummary): void;
}

export interface TrackDef {
  id: TrackId;
  name: string;
  tagline: string;
  teaser: string;
  pOk: number;
  motpart: { name: string; role: string };
  specialist: { name: string; role: string; pron: "hon" | "han" | "hen" };
  competitor: string;
  slot: string;
  base: { mondayLabel: string; runningLabel: string; inflowLabel: string; payer: string };
  extAssumption: string;
  extOkText: string;
  extBadText: string;
  opening: string[];
  hint: { ok: string; bad: string };
  kontroll: { label: string; cost: Ore; ok: string; bad: string };
  motpartCall: string;
  afterFour: string;
  offers: Record<Offer, OfferText>;
  mandateText: Record<Mandate, string>;
  warning: string[]; // tisdag dag 5, när avvikelsen syns och ingen har mandat
  resolve(c: Ctx): void;
  deal: DealDef;
}
