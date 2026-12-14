import { describe, expect, it } from "vitest";
import { ALL_TASKS, PITCH_TASKS, PERSPECTIVES, DEFAULT_CONTEXT, RECIPIENTS, GUIDED_PATH, anyTask, assessPitch } from "../src/engine/exercises";
import { simulate, freshCarry } from "../src/engine/sim";

describe("övningsmotorn", () => {
  it("varje uppgift har mål, stöd i tre nivåer och kan bedömas även utan svar", () => {
    for (const t of [...ALL_TASKS, ...PITCH_TASKS]) {
      expect(t.goal.length).toBeGreaterThan(20);
      expect(t.show.length).toBeGreaterThan(0);
      expect(t.hint.length).toBeGreaterThan(10);
      expect(t.examples.length).toBe(2);
      expect(t.misconception.length).toBeGreaterThan(10);
      const r = t.assess({});
      expect(r.total).toBe(r.criteria.reduce((a, c) => a + c.score, 0));
      expect(r.max).toBe(r.criteria.length * 2);
      expect(r.total).toBeLessThan(r.max);
    }
    for (const id of GUIDED_PATH) expect(anyTask(id)).toBeTruthy();
    expect(anyTask("g6-overforing")!.guided).toBe(false);
  });

  it("samma svar ger samma omdöme, och en omskrivning av samma påstående får samma sakbedömning", () => {
    const petra = RECIPIENTS[0];
    const a = { problem: "Kampanjprognosen träffar fel inför julen", know: "Det blir säkert mycket bättre med vår modell", ask: "Kan du visa rapporten på tisdag?", back: "En jämförelse av två perioder" };
    const b = { ...a, know: "Med vår modell blir det säkert mycket bättre" };
    const ra = assessPitch(petra, a), rb = assessPitch(petra, b);
    expect(assessPitch(petra, a)).toEqual(ra);
    expect(ra.criteria.find((c) => c.id === "belagg")!.score).toBe(0);
    expect(rb.criteria.find((c) => c.id === "belagg")!.score).toBe(0);
    expect(ra.criteria.find((c) => c.id === "belagg")!.quote).toMatch(/säkert/);
    // Revidering: skriv vad ni ska pröva i stället.
    const fixed = assessPitch(petra, { ...a, know: "Vi vet ännu inte om underlaget räcker. Vi vill pröva om jämförelsen blir bättre." });
    expect(fixed.criteria.find((c) => c.id === "belagg")!.score).toBe(2);
    expect(fixed.total).toBeGreaterThan(ra.total);
  });

  it("en vag pitch återges vagt, och följdfrågan gäller det som saknas", () => {
    const r = assessPitch(RECIPIENTS[0], { problem: "AI", ask: "", back: "" });
    expect(r.retell).toMatch(/Ett verktyg/);
    expect(r.followUp).toMatch(/Petra: –/);
  });

  it("kassauppgifterna räknar rätt och känner igen vanliga fel", () => {
    const g2 = anyTask("g2-kassa")!;
    expect(g2.assess({ left: "30000", extra: "35000", gap: "5000", day: "4" }).total).toBe(6);
    expect(g2.assess({ left: "70000", extra: "35000", gap: "5000", day: "4" }).criteria[0].comment).toMatch(/inbetalningen dag 11/);
    expect(g2.assess({ left: "30000", extra: "18000", gap: "0", day: "inget" }).total).toBe(6);
    const g6 = anyTask("g6-overforing")!;
    expect(g6.assess({ left: "10750", payday: "34", invoice: "oforandrat" }).total).toBe(6);
    expect(g6.assess({ left: "22000", payday: "34", invoice: "okat" }).criteria[2].score).toBe(0);
  });

  it("utfallsövningens siffror kommer från simuleringen", () => {
    const base = { preBoard: "prognos", board: "tidig", actions: [], home: "ringt" } as const;
    const A = simulate("digital", "forskare", { ...base, actions: [], offer: "A", mandate: "inget" }, 1, freshCarry("digital", 1));
    const B = simulate("digital", "forskare", { ...base, actions: [], offer: "B", mandate: "inget" }, 1, freshCarry("digital", 1));
    const Ag = simulate("digital", "forskare", { ...base, actions: [], offer: "A", mandate: "grans" }, 1, freshCarry("digital", 1));
    const facts = anyTask("g5-utfall")!.facts.map((f) => f.text).join(" ").replace(/\s/g, " ");
    for (const o of [A, B, Ag]) expect(facts).toContain(`${(o.series[14].balance / 100).toLocaleString("sv-SE").replace(/\s/g, " ")} kr`);
    expect(A.promises.find((p) => p.to === "Petra")!.status).toBe("brutet");
    expect(B.promises.find((p) => p.to === "Petra")!.status).toBe("hållet");
    expect(Ag.promises.find((p) => p.to === "Petra")!.status).toBe("hållet");
  });

  it("rekryteringen bedömer på jobbrelaterade svar enligt bedömningsgrunden", () => {
    const r = anyTask("rekrytering")!.assess({ alt: "konsult", tasks: "support inom en dag; datakontroll före leverans; förklara osäkerhet för kund", skills: "SQL, förklara osäkerhet", a_score: "2", b_score: "0", c_score: "1", first30: "Teo överlämnar supporten vecka 1–2 och dag 30 sköter personen den själv", jour: "ersatt" });
    expect(r.total).toBe(r.max);
    expect(anyTask("rekrytering")!.assess({ b_score: "2", a_score: "0", c_score: "0" }).criteria.find((c) => c.id === "urval")!.score).toBe(0);
  });

  it("perspektiven: coachen ger inga råd, ordföranden skriver ett beslut med villkor", () => {
    const coach = PERSPECTIVES.find((p) => p.id === "coach")!;
    const good = coach.assess({ q1: "Vad vet du om exporten?", q2: "Vem påverkas om löftet inte håller?", q3: "Hur skulle Petra beskriva problemet?" }, DEFAULT_CONTEXT);
    expect(good.total).toBe(good.max);
    const advice = coach.assess({ q1: "Borde du inte tacka nej?", q2: "Du borde ringa Henrik.", q3: "Vad tror du?" }, DEFAULT_CONTEXT);
    expect(advice.criteria.find((c) => c.id === "inga-rad")!.score).toBe(0);
    const chair = PERSPECTIVES.find((p) => p.id === "ordforande")!;
    const r = chair.assess({ mandate: "Skriva under förstudien", limit: "200000", report: "fredag dag 8", review: "Om kassan understiger 20 000 kr" }, DEFAULT_CONTEXT);
    expect(r.criteria.find((c) => c.id === "grans")!.score).toBe(1); // högre än kassan
    expect(r.criteria.find((c) => c.id === "omprovning")!.score).toBe(2);
  });
});
