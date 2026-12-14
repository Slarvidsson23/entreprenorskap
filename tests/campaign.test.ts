import { describe, expect, it } from "vitest";
import { rng, projectBalance } from "../src/engine/core";
import { TRACKS } from "../src/engine/content";
import { newGame, step, replay, toSave, outcomeOf, rewind, rewindPoints, STOPS, type Command, type Game } from "../src/engine/campaign";
import { availableActions, knownEvents, mondayAmounts, START_CASH, HORIZON, isWeekend, scorePrediction2 } from "../src/engine/sim";
import type { ProfileId, TrackId, Outcome } from "../src/engine/types";

const tracks: TrackId[] = ["livsmedel", "medtech", "digital"];
const profiles: ProfileId[] = ["forskare", "bransch"];

/** Spelar ett helt spel med slumpade men giltiga val. */
function playRandom(track: TrackId, profile: ProfileId, seed: number, policySeed: number): Game {
  const r = rng(policySeed);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  let g = newGame(track, profile, seed);
  const go = (c: Command) => (g = step(g, c));
  go({ t: "pre", v: pick(["prognos", "specialist", "alex"] as const) });
  go({ t: "board", v: pick(["tidig", "optimistisk", "vanta"] as const) });
  const n = Math.floor(r() * 4);
  for (let i = 0; i < n && g.phase === "blocks"; i++) {
    const opts = availableActions(profile).filter((a) => !g.actions.includes(a) && !(a === "alex" && g.preBoard === "alex"));
    go({ t: "act", v: pick(opts) });
  }
  if (g.phase === "blocks") go({ t: "endBlocks" });
  go({ t: "predict1", v: { cash: pick(["aldrig", "tidigt", "senare"] as const), counterpart: pick(["hela", "mindre", "vantar", "annan"] as const), assumption: pick(["ext", "betalning", "hemma", "inget"] as const), confidence: 70 } });
  go({ t: "decide", offer: pick(["A", "B", "C"] as const), mandate: pick(["inget", "grans", "fritt"] as const), home: pick(["ringt", "sms", "inget"] as const) });
  let guard = 0;
  while (g.phase !== "end" && guard++ < 50) {
    if (g.phase === "day") go({ t: "next" });
    else if (g.phase === "monday") {
      const gap = outcomeOf(g)!.mondayGap!;
      const am = mondayAmounts(gap);
      const opts = (["flytta", "hedvig", "privat"] as const).filter((x) => (x === "flytta" ? am.flytta : x === "privat" ? am.privat !== null : true));
      go({ t: "monday", v: pick(opts) });
    } else if (g.phase === "warning") go({ t: "warning", v: pick(["ring", "vanta"] as const) });
    else if (g.phase === "predict2") go({ t: "predict2", v: { counter: pick(["ja", "nej"] as const), cash14: pick(["under", "lag", "hog"] as const), confidence: 60 } });
    else if (g.phase === "deal") {
      const opts = TRACKS[track].deal.options(outcomeOf(g)!.week1).filter((o) => o.available).map((o) => o.id);
      go({ t: "deal", v: pick(opts) });
    }
  }
  return g;
}

const visible = (o: Outcome, day: number) => o.consequences.filter((c) => c.day <= day).map((c) => c.text);

