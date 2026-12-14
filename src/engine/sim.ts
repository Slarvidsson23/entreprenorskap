import { LIFE } from "./common";
import { contentAtLeast } from "./version";
import {
  dilute as diluteTable,
  feeOf,
  firstUnpaid,
  formatKr,
  interest,
  kr,
  lowestBalance,
  PPM,
  projectBalance,
  rng,
  roundUpKr,
  type CashEvent,
  type Ore,
} from "./core";
import { chapterDef, chapterInfo } from "./season";
import { originOf, extraRequests, happeningsFor, SELF_PROMISE } from "./origin";
import type { Ctx, RequestDef } from "./track";
import type {
  ActionId,
  Carry,
  Choices,
  Debt,
  CounterpartMove,
  CrisisChoice,
  CrisisOption,
  CrisisRecord,
  Knowledge,
  Outcome,
  Outlook,
  PersonKey,
  PreBoard,
  Prediction,
  Prediction2,
  ProfileId,
  PromiseRecord,
  Receivable,
  Relation,
  RequestRecord,
  TrackId,
  WeekSummary,
  World,
} from "./types";

// ---------- Parametrar som gäller alla spår (se docs/ekonomiskt-underlag.md) ----------
export const PRIVATE_CASH: Ore = kr(40000); // hushållets buffert på sparkontot
export const LATE_FEE: Ore = kr(450); // förseningsersättning mellan näringsidkare
export const REMINDER_FEE: Ore = kr(60); // påminnelseavgift enligt inkassolagen
export const LATE_RATE_PPM = 100_000; // dröjsmålsränta: referensränta 2 % + 8 procentenheter
export const FACTOR_FEE_PPM = 30_000; // fakturaköp: 3 % av fakturabeloppet för ett nytt bolag
export const OWNER_LOAN_MIN: Ore = kr(20000);
export const OWNER_LOAN_MAX: Ore = kr(60000);
export const POSTPONE_DAYS = 7;
export const LOAN_DUE = 46; // ägarlån återbetalas måndag dag 46
export const GRANT = kr(50000); // verifieringsmedel, första steget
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

export function startCash(track: TrackId, chapter = 2): Ore {
  return kr(chapterDef(track, chapter).econ.start);
}

