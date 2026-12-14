import { describe, expect, it } from "vitest";
import { roleWorld, livAnswer, founderPolicy, forward, termsFor, scoreAssessment, privateCard, QUESTIONS, START_CASH, AMOUNT, type Point, type RoleId } from "../src/engine/roleplay";

describe("rollövningen", () => {
  it("är deterministisk och ger varje dold gräns en väg till ett avtal", () => {
    for (let s = 1; s <= 200; s++) {
      expect(roleWorld(s)).toEqual(roleWorld(s));
      const w = roleWorld(s);
      const ok = (["information", "etapper", "reserverat"] as Point[]).filter((p) => livAnswer(p, w).accepted);
      expect(ok.length).toBeGreaterThanOrEqual(1);
      expect(ok.length).toBeLessThanOrEqual(2);
      for (const p of ["information", "etapper", "reserverat"] as Point[]) {
        const a = livAnswer(p, w);
        if (!a.accepted) expect(a.reason).toMatch(/saknas/);
      }
    }
    const needs = new Set(Array.from({ length: 60 }, (_, i) => roleWorld(i + 1).livNeed));
    expect(needs.size).toBe(3);
  });

  it("90 dagar framåt: saldot följer händelserna, och ett avtal ger alltid ett tillfälle då avtalet används eller inte behövs", () => {
    for (let s = 1; s <= 120; s++) {
      const w = roleWorld(s);
      for (const p of ["original", "information", "etapper", "reserverat", "avsta"] as Point[]) {
        const f = forward(termsFor(p, p !== "avsta"), w);
        const sum = f.events.reduce((a, e) => a + (e.amount ?? 0), START_CASH);
        expect(f.cash[f.cash.length - 1].balance).toBe(sum);
        expect(Number.isInteger(sum)).toBe(true);
        expect(f.rightUsed.length).toBeGreaterThan(20);
        expect(f.founders).toBe(p === "avsta" ? 1_000_000 : 800_000);
        for (let i = 1; i < f.events.length; i++) expect(f.events[i].day).toBeGreaterThanOrEqual(f.events[i - 1].day);
        // Pengarna från syndikatet: hela beloppet, eller hälften plus hälften om utvärderingen håller.
        const fromLiv = f.events.filter((e) => /yndikatet betalar/.test(e.text)).reduce((a, e) => a + (e.amount ?? 0), 0);
        if (p === "avsta") expect(fromLiv).toBe(0);
        else if (p === "etapper") expect(fromLiv).toBe(w.evalPasses ? AMOUNT : AMOUNT / 2);
        else expect(fromLiv).toBe(AMOUNT);
      }
    }
  });

  it("varje roll har ett eget underlag, och frågorna avslöjar inte spelarens egen gräns", () => {
    const w = roleWorld(5);
    for (const r of ["grundare", "liv", "angel", "medinvesterare", "innovationsstod", "styrelse", "ledare"] as RoleId[]) expect(privateCard(r, w).length).toBeGreaterThanOrEqual(2);
    expect(QUESTIONS.find((q) => q.id === "liv-skal")!.answer(w, "liv")).toMatch(/din fråga/);
    expect(QUESTIONS.find((q) => q.id === "grundare-grans")!.answer(w, "grundare")).toMatch(/din fråga/);
    expect(scoreAssessment("grundare", { uncertainty: "test", changer: "x", otherLimit: w.livNeed }, w).hit).toBe(true);
    expect(scoreAssessment("liv", { uncertainty: "test", changer: "x", otherLimit: w.founderNeed }, w).hit).toBe(true);
    expect(["etapper", "information", "reserverat"]).toContain(founderPolicy(w).point);
  });
});

describe("de observerande rollernas egna beslut", () => {
  it("varje val ger en följd, och saldot följer fortfarande händelserna", async () => {
    const { OBSERVER_CHOICES, BOARD_LIMITS, BOARD_REPORTS, BOARD_REVIEWS } = await import("../src/engine/roleplay");
    for (let s = 1; s <= 40; s++) {
      const w = roleWorld(s);
      for (const deal of [true, false]) {
        const t = termsFor(deal ? "original" : "avsta", deal);
        const decisions = [
          ...(["angel", "medinvesterare", "innovationsstod", "ledare"] as RoleId[]).flatMap((role) => OBSERVER_CHOICES[role]!.options.map((o) => ({ role, choice: o.id }))),
          ...BOARD_LIMITS.flatMap(([limit]) => BOARD_REPORTS.flatMap(([report]) => BOARD_REVIEWS.map(([review]) => ({ role: "styrelse" as RoleId, choice: "beslut", limit, report, review })))),
        ];
        for (const obs of decisions) {
          const f = forward(t, w, obs);
          expect(f.verdict.length).toBeGreaterThan(15);
          const sum = f.events.reduce((a, e) => a + (e.amount ?? 0), START_CASH);
          expect(f.cash[f.cash.length - 1].balance).toBe(sum);
          expect(f.founders).toBeGreaterThan(700_000);
        }
      }
    }
  });

  it("styrelsens beslut utan villkor för omprövning ger två tolkningar när utvärderingen inte håller", () => {
    let seen = 0;
    for (let s = 1; s <= 80; s++) {
      const w = roleWorld(s);
      if (w.evalPasses) continue;
      const f = forward(termsFor("original", true), w, { role: "styrelse", choice: "beslut", limit: "100000", report: "30", review: "inget" });
      expect(f.events.some((e) => /Båda har stöd i texten/.test(e.text))).toBe(true);
      seen++;
    }
    expect(seen).toBeGreaterThan(5);
  });
});
