import { dilute as diluteTable, firstUnpaid, formatKr, kr, lowestBalance, PPM, projectBalance, rng, type CashEvent, type Ore } from "./core";
import { TRACKS } from "./content";
import type { Ctx } from "./track";
import type {
  ActionId,
  Choices,
  CounterpartMove,
  Knowledge,
  MondayChoice,
  Outcome,
  PersonKey,
  PreBoard,
  Prediction,
  Prediction2,
  ProfileId,
  PromiseRecord,
  Receivable,
  Relation,
  TrackId,
  WeekSummary,
  World,
} from "./types";

export const START_CASH: Ore = kr(11000);
export const PRIVATE_CASH: Ore = kr(25000);
export const HORIZON = 14;
export const BLOCKS = 3;
export const DEAL_DAY = 8;
const WEEKDAYS = ["torsdag", "fredag", "lördag", "söndag", "måndag", "tisdag", "onsdag"];

export function dayName(day: number): string {
  return WEEKDAYS[((day % 7) + 7) % 7];
}

export function dayLabel(day: number): string {
  if (day === 0) return "i dag, torsdag";
  return `${dayName(day)} dag ${day}`;
}

export function isWeekend(day: number): boolean {
  const d = ((day % 7) + 7) % 7;
  return d === 2 || d === 3;
}

/** Omvärlden bestäms av spår och frö. Samma frö ger alltid samma omvärld. */
export function makeWorld(track: TrackId, seed: number): World {
  const r = rng(seed ^ hashTrack(track));
  const extOk = r() < TRACKS[track].pOk;
  const hintCorrect = r() < 0.75;
  const paymentLate = r() < 0.2;
  return { seed, extOk, hintCorrect, paymentLate };
}

