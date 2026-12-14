import { describe, expect, it } from "vitest";
import { dilute, firstUnpaid, kr, PPM, preferenceSplit, projectBalance, sumPpm, formatKr, type CashEvent } from "../src/engine/core";
import { simulate, makeWorld, availableActions, scorePrediction, startCash, crisisOptions, HORIZON, LATE_FEE, REMINDER_FEE, OWNER_LOAN_MAX, PRIVATE_CASH } from "../src/engine/sim";
import { TRACKS } from "../src/engine/content";
import type { Choices, ProfileId, TrackId, Board, Offer, Mandate, Home, PreBoard, ActionId } from "../src/engine/types";

// ---------- Utvecklingsdokumentets räkneexempel ----------

describe("räkneexempel ur utvecklingsdokumentet", () => {
  it("avsnitt 4: kassan i en spelomgång", () => {
    const ev: CashEvent[] = [
      { id: "lokal", day: 0, amount: kr(-4000), label: "", status: "bokfört" },
      { id: "bokat", day: 0, amount: kr(-6000), label: "", status: "bokfört" },
      { id: "nasta", day: 7, amount: kr(-6000), label: "", status: "avtalat" },
    ];
    expect(projectBalance(kr(14000), ev, 0)[0].balance).toBe(kr(4000));
    expect(firstUnpaid(kr(14000), ev, 7)).toEqual({ day: 7, shortfall: kr(2000) });
    const withAdvance = [...ev, { id: "forskott", day: 5, amount: kr(5000), label: "", status: "avtalat" as const }];
    expect(projectBalance(kr(14000), withAdvance, 7)[7].balance).toBe(kr(3000));
  });

  it("avsnitt 21 och figur 1: kassan före första produktintäkten", () => {
    const weekly = (w: number): CashEvent => ({ id: `w${w}`, day: w, amount: kr(-12000), label: "", status: "avtalat" });
    const costs = Array.from({ length: 11 }, (_, i) => weekly(i + 1));
    const onTime = [...costs, { id: "pay", day: 9, amount: kr(48000), label: "", status: "planerat" as const }];
    const late = [...costs, { id: "pay", day: 11, amount: kr(48000), label: "", status: "planerat" as const }];
    const s = projectBalance(kr(90000), onTime, 11);
    expect(s[7].balance).toBe(kr(6000));
    expect(s[8].balance).toBe(kr(-6000));
    expect(s[9].balance).toBe(kr(30000));
    expect(projectBalance(kr(90000), late, 11)[10].balance).toBe(kr(-30000));
  });

  it("avsnitt 50: fyra vägval dag 14", () => {
    const base: CashEvent[] = [
      { id: "a", day: 5, amount: kr(-40000), label: "", status: "avtalat" },
      { id: "b", day: 10, amount: kr(-60000), label: "", status: "avtalat" },
      { id: "c", day: 14, amount: kr(-55000), label: "", status: "avtalat" },
      { id: "d", day: 21, amount: kr(80000), label: "", status: "planerat" },
    ];
    expect(firstUnpaid(kr(140000), base, 21)).toEqual({ day: 14, shortfall: kr(15000) });
    const at14 = (ev: CashEvent[]) => projectBalance(kr(140000), ev, 14)[14].balance;
    const e = (id: string, day: number, amt: number): CashEvent => ({ id, day, amount: kr(amt), label: "", status: "avtalat" });
    expect(at14([...base, e("f1", 4, 50000), e("f2", 7, -25000)])).toBe(kr(10000));
    expect(at14([...base, e("g1", 4, 100000), e("g2", 4, -10000)])).toBe(kr(75000));
    const moved = base.map((x) => (x.id === "c" ? { ...x, day: 28 } : x));
    expect(at14([...moved, e("h", 7, -10000)])).toBe(kr(30000));
    const narrowed = base.map((x) => (x.id === "c" ? { ...x, amount: kr(-25000) } : x));
    expect(at14(narrowed)).toBe(kr(15000));
  });

  it("avsnitt 6: utspädning i två rundor summerar till 100 %", () => {
    let t: Record<string, number> = { grundare: PPM };
    t = dilute(t, "investerare1", 200_000);
    expect(t.grundare).toBe(800_000);
    t = dilute(t, "investerare2", 300_000);
    expect(t).toEqual({ grundare: 560_000, investerare1: 140_000, investerare2: 300_000 });
    expect(sumPpm(t)).toBe(PPM);
  });

  it("avsnitt 50: förtursrätt", () => {
    expect(preferenceSplit(kr(2_000_000), kr(1_000_000), 250_000)).toEqual({ investor: kr(1_000_000), others: kr(1_000_000) });
    expect(preferenceSplit(kr(8_000_000), kr(1_000_000), 250_000)).toEqual({ investor: kr(2_000_000), others: kr(6_000_000) });
  });

  it("avsnitt 62: förlagsavtalets avräkning", () => {
    const advances = kr(3_000_000);
    const net = kr(4_000_000);
    const studio = Math.floor(((net - advances) * 60) / 100);
    expect(studio).toBe(kr(600_000));
  });
});

