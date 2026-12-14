import { LIFE } from "./common";
// Kampanjen: två spelveckor från torsdag dag 0 till torsdag dag 14.
// Allt tillstånd återskapas ur en lista av kommandon. Listan är sparfilen.
// Samma spår, profil, frö och kommandon ger alltid samma spel.

import { chapterDef, SEASON_LENGTH } from "./season";
import { BLOCKS, DEAL_DAY, HORIZON, availableActions, carryFrom, freshCarry, isWeekend, knowledgeFrom, makeWorld, scorePrediction, scorePrediction2, simulate } from "./sim";
import type {
  ActionId,
  Board,
  Carry,
  Choices,
  CrisisChoice,
  DealChoice,
  Home,
  LifeId,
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

export const SAVE_VERSION = 4;
import { CONTENTS, CONTENT_VERSION } from "./version";
import { checkOrigin, originOf } from "./origin";
export { CONTENT_VERSION };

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
  | { t: "deal"; v: DealChoice }
  | { t: "chapter" };

export interface SaveFile {
  v: number;
  content: string;
  track: TrackId;
  profile: ProfileId;
  seed: number;
  life?: LifeId; // grundarens vardag; saknas i äldre sparfiler och betyder då heltid
  origin?: Record<string, string>; // valen i säsong 0; saknas vid snabbstart och i äldre sparfiler
  commands: Command[];
}

export type Phase = "preboard" | "board" | "blocks" | "predict1" | "decide" | "day" | "crisis" | "request" | "warning" | "predict2" | "deal" | "end";

/** Sammanfattning av ett avslutat kapitel, för säsongsbrevet. */
export interface ChapterSummary {
  chapter: number;
  start: number;
  cash14: number;
  lowest: number;
  crises: { day: number; choice: string }[];
  medals: string[];
  proofs: string[];
  motpart: string;
  promise: string | null;
  move: string;
  offer: string | null;
  deal: DealChoice | null;
  dealLabel: string | null;
  debts: number; // obetalda lån dag 14, öre
  dealAccepted: boolean | null;
  hits: number;
  of: number;
  confidence: number | null;
  relations: Record<string, number>;
  extOk: boolean;
}

export interface Game {
  track: TrackId;
  chapter: number;
  carry: Carry | null;
  results: ChapterSummary[];
  profile: ProfileId;
  seed: number;
  content: string; // innehållsversionen genomspelet började med
  life: LifeId;
  origin: Record<string, string> | null; // valen i säsong 0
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

export function newGame(track: TrackId, profile: ProfileId, seed: number, chapter = 1, content: string = CONTENT_VERSION, life: LifeId = "heltid", origin: Record<string, string> | null = null): Game {
  return {
    track, profile, seed, content, life, origin, commands: [], phase: "preboard", day: 0, prevDay: -1, chapter, carry: null, results: [],
    preBoard: null, board: null, actions: [], blocksDone: false, prediction: null,
    offer: null, mandate: null, home: null, crises: {}, replies: {}, warning: null, prediction2: null, deal: null,
  };
}

export function choicesOf(g: Game): Choices | null {
  if (!g.offer || !g.mandate || !g.preBoard || !g.board) return null;
  return {
    preBoard: g.preBoard, board: g.board, actions: g.actions, offer: g.offer, mandate: g.mandate, home: g.home ?? "ringt",
    prediction: g.prediction ?? undefined, crises: g.crises, replies: g.replies, warning: g.warning ?? undefined, deal: g.deal ?? undefined,
    content: g.content,
    life: g.life,
    ...(g.origin ? { origin: g.origin } : {}),
  };
}

const outcomes = new WeakMap<Game, { sig: string; o: Outcome | null }>();

/** Ett nytt genomspel som bygger på valen i säsong 0. Spår, profil och vardag kommer därifrån. */
export function gameFromOrigin(picks: Record<string, string>, seed: number): Game {
  const o = originOf(picks);
  return newGame(o.track, o.profile, seed, 1, CONTENT_VERSION, o.life, { ...picks });
}

/** Utfallet givet alla beslut hittills. Vad spelaren får se styrs av `day` och händelsernas `known`.
 *  Utfallet räknas en gång per spelläge och uppsättning beslut. Ett läge som ändras under `apply`
 *  får nya beslut och räknas därför om. */
export function outcomeOf(g: Game): Outcome | null {
  const c = choicesOf(g);
  const sig = JSON.stringify([g.chapter, c]);
  const hit = outcomes.get(g);
  if (hit && hit.sig === sig) return hit.o;
  const o = c ? simulate(g.track, g.profile, c, g.seed, g.carry ?? freshCarry(g.track, g.chapter)) : null;
  outcomes.set(g, { sig, o });
  return o;
}

const lcFirst = (x: string) => (/^[A-ZÅÄÖ][a-zåäö]/.test(x) && !/^(Hedvig|Alex|Teo)/.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x);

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
      if (g.actions.length >= blocksFor(g) || g.actions.includes(cmd.v)) fail("Samtalet går inte att välja");
      if (!availableActions(g.profile).includes(cmd.v)) fail("Samtalet finns inte för profilen");
      const k = knowledgeFrom(makeWorld(g.track, g.seed, g.chapter), g.preBoard, g.actions);
      if (cmd.v === "alex" && k.alexArranged) fail("Alex vet redan");
      g.actions.push(cmd.v);
      if (g.actions.length >= blocksFor(g)) g.blocksDone = true;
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
      if (LIFE[g.life].mustArrange && cmd.home === "inget") fail("Hämtningen måste ordnas");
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
      const opt = chapterDef(g.track, g.chapter).deal.options(o.week1).find((x) => x.id === cmd.v);
      if (!opt || !opt.available) fail("Alternativet är inte tillgängligt");
      g.deal = cmd.v;
      g.phase = pendingPhase(g);
      return g;
    }
    case "chapter": {
      if (g.phase !== "end") fail("Kapitlet är inte slut");
      if (g.chapter >= SEASON_LENGTH) fail("Säsongen är slut");
      const o = outcomeOf(g)!;
      const next: Game = {
        ...newGame(g.track, g.profile, g.seed, g.chapter + 1, g.content, g.life, g.origin),
        commands: g.commands,
        carry: carryFrom(g.track, o),
        results: [...g.results, summarize(g, o)],
      };
      return next;
    }
  }
}