describe("kampanjen över två veckor", () => {
  it("går att spela till slut, och sparfilen återskapar exakt samma spel", () => {
    let games = 0;
    for (const t of tracks)
      for (const p of profiles)
        for (let seed = 1; seed <= 40; seed++) {
          const g = playRandom(t, p, seed, seed * 7919 + (p === "bransch" ? 1 : 0));
          expect(g.phase).toBe("end");
          expect(g.day).toBe(HORIZON);
          expect(g.deal).not.toBeNull();
          const json = JSON.stringify(toSave(g));
          const again = replay(JSON.parse(json));
          expect(again).toEqual(g);
          expect(JSON.stringify(outcomeOf(again))).toBe(JSON.stringify(outcomeOf(g)));
          games++;
        }
    expect(games).toBe(240);
  });

  it("ett senare beslut ändrar aldrig det som redan hänt", () => {
    for (const t of tracks)
      for (let seed = 1; seed <= 60; seed++) {
        const g = playRandom(t, "forskare", seed, seed);
        for (const point of rewindPoints(g)) {
          const at = rewind(g, point.keep);
          if (at.phase === "decide") continue; // klockan 16 är själva startpunkten
          const day = at.day;
          // Alla alternativ i den här punkten ger samma historia fram till dagen före.
          const histories = new Set<string>();
          const alternatives: Command[] =
            at.phase === "monday" ? [{ t: "monday", v: "hedvig" }, ...(mondayAmounts(outcomeOf(at)!.mondayGap!).flytta ? [{ t: "monday", v: "flytta" } as Command] : [])]
            : at.phase === "warning" ? [{ t: "warning", v: "ring" }, { t: "warning", v: "vanta" }]
            : at.phase === "deal" ? TRACKS[t].deal.options(outcomeOf(at)!.week1).filter((o) => o.available).map((o) => ({ t: "deal", v: o.id }) as Command)
            : [];
          for (const c of alternatives) {
            const o = outcomeOf(step(at, c))!;
            histories.add(JSON.stringify({ text: visible(o, day - 1), cash: o.series.slice(0, day).map((x) => x.balance) }));
          }
          expect(histories.size).toBeLessThanOrEqual(1);
        }
      }
  });

  it("spelaren ser aldrig framtiden: det kända fram till i dag stämmer med verkligheten", () => {
    for (const t of tracks)
      for (let seed = 1; seed <= 40; seed++) {
        const g = playRandom(t, "bransch", seed, seed + 1000);
        const o = outcomeOf(g)!;
        for (const day of STOPS) {
          const seen = projectBalance(START_CASH, knownEvents(o, day), HORIZON);
          const real = o.series;
          for (let d = 0; d <= day; d++) expect(seen[d].balance).toBe(real[d].balance);
          // Inget i det kända avslöjar en försening innan den har inträffat.
          for (const e of knownEvents(o, day)) if ((e.known ?? 0) > day) expect(e.label).not.toMatch(/försenad/i);
          // Händelser som beror på omvärlden syns inte före den dag de blir kända.
          for (const e of knownEvents(o, day)) if (e.cause === "world" && e.expectedDay === undefined) expect(e.known!).toBeLessThanOrEqual(day);
        }
      }
  });

  it("inga affärshändelser på helger, och alla belopp är hela ören", () => {
    for (const t of tracks)
      for (let seed = 1; seed <= 40; seed++) {
        const o = outcomeOf(playRandom(t, "forskare", seed, seed + 5))!;
        for (const c of o.consequences) if (c.cause !== "home") expect(isWeekend(c.day)).toBe(false);
        for (const e of o.events) {
          expect(isWeekend(e.day)).toBe(false);
          expect(Number.isInteger(e.amount)).toBe(true);
        }
        const owners = Object.values(o.captable).reduce((a, b) => a + b, 0);
        expect(owners).toBe(1_000_000);
      }
  });

  it("måndagens beslut dyker upp bara när kassan inte räcker, och löser glappet", () => {
    let seen = 0;
    for (const t of tracks)
      for (let seed = 1; seed <= 60; seed++) {
        const g = playRandom(t, "forskare", seed, seed + 77);
        const o = outcomeOf(g)!;
        expect(g.monday !== null).toBe(o.mondayGap !== null);
        if (g.monday) {
          seen++;
          expect(o.series[4].balance).toBeGreaterThanOrEqual(0);
        }
      }
    expect(seen).toBeGreaterThan(10);
  });

  it("varningen på tisdagen ger en chans som är bättre än att vänta", () => {
    for (const t of tracks) {
      const seed = Array.from({ length: 500 }, (_, i) => i + 1).find((s) => {
        const g = newGame(t, "bransch", s);
        return !outcomeOf({ ...g, preBoard: "prognos", board: "tidig", offer: "A", mandate: "inget", home: "ringt" })!.world.extOk;
      })!;
      let g = newGame(t, "bransch", seed);
      for (const c of [
        { t: "pre", v: "prognos" }, { t: "board", v: "tidig" }, { t: "endBlocks" },
        { t: "predict1", v: { cash: "aldrig", counterpart: "hela", assumption: "ext", confidence: 70 } },
        { t: "decide", offer: "A", mandate: "inget", home: "ringt" },
      ] as Command[]) g = step(g, c);
      while (g.phase === "day" && g.day < 5) g = step(g, { t: "next" });
      if (g.phase === "monday") g = step(step(g, { t: "monday", v: "hedvig" }), { t: "next" });
      expect(g.phase).toBe("warning");
      const ring = outcomeOf(step(g, { t: "warning", v: "ring" }))!;
      const vanta = outcomeOf(step(g, { t: "warning", v: "vanta" }))!;
      const status = (o: Outcome) => o.promises.find((p) => p.to !== "Alex")!.status;
      expect(status(vanta)).toBe("brutet");
      expect(status(ring)).not.toBe("brutet");
      expect(ring.relations.motpart.end).toBeGreaterThan(vanta.relations.motpart.end);
    }
  });

  it("ogiltiga kommandon avvisas", () => {
    const g = newGame("medtech", "forskare", 3);
    expect(() => step(g, { t: "next" })).toThrow();
    expect(() => step(g, { t: "board", v: "tidig" })).toThrow();
    expect(() => replay({ v: 1, content: "x", track: "medtech", profile: "forskare", seed: 1, commands: [] })).toThrow();
    expect(() => replay({ v: 2, content: "x", track: "medtech", profile: "forskare", seed: 1, commands: [{ t: "next" }] })).toThrow(/Kommando 1/);
  });

  it("förutsägelse 2 jämförs mot motpartens faktiska svar", () => {
    const g = playRandom("digital", "forskare", 11, 3);
    const o = outcomeOf(g)!;
    const sc = scorePrediction2("digital", g.prediction2!, o);
    expect(["ja", "nej"]).toContain(sc.counter.actual);
    expect(sc.hits).toBeGreaterThanOrEqual(0);
  });
});