describe("huvudboken", () => {
  it("vägrar dubbla id (ett förfall behandlas bara en gång)", () => {
    const e: CashEvent = { id: "x", day: 1, amount: kr(-1), label: "", status: "avtalat" };
    expect(() => projectBalance(0, [e, e], 2)).toThrow();
  });
  it("vägrar belopp som inte är hela ören", () => {
    expect(() => projectBalance(0, [{ id: "x", day: 1, amount: 1.5, label: "", status: "avtalat" }], 2)).toThrow();
  });
  it("formaterar kronor på svenska", () => {
    expect(formatKr(kr(-9000))).toBe("−9 000 kr");
    expect(formatKr(kr(15000), { sign: true })).toBe("+15 000 kr");
  });
});

// ---------- Alla kombinationer ----------

const tracks: TrackId[] = ["livsmedel", "medtech", "digital"];
const profiles: ProfileId[] = ["forskare", "bransch"];
const preBoards: PreBoard[] = ["prognos", "specialist", "alex"];
const boards: Board[] = ["tidig", "optimistisk", "vanta"];
const offers: Offer[] = ["A", "B", "C"];
const mandates: Mandate[] = ["inget", "grans", "fritt"];
const homes: Home[] = ["ringt", "sms", "inget"];

function* subsets<T>(xs: T[], max: number): Generator<T[]> {
  const n = xs.length;
  for (let mask = 0; mask < 1 << n; mask++) {
    const s = xs.filter((_, i) => mask & (1 << i));
    if (s.length <= max) yield s;
  }
}