export function summarize(g: Game, o: Outcome): ChapterSummary {
  const def = chapterDef(g.track, g.chapter);
  const p = o.promises.find((x) => x.to !== "Alex");
  const s1 = g.prediction ? scorePrediction(g.prediction, o) : null;
  const s2 = g.prediction2 ? scorePrediction2(g.track, g.prediction2, o) : null;
  const opt = g.deal ? def.deal.options(o.week1).find((x) => x.id === g.deal) : undefined;
  return {
    chapter: g.chapter,
    start: o.start,
    cash14: o.series[HORIZON].balance,
    lowest: o.lowest.balance,
    crises: o.crises.map((c) => ({ day: c.day, choice: c.choice })),
    medals: [...o.medals],
    proofs: o.proofs.filter((x) => x.chapter === g.chapter).map((x) => x.text),
    motpart: def.motpart.name,
    promise: p ? p.status : null,
    move: o.counterpartMove,
    offer: g.offer ? def.offers[g.offer].label : null,
    deal: g.deal,
    dealLabel: opt?.label ?? null,
    debts: o.debts.filter((d) => !o.events.some((e) => e.ref === d.id && e.voided === undefined && e.day <= HORIZON)).reduce((a, d) => a + d.amount, 0),
    dealAccepted: o.dealAccepted,
    hits: (s1?.hits ?? 0) + (s2?.hits ?? 0),
    of: (s1 ? 3 : 0) + (s2 ? 2 : 0),
    confidence: s1 ? Math.round((s1.confidence * 3 + (s2 ? s2.confidence * 2 : 0)) / (3 + (s2 ? 2 : 0))) : null,
    relations: { hedvig: o.relations.hedvig.end, alex: o.relations.alex.end, motpart: o.relations.motpart.end, specialist: o.relations.specialist.end },
    extOk: o.world.extOk,
  };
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

/** Antal spelblock före klockan 16: en halvtimme mindre med deltidsjobb. */
export function blocksFor(g: { life: LifeId }): number {
  return Math.min(BLOCKS, LIFE[g.life].blocks);
}

const COMMAND_FIELDS: Record<Command["t"], string[]> = {
  pre: ["v"], board: ["v"], act: ["v"], endBlocks: [], predict1: ["v"], decide: ["offer", "mandate", "home"], next: [],
  crisis: ["day", "v"], reply: ["id", "v"], warning: ["v"], predict2: ["v"], deal: ["v"], chapter: [],
};

/** Kontrollera att något ser ut som en sparfil innan den spelas upp. Felbeskeden ska gå att förstå utan kod. */
export function validateSave(x: unknown): SaveFile {
  if (!x || typeof x !== "object") fail("Det här är ingen sparfil från spelet.");
  const s = x as Partial<SaveFile>;
  if (typeof s.v !== "number" || !Array.isArray(s.commands)) fail("Det här är ingen sparfil från spelet.");
  if (s.v < SAVE_VERSION) fail(`Sparfilen kommer från en äldre version av spelet (version ${s.v}). Den här versionen läser version ${SAVE_VERSION}, och äldre genomspel går inte att spela upp.`);
  if (s.v > SAVE_VERSION) fail(`Sparfilen kommer från en nyare version av spelet (version ${s.v}). Ladda om sidan och försök igen.`);
  if (s.content !== undefined && !(CONTENTS as readonly string[]).includes(s.content)) fail(`Sparfilen hör till innehållet ”${s.content}”, som den här versionen av spelet inte känner till. Den läser ${CONTENTS.join(", ")}. Ladda om sidan och försök igen.`);
  if (s.life !== undefined && !(s.life in LIFE)) fail("Sparfilen har en okänd vardag för grundaren.");
  if (s.origin !== undefined) {
    const err = checkOrigin(s.origin);
    if (err) fail(err);
    const o = originOf(s.origin);
    if (o.track !== s.track || o.profile !== s.profile || o.life !== (s.life ?? "heltid")) fail("Valen från säsong 0 stämmer inte med bolaget, profilen eller vardagen i sparfilen.");
  }
  s.commands.forEach((c, i) => {
    if (!c || typeof c !== "object" || !(c.t in COMMAND_FIELDS)) fail(`Kommando ${i + 1} i sparfilen är okänt.`);
    for (const f of COMMAND_FIELDS[c.t as Command["t"]]) if (!(f in c)) fail(`Kommando ${i + 1} (${c.t}) saknar fältet ${f}.`);
  });
  return { ...(s as SaveFile), content: s.content ?? CONTENT_VERSION };
}

export function replay(save: SaveFile): Game {
  validateSave(save);
  if (!["livsmedel", "medtech", "digital"].includes(save.track)) fail("Okänt spår i sparfilen");
  if (save.profile !== "forskare" && save.profile !== "bransch") fail("Okänd profil i sparfilen");
  if (!Number.isSafeInteger(save.seed)) fail("Ogiltigt frö i sparfilen");
  let g = newGame(save.track, save.profile, save.seed, 1, save.content ?? CONTENTS[0], save.life ?? "heltid", save.origin ?? null);
  save.commands.forEach((c, i) => {
    try {
      g = step(g, c);
    } catch (e) {
      fail(`Kommando ${i + 1} (${c.t}) kunde inte spelas upp: ${(e as Error).message}`);
    }
  });
  return g;
}

/**
 * Spela upp så långt det går. Om ett kommando inte längre passar (till exempel efter en ändring i
 * innehållet) stannar uppspelningen före det, och spelaren kan fortsätta därifrån.
 */
export function replayPartial(save: SaveFile): { game: Game; failedAt: number | null; error: string | null; where: string } {
  validateSave(save);
  let g = newGame(save.track, save.profile, save.seed, 1, save.content ?? CONTENTS[0], save.life ?? "heltid", save.origin ?? null);
  for (let i = 0; i < save.commands.length; i++) {
    try {
      g = step(g, save.commands[i]);
    } catch (e) {
      return { game: g, failedAt: i, error: (e as Error).message, where: `kapitel ${g.chapter}, dag ${g.day}` };
    }
  }
  return { game: g, failedAt: null, error: null, where: `kapitel ${g.chapter}, dag ${g.day}` };
}

export function toSave(g: Game): SaveFile {
  return { v: SAVE_VERSION, content: g.content, track: g.track, profile: g.profile, seed: g.seed, ...(g.life !== "heltid" ? { life: g.life } : {}), ...(g.origin ? { origin: g.origin } : {}), commands: g.commands };
}

/** Spola tillbaka till ett tidigare läge: behåll de första `n` kommandona. */
export function rewind(g: Game, n: number): Game {
  return replay({ ...toSave(g), commands: g.commands.slice(0, n) });
}

/** Index för kommandon man kan spola tillbaka till, med etikett. */
export function rewindPoints(g: Game): { label: string; keep: number }[] {
  const out: { label: string; keep: number }[] = [];
  const p1 = g.commands.map((c, i) => (c.t === "predict1" ? i : -1)).filter((i) => i >= 0).pop() ?? -1;
  if (p1 >= 0) out.push({ label: "Klockan 16 på torsdagen", keep: p1 + 1 });
  // Bara punkter i det kapitel spelaren befinner sig i, plus början av varje tidigare kapitel.
  let ch = 1;
  let chStart = 0;
  g.commands.forEach((c, i) => {
    if (c.t === "chapter") {
      ch++;
      chStart = i + 1;
      return;
    }
    if (ch !== g.chapter) return;
    if (c.t === "crisis") out.push({ label: `Kassan dag ${c.day}`, keep: i });
    if (c.t === "reply") out.push({ label: c.v === "ignorera" ? `Förfrågan från ${requestFrom(g, c.id)}, som du inte svarade på` : `Svaret till ${requestFrom(g, c.id)}`, keep: i });
    if (c.t === "warning") out.push({ label: "Tisdagens samtal", keep: i });
    if (c.t === "predict2") out.push({ label: "Fredagens möte", keep: i + 1 });
  });
  if (g.chapter > 1) out.push({ label: `Början av kapitlet`, keep: chStart });
  // Etiketten säger vilket kapitel punkten hör till.
  return out.map((p) => ({ ...p, label: `Kapitel ${g.chapter}: ${lcFirst(p.label)}` }));
}

function requestFrom(g: Game, id: string): string {
  return outcomeOf(g)?.requests.find((r) => r.id === id)?.from ?? id;
}

export function weekendStop(day: number): boolean {
  return isWeekend(day);
}