function hashTrack(t: string): number {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function availableActions(profile: ProfileId): ActionId[] {
  return ["motpart", "genomgang", "kontroll", "alex", profile === "forskare" ? "noor" : "kollega"];
}

/** Vad grundaren vet efter förmötet och de valda samtalen. */
export function knowledgeFrom(world: World, preBoard: PreBoard | null, actions: ActionId[]): Knowledge {
  const hintValue = world.hintCorrect ? world.extOk : !world.extOk;
  const talkedToSpecialist = preBoard === "specialist" || actions.includes("genomgang");
  return {
    prognos: preBoard === "prognos",
    hint: talkedToSpecialist ? hintValue : null,
    truth: actions.includes("kontroll") ? world.extOk : null,
    advance: actions.includes("motpart"),
    competitor: actions.includes("motpart") || actions.includes("kollega"),
    noor: actions.includes("noor"),
    reference: actions.includes("kollega"),
    alexArranged: preBoard === "alex" || actions.includes("alex"),
    deepTalk: actions.includes("genomgang"),
  };
}

export function validateChoices(c: Choices, profile: ProfileId): void {
  if (c.actions.length > BLOCKS) throw new Error("För många spelblock");
  if (new Set(c.actions).size !== c.actions.length) throw new Error("Samma samtal två gånger");
  const allowed = availableActions(profile);
  for (const a of c.actions) if (!allowed.includes(a)) throw new Error(`Otillgängligt val: ${a}`);
}

/** Visas varningen på tisdagen? Bara när ett bakslag annars träffar motparten utan förvarning. */
export function needsWarning(track: TrackId, world: World, k: Knowledge, c: Pick<Choices, "offer" | "mandate">): boolean {
  return c.offer === "A" && !world.extOk && c.mandate === "inget" && (track === "livsmedel" || k.truth !== false);
}

const roundUp = (ore: Ore, step: number) => Math.ceil(ore / kr(step)) * kr(step);

/** Belopp för måndagens alternativ, givet glappet. */
export function mondayAmounts(gap: Ore): { flytta: boolean; hedvig: Ore; privat: Ore | null } {
  const hedvig = Math.min(kr(30000), Math.max(kr(20000), roundUp(gap, 5000)));
  const privat = roundUp(gap, 1000);
  // Att flytta förfallet (20 000 kr) mot avgift (1 500 kr) löser bara glapp upp till 18 500 kr.
  return { flytta: gap <= kr(18500), hedvig, privat: privat <= kr(20000) ? privat : null };
}

export function simulate(track: TrackId, profile: ProfileId, choices: Choices, seed: number): Outcome {
  validateChoices(choices, profile);
  const def = TRACKS[track];
  const world = makeWorld(track, seed);
  const k = knowledgeFrom(world, choices.preBoard, choices.actions);

  const events: CashEvent[] = [];
  const consequences: Outcome["consequences"] = [];
  const receivables: Receivable[] = [];
  const promises: PromiseRecord[] = [];
  const medals: string[] = [];
  const medalDays: Record<string, number> = {};
  const binds: Outcome["binds"] = [];
  const proofs: Outcome["proofs"] = [];
  let captable: Record<string, number> = { Grundarna: PPM };
  let privateCash = PRIVATE_CASH;
  const relations: Record<PersonKey, Relation> = {
    hedvig: { start: 1, end: 1, changes: [] },
    alex: { start: 1, end: 1, changes: [] },
    motpart: { start: 1, end: 1, changes: [] },
    specialist: { start: 1, end: 1, changes: [] },
  };
  let move: CounterpartMove = "vantar";
  let decisionDay = 0;
  let lastDay = 0;
  const at = (d: number) => {
    lastDay = d;
    decisionDay = d;
  };
  const warn = needsWarning(track, world, k, choices);

  const ctx: Ctx = {
    world,
    k,
    offer: choices.offer,
    mandate: choices.mandate,
    profile,
    lateCall: warn && choices.warning === "ring",
    add: (e) => events.push({ ...e, known: e.known ?? decisionDay }),
    say: (day, text, cause) => {
      lastDay = day;
      consequences.push({ day, text, cause });
    },
    rel: (p, delta, reason, cause) => {
      relations[p].end += delta;
      relations[p].changes.push({ day: lastDay, delta, reason, cause });
    },
    relNow: (p) => relations[p].end,
    promise: (to, text) => {
      const pr: PromiseRecord = { to, text, status: "öppet" };
      promises.push(pr);
      return pr;
    },
    settle: (p, status) => {
      p.status = status;
      p.settledDay = lastDay;
    },
    receivable: (label, amount, due) => receivables.push({ label, amount, due, known: Math.max(lastDay, decisionDay) }),
    medal: (m) => {
      if (!medals.includes(m)) {
        medals.push(m);
        medalDays[m] = lastDay;
      }
    },
    proof: (text) => proofs.push({ text, day: lastDay }),
    bind: (text) => binds.push({ text, day: Math.max(lastDay, decisionDay) }),
    dilute: (owner, postPpm) => {
      captable = diluteTable(captable, owner, postPpm);
    },
    move: (m) => (move = m),
  };

  // Grundflöden som alla spår delar.
  events.push({ id: "base-4-mandag", day: 4, amount: kr(-20000), label: def.base.mondayLabel, status: "avtalat", known: 0 });
  events.push({ id: "base-7-lopande", day: 7, amount: kr(-3000), label: def.base.runningLabel, status: "avtalat", known: 0 });
  if (world.paymentLate) {
    events.push({ id: "base-15-inflode", day: 15, amount: kr(18000), label: `${def.base.inflowLabel} (försenad)`, status: "osäkert", cause: "world", known: 11, expectedDay: 11 });
    ctx.say(11, `${def.base.inflowLabel} kom inte i dag som planerat. ${def.base.payer} lovar att betala fredag dag 15.`, "world");
  } else {
    events.push({ id: "base-11-inflode", day: 11, amount: kr(18000), label: def.base.inflowLabel, status: "planerat", known: 0 });
  }

  // Samtal och kontroller före klockan 16.
  at(0);
  if (choices.actions.includes("kontroll") && def.kontroll.cost > 0) {
    ctx.add({ id: "act-0-kontroll", day: 0, amount: -def.kontroll.cost, label: def.kontroll.label.replace(/^Beställ e/, "E"), status: "bokfört", cause: "action:kontroll" });
  }
  if (k.reference) ctx.rel("motpart", 1, "En tidigare kollega gick i god för dig.", "action:kollega");
  if (k.deepTalk) ctx.rel("specialist", 1, `Du tog dig tid att gå igenom underlaget med ${def.specialist.name}.`, "action:genomgang");

  // Styrelsen.
  if (choices.board === "tidig") {
    const day = k.prognos ? 1 : 4;
    ctx.add({ id: `board-${day}-agarlan`, day, amount: kr(20000), label: "Ägarlån enligt bryggmandat", status: "avtalat", cause: "board" });
    ctx.add({ id: "board-14-aterbet", day: 14, amount: kr(-20500), label: "Återbetalning av ägarlån inklusive avgift", status: "avtalat", cause: "board" });
    if (k.prognos) {
      ctx.say(1, "Ägarlånet på 20 000 kr kom in på fredagen, enligt styrelsens beslut.", "board");
      ctx.rel("hedvig", 1, "Du kom med en exakt siffra och ett konkret förslag.", "board");
    } else {
      ctx.say(4, "Ägarlånet kom in på måndagsmorgonen, efter att du mejlat siffrorna på torsdagskvällen.", "board");
    }
  }

  // Mandatet till specialisten.
  at(0);
  const s = def.specialist.name;
  if (choices.mandate === "grans") ctx.rel("specialist", 1, `${s} fick det mandat ${def.specialist.pron} bad om, med en tydlig gräns.`, "mandate");
  else if (choices.mandate === "fritt") ctx.rel("specialist", 0, `${s} fick fria händer men ingen gräns att hålla sig inom.`, "mandate");
  else ctx.rel("specialist", -1, `${s} fick inget mandat att agera utan dig.`, "mandate");

  // Spårets egna följder.
  at(0);
  def.resolve(ctx);

  // Verifieringsmedel via innovationskontoret.
  at(0);
  if (k.noor && choices.offer !== "C") {
    ctx.add({ id: "noor-13-verifiering", day: 13, amount: kr(5000), label: "Verifieringsmedel för avgränsat test", status: "planerat", cause: "action:noor" });
    ctx.say(13, "Innovationskontoret beviljade 5 000 kr i verifieringsmedel för testet. Ansökan tog en kväll.", "action:noor");
  }

  // Måndagens förfall.
  at(4);
  let postponed = false;
  const monday4 = projectBalance(START_CASH, events, 4)[4].balance;
  const mondayGap = monday4 < 0 ? -monday4 : null;
  if (mondayGap !== null) {
    const amounts = mondayAmounts(mondayGap);
    let choice: MondayChoice = choices.monday ?? "flytta";
    if (choice === "privat" && amounts.privat === null) choice = "flytta";
    if (choice === "hedvig") {
      events.push({ id: "monday-4-agarlan", day: 4, amount: amounts.hedvig, label: "Ägarlån beviljat per telefon", status: "avtalat", cause: "choice:monday", known: 4 });
      events.push({ id: "monday-14-aterbet", day: 14, amount: -(amounts.hedvig + kr(500)), label: "Återbetalning av ägarlån inklusive avgift", status: "avtalat", cause: "choice:monday", known: 4 });
      ctx.say(4, `Du ringde Hedvig klockan 7.40. Hon beviljade ett ägarlån på ${formatKr(amounts.hedvig)} och förde in det i protokollet i efterhand.`, "choice:monday");
      if (choices.board === "optimistisk") {
        ctx.rel("hedvig", -1, "På torsdagen sa du att planen höll. På måndagen behövdes ett lån.", "choice:monday");
        ctx.say(4, "Hedvig begär en kassarapport varje fredag fram till nästa möte.", "choice:monday");
      } else if (choices.board === "vanta") {
        ctx.rel("hedvig", 0, "Siffrorna kom sent, men du ringde innan förfallet.", "choice:monday");
      }
    } else if (choice === "privat") {
      const amount = amounts.privat!;
      events.push({ id: "monday-4-privat", day: 4, amount, label: "Lån från grundaren, privat sparande", status: "bokfört", cause: "choice:monday", known: 4 });
      privateCash -= amount;
      ctx.say(4, `Du förde över ${formatKr(amount)} från ert gemensamma sparkonto till bolaget innan banken öppnade.`, "choice:monday");
      ctx.rel("alex", -1, "Hushållets buffert användes utan att ni pratat om det.", "choice:monday");
      if (choices.board !== "tidig") ctx.say(5, "Hedvig frågar varför ett lån från dig står i bokföringen utan styrelsebeslut.", "choice:monday");
    } else {
      postponed = true;
      const idx = events.findIndex((e) => e.id === "base-4-mandag");
      events[idx] = { ...events[idx], id: "base-12-mandag", day: 12, label: `${def.base.mondayLabel} (flyttad)`, cause: "board", known: 4 };
      events.push({ id: "post-4-avgift", day: 4, amount: kr(-1500), label: "Dröjsmålsavgift för flyttat förfall", status: "bokfört", cause: "board", known: 4 });
      const cause = choices.monday ? "choice:monday" : "board";
      if (track === "digital") {
        ctx.say(4, "Kassan räckte inte till Teos lön. Han gick med på att få den tisdag dag 12. Bolaget betalar 1 500 kr i ersättning för förseningen.", cause);
        ctx.rel("specialist", -2, "Hans lön kom åtta dagar sent.", cause);
      } else {
        ctx.say(4, `Kassan räckte inte till måndagens ${def.base.mondayLabel.charAt(0).toLowerCase() + def.base.mondayLabel.slice(1)}. Mottagaren flyttade förfallet till tisdag dag 12 mot 1 500 kr i dröjsmålsavgift och ett krav på förskottsbetalning nästa gång.`, cause);
      }
      if (choices.board === "optimistisk") {
        ctx.rel("hedvig", -2, "Hon fick veta om kassaglappet först när förfallet redan hade flyttats.", "board");
        ctx.say(5, "Hedvig begär en kassarapport varje fredag fram till nästa möte.", "board");
      } else if (choices.board === "vanta") {
        ctx.rel("hedvig", -1, "Siffrorna du lovade till fredag kom efter att förfallet flyttats.", "board");
      }
    }
  }
  at(8);
  if (choices.board === "optimistisk" && promises.some((p) => p.status === "brutet")) {
    ctx.rel("hedvig", -1, "Hon hörde om förseningen från någon annan än dig.", "board");
  }

  // Hemma.
  at(0);
  const needAfter16 = choices.offer === "A" || (choices.offer === "B" && choices.mandate === "inget");
  const home = k.alexArranged ? "ringt-tidigt" : choices.home;
  const pickup = ctx.promise("Alex", "hämta på förskolan klockan 17");
  if (!needAfter16) {
    ctx.say(0, "Du hann till förskolan klockan 17.", "home");
    ctx.settle(pickup, "hållet");
    if (k.alexArranged) ctx.say(0, "Alex hade ställt in sin egen kväll i onödan.", "home");
  } else if (home === "ringt-tidigt") {
    ctx.say(0, "Alex hämtade. Hen hade vetat sedan i eftermiddags och hunnit planera om.", "home");
    ctx.settle(pickup, "omförhandlat");
    ctx.rel("alex", 1, "Du hörde av dig i god tid.", "home");
  } else if (home === "ringt") {
    ctx.say(0, "Du ringde Alex 16.05. Hen hämtade men fick ställa in sin träning.", "home");
    ctx.settle(pickup, "omförhandlat");
    ctx.rel("alex", -1, "Beskedet kom en timme innan hen skulle ha gått.", "home");
  } else if (home === "sms") {
    ctx.say(0, "Alex såg sms:et 16.50. Mormor hämtade.", "home");
    ctx.settle(pickup, "brutet");
    ctx.say(3, "På kylskåpet har någon skrivit ”mormor” över ditt namn på torsdagens rad.", "home");
    ctx.rel("alex", -1, "Mormor fick rycka in.", "home");
  } else {
    ctx.say(0, "Klockan 17.20 ringde förskolan.", "home");
    ctx.settle(pickup, "brutet");
    ctx.say(3, "– Jag kunde ha hämtat henne ändå, säger Alex vid diskbänken. Det var därför jag ville att du skulle ringa före fyra.", "home");
    ctx.rel("alex", -2, "Du hörde inte av dig.", "home");
  }

  // Läget inför fredagens möte: bara det som avgjorts senast dag 8.
  const motpartPromise = promises.find((p) => p.to !== "Alex");
  const week1: WeekSummary = {
    motpartTrust: relations.motpart.start + relations.motpart.changes.filter((c) => c.day <= DEAL_DAY).reduce((a, c) => a + c.delta, 0),
    promise: motpartPromise ? ((motpartPromise.settledDay ?? 99) <= DEAL_DAY ? motpartPromise.status : "öppet") : null,
    extOk: world.extOk,
    move,
    offer: choices.offer,
  };

  // Vecka 2: fredagens möte.
  let dealAccepted: boolean | null = null;
  if (choices.deal) {
    const opt = def.deal.options(week1).find((o) => o.id === choices.deal);
    if (!opt || !opt.available) throw new Error(`Alternativet ${choices.deal} är inte tillgängligt`);
    at(DEAL_DAY);
    def.deal.resolve(ctx, choices.deal, week1);
    if (choices.deal === "b") dealAccepted = def.deal.counterAccepted(week1);
  }

  const failedAssumptions: Prediction["assumption"][] = [];
  const offerTestsExt = choices.offer === "A" || (track === "livsmedel" && choices.offer === "B");
  if (!world.extOk && offerTestsExt) failedAssumptions.push("ext");
  if (world.paymentLate) failedAssumptions.push("betalning");
  if (needAfter16 && !k.alexArranged && choices.home !== "ringt") failedAssumptions.push("hemma");

  consequences.sort((a, b) => a.day - b.day);
  return {
    world,
    knowledge: k,
    start: START_CASH,
    horizon: HORIZON,
    events,
    receivables,
    series: projectBalance(START_CASH, events, HORIZON),
    firstUnpaid: firstUnpaid(START_CASH, events, HORIZON),
    lowest: lowestBalance(START_CASH, events, HORIZON),
    consequences,
    relations,
    promises,
    medals,
    medalDays,
    binds,
    proofs,
    captable,
    privateCash,
    counterpartMove: move,
    needAfter16,
    postponed,
    failedAssumptions,
    mondayGap,
    needsWarning: warn,
    week1,
    dealAccepted,
  };
}

/** Kassan som grundaren ser den dag `day`: bokfört fram till i dag, och det som är känt eller väntat framåt. */
export function knownEvents(o: Outcome, day: number): CashEvent[] {
  const out: CashEvent[] = [];
  for (const e of o.events) {
    const known = e.known ?? 0;
    if (known <= day) out.push(e);
    else if (e.expectedDay !== undefined) out.push({ ...e, day: e.expectedDay, status: "planerat", label: e.label.replace(/ \(försenad\)$/, "") });
  }
  return out;
}

export interface PredictionScore {
  cash: { predicted: Prediction["cash"]; actual: Prediction["cash"]; hit: boolean };
  counterpart: { predicted: CounterpartMove; actual: CounterpartMove; hit: boolean };
  assumption: { predicted: Prediction["assumption"]; actual: Prediction["assumption"][]; hit: boolean };
  hits: number;
  confidence: number;
}

export function scorePrediction(p: Prediction, o: Outcome): PredictionScore {
  const firstWeek = o.series.slice(0, 8).find((x) => x.balance < 0);
  const unpaid = firstWeek ? { day: firstWeek.day } : null;
  const actualCash: Prediction["cash"] = unpaid === null ? "aldrig" : unpaid.day <= 4 ? "tidigt" : "senare";
  const actualAssumption = o.failedAssumptions.length ? o.failedAssumptions : (["inget"] as Prediction["assumption"][]);
  const cash = { predicted: p.cash, actual: actualCash, hit: p.cash === actualCash };
  const counterpart = { predicted: p.counterpart, actual: o.counterpartMove, hit: p.counterpart === o.counterpartMove };
  const assumption = { predicted: p.assumption, actual: actualAssumption, hit: actualAssumption.includes(p.assumption) };
  return { cash, counterpart, assumption, hits: [cash, counterpart, assumption].filter((x) => x.hit).length, confidence: p.confidence };
}

export interface Prediction2Score {
  counter: { predicted: Prediction2["counter"]; actual: Prediction2["counter"]; hit: boolean };
  cash14: { predicted: Prediction2["cash14"]; actual: Prediction2["cash14"]; hit: boolean };
  hits: number;
  confidence: number;
}

export function cashBand(ore: Ore): Prediction2["cash14"] {
  return ore < 0 ? "under" : ore <= kr(10000) ? "lag" : "hog";
}

export function scorePrediction2(track: TrackId, p: Prediction2, o: Outcome): Prediction2Score {
  const actualCounter = TRACKS[track].deal.counterAccepted(o.week1) ? "ja" : "nej";
  const actualCash = cashBand(o.series[HORIZON].balance);
  const counter = { predicted: p.counter, actual: actualCounter as Prediction2["counter"], hit: p.counter === actualCounter };
  const cash14 = { predicted: p.cash14, actual: actualCash, hit: p.cash14 === actualCash };
  return { counter, cash14, hits: [counter, cash14].filter((x) => x.hit).length, confidence: p.confidence };
}