describe("simuleringen över alla kombinationer", () => {
  it("är deterministisk, håller huvudboken och ger läsbara utfall", () => {
    let runs = 0;
    for (const t of tracks)
      for (const pr of profiles)
        for (const seed of [1, 7, 42])
          for (const pb of preBoards)
            for (const acts of subsets<ActionId>(availableActions(pr), 3))
              for (const b of boards)
                for (const o of offers)
                  for (const m of mandates)
                    for (const h of homes) {
                      const ch: Choices = { preBoard: pb, board: b, actions: acts, offer: o, mandate: m, home: h };
                      const a = simulate(t, pr, ch, seed);
                      const again = simulate(t, pr, ch, seed);
                      expect(JSON.stringify(again)).toBe(JSON.stringify(a));
                      // saldot = start + summan av alla poster inom horisonten
                      const sum = a.events.filter((e) => e.day <= HORIZON && e.voided === undefined).reduce((s, e) => s + e.amount, startCash(t));
                      expect(a.series[HORIZON].balance).toBe(sum);
                      // varje post är hela ören och har unikt id
                      expect(new Set(a.events.map((e) => e.id)).size).toBe(a.events.length);
                      for (const e of a.events) expect(Number.isInteger(e.amount)).toBe(true);
                      // fordringar räknas aldrig som kassa
                      for (const r of a.receivables) expect(a.events.some((e) => e.label === r.label && e.amount === r.amount)).toBe(false);
                      // det finns alltid följder att läsa och ett löfte till Alex
                      expect(a.consequences.length).toBeGreaterThan(1);
                      expect(a.promises.some((p) => p.to === "Alex")).toBe(true);
                      // ett förfall skjuts bara upp i en kassakris, och den uppskjutna posten ersätter den gamla
                      if (a.postponed) expect(a.events.some((e) => e.id.includes("-flytt"))).toBe(true);
                      for (const e of a.events.filter((x) => x.voided !== undefined)) expect(a.events.some((x) => x.id.startsWith(`${e.id}-flytt`))).toBe(true);
                      // kassan är aldrig negativ efter att krisen hanterats
                      for (const x of a.series) expect(x.balance).toBeGreaterThanOrEqual(0);
                      // inga affärshändelser på helger (söndagsscenen hemma är avsiktlig)
                      for (const c of a.consequences) if (c.cause !== "home") expect([2, 3]).not.toContain(c.day % 7);
                      for (const e of a.events) expect([2, 3]).not.toContain(e.day % 7);
                      // en sen betalning beskrivs med rätt betalare
                      for (const c of a.consequences) if (c.cause === "world" && c.text.includes("dag 15")) expect(c.text).toContain(TRACKS[t].econ.inflow.payer);
                      runs++;
                    }
    expect(runs).toBeGreaterThan(10000);
  });

  it("samma frö ger samma omvärld, olika frön ger variation", () => {
    for (const t of tracks) {
      expect(makeWorld(t, 99)).toEqual(makeWorld(t, 99));
      const oks = Array.from({ length: 400 }, (_, i) => makeWorld(t, i + 1).extOk).filter(Boolean).length / 400;
      expect(Math.abs(oks - TRACKS[t].pOk)).toBeLessThan(0.08);
    }
  });

  it("ett tidigt besked till styrelsen med prognos täcker måndagen", () => {
    for (const t of tracks) {
      const o = simulate(t, "bransch", { preBoard: "prognos", board: "tidig", actions: [], offer: "C", mandate: "grans", home: "inget" }, 5);
      expect(o.postponed).toBe(false);
      expect(o.crises.find((c) => c.day === 4)).toBeUndefined();
    }
  });

  it("mandat med gräns räddar ett bakslag som annars bryter löftet", () => {
    for (const t of tracks) {
      const seed = Array.from({ length: 500 }, (_, i) => i + 1).find((s) => !makeWorld(t, s).extOk)!;
      const base: Choices = { preBoard: "prognos", board: "tidig", actions: [], offer: "A", mandate: "inget", home: "ringt" };
      const without = simulate(t, "bransch", base, seed);
      const withMandate = simulate(t, "bransch", { ...base, mandate: "grans" }, seed);
      const motpart = (o: typeof without) => o.promises.find((p) => p.to !== "Alex")!.status;
      expect(motpart(without)).toBe("brutet");
      expect(motpart(withMandate)).not.toBe("brutet");
      expect(withMandate.medals).toContain("Mandat som höll");
      expect(withMandate.relations.motpart.end).toBeGreaterThan(without.relations.motpart.end);
    }
  });

  it("förutsägelsen jämförs mot utfallet", () => {
    const o = simulate("livsmedel", "forskare", { preBoard: "prognos", board: "tidig", actions: [], offer: "B", mandate: "grans", home: "inget" }, 3);
    const s = scorePrediction({ cash: "aldrig", counterpart: "mindre", assumption: "inget", confidence: 70 }, o);
    expect(s.counterpart.hit).toBe(true);
    expect(s.hits).toBeGreaterThanOrEqual(1);
  });

  it("kassakrisens alternativ följer reglerna för avgifter, ränta och lån", () => {
    const out = (id: string, amount: number) => ({ id, day: 4, amount: kr(-amount), label: id, status: "avtalat" as const });
    const opts = crisisOptions({ track: "livsmedel", day: 4, gap: kr(23000), outflows: [out("base-4-mandag", 58000)], receivables: [], privateCash: PRIVATE_CASH });
    const by = (id: string) => opts.find((o) => o.id === id)!;
    // 450 kr i förseningsersättning plus 10 procent i årsränta i sju dagar på 58 000 kr = 112 kr, avrundat uppåt
    expect(by("anstand").cost).toBe(LATE_FEE + kr(112));
    expect(by("paminnelse").cost).toBe(LATE_FEE + REMINDER_FEE + kr(112));
    expect(by("hedvig").amount).toBe(kr(30000));
    expect(by("privat").amount).toBe(kr(25000));
    expect(by("faktura").available).toBe(false);
    // ett förfall som redan skjutits upp kan inte skjutas upp igen, och Hedvig nås inte dag 11
    const again = crisisOptions({ track: "livsmedel", day: 11, gap: kr(80000), outflows: [{ ...out("base-4-mandag-flytt4", 58000), day: 11 }], receivables: [{ id: "r-test", label: "Grossisten", amount: kr(96000), due: 39, known: 8 }], privateCash: kr(15000) });
    const by2 = (id: string) => again.find((o) => o.id === id)!;
    expect(by2("anstand").available).toBe(false);
    expect(by2("hedvig").available).toBe(false);
    expect(by2("privat").available).toBe(false);
    expect(by2("faktura").available).toBe(true);
    expect(by2("faktura").cost).toBe(kr(2880));
    expect(by2("faktura").amount).toBe(kr(93120));
    expect(by2("paminnelse").available).toBe(true);
    expect(OWNER_LOAN_MAX).toBe(kr(60000));
  });

  it("en såld faktura blir kassa en gång och försvinner ur fordringarna", () => {
    let checked = 0;
    for (const t of tracks)
      for (let seed = 1; seed <= 200 && checked < 6; seed++) {
        const base: Choices = { preBoard: "prognos", board: "optimistisk", actions: ["motpart"], offer: "A", mandate: "grans", home: "ringt", deal: "c" };
        const first = simulate(t, "bransch", base, seed);
        const c = first.crises.find((x) => x.options.find((o) => o.id === "faktura")!.available);
        if (!c) continue;
        const o = simulate(t, "bransch", { ...base, crises: { ...Object.fromEntries(first.crises.filter((x) => x.day < c.day).map((x) => [x.day, x.choice])), [c.day]: "faktura" } }, seed);
        const sold = o.receivables.filter((r) => r.sold);
        expect(sold.length).toBe(1);
        expect(o.events.filter((e) => e.label.startsWith("Såld faktura")).length).toBe(1);
        expect(o.events.find((e) => e.label.startsWith("Såld faktura"))!.amount).toBe(sold[0].sold!.net);
        checked++;
      }
    expect(checked).toBeGreaterThan(0);
  });

  it("Teo slutar om ingen pratar med honom i tid, och då godtas inget motbud", () => {
    const base: Choices = { preBoard: "prognos", board: "tidig", actions: [], offer: "B", mandate: "inget", home: "inget", deal: "b" };
    const ignored = simulate("digital", "forskare", base, 4);
    const raised = simulate("digital", "forskare", { ...base, replies: { siktlinje: "hoj" } }, 4);
    expect(ignored.week1.flags).toContain("teo-slutar");
    expect(ignored.dealAccepted).toBe(false);
    expect(raised.week1.flags).not.toContain("teo-slutar");
    expect(raised.binds.some((b) => b.text.includes("75 procent"))).toBe(true);
  });
});

