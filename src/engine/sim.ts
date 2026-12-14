import { firstUnpaid, kr, lowestBalance, projectBalance, rng, type CashEvent, type Ore } from "./core";
import { TRACKS } from "./content";
import type { Ctx } from "./track";
import type {
  ActionId,
  Choices,
  CounterpartMove,
  Knowledge,
  Outcome,
  PersonKey,
  PreBoard,
  Prediction,
  ProfileId,
  PromiseRecord,
  Receivable,
  Relation,
  TrackId,
  World,
} from "./types";

export const START_CASH: Ore = kr(11000);
export const HORIZON = 14;
export const BLOCKS = 3;
const WEEKDAYS = ["torsdag", "fredag", "lördag", "söndag", "måndag", "tisdag", "onsdag"];

export function dayName(day: number): string {
  return WEEKDAYS[((day % 7) + 7) % 7];
}

export function dayLabel(day: number): string {
  if (day === 0) return "i dag, torsdag";
  return `${dayName(day)} dag ${day}`;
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
  const relations: Record<PersonKey, Relation> = {
    hedvig: { start: 1, end: 1, changes: [] },
    alex: { start: 1, end: 1, changes: [] },
    motpart: { start: 1, end: 1, changes: [] },
    specialist: { start: 1, end: 1, changes: [] },
  };
  let move: CounterpartMove = "vantar";

  const ctx: Ctx = {
    world,
    k,
    offer: choices.offer,
    mandate: choices.mandate,
    profile,
    add: (e) => events.push(e),
    say: (day, text, cause) => consequences.push({ day, text, cause }),
    rel: (p, delta, reason, cause) => {
      relations[p].end += delta;
      relations[p].changes.push({ delta, reason, cause });
    },
    relNow: (p) => relations[p].end,
    promise: (to, text) => {
      const pr: PromiseRecord = { to, text, status: "öppet" };
      promises.push(pr);
      return pr;
    },
    receivable: (label, amount, due) => receivables.push({ label, amount, due }),
    medal: (m) => {
      if (!medals.includes(m)) medals.push(m);
    },
    move: (m) => (move = m),
  };

  // Grundflöden som alla spår delar.
  events.push({ id: "base-4-mandag", day: 4, amount: kr(-20000), label: def.base.mondayLabel, status: "avtalat" });
  events.push({ id: "base-7-lopande", day: 7, amount: kr(-3000), label: def.base.runningLabel, status: "avtalat" });
  if (world.paymentLate) {
    events.push({ id: "base-15-inflode", day: 15, amount: kr(18000), label: `${def.base.inflowLabel} (försenad)`, status: "osäkert", cause: "world" });
    ctx.say(11, `${def.base.inflowLabel} kom inte i dag som planerat. ${def.base.payer} lovar att betala fredag dag 15.`, "world");
  } else {
    events.push({ id: "base-11-inflode", day: 11, amount: kr(18000), label: def.base.inflowLabel, status: "planerat" });
  }

  // Samtal och kontroller före klockan 16.
  if (choices.actions.includes("kontroll") && def.kontroll.cost > 0) {
    events.push({ id: "act-0-kontroll", day: 0, amount: -def.kontroll.cost, label: def.kontroll.label.replace(/^Beställ e/, "E"), status: "bokfört", cause: "action:kontroll" });
  }
  if (k.reference) ctx.rel("motpart", 1, "En tidigare kollega gick i god för dig.", "action:kollega");
  if (k.deepTalk) ctx.rel("specialist", 1, `Du tog dig tid att gå igenom underlaget med ${def.specialist.name}.`, "action:genomgang");

  // Styrelsen.
  let bridge = false;
  if (choices.board === "tidig") {
    bridge = true;
    const day = k.prognos ? 1 : 4;
    events.push({ id: `board-${day}-agarlan`, day, amount: kr(20000), label: "Ägarlån enligt bryggmandat", status: "avtalat", cause: "board" });
    events.push({ id: "board-14-aterbet", day: 14, amount: kr(-20500), label: "Återbetalning av ägarlån inklusive avgift", status: "avtalat", cause: "board" });
    if (k.prognos) {
      ctx.say(1, "Ägarlånet på 20 000 kr kom in på fredagen, enligt styrelsens beslut.", "board");
      ctx.rel("hedvig", 1, "Du kom med en exakt siffra och ett konkret förslag.", "board");
    } else {
      ctx.say(4, "Ägarlånet kom in på måndagsmorgonen, efter att du mejlat siffrorna på torsdagskvällen.", "board");
    }
  }

  // Mandatet till specialisten.
  const s = def.specialist.name;
  if (choices.mandate === "grans") ctx.rel("specialist", 1, `${s} fick det mandat ${def.specialist.pron} bad om, med en tydlig gräns.`, "mandate");
  else if (choices.mandate === "fritt") ctx.rel("specialist", 0, `${s} fick fria händer men ingen gräns att hålla sig inom.`, "mandate");
  else ctx.rel("specialist", -1, `${s} fick inget mandat att agera utan dig.`, "mandate");

  // Spårets egna följder.
  def.resolve(ctx);

  // Verifieringsmedel via innovationskontoret.
  if (k.noor && choices.offer !== "C") {
    events.push({ id: "noor-13-verifiering", day: 13, amount: kr(5000), label: "Verifieringsmedel för avgränsat test", status: "planerat", cause: "action:noor" });
    ctx.say(13, "Innovationskontoret beviljade 5 000 kr i verifieringsmedel för testet. Ansökan tog en kväll.", "action:noor");
  }

  // Måndagens förfall: om kassan inte räcker flyttas betalningen mot en avgift.
  let postponed = false;
  const monday = projectBalance(START_CASH, events, 4)[4].balance;
  if (monday < 0) {
    postponed = true;
    const idx = events.findIndex((e) => e.id === "base-4-mandag");
    events[idx] = { ...events[idx], id: "base-12-mandag", day: 12, label: `${def.base.mondayLabel} (flyttad)`, cause: "board" };
    events.push({ id: "post-4-avgift", day: 4, amount: kr(-1500), label: "Dröjsmålsavgift för flyttat förfall", status: "bokfört", cause: "board" });
    if (track === "digital") {
      ctx.say(4, "Kassan räckte inte till Teos lön. Han gick med på att få den tisdag dag 12. Bolaget betalar 1 500 kr i ersättning för förseningen.", "board");
      ctx.rel("specialist", -2, "Hans lön kom åtta dagar sent.", "board");
    } else {
      ctx.say(4, `Kassan räckte inte till måndagens ${def.base.mondayLabel.charAt(0).toLowerCase() + def.base.mondayLabel.slice(1)}. Mottagaren flyttade förfallet till tisdag dag 12 mot 1 500 kr i dröjsmålsavgift och ett krav på förskottsbetalning nästa gång.`, "board");
    }
    if (choices.board === "optimistisk") {
      ctx.rel("hedvig", -2, "Hon fick veta om kassaglappet först när förfallet redan hade flyttats.", "board");
      ctx.say(5, "Hedvig begär en kassarapport varje fredag fram till nästa möte.", "board");
    } else if (choices.board === "vanta") {
      ctx.rel("hedvig", -1, "Siffrorna du lovade till fredag kom efter att förfallet flyttats.", "board");
    }
  }
  if (choices.board === "optimistisk" && promises.some((p) => p.status === "brutet")) {
    ctx.rel("hedvig", -1, "Hon hörde om förseningen från någon annan än dig.", "board");
  }

  // Hemma.
  const needAfter16 = choices.offer === "A" || (choices.offer === "B" && choices.mandate === "inget");
  const home = k.alexArranged ? "ringt-tidigt" : choices.home;
  const pickup = ctx.promise("Alex", "hämta på förskolan klockan 17");
  if (!needAfter16) {
    pickup.status = "hållet";
    ctx.say(0, "Du hann till förskolan klockan 17.", "home");
    if (k.alexArranged) ctx.say(0, "Alex hade ställt in sin egen kväll i onödan.", "home");
  } else if (home === "ringt-tidigt") {
    pickup.status = "omförhandlat";
    ctx.say(0, "Alex hämtade. Hen hade vetat sedan i eftermiddags och hunnit planera om.", "home");
    ctx.rel("alex", 1, "Du hörde av dig i god tid.", "home");
  } else if (home === "ringt") {
    pickup.status = "omförhandlat";
    ctx.say(0, "Du ringde Alex 16.05. Hen hämtade men fick ställa in sin träning.", "home");
    ctx.rel("alex", -1, "Beskedet kom en timme innan hen skulle ha gått.", "home");
  } else if (home === "sms") {
    pickup.status = "brutet";
    ctx.say(0, "Alex såg sms:et 16.50. Mormor hämtade.", "home");
    ctx.say(3, "På kylskåpet har någon skrivit ”mormor” över ditt namn på torsdagens rad.", "home");
    ctx.rel("alex", -1, "Mormor fick rycka in.", "home");
  } else {
    pickup.status = "brutet";
    ctx.say(0, "Klockan 17.20 ringde förskolan.", "home");
    ctx.say(3, "– Jag kunde ha hämtat henne ändå, säger Alex vid diskbänken. Det var därför jag ville att du skulle ringa före fyra.", "home");
    ctx.rel("alex", -2, "Du hörde inte av dig.", "home");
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
    counterpartMove: move,
    needAfter16,
    postponed,
    failedAssumptions,
  };
}

export interface PredictionScore {
  cash: { predicted: Prediction["cash"]; actual: Prediction["cash"]; hit: boolean };
  counterpart: { predicted: CounterpartMove; actual: CounterpartMove; hit: boolean };
  assumption: { predicted: Prediction["assumption"]; actual: Prediction["assumption"][]; hit: boolean };
  hits: number;
  confidence: number;
}

export function scorePrediction(p: Prediction, o: Outcome): PredictionScore {
  const actualCash: Prediction["cash"] = o.firstUnpaid === null ? "aldrig" : o.firstUnpaid.day <= 4 ? "tidigt" : "senare";
  const actualAssumption = o.failedAssumptions.length ? o.failedAssumptions : (["inget"] as Prediction["assumption"][]);
  const cash = { predicted: p.cash, actual: actualCash, hit: p.cash === actualCash };
  const counterpart = { predicted: p.counterpart, actual: o.counterpartMove, hit: p.counterpart === o.counterpartMove };
  const assumption = { predicted: p.assumption, actual: actualAssumption, hit: actualAssumption.includes(p.assumption) };
  return { cash, counterpart, assumption, hits: [cash, counterpart, assumption].filter((x) => x.hit).length, confidence: p.confidence };
}
