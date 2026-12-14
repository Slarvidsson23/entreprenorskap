// Kampanjen: två spelveckor från torsdag dag 0 till torsdag dag 14.
// Allt tillstånd återskapas ur en lista av kommandon. Listan är sparfilen.
// Samma spår, profil, frö och kommandon ger alltid samma spel.

import { TRACKS } from "./content";
import { BLOCKS, DEAL_DAY, HORIZON, availableActions, isWeekend, knowledgeFrom, makeWorld, simulate } from "./sim";
import type {
  ActionId,
  Board,
  Choices,
  CrisisChoice,
  DealChoice,
  Home,
  Mandate,
  Offer,
  Outcome,
  PreBoard,
  Prediction,
  Prediction2,
  ProfileId,
  TrackId,
  WarningChoice,
} from "./types";

export const SAVE_VERSION = 3;
export const CONTENT_VERSION = "steg-3";

export type Command =
  | { t: "pre"; v: PreBoard }
  | { t: "board"; v: Board }
  | { t: "act"; v: ActionId }
  | { t: "endBlocks" }
  | { t: "predict1"; v: Prediction }
  | { t: "decide"; offer: Offer; mandate: Mandate; home: Home }
  | { t: "next" }
  | { t: "crisis"; day: number; v: CrisisChoice }
  | { t: "reply"; id: string; v: string }
  | { t: "warning"; v: WarningChoice }
  | { t: "predict2"; v: Prediction2 }
  | { t: "deal"; v: DealChoice };

export interface SaveFile {
  v: number;
  content: string;
  track: TrackId;
  profile: ProfileId;
  seed: number;
  commands: Command[];
}

export type Phase = "preboard" | "board" | "blocks" | "predict1" | "decide" | "day" | "crisis" | "request" | "warning" | "predict2" | "deal" | "end";

export interface Game {
  track: TrackId;
  profile: ProfileId;
  seed: number;
  commands: Command[];
  phase: Phase;
  day: number; // dagen grundaren befinner sig på
  prevDay: number; // föregående stopp; dagvyn visar det som hänt efter den
  preBoard: PreBoard | null;
  board: Board | null;
  actions: ActionId[];
  blocksDone: boolean;
  prediction: Prediction | null;
  offer: Offer | null;
  mandate: Mandate | null;
  home: Home | null;
  crises: Record<number, CrisisChoice>;
  replies: Record<string, string>;
  warning: WarningChoice | null;
  prediction2: Prediction2 | null;
  deal: DealChoice | null;
}

/** Dagar då spelet stannar. Helgen visas som ett stopp på söndagen. */
export const STOPS = [0, 1, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14];

export function newGame(track: TrackId, profile: ProfileId, seed: number): Game {
  return {
    track, profile, seed, commands: [], phase: "preboard", day: 0, prevDay: -1,
    preBoard: null, board: null, actions: [], blocksDone: false, prediction: null,
    offer: null, mandate: null, home: null, crises: {}, replies: {}, warning: null, prediction2: null, deal: null,
  };
}

export function choicesOf(g: Game): Choices | null {
  if (!g.offer || !g.mandate || !g.preBoard || !g.board) return null;
  return {
    preBoard: g.preBoard, board: g.board, actions: g.actions, offer: g.offer, mandate: g.mandate, home: g.home ?? "ringt",
    prediction: g.prediction ?? undefined, crises: g.crises, replies: g.replies, warning: g.warning ?? undefined, deal: g.deal ?? undefined,
  };
}

/** Utfallet givet alla beslut hittills. Vad spelaren får se styrs av `day` och händelsernas `known`. */
export function outcomeOf(g: Game): Outcome | null {
  const c = choicesOf(g);
  return c ? simulate(g.track, g.profile, c, g.seed) : null;
}

function fail(msg: string): never {
  throw new Error(msg);
}