describe("sex veckor framåt", () => {
  it("prognosen summerar rätt och räknar med lån, fordringar och fasta kostnader", async () => {
    const { outlook, monthlyFixed } = await import("../src/engine/sim");
    for (const t of tracks)
      for (const seed of [1, 2, 3, 4, 5]) {
        const o = simulate(t, "forskare", { preBoard: "prognos", board: "tidig", actions: ["motpart"], offer: "A", mandate: "grans", home: "ringt", deal: "a" }, seed);
        const ol = outlook(t, o);
        expect(ol.end).toBe(ol.start + ol.lines.reduce((a, l) => a + l.amount, 0));
        // bryggmandatet ska betalas tillbaka inom prognosen
        expect(ol.lines.some((l) => l.kind === "lan" && l.amount === -kr(TRACKS[t].econ.bridge))).toBe(true);
        // två fasta kostnader per månad, och inga sålda fakturor räknas
        expect(ol.lines.filter((l) => l.kind === "fast").length).toBe(2);
        for (const r of o.receivables.filter((x) => x.sold)) expect(ol.lines.some((l) => l.label === r.label)).toBe(false);
        for (const l of ol.lines) expect([2, 3]).not.toContain(l.day % 7);
        expect(monthlyFixed(t, o.flags).every((f) => Number.isInteger(f.amount))).toBe(true);
      }
  });

  it("Teos beslut ändrar lönekostnaden efter dag 14", async () => {
    const { monthlyFixed } = await import("../src/engine/sim");
    const salary = (flags: string[]) => monthlyFixed("digital", flags)[0].amount;
    expect(salary([])).toBe(kr(67024.2));
    expect(salary(["teo-slutar"])).toBeLessThan(salary([]));
    expect(salary(["teo-75"])).toBeGreaterThan(salary([]));
  });
});

