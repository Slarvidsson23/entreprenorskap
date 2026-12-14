import type { CashEvent, Ore } from "./core";
import type {
  Cause,
  CounterpartMove,
  Knowledge,
  Mandate,
  Offer,
  PersonKey,
  ProfileId,
  PromiseRecord,
  TrackId,
  World,
} from "./types";

/** Det gränssnitt ett spår använder för att skriva följder. */
export interface Ctx {
  world: World;
  k: Knowledge;
  offer: Offer;
  mandate: Mandate;
  profile: ProfileId;
  add(e: CashEvent): void;
  say(day: number, text: string, cause: Cause): void;
  rel(p: PersonKey, delta: number, reason: string, cause: Cause): void;
  relNow(p: PersonKey): number;
  promise(to: string, text: string): PromiseRecord;
  receivable(label: string, amount: Ore, due: number): void;
  medal(name: string): void;
  move(m: CounterpartMove): void;
}

export interface OfferText {
  label: string;
  detail: string;
  binds: string; // vad som blir bindande
}

export interface TrackDef {
  id: TrackId;
  name: string;
  tagline: string;
  teaser: string; // öppningsbild på startskärmen
  pOk: number;
  motpart: { name: string; role: string };
  specialist: { name: string; role: string; pron: "hon" | "han" | "hen" };
  competitor: string;
  slot: string; // vad det är som kan gå förlorat: "passet", "platsen"…
  base: { mondayLabel: string; runningLabel: string; inflowLabel: string; payer: string };
  extAssumption: string;
  extOkText: string;
  extBadText: string;
  opening: string[];
  hint: { ok: string; bad: string };
  kontroll: { label: string; cost: Ore; ok: string; bad: string };
  motpartCall: string;
  afterFour: string; // varför A kräver dig efter 16
  offers: Record<Offer, OfferText>;
  mandateText: Record<Mandate, string>;
  resolve(c: Ctx): void;
}
