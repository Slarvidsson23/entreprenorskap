import { describe, expect, it } from "vitest";
import { clockFor, clockLine, seasonWeek, hedvigAbsence, dayRange } from "../src/engine/calendar";
import { chapterInfo, SEASON_LENGTH, firstWeek } from "../src/engine/season";
import { isWeekend, crisisOptions, HORIZON } from "../src/engine/sim";
import { kr } from "../src/engine/core";

describe("en kalender för hela säsongen", () => {
  it("dag 0 är torsdag i vecka 2k−1 och dag 14 är torsdag i vecka 2k+1, samma dag som nästa kapitel börjar", () => {
    for (let ch = 1; ch <= SEASON_LENGTH; ch++) {
      expect(seasonWeek(ch, 0)).toBe(2 * ch - 1);
      expect(seasonWeek(ch, 4)).toBe(2 * ch); // måndag
      expect(seasonWeek(ch, 14)).toBe(2 * ch + 1);
      if (ch < SEASON_LENGTH) expect(seasonWeek(ch, 14)).toBe(seasonWeek(ch + 1, 0));
      expect(clockFor(ch, "preboard", 0).weekday).toBe("torsdag");
      expect(clockFor(ch, "end", 14).weekday).toBe("torsdag");
      expect(clockFor(ch, "predict2", 8).weekday).toBe("fredag");
    }
  });

  it("blocken före 16.00 visar kapitlets vecka, inte en fast vecka", () => {
    for (let ch = 1; ch <= SEASON_LENGTH; ch++) {
      const p = clockFor(ch, "blocks", 0, 1);
      expect(p.week).toBe(firstWeek(ch));
      expect(clockLine(p)).toBe(`Vecka ${firstWeek(ch)} · torsdag 15.00 · dag 0`);
    }
  });

  it("Hedvigs frånvaro kommer från kapitlet, ligger på vardagar och stämmer med kassakrisens val", () => {
    for (let ch = 1; ch <= SEASON_LENGTH; ch++) {
      const abs = hedvigAbsence(ch);
      expect(abs === null).toBe(chapterInfo(ch).hedvigAway.length === 0);
      if (!abs) continue;
      expect(abs.text.length).toBeGreaterThan(10);
      expect(dayRange(abs.days)).toMatch(/^dag \d/);
      for (const d of abs.days) {
        expect(isWeekend(d)).toBe(false);
        const opts = crisisOptions({ track: "medtech", chapter: ch, day: d, gap: kr(1000), outflows: [{ id: "x", day: d, amount: kr(-1000), label: "", status: "avtalat" }], receivables: [], privateCash: kr(40000) });
        expect(opts.find((o) => o.id === "hedvig")!.available).toBe(false);
        expect(opts.find((o) => o.id === "hedvig")!.why).toBe(abs.text);
      }
      for (let d = 1; d <= HORIZON; d++) {
        if (abs.days.includes(d) || isWeekend(d)) continue;
        const opts = crisisOptions({ track: "medtech", chapter: ch, day: d, gap: kr(1000), outflows: [{ id: "x", day: d, amount: kr(-1000), label: "", status: "avtalat" }], receivables: [], privateCash: kr(40000) });
        expect(opts.find((o) => o.id === "hedvig")!.why).not.toBe(abs.text);
      }
    }
  });
});