describe("kapitel 1, 3 och 4", () => {
  it("håller huvudboken, helgerna och kassan i alla kombinationer", async () => {
    const { freshCarry } = await import("../src/engine/sim");
    const { chapterDef } = await import("../src/engine/season");
    let runs = 0;
    for (const ch of [1, 3, 4])
      for (const t of tracks)
        for (const seed of [1, 2, 3, 4, 5, 6])
          for (const b of boards)
            for (const o of offers)
              for (const m of mandates)
                for (const acts of [[], ["kontroll"], ["motpart"]] as ActionId[][])
                  for (const deal of ["a", "b", "c"] as const)
                    for (const warning of ["ring", "vanta"] as const) {
                      const base: Choices = { preBoard: "prognos", board: b, actions: acts, offer: o, mandate: m, home: "ringt", warning };
                      const carry = freshCarry(t, ch);
                      const probe = simulate(t, "forskare", base, seed, carry);
                      const opt = chapterDef(t, ch).deal.options(probe.week1).find((x) => x.id === deal)!;
                      if (!opt.available) continue;
                      const a = simulate(t, "forskare", { ...base, deal }, seed, carry);
                      expect(JSON.stringify(simulate(t, "forskare", { ...base, deal }, seed, carry))).toBe(JSON.stringify(a));
                      expect(new Set(a.events.map((e) => e.id)).size).toBe(a.events.length);
                      for (const e of a.events) {
                        expect(Number.isInteger(e.amount)).toBe(true);
                        expect([2, 3]).not.toContain(e.day % 7);
                      }
                      for (const r of a.receivables) expect([2, 3]).not.toContain(r.due % 7);
                      for (const d of a.debts) expect([2, 3]).not.toContain(d.due % 7);
                      for (const c of a.consequences) if (c.cause !== "home" && c.cause !== "carry") expect([2, 3]).not.toContain(c.day % 7);
                      for (const x of a.series) expect(x.balance).toBeGreaterThanOrEqual(0);
                      expect(a.promises.some((p) => p.to === "Alex")).toBe(true);
                      runs++;
                    }
    expect(runs).toBeGreaterThan(5000);
  });

  it("varje kapitel har en varning när beskedet A möter ett bakslag utan mandat", async () => {
    const { freshCarry } = await import("../src/engine/sim");
    for (const ch of [1, 3, 4])
      for (const t of tracks) {
        const seed = Array.from({ length: 500 }, (_, i) => i + 1).find((s) => !makeWorld(t, s, ch).extOk)!;
        const base: Choices = { preBoard: "prognos", board: "tidig", actions: [], offer: "A", mandate: "inget", home: "ringt" };
        const vanta = simulate(t, "forskare", { ...base, warning: "vanta" }, seed, freshCarry(t, ch));
        const ring = simulate(t, "forskare", { ...base, warning: "ring" }, seed, freshCarry(t, ch));
        const grans = simulate(t, "forskare", { ...base, mandate: "grans" }, seed, freshCarry(t, ch));
        const status = (x: typeof vanta) => x.promises.find((p) => p.to !== "Alex")!.status;
        expect(vanta.needsWarning).toBe(true);
        expect(status(vanta)).toBe("brutet");
        expect(status(ring)).not.toBe("brutet");
        expect(status(grans)).not.toBe("brutet");
        expect(grans.medals).toContain("Mandat som höll");
      }
  });
});

// ---------- Granskning 0.4.0: fordringar, lån och kassagap ----------