/** Omvärlden bestäms av spår, kapitel och frö. Samma frö ger alltid samma omvärld. */
export function makeWorld(track: TrackId, seed: number, chapter = 2): World {
  const r = rng((seed ^ hashTrack(track) ^ (chapter === 2 ? 0 : Math.imul(chapter, 0x9e3779b1))) >>> 0);
  const extOk = r() < chapterDef(track, chapter).pOk;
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

/** Alla förfrågningar i ett spår, i den ordning de visas. */
export function requestsFor(track: TrackId, chapter = 2): RequestDef[] {
  return [...chapterInfo(chapter).requests, ...chapterDef(track, chapter).requests, ...extraRequests(track, chapter)].sort((a, b) => a.day - b.day || (a.id < b.id ? -1 : 1));
}

export function hedvigAway(day: number, chapter = 2): boolean {
  return chapterInfo(chapter).hedvigAway.includes(day);
}

const isPostponed = (e: CashEvent) => e.id.includes("-flytt");

/** Mottagaren av en betalning, för texterna i kassakrisen. */
function payeeOf(track: TrackId, e: CashEvent, chapter: number): string {
  const t = chapterDef(track, chapter);
  if (e.id.startsWith("base-4")) return t.econ.monday.payee;
  if (e.id.startsWith("base-7")) return "leverantörerna";
  if (e.id.startsWith("lan-")) return /Almi/.test(e.label) ? "Almi" : /grundaren/.test(e.label) ? "dig själv" : /Fakturakredit/.test(e.label) ? "banken" : "Hedvig";
  return "mottagaren";
}

const isSalary = (track: TrackId, e: CashEvent, chapter: number) => e.id.startsWith("base-4") && !!chapterDef(track, chapter).econ.monday.salary;

interface CrisisState {
  track: TrackId;
  chapter?: number;
  day: number;
  gap: Ore;
  outflows: CashEvent[];
  receivables: Receivable[];
  privateCash: Ore;
}

/** Alternativen när kassan inte räcker en dag. Bara det grundaren vet den dagen påverkar dem. */
export function crisisOptions(s: CrisisState): CrisisOption[] {
  const ch = s.chapter ?? 2;
  const sum = s.outflows.reduce((a, e) => a - e.amount, 0);
  const b2b = s.outflows.filter((e) => !isSalary(s.track, e, ch)).length;
  const salary = s.outflows.some((e) => isSalary(s.track, e, ch));
  const already = s.outflows.some(isPostponed);
  const rate = Math.ceil(interest(sum, LATE_RATE_PPM, POSTPONE_DAYS) / 100) * 100; // hela kronor
  const due = s.day + POSTPONE_DAYS;

  const loan = Math.min(OWNER_LOAN_MAX, Math.max(OWNER_LOAN_MIN, roundUpKr(s.gap, 10000)));
  const away = hedvigAway(s.day, ch);
  const priv = roundUpKr(s.gap, 5000);

  const candidates = s.receivables
    .filter((r) => !r.grant && !r.sold && r.known <= s.day && r.due > s.day)
    .map((r) => ({ r, fee: feeOf(r.amount, FACTOR_FEE_PPM) }))
    .filter((x) => x.r.amount - x.fee >= s.gap)
    .sort((a, b) => a.r.amount - b.r.amount);
  const fact = candidates[0];

  return [
    {
      id: "anstand",
      available: !already,
      amount: sum,
      cost: b2b * LATE_FEE + rate,
      why: already ? "Betalningen har redan skjutits upp en gång. Mottagaren går inte med på en till." : undefined,
      detail: salary
        ? `Lönerna betalas ${dayLabel(due)} i stället. Teo måste gå med på det.`
        : `Betalningen flyttas till ${dayLabel(due)}. Förseningsersättning ${formatKr(LATE_FEE)} per mottagare och dröjsmålsränta 10 procent.`,
    },
    {
      id: "hedvig",
      available: !away && s.gap <= OWNER_LOAN_MAX,
      amount: loan,
      cost: 0,
      why: away ? chapterInfo(ch).hedvigAwayText : s.gap > OWNER_LOAN_MAX ? `Glappet är större än de ${formatKr(OWNER_LOAN_MAX)} Hedvig kan låna ut.` : undefined,
      detail: `Räntefritt ägarlån på ${formatKr(loan)}. Återbetalas ${dayLabel(LOAN_DUE)}. Beslutet förs in i protokollet i efterhand.`,
    },
    {
      id: "privat",
      available: priv <= s.privateCash,
      amount: priv,
      cost: 0,
      why: priv > s.privateCash ? `Det finns ${formatKr(s.privateCash)} kvar på sparkontot.` : undefined,
      detail: priv <= s.privateCash
        ? `${formatKr(priv)} från ert gemensamma sparkonto, som lån till bolaget. Kvar på kontot: ${formatKr(s.privateCash - priv)}.`
        : `${formatKr(priv)} skulle behövas från ert gemensamma sparkonto.`,
    },
    {
      id: "faktura",
      available: !!fact,
      amount: fact ? fact.r.amount - fact.fee : 0,
      cost: fact ? fact.fee : 0,
      why: fact ? undefined : "Ingen skickad faktura är stor nog att sälja.",
      detail: fact
        ? `Sälj fakturan ”${fact.r.label}” på ${formatKr(fact.r.amount)} till ett finansbolag. Ni får ${formatKr(fact.r.amount - fact.fee)} i dag. Avgift 3 procent.`
        : "Sälj en skickad faktura till ett finansbolag mot 3 procent i avgift.",
    },
    {
      id: "paminnelse",
      available: true,
      amount: sum,
      cost: b2b * (LATE_FEE + REMINDER_FEE) + rate,
      detail: salary
        ? "Lönerna betalas inte i dag. Ingen frågar Teo först."
        : `Betalningen går inte i väg. ${capital(payeeOf(s.track, s.outflows[0], ch))} skickar en påminnelse med avgift och ränta.`,
    },
  ];
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function simulate(track: TrackId, profile: ProfileId, choices: Choices, seed: number, carry?: Carry): Outcome {
  validateChoices(choices, profile);
  const ch = carry?.chapter ?? 2;
  const def = chapterDef(track, ch);
  const E = def.econ;
  const START = carry ? carry.cash : startCash(track, ch);
  const world = makeWorld(track, seed, ch);
  const k = knowledgeFrom(world, choices.preBoard, choices.actions);

  const events: CashEvent[] = [];
  const consequences: Outcome["consequences"] = [];
  const receivables: Receivable[] = [];
  const promises: PromiseRecord[] = [];
  const medals: string[] = [];
  const medalDays: Record<string, number> = {};
  const binds: Outcome["binds"] = carry ? carry.binds.map((b) => ({ ...b })) : [];
  const proofs: Outcome["proofs"] = carry ? carry.proofs.map((b) => ({ ...b })) : [];
  const debts: Debt[] = [];
  const recurring: Outcome["recurring"] = [];
  const crises: CrisisRecord[] = [];
  let seq = 0;
  const nextId = (prefix: string) => `${prefix}${ch}-${++seq}`;
  const requests: RequestRecord[] = [];
  const origin = ch === 1 && choices.origin ? originOf(choices.origin) : null;
  const flags = new Set<string>([...(carry?.flags ?? []), ...(origin?.flags ?? [])]);
  let captable: Record<string, number> = carry ? { ...carry.captable } : { Grundarna: PPM };
  // Hushållets buffert i kapitel 1 beror på grundarens vardag. Därefter följer den med från kapitel till kapitel.
  const privateStartCash = carry && carry.chapter > 1 ? carry.privateCash : kr(LIFE[choices.life ?? "heltid"].privateCash + (origin?.household ?? 0));
  let privateCash = privateStartCash;
  const people: Record<string, number> = { ...(carry?.people ?? {}) };
  const relStart = (p: PersonKey) => {
    if (!carry) return 1;
    // En motpart som återkommer från ett tidigare kapitel behåller sin egen relation.
    if (p === "motpart") return carry.motpartName === def.motpart.name ? carry.relations.motpart : people[def.motpart.name] ?? 1;
    return carry.relations[p];
  };
  const relations: Record<PersonKey, Relation> = {
    hedvig: { start: relStart("hedvig"), end: relStart("hedvig"), changes: [] },
    alex: { start: relStart("alex"), end: relStart("alex"), changes: [] },
    motpart: { start: relStart("motpart"), end: relStart("motpart"), changes: [] },
    specialist: { start: relStart("specialist"), end: relStart("specialist"), changes: [] },
  };
  // Säsong 0 kan ändra hur Alex ser på bolaget från början.
  if (origin && origin.alex) {
    relations.alex.start += origin.alex;
    relations.alex.end += origin.alex;
  }
  let move: CounterpartMove = "vantar";
  let decisionDay = 0;
  let lastDay = 0;
  const at = (d: number) => {
    lastDay = d;
    decisionDay = d;
  };
  const warn = needsWarning(track, world, k, choices);
  const relAt = (p: PersonKey, day: number) => relations[p].start + relations[p].changes.filter((c) => c.day <= day).reduce((a, c) => a + c.delta, 0);

  const base0 = def.baseFor?.([...flags]) ?? {};
  const inflow0 = base0.inflow ?? E.inflow;
  const ctx: Ctx = {
    world,
    track,
    inflow: { label: inflow0.label, amount: inflow0.amount, payer: inflow0.payer },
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
    relNow: (p) => relAt(p, lastDay),
    promise: (to, text) => {
      const pr: PromiseRecord = { to, text, status: "öppet" };
      promises.push(pr);
      return pr;
    },
    settle: (p, status) => {
      p.status = status;
      p.settledDay = lastDay;
    },
    recurring: (label, perMonth, firstDay, months, cause = "choice:deal") => {
      recurring.push({ label, perMonth, firstDay, months });
      for (let m = 0; m < months; m++) {
        let d = firstDay + 28 * m;
        while (isWeekend(d)) d++;
        events.push({ id: `rec-${ch}-${recurring.length}-${m + 1}`, day: d, amount: perMonth, label: `${label}, månad ${m + 1}`, status: "avtalat", cause, known: Math.max(lastDay, decisionDay) });
      }
    },
    receivable: (label, amount, due) => addReceivable({ id: nextId("r"), label, amount, due, known: Math.max(lastDay, decisionDay) }),
    chapter: ch,
    debt: (label, amount, due, lender) =>
      addDebt({ id: nextId("d"), label, amount, due, day: Math.max(lastDay, decisionDay), lender: lender ?? (/Almi/.test(label) ? "almi" : /Fakturakredit/.test(label) ? "bank" : /grundaren/.test(label) ? "privat" : "hedvig") }),
    medal: (m) => {
      if (!medals.includes(m)) {
        medals.push(m);
        medalDays[m] = lastDay;
      }
    },
    proof: (text) => proofs.push({ text, day: lastDay, chapter: ch }),
    bind: (text) => binds.push({ text, day: Math.max(lastDay, decisionDay), chapter: ch }),
    dilute: (owner, postPpm) => {
      captable = diluteTable(captable, owner, postPpm);
    },
    move: (m) => (move = m),
    flag: (name) => flags.add(name),
    dropReceivable: (label) => {
      const i = receivables.findIndex((r) => r.label === label && !r.sold);
      if (i < 0) return false;
      const [r] = receivables.splice(i, 1);
      for (const e of events) if (e.ref === r.id && e.voided === undefined) e.voided = lastDay;
      return true;
    },
    hasFlag: (name) => flags.has(name),
    ctxFlags: () => [...flags],
    household: (delta) => {
      privateCash += delta;
    },
    householdNow: () => privateCash,
    balanceAt: (day) => projectBalance(START, events, day)[day].balance,
  };

  // Löftet grundaren gav sig själv i säsong 0. Det första brottet skrivs ut, en gång per säsong.
  function breakSelf(kind: string, day: number, cause: Outcome["consequences"][number]["cause"]) {
    if (!flags.has(`lofte-${kind}`) || flags.has("lofte-brutet")) return;
    flags.add("lofte-brutet");
    lastDay = day;
    ctx.say(day, `Du skrev en mening i anteckningsboken kvällen före vecka 1: ”${SELF_PROMISE[kind]}”. I dag bröt du den.`, cause);
  }

  // En fordran är inte kassa. Betalningen på förfallodagen blir en kassapost som pekar på fordran,
  // och den ersätts om fakturan säljs eller krediteras innan dess.
  function addReceivable(r: Receivable, cause = "receivable") {
    receivables.push(r);
    if (r.due <= HORIZON)
      events.push({ id: `fordran-${r.id}`, day: r.due, amount: r.amount, label: `Betalning: ${r.label}`, status: "avtalat", cause, known: r.known, ref: r.id });
  }
  // Ett lån är en skuld tills återbetalningen faktiskt har gjorts. Återbetalningen kan skjutas upp men behåller sin ref.
  function addDebt(d: Debt, cause = "debt") {
    debts.push(d);
    if (!d.scheduled && d.due <= HORIZON) {
      d.scheduled = true;
      events.push({ id: `lan-${d.id}`, day: d.due, amount: -d.amount, label: `Återbetalning: ${d.label}`, status: "avtalat", cause, known: d.day, ref: d.id });
    }
  }

  // Det som följer med från tidigare kapitel: avtalade poster, fordringar och lån.
  if (carry) {
    for (const e of carry.events) events.push({ ...e });
    for (const r of carry.receivables) addReceivable({ ...r }, "carry");
    for (const d of carry.debts) addDebt({ ...d }, "carry");
  }
  const base = def.baseFor?.([...flags]) ?? {};
  const inflow = base.inflow ?? E.inflow;
  const monday = base.monday ?? E.monday;
  const running = base.running ?? E.running;

  // Grundflöden. Beloppen ligger i spårets ekonomitabell.
  events.push({ id: "base-4-mandag", day: 4, amount: kr(-monday.amount), label: monday.label, status: "avtalat", known: 0 });
  events.push({ id: "base-7-lopande", day: 7, amount: kr(-running.amount), label: running.label, status: "avtalat", known: 0 });
  if (world.paymentLate) {
    events.push({ id: "base-15-inflode", day: 15, amount: kr(inflow.amount), label: `${inflow.label} (försenad)`, status: "osäkert", cause: "world", known: 11, expectedDay: 11 });
    ctx.say(11, `${inflow.label} kom inte i dag som planerat. ${inflow.payer} lovar att betala fredag dag 15.`, "world");
  } else {
    events.push({ id: "base-11-inflode", day: 11, amount: kr(inflow.amount), label: inflow.label, status: "planerat", known: 0 });
  }

  at(0);
  def.onStart?.(ctx);

  // Samtal och kontroller före klockan 16.
  at(0);
  if (choices.actions.includes("kontroll") && E.kontroll > 0) {
    ctx.add({ id: "act-1-kontroll", day: 1, amount: kr(-E.kontroll), label: def.kontroll.label.replace(/^Beställ e/, "E").replace(/ \(.*\)$/, ""), status: "bokfört", cause: "action:kontroll" });
  }
  if (k.reference) ctx.rel("motpart", 1, "En tidigare kollega gick i god för dig.", "action:kollega");
  if (k.deepTalk) ctx.rel("specialist", 1, `Du tog dig tid att gå igenom underlaget med ${def.specialist.name}.`, "action:genomgang");

  // Styrelsen.
  if (choices.board === "optimistisk") breakSelf("sanning", 0, "board");
  if (choices.board === "tidig") {
    const day = k.prognos ? 1 : 4;
    ctx.add({ id: `board-${day}-agarlan`, day, amount: kr(E.bridge), label: "Ägarlån enligt bryggmandat", status: "avtalat", cause: "board" });
    if (k.prognos) {
      ctx.say(1, `Ägarlånet på ${formatKr(kr(E.bridge))} kom in på fredagen, enligt styrelsens beslut.`, "board");
      ctx.rel("hedvig", 1, "Du kom med en exakt siffra och ett konkret förslag.", "board");
    } else {
      ctx.say(4, "Ägarlånet kom in på måndagsmorgonen, efter att du mejlat siffrorna på torsdagskvällen.", "board");
    }
    ctx.debt("Ägarlån från Hedvig, bryggmandat", kr(E.bridge), LOAN_DUE);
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

  // Verifieringsmedel via innovationskontoret: beslut efter två veckor, utbetalning mot redovisade kostnader.
  at(0);
  // Stegen: samtal, ansökan, besked, genomfört test, redovisning och utbetalning.
  if (k.noor && choices.offer !== "C") {
    ctx.say(0, "Du skrev ansökan på kvällen: vad testet ska pröva, vilket resultat som avgör nästa steg, vem som ansvarar och när det ska vara klart.", "action:noor");
    ctx.say(13, `Innovationskontoret beviljade ${formatKr(GRANT)} i verifieringsmedel. Pengarna betalas ut när testet är gjort och kostnaderna redovisade, tidigast om fyra veckor.`, "action:noor");
    addReceivable({ id: nextId("r"), label: "Beviljade verifieringsmedel, betalas efter redovisning", amount: GRANT, due: 42, known: 13, grant: true });
  } else if (k.noor) {
    ctx.say(1, "Noor ringde tillbaka. Utan ett test att genomföra finns inget att söka för just nu. Hon föreslår ett nytt samtal när nästa steg är bestämt.", "action:noor");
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
    breakSelf("hamtning", 0, "home");
    ctx.say(3, "På kylskåpet har någon skrivit ”mormor” över ditt namn på torsdagens rad.", "home");
    ctx.rel("alex", -1, "Mormor fick rycka in.", "home");
  } else {
    ctx.say(0, "Klockan 17.20 ringde förskolan.", "home");
    ctx.settle(pickup, "brutet");
    breakSelf("hamtning", 0, "home");
    ctx.say(3, "– Jag kunde ha hämtat henne ändå, säger Alex vid diskbänken. Det var därför jag ville att du skulle ringa före fyra.", "home");
    ctx.rel("alex", -2, "Du hörde inte av dig.", "home");
  }

  // Dag för dag: kassakriser på morgonen, förfrågningar under dagen och fredagens möte.
  const reqDefs = requestsFor(track, ch);
  const happenings = contentAtLeast(choices.content, "sasong-1.2") ? happeningsFor(ch) : [];
  let week1: WeekSummary | null = null;
  let dealAccepted: boolean | null = null;
  const hedvigLoans = () => crises.filter((c) => c.choice === "hedvig").length;

  const summarize = (): WeekSummary => {
    const motpartPromise = promises.find((p) => p.to !== "Alex");
    return {
      motpartTrust: relAt("motpart", DEAL_DAY),
      promise: motpartPromise ? ((motpartPromise.settledDay ?? 99) <= DEAL_DAY ? motpartPromise.status : "öppet") : null,
      extOk: world.extOk,
      move,
      offer: choices.offer,
      specialistTrust: relAt("specialist", DEAL_DAY),
      flags: [...flags].sort(),
      openReceivables: receivables.filter((r) => !r.sold && !r.grant && r.known <= DEAL_DAY && r.due > DEAL_DAY).reduce((a, r) => a + r.amount, 0),
    };
  };

  for (let d = 1; d <= HORIZON; d++) {
    if (!isWeekend(d)) {
      at(d);
      // Återbetalda privata lån går tillbaka till hushållets buffert.
      for (const e of events) if (e.day === d && e.voided === undefined && e.ref && debts.find((x) => x.id === e.ref)?.lender === "privat") privateCash += -e.amount;
      const bal = projectBalance(START, events, d)[d].balance;
      if (bal < 0) resolveCrisis(d, -bal);
      for (const h of happenings.filter((x) => x.day === d)) {
        at(d);
        if (h.when(ctx)) h.run(ctx);
      }
      for (const r of reqDefs.filter((x) => x.day === d && (!x.since || contentAtLeast(choices.content, x.since)) && (!x.until || !contentAtLeast(choices.content, x.until)))) {
        at(d);
        if (!r.when(ctx)) continue;
        const options = r.optionsFor ? r.optionsFor(ctx) : r.options;
        const text = r.textFor ? r.textFor(ctx) : r.text;
        const raw = choices.replies?.[r.id];
        const reply = raw && raw !== "ignorera" && options.some((o) => o.id === raw) ? raw : null;
        if (raw && raw !== "ignorera" && reply === null) throw new Error(`Okänt svar ${raw} på ${r.id}`);
        requests.push({ id: r.id, day: r.day, from: r.from, role: r.role, text, options, reply });
        at(d);
        r.resolve(ctx, reply);
      }
      if (d === DEAL_DAY) {
        at(DEAL_DAY);
        if (choices.board === "optimistisk" && promises.some((p) => p.status === "brutet" && (p.settledDay ?? 99) <= DEAL_DAY && p.to !== "Alex")) {
          ctx.rel("hedvig", -1, "Hon hörde om förseningen från någon annan än dig.", "board");
        }
        week1 = summarize();
        if (choices.deal) {
          const opt = def.deal.options(week1).find((o) => o.id === choices.deal);
          if (!opt || !opt.available) throw new Error(`Alternativet ${choices.deal} är inte tillgängligt`);
          at(DEAL_DAY);
          def.deal.resolve(ctx, choices.deal, week1);
          if (choices.deal === "b") dealAccepted = def.deal.counterAccepted(week1);
        }
      }
      if ((captable.Grundarna ?? PPM) * 2 < PPM) breakSelf("majoritet", d, d === DEAL_DAY ? "choice:deal" : "choice:request");
    }
  }

  function resolveCrisis(d: number, gap: Ore) {
    const outflows = events.filter((e) => e.day === d && e.amount < 0 && e.voided === undefined);
    if (!outflows.length) throw new Error(`Kassan är negativ dag ${d} utan förfall samma dag`);
    const balanceBefore = projectBalance(START, events, d)[d - 1].balance;
    const options = crisisOptions({ track, chapter: ch, day: d, gap, outflows, receivables, privateCash });
    const wanted = choices.crises?.[d];
    const pick = (id: CrisisChoice) => options.find((o) => o.id === id)!;
    let choice: CrisisChoice;
    if (wanted) {
      if (!pick(wanted).available) throw new Error(`Alternativet ${wanted} går inte dag ${d}`);
      choice = wanted;
    } else choice = pick("anstand").available ? "anstand" : "paminnelse";
    crises.push({ day: d, gap, balanceBefore, outflows: outflows.map((e) => ({ label: e.label, amount: e.amount })), options, choice });
    const opt = pick(choice);
    const first = crises.length === 1;
    const salary = outflows.some((e) => isSalary(track, e, ch));
    const payee = payeeOf(track, outflows[0], ch);

    const postpone = (fee: Ore, tag: string) => {
      const due = d + POSTPONE_DAYS;
      for (const e of outflows) {
        e.voided = d;
        events.push({ ...e, id: `${e.id}-flytt${d}`, day: due, label: `${e.label.replace(/ \(uppskjuten\)$/, "")} (uppskjuten)`, status: "avtalat", cause: "choice:crisis", known: d, voided: undefined, expectedDay: undefined });
      }
      if (fee > 0) events.push({ id: `crisis-${due}-${tag}${d}`, day: due, amount: -fee, label: tag === "ranta" ? "Förseningsersättning och dröjsmålsränta" : "Påminnelseavgift, förseningsersättning och ränta", status: "avtalat", cause: "choice:crisis", known: d });
      return due;
    };

    if (choice === "anstand") {
      const due = postpone(opt.cost, "ranta");
      if (salary) {
        ctx.say(d, `Kassan räckte inte till lönerna. Du ringde Teo klockan 7.50. Han gick med på att få lönen ${dayLabel(due)}.`, "choice:crisis");
        ctx.rel("specialist", -2, "Hans lön kom en vecka sent.", "choice:crisis");
      } else {
        ctx.say(d, `Kassan räckte inte. Du ringde ${payee} före nio. De gick med på att vänta till ${dayLabel(due)} mot ${formatKr(opt.cost)} i förseningsersättning och ränta.`, "choice:crisis");
      }
    } else if (choice === "paminnelse") {
      const due = postpone(opt.cost, "paminnelse");
      if (salary) {
        ctx.say(d, `Lönerna gick inte ut. Teo såg det på sitt konto klockan 10. De betalas ${dayLabel(due)}.`, "choice:crisis");
        ctx.rel("specialist", -3, "Lönen uteblev utan att någon sa något.", "choice:crisis");
      } else {
        ctx.say(d, `Betalningen gick inte i väg. ${capital(payee)} skickade en påminnelse samma eftermiddag. Med avgifter och ränta blir det ${formatKr(opt.cost)} extra ${dayLabel(due)}.`, "choice:crisis");
      }
      if (!hedvigAway(d, ch)) ctx.rel("hedvig", -1, `${capital(payee === "mottagaren" ? "en leverantör" : payee)} ringde henne om en obetald faktura.`, "choice:crisis");
    } else if (choice === "hedvig") {
      events.push({ id: `crisis-${d}-agarlan`, day: d, amount: opt.amount, label: "Ägarlån beviljat per telefon", status: "avtalat", cause: "choice:crisis", known: d });
      ctx.debt("Ägarlån från Hedvig, beviljat per telefon", opt.amount, LOAN_DUE);
      ctx.say(d, `Du ringde Hedvig klockan 7.40. Hon beviljade ett ägarlån på ${formatKr(opt.amount)} och förde in det i protokollet i efterhand.`, "choice:crisis");
      if (hedvigLoans() > 1) {
        ctx.rel("hedvig", -1, "Det andra lånet på två veckor.", "choice:crisis");
      } else if (flags.has("kort-svar")) {
        ctx.rel("hedvig", -2, "Du hade skrivit att allt var under kontroll.", "choice:crisis");
      } else if (choices.board === "optimistisk" && first) {
        ctx.rel("hedvig", -1, "På torsdagen sa du att planen höll.", "choice:crisis");
        ctx.say(d, "Hedvig begär en kassarapport varje fredag fram till nästa möte.", "choice:crisis");
      } else if (flags.has("rapport")) {
        ctx.rel("hedvig", 0, "Hon hade redan sett siffrorna i din rapport.", "choice:crisis");
      }
    } else if (choice === "privat") {
      events.push({ id: `crisis-${d}-privat`, day: d, amount: opt.amount, label: "Lån från grundaren, privat sparande", status: "bokfört", cause: "choice:crisis", known: d });
      privateCash -= opt.amount;
      flags.add("privat-lan");
      ctx.debt("Lån från grundaren, privat sparande", opt.amount, LOAN_DUE);
      ctx.say(d, `Du förde över ${formatKr(opt.amount)} från ert gemensamma sparkonto till bolaget innan banken öppnade. Kvar på kontot: ${formatKr(privateCash)}.`, "choice:crisis");
      if (flags.has("alex-grans")) {
        ctx.say(d, "Du lovade Alex i april: inga pengar från sparkontot till bolaget utan att ni pratat först. Alex ser överföringen i appen klockan 11.", "choice:crisis");
        ctx.rel("alex", -3, "Du bröt det ni kom överens om i april.", "choice:crisis");
      } else if (flags.has("alex-lugnad")) {
        ctx.say(d, "– Du sa att det gick bra, säger Alex på kvällen.", "choice:crisis");
        ctx.rel("alex", -2, "Hushållets buffert användes, och du hade sagt att allt gick bra.", "choice:crisis");
      } else ctx.rel("alex", -1, "Hushållets buffert användes utan att ni pratat om det.", "choice:crisis");
      breakSelf("privat", d, "choice:crisis");
      if (choices.board !== "tidig") ctx.say(d, "Hedvig frågar varför ett lån från dig står i bokföringen utan styrelsebeslut.", "choice:crisis");
    } else {
      const r = receivables
        .filter((x) => !x.grant && !x.sold && x.known <= d && x.due > d)
        .map((x) => ({ x, fee: feeOf(x.amount, FACTOR_FEE_PPM) }))
        .filter((y) => y.x.amount - y.fee >= gap)
        .sort((a, b) => a.x.amount - b.x.amount)[0];
      r.x.sold = { day: d, net: r.x.amount - r.fee, fee: r.fee };
      for (const e of events) if (e.ref === r.x.id && e.voided === undefined) e.voided = d;
      events.push({ id: `crisis-${d}-fakturakop`, day: d, amount: r.x.amount - r.fee, label: `Såld faktura: ${r.x.label}`, status: "bokfört", cause: "choice:crisis", known: d });
      ctx.say(d, `Du sålde fakturan ”${r.x.label}” till ett finansbolag. Ni fick ${formatKr(r.x.amount - r.fee)} samma dag. Avgiften var ${formatKr(r.fee)}.`, "choice:crisis");
    }
  }

  const w1 = week1 ?? summarize();
  const failedAssumptions: Prediction["assumption"][] = [];
  const offerTestsExt = choices.offer === "A" || (track === "livsmedel" && choices.offer === "B");
  if (!world.extOk && offerTestsExt) failedAssumptions.push("ext");
  if (world.paymentLate) failedAssumptions.push("betalning");
  if (needAfter16 && !k.alexArranged && choices.home !== "ringt") failedAssumptions.push("hemma");

  consequences.sort((a, b) => a.day - b.day);
  return {
    chapter: ch,
    world,
    knowledge: k,
    start: START,
    horizon: HORIZON,
    events,
    receivables,
    series: projectBalance(START, events, HORIZON),
    firstUnpaid: firstUnpaid(START, events, HORIZON),
    lowest: lowestBalance(START, events, HORIZON),
    consequences,
    relations,
    promises,
    medals,
    base: { monday, running, inflow },
    medalDays,
    binds,
    proofs,
    captable,
    privateCash,
    privateStart: privateStartCash,
    counterpartMove: move,
    needAfter16,
    postponed: crises.some((c) => c.choice === "anstand" || c.choice === "paminnelse"),
    failedAssumptions,
    crises,
    debts,
    recurring,
    people: { ...people, [def.motpart.name]: relations.motpart.end },
    requests,
    flags: [...new Set([...flags, `k${ch}-klar`])].sort(),
    needsWarning: warn,
    week1: w1,
    dealAccepted,
  };
}

/** Kassan som grundaren ser den dag `day`: bokfört fram till i dag, och det som är känt eller väntat framåt. */
export function knownEvents(o: Outcome, day: number): CashEvent[] {
  const out: CashEvent[] = [];
  for (const e of o.events) {
    if (e.voided !== undefined && e.voided <= day) continue;
    const clean: CashEvent = { ...e };
    delete clean.voided;
    const known = e.known ?? 0;
    if (known <= day) out.push(clean);
    else if (e.expectedDay !== undefined) out.push({ ...clean, day: e.expectedDay, status: "planerat", label: e.label.replace(/ \(försenad\)$/, "") });
  }
  return out;
}

/** Kriser och förfrågningar som grundaren har mött fram till och med `day`. */
export function crisisOn(o: Outcome, day: number): CrisisRecord | undefined {
  return o.crises.find((c) => c.day === day);
}

export interface PredictionScore {
  cash: { predicted: Prediction["cash"]; actual: Prediction["cash"]; hit: boolean };
  counterpart: { predicted: CounterpartMove; actual: CounterpartMove; hit: boolean };
  assumption: { predicted: Prediction["assumption"]; actual: Prediction["assumption"][]; hit: boolean };
  hits: number;
  confidence: number;
}

/** Första dagen i vecka 1 då kassan inte räckte, oavsett hur det löstes. */
export function firstCrisisWeek1(o: Outcome): number | null {
  const c = o.crises.find((x) => x.day <= 7);
  return c ? c.day : null;
}

export function scorePrediction(p: Prediction, o: Outcome): PredictionScore {
  const first = firstCrisisWeek1(o);
  const actualCash: Prediction["cash"] = first === null ? "aldrig" : first <= 4 ? "tidigt" : "senare";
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

export const CASH_BANDS = { low: kr(25000), high: kr(100000) };

export function cashBand(ore: Ore): Prediction2["cash14"] {
  return ore < CASH_BANDS.low ? "lag" : ore <= CASH_BANDS.high ? "mellan" : "hog";
}

export function scorePrediction2(track: TrackId, p: Prediction2, o: Outcome): Prediction2Score {
  const actualCounter = chapterDef(track, o.chapter).deal.counterAccepted(o.week1) ? "ja" : "nej";
  const actualCash = cashBand(o.series[HORIZON].balance);
  const counter = { predicted: p.counter, actual: actualCounter as Prediction2["counter"], hit: p.counter === actualCounter };
  const cash14 = { predicted: p.cash14, actual: actualCash, hit: p.cash14 === actualCash };
  return { counter, cash14, hits: [counter, cash14].filter((x) => x.hit).length, confidence: p.confidence };
}

export const OUTLOOK_DAY = LOAN_DUE;

/** Månadens fasta kostnader efter dag 14. Digitalt beslutsstöd följer Teos beslut. */
export function monthlyFixed(track: TrackId, flags: string[], chapter = 2): { label: string; amount: Ore }[] {
  const E = chapterDef(track, chapter).econ;
  let monday = { label: E.monday.label, amount: kr(E.monday.amount) };
  if (E.monday.salary) {
    // Grundaren 30 000 kr. Teo 21 000 kr på halvtid, 35 500 kr på 75 procent med påslag, 0 kr om han slutat.
    const teo = flags.includes("teo-slutar") ? 0 : flags.includes("teo-75") ? 35500 : 21000;
    monday = { label: teo === 0 ? "Grundarens lön med arbetsgivaravgift (Teo har slutat)" : "Löner med arbetsgivaravgifter", amount: Math.round(kr(30000 + teo) * 1.3142) };
  }
  return [monday, { label: E.running.label, amount: kr(E.running.amount) }];
}

/** Är lånet återbetalt till och med dag `day`? En uppskjuten återbetalning räknas först när den görs. */
export function debtRepaidBy(o: Outcome, d: Debt, day: number): boolean {
  return o.events.some((e) => e.ref === d.id && e.voided === undefined && e.day <= day);
}

/** Lån som är kända och inte återbetalda dag `day`, grupperade per förfallodag. */
export function outstandingDebts(o: Outcome, day: number): Debt[] {
  return o.debts.filter((d) => d.day <= day && !debtRepaidBy(o, d, day));
}

/** Nästa planerade återbetalning för ett lån: den uppskjutna dagen om den flyttats, annars förfallodagen. */
export function debtDueDay(o: Outcome, d: Debt): number {
  const e = o.events.find((x) => x.ref === d.id && x.voided === undefined);
  return e ? e.day : d.due;
}

/** Fordringar som är kända, obetalda och osålda dag `day`. */
export function openReceivablesAt(o: Outcome, day: number): Receivable[] {
  return o.receivables.filter((r) => r.known <= day && !(r.sold && r.sold.day <= day) && !(r.due <= Math.min(day, HORIZON)));
}

/**
 * Det grundaren kan räkna med efter spelets två veckor, om inget nytt händer:
 * avtalade poster efter dag 14, fordringar som betalas i tid, lån som ska betalas tillbaka
 * och nästa månads fasta kostnader (förfallet dag 4 och dag 7 kommer igen fyra veckor senare).
 * Saldot räknas vid varje dags slut, som i resten av spelet.
 */
export function outlook(track: TrackId, o: Outcome, until = OUTLOOK_DAY): Outlook {
  const start = o.series[HORIZON].balance;
  const lines: Outlook["lines"] = [];
  const isDebt = (ref?: string) => !!ref && o.debts.some((d) => d.id === ref);
  for (const e of o.events)
    if (e.voided === undefined && e.day > HORIZON && e.day <= until)
      lines.push({ label: e.label.replace(/ \(försenad\)$/, ""), amount: e.amount, day: e.day, kind: isDebt(e.ref) ? "lan" : "avtalat" });
  for (const r of openReceivablesAt(o, HORIZON)) if (r.due > HORIZON && r.due <= until) lines.push({ label: r.label, amount: r.amount, day: r.due, kind: "fordran" });
  for (const d of outstandingDebts(o, HORIZON))
    if (!o.events.some((e) => e.ref === d.id && e.voided === undefined) && d.due <= until) lines.push({ label: `Återbetalning: ${d.label}`, amount: -d.amount, day: d.due, kind: "lan" });
  const fixed = monthlyFixed(track, o.flags, o.chapter);
  for (const [i, f] of fixed.entries()) {
    for (let day = (i === 0 ? 4 : 7) + 28; day <= until; day += 28) lines.push({ label: f.label, amount: -f.amount, day, kind: "fast" });
  }
  lines.sort((a, b) => a.day - b.day || a.amount - b.amount);
  const days: { day: number; balance: Ore }[] = [];
  let bal = start;
  for (const l of lines) {
    bal += l.amount;
    if (days.length && days[days.length - 1].day === l.day) days[days.length - 1].balance = bal;
    else days.push({ day: l.day, balance: bal });
  }
  const firstGap = days.find((x) => x.balance < 0) ?? null;
  const lowest = days.reduce((m, x) => (x.balance < m.balance ? x : m), { day: HORIZON, balance: start });
  return { day: until, start, lines, end: bal, lowest, firstGap, days };
}

/** Det som följer med till nästa kapitel. Poster efter dag 14 flyttas fram 14 dagar. */
export function carryFrom(track: TrackId, o: Outcome): Carry {
  const shift = HORIZON;
  const def = chapterDef(track, o.chapter);
  return {
    chapter: o.chapter + 1,
    cash: o.series[HORIZON].balance,
    relations: { hedvig: o.relations.hedvig.end, alex: o.relations.alex.end, motpart: o.relations.motpart.end, specialist: o.relations.specialist.end },
    motpartName: def.motpart.name,
    events: o.events
      .filter((e) => e.voided === undefined && e.day > shift)
      .map((e) => ({
        ...e,
        id: `k${o.chapter}-${e.id}`,
        day: e.day - shift,
        known: Math.max(0, (e.known ?? 0) - shift),
        expectedDay: e.expectedDay === undefined ? undefined : Math.max(0, e.expectedDay - shift),
      })),
    receivables: openReceivablesAt(o, HORIZON).map((r) => ({ ...r, due: r.due - shift, known: Math.max(0, r.known - shift) })),
    debts: outstandingDebts(o, HORIZON).map((d) => {
      const e = o.events.find((x) => x.ref === d.id && x.voided === undefined);
      return e ? { ...d, due: e.day - shift, day: 0, scheduled: true } : { ...d, due: d.due - shift, day: 0, scheduled: false };
    }),
    people: { ...o.people },
    flags: [...o.flags],
    binds: o.binds.map((b) => ({ ...b })),
    proofs: o.proofs.map((b) => ({ ...b })),
    captable: { ...o.captable },
    privateCash: o.privateCash,
  };
}

/** Startläge för ett kapitel utan föregående kapitel: spårets egen startkassa och neutrala relationer. */
export function freshCarry(track: TrackId, chapter: number): Carry {
  return {
    chapter,
    cash: startCash(track, chapter),
    relations: { hedvig: 1, alex: 1, motpart: 1, specialist: 1 },
    motpartName: null,
    events: [],
    receivables: [],
    debts: [],
    people: {},
    flags: [],
    binds: [],
    proofs: [],
    captable: { Grundarna: PPM },
    privateCash: PRIVATE_CASH,
  };
}

/** Grundflödena i ett kapitel givet det som följt med, för vyerna före beslutet klockan 16. */
export function baseItems(track: TrackId, chapter: number, flags: string[]) {
  const def = chapterDef(track, chapter);
  const b = def.baseFor?.(flags) ?? {};
  return { monday: b.monday ?? def.econ.monday, running: b.running ?? def.econ.running, inflow: b.inflow ?? def.econ.inflow };
}

/** Det grundaren vet torsdag klockan 13.48 i ett kapitel: kassan, grundflöden och det som följt med. */
export interface Opening {
  start: Ore;
  events: CashEvent[];
  mondayDue: Ore;
  balanceMonday: Ore;
  gap: Ore;
  bridge: Ore;
  nextInflow: CashEvent | null;
  /** Kapitlets planerade inbetalning, den som kan bli sen. Etiketten följer kapitlets egna flöden. */
  inflow: { label: string; payer: string; day: number; amount: Ore };
}

export function opening(track: TrackId, chapter: number, carry: Carry | null): Opening {
  const c = carry ?? freshCarry(track, chapter);
  const neutral: Choices = { preBoard: "alex", board: "vanta", actions: [], offer: "C", mandate: "grans", home: "inget" };
  const o = simulate(track, "forskare", neutral, 1, c);
  const events = knownEvents(o, 0)
    .filter((e) => (!e.cause || e.cause === "carry" || /^k\d-/.test(e.id)) && e.day <= HORIZON)
    .sort((a, b) => a.day - b.day || a.amount - b.amount);
  const balanceMonday = projectBalance(o.start, events, 4)[4].balance;
  return {
    start: o.start,
    events,
    mondayDue: -events.filter((e) => e.day === 4 && e.amount < 0).reduce((a, e) => a + e.amount, 0),
    balanceMonday,
    gap: Math.max(0, -balanceMonday),
    bridge: kr(chapterDef(track, chapter).econ.bridge),
    nextInflow: events.find((e) => e.day > 4 && e.amount > 0) ?? null,
    inflow: { label: o.base.inflow.label, payer: o.base.inflow.payer, day: 11, amount: kr(o.base.inflow.amount) },
  };
}
