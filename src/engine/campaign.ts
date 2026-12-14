// Kampanjen: två spelveckor från torsdag dag 0 till torsdag dag 14.
// Allt tillstånd återskapas ur en lista av kommandon. Listan är sparfilen.
// Samma spår, profil, frö och kommandon ger alltid samma spel.

import { TRACKS } from "./content";
import { BLOCKS, DEAL_DAY, HORIZON, availableActions, isWeekend, knowledgeFrom, makeWorld, mondayAmounts, simulate } from "./sim";
import type {
  ActionId,
  Board,
  Choices,
  DealChoice,
  Home,
  Mandate,
  MondayChoice,
  Offer,
  Outcome,
  PreBoard,
  Prediction,
  Prediction2,
  ProfileId,
  TrackId,
  WarningChoice,
} from "./types";

export const SAVE_VERSION = 2;
export const CONTENT_VERSION = "steg-2";

export type Command =
  | { t: "pre"; v: PreBoard }
  | { t: "board"; v: Board }
  | { t: "act"; v: ActionId }
  | { t: "endBlocks" }
  | { t: "predict1"; v: Prediction }
  | { t: "decide"; offer: Offer; mandate: Mandate; home: Home }
  | { t: "next" }
  | { t: "monday"; v: MondayChoice }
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

export type Phase = "preboard" | "board" | "blocks" | "predict1" | "decide" | "day" | "monday" | "warning" | "predict2" | "deal" | "end";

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
  monday: MondayChoice | null;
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
    offer: null, mandate: null, home: null, monday: null, warning: null, prediction2: null, deal: null,
  };
}

export function choicesOf(g: Game): Choices | null {
  if (!g.offer || !g.mandate || !g.preBoard || !g.board) return null;
  return {
    preBoard: g.preBoard, board: g.board, actions: g.actions, offer: g.offer, mandate: g.mandate, home: g.home ?? "ringt",
    prediction: g.prediction ?? undefined, monday: g.monday ?? undefined, warning: g.warning ?? undefined, deal: g.deal ?? undefined,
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
  const g: Game = { ...g0, commands: [...g0.commands, cmd], actions: [...g0.actions] };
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
      const o = outcomeOf(g)!;
      if (next === 4 && o.mondayGap !== null && !g.monday) g.phase = "monday";
      else if (next === 5 && o.needsWarning && !g.warning) g.phase = "warning";
      else if (next === DEAL_DAY && !g.deal) g.phase = g.prediction2 ? "deal" : "predict2";
      return g;
    }
    case "monday": {
      if (g.phase !== "monday") fail("Inget måndagsbeslut nu");
      const o = outcomeOf(g)!;
      const am = mondayAmounts(o.mondayGap ?? 0);
      if (cmd.v === "privat" && am.privat === null) fail("Det privata sparandet räcker inte");
      if (cmd.v === "flytta" && !am.flytta) fail("Att flytta förfallet räcker inte");
      g.monday = cmd.v;
      g.phase = "day";
      return g;
    }
    case "warning":
      if (g.phase !== "warning") fail("Ingen varning nu");
      g.warning = cmd.v;
      g.phase = "day";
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
      g.phase = "day";
      return g;
    }
  }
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
  const m = idx("monday");
  if (m >= 0) out.push({ label: "Måndagens förfall", keep: m });
  const w = idx("warning");
  if (w >= 0) out.push({ label: "Tisdagens samtal", keep: w });
  const p2 = idx("predict2");
  if (p2 >= 0) out.push({ label: "Fredagens möte", keep: p2 + 1 });
  return out;
}

export function weekendStop(day: number): boolean {
  return isWeekend(day);
}