describe("fordringar och lån över kapitelgränsen", () => {
  const base: Choices = { preBoard: "prognos", board: "tidig", actions: [], offer: "C", mandate: "grans", home: "inget" };
  const paid = (o: ReturnType<typeof simulate>, id: string) => o.events.filter((e) => e.ref === id && e.voided === undefined);

  it("en överförd faktura med förfall dag 11 kan säljas före förfallodagen, och betalningen ersätts exakt en gång", async () => {
    const { freshCarry } = await import("../src/engine/sim");
    for (const t of ["medtech", "livsmedel", "digital"] as TrackId[]) {
      const carry = freshCarry(t, 3);
      carry.cash = kr(1000); // kassan räcker inte till måndagens förfall dag 4
      carry.receivables = [
        { id: "r2-1", label: "Faktura från förra kapitlet, dag 11", amount: kr(300000), due: 11, known: 0 },
        { id: "r2-2", label: "Faktura från förra kapitlet, dag 18", amount: kr(400000), due: 18, known: 0 },
      ];
      const probe = simulate(t, "forskare", base, 1, carry);
      const first = probe.crises[0];
      expect(first.options.find((x) => x.id === "faktura")!.available).toBe(true);
      const o = simulate(t, "forskare", { ...base, crises: { [first.day]: "faktura" } }, 1, carry);
      const sold = o.receivables.filter((r) => r.sold);
      expect(sold).toHaveLength(1);
      expect(sold[0].sold!.day).toBe(first.day);
      // Den sålda fakturan betalas inte en gång till på förfallodagen.
      expect(paid(o, sold[0].id)).toHaveLength(0);
      expect(o.events.filter((e) => e.label.startsWith("Såld faktura")).length).toBe(1);
      // Den andra fakturan finns kvar: dag 11 betalas i kapitlet, dag 18 följer med som fordran.
      const other = o.receivables.find((r) => !r.sold)!;
      if (other.due <= HORIZON) expect(paid(o, other.id)).toHaveLength(1);
      else expect(paid(o, other.id)).toHaveLength(0);
    }
  });

  it("en överförd faktura med förfall dag 18 följer med som fordran och betalas inte i kapitlet", async () => {
    const { freshCarry, carryFrom } = await import("../src/engine/sim");
    const carry = freshCarry("livsmedel", 3);
    carry.receivables = [{ id: "r2-9", label: "Faktura dag 18", amount: kr(50000), due: 18, known: 0 }];
    const o = simulate("livsmedel", "forskare", base, 2, carry);
    expect(paid(o, "r2-9")).toHaveLength(0);
    const next = carryFrom("livsmedel", o);
    expect(next.receivables.find((r) => r.id === "r2-9")!.due).toBe(4);
  });

  it("ett lån står kvar som skuld tills det faktiskt är betalt, också när återbetalningen skjuts upp", async () => {
    const { freshCarry, outstandingDebts, debtDueDay } = await import("../src/engine/sim");
    const carry = freshCarry("digital", 3);
    carry.cash = kr(1000);
    carry.debts = [{ id: "d2-1", label: "Ägarlån från Hedvig", amount: kr(20000), due: 4, day: 0, lender: "hedvig" }];
    const o = simulate("digital", "forskare", { ...base, crises: { 4: "anstand" } }, 1, carry);
    const debt = o.debts.find((d) => d.id === "d2-1")!;
    const moved = debtDueDay(o, debt);
    if (moved > 4) {
      expect(outstandingDebts(o, 4).some((d) => d.id === "d2-1")).toBe(true);
      expect(outstandingDebts(o, moved).some((d) => d.id === "d2-1")).toBe(false);
    } else {
      expect(outstandingDebts(o, 4).some((d) => d.id === "d2-1")).toBe(false);
    }
  });
});

describe("prognosen efter dag 14", () => {
  it("första kassagapet är den första dagen med negativt saldo vid dagens slut, och det lägsta saldot är aldrig högre", async () => {
    const { outlook, freshCarry } = await import("../src/engine/sim");
    const base: Choices = { preBoard: "prognos", board: "tidig", actions: [], offer: "C", mandate: "grans", home: "inget" };
    let gaps = 0;
    for (const t of ["medtech", "livsmedel", "digital"] as TrackId[])
      for (const ch of [1, 2, 3, 4])
        for (const cash of [kr(0), kr(20000), kr(200000)]) {
          const carry = freshCarry(t, ch);
          carry.cash = cash;
          const o = simulate(t, "forskare", base, 3, carry);
          const ol = outlook(t, o);
          // räkna om saldot dag för dag ur raderna
          let bal = ol.start;
          let first: number | null = null;
          for (let d = HORIZON + 1; d <= ol.day; d++) {
            bal += ol.lines.filter((l) => l.day === d).reduce((a, l) => a + l.amount, 0);
            if (first === null && bal < 0) first = d;
          }
          expect(ol.firstGap?.day ?? null).toBe(first);
          if (ol.firstGap) {
            gaps++;
            expect(ol.lowest.balance).toBeLessThanOrEqual(ol.firstGap.balance);
            expect(ol.lowest.day).toBeGreaterThanOrEqual(ol.firstGap.day);
          }
          expect(bal).toBe(ol.end);
        }
    expect(gaps).toBeGreaterThan(0);
  });
});