/** Tillämpar ett kommando. Kastar ett fel om det inte är tillåtet just nu. */
export function apply(g0: Game, cmd: Command): Game {
  const g: Game = { ...g0, commands: [...g0.commands, cmd], actions: [...g0.actions], crises: { ...g0.crises }, replies: { ...g0.replies } };
  switch (cmd.t) {
    case "pre":
      if (g.phase !== "preboard" || g.preBoard) fail("Förmötet är redan avgjort");
      g.preBoard = cmd.v;
      g.phase = "board";
      return g;
    case "board":
      if (g.phase !== "board") fail("Inte styrelsemöte nu");
      g.board = cmd.v;
      g.phase = "blocks";
      return g;
    case "act": {
      if (g.phase !== "blocks" || g.blocksDone) fail("Spelblocken är slut");
      if (g.actions.length >= BLOCKS || g.actions.includes(cmd.v)) fail("Samtalet går inte att välja");
      if (!availableActions(g.profile).includes(cmd.v)) fail("Samtalet finns inte för profilen");
      const k = knowledgeFrom(makeWorld(g.track, g.seed), g.preBoard, g.actions);
      if (cmd.v === "alex" && k.alexArranged) fail("Alex vet redan");
      g.actions.push(cmd.v);
      if (g.actions.length >= BLOCKS) g.blocksDone = true;
      return g;
    }
    case "endBlocks":
      if (g.phase !== "blocks") fail("Inte spelblock nu");
      g.blocksDone = true;
      g.phase = "predict1";
      return g;
    case "predict1":
      if (g.phase !== "predict1") fail("Inte förutsägelse nu");
      g.prediction = cmd.v;
      g.phase = "decide";
      return g;
    case "decide":
      if (g.phase !== "decide") fail("Inte beslut nu");
      g.offer = cmd.offer;
      g.mandate = cmd.mandate;
      g.home = cmd.home;
      g.phase = "day";
      g.day = 0;
      g.prevDay = -1;
      return g;
    case "next": {
      if (g.phase !== "day") fail("Ett beslut väntar");
      if (g.day >= HORIZON) {
        g.phase = "end";
        return g;
      }
      const next = STOPS.find((d) => d > g.day)!;
      g.prevDay = g.day;
      g.day = next;
      g.phase = pendingPhase(g);
      return g;
    }
    case "crisis": {
      if (g.phase !== "crisis" || cmd.day !== g.day) fail("Ingen kassakris nu");
      const c = outcomeOf(g)!.crises.find((x) => x.day === g.day);
      const opt = c?.options.find((o) => o.id === cmd.v);
      if (!opt || !opt.available) fail("Alternativet går inte i dag");
      g.crises[g.day] = cmd.v;
      g.phase = pendingPhase(g);
      return g;
    }
    case "reply": {
      if (g.phase !== "request") fail("Ingen förfrågan nu");
      const r = pendingRequest(g);
      if (!r || r.id !== cmd.id) fail("Fel förfrågan");
      if (cmd.v !== "ignorera" && !r.options.some((o) => o.id === cmd.v)) fail("Okänt svar");
      g.replies[cmd.id] = cmd.v;
      g.phase = pendingPhase(g);
      return g;
    }
    case "warning":
      if (g.phase !== "warning") fail("Ingen varning nu");
      g.warning = cmd.v;
      g.phase = pendingPhase(g);
      return g;
    case "predict2":
      if (g.phase !== "predict2") fail("Inte förutsägelse nu");
      g.prediction2 = cmd.v;
      g.phase = "deal";
      return g;
    case "deal": {
      if (g.phase !== "deal") fail("Inget möte nu");
      const o = outcomeOf(g)!;
      const opt = TRACKS[g.track].deal.options(o.week1).find((x) => x.id === cmd.v);
      if (!opt || !opt.available) fail("Alternativet är inte tillgängligt");
      g.deal = cmd.v;
      g.phase = pendingPhase(g);
      return g;
    }
  }
}

/** Den förfrågan som väntar på svar i dag, om någon. */
export function pendingRequest(g: Game) {
  const o = outcomeOf(g);
  if (!o) return undefined;
  return o.requests.find((r) => r.day === g.day && g.replies[r.id] === undefined);
}

/** Vad som väntar den dag spelaren befinner sig på: kris på morgonen, sedan förfrågningar, varning och möte. */
export function pendingPhase(g: Game): Phase {
  const o = outcomeOf(g)!;
  if (o.crises.some((c) => c.day === g.day) && g.crises[g.day] === undefined) return "crisis";
  if (pendingRequest(g)) return "request";
  if (g.day === 5 && o.needsWarning && !g.warning) return "warning";
  if (g.day === DEAL_DAY && !g.deal) return g.prediction2 ? "deal" : "predict2";
  return "day";
}

/** Vilket steg spelaren är på före blocken: blocken slutar automatiskt när alla tre är använda. */
export function normalize(g: Game): Game {
  if (g.phase === "blocks" && g.blocksDone) return { ...g, phase: "predict1" };
  return g;
}

export function step(g: Game, cmd: Command): Game {
  return normalize(apply(g, cmd));
}

export function replay(save: SaveFile): Game {
  if (save.v !== SAVE_VERSION) fail(`Sparfilen har version ${save.v}, spelet läser version ${SAVE_VERSION}`);
  if (!TRACKS[save.track]) fail("Okänt spår i sparfilen");
  if (save.profile !== "forskare" && save.profile !== "bransch") fail("Okänd profil i sparfilen");
  if (!Number.isSafeInteger(save.seed)) fail("Ogiltigt frö i sparfilen");
  let g = newGame(save.track, save.profile, save.seed);
  save.commands.forEach((c, i) => {
    try {
      g = step(g, c);
    } catch (e) {
      fail(`Kommando ${i + 1} (${c.t}) kunde inte spelas upp: ${(e as Error).message}`);
    }
  });
  return g;
}

export function toSave(g: Game): SaveFile {
  return { v: SAVE_VERSION, content: CONTENT_VERSION, track: g.track, profile: g.profile, seed: g.seed, commands: g.commands };
}

/** Spola tillbaka till ett tidigare läge: behåll de första `n` kommandona. */
export function rewind(g: Game, n: number): Game {
  return replay({ ...toSave(g), commands: g.commands.slice(0, n) });
}

/** Index för kommandon man kan spola tillbaka till, med etikett. */
export function rewindPoints(g: Game): { label: string; keep: number }[] {
  const out: { label: string; keep: number }[] = [];
  const idx = (t: Command["t"]) => g.commands.findIndex((c) => c.t === t);
  const p1 = idx("predict1");
  if (p1 >= 0) out.push({ label: "Klockan 16 på torsdagen", keep: p1 + 1 });
  g.commands.forEach((c, i) => {
    if (c.t === "crisis") out.push({ label: `Kassan dag ${c.day}`, keep: i });
    if (c.t === "reply" && c.v !== "ignorera") out.push({ label: `Svaret till ${requestFrom(g, c.id)}`, keep: i });
    if (c.t === "warning") out.push({ label: "Tisdagens samtal", keep: i });
    if (c.t === "predict2") out.push({ label: "Fredagens möte", keep: i + 1 });
  });
  return out;
}

function requestFrom(g: Game, id: string): string {
  return outcomeOf(g)?.requests.find((r) => r.id === id)?.from ?? id;
}

export function weekendStop(day: number): boolean {
  return isWeekend(day);
}
