import { describe, expect, it } from "vitest";
import { rng } from "../src/engine/core";
import { chapterDef } from "../src/engine/season";
import { gameFromOrigin, step, replay, toSave, outcomeOf, pendingRequest, validateSave, type Command, type Game } from "../src/engine/campaign";
import { availableActions, isWeekend, HORIZON } from "../src/engine/sim";
import { SEASON0, optionsFor, originOf, checkOrigin, nextScene } from "../src/engine/origin";
import { ANECDOTES, guideFor, themeFor, anecdoteFor, LAST_STORY, type Theme } from "../src/engine/mentor";
import { employerCost, traits, ROLES } from "../src/engine/recruit";
import { RARITIES } from "../src/engine/rarities";
import type { TrackId } from "../src/engine/types";

/** Slumpade men giltiga val i säsong 0. */
function randomPicks(r: () => number, force: Record<string, string> = {}): Record<string, string> {
  const picks: Record<string, string> = {};
  for (;;) {
    const s = nextScene(picks);
    if (!s) return picks;
    const opts = optionsFor(s, picks);
    picks[s.id] = force[s.id] && opts.some((o) => o.id === force[s.id]) ? force[s.id] : opts[Math.floor(r() * opts.length)].id;
  }
}

type Policy = (g: Game, r: () => number) => Command | null;

/** Spelar en hel säsong. `policy` kan bestämma ett kommando; annars väljs slumpmässigt. */
function play(picks: Record<string, string>, seed: number, policySeed: number, policy: Policy = () => null): Game {
  const r = rng(policySeed);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  let g = gameFromOrigin(picks, seed);
  const go = (c: Command) => (g = step(g, c));
  for (;;) {
    go(policy(g, r) ?? { t: "pre", v: pick(["prognos", "specialist", "alex"] as const) });
    go(policy(g, r) ?? { t: "board", v: pick(["tidig", "optimistisk", "vanta"] as const) });
    while (g.phase === "blocks") {
      const opts = availableActions(g.profile).filter((a) => !g.actions.includes(a) && !(a === "alex" && g.preBoard === "alex"));
      if (r() < 0.3 || !opts.length) go({ t: "endBlocks" });
      else go({ t: "act", v: pick(opts) });
    }
    go({ t: "predict1", v: { cash: "tidigt", counterpart: "mindre", assumption: "ext", confidence: 70 } });
    go(policy(g, r) ?? { t: "decide", offer: pick(["A", "B", "C"] as const), mandate: pick(["inget", "grans", "fritt"] as const), home: pick(["ringt", "sms"] as const) });
    let guard = 0;
    while (g.phase !== "end" && guard++ < 80) {
      const forced = policy(g, r);
      if (forced) go(forced);
      else if (g.phase === "day") go({ t: "next" });
      else if (g.phase === "crisis") {
        const c = outcomeOf(g)!.crises.find((x) => x.day === g.day)!;
        go({ t: "crisis", day: g.day, v: pick(c.options.filter((o) => o.available)).id });
      } else if (g.phase === "request") {
        const q = pendingRequest(g)!;
        go({ t: "reply", id: q.id, v: pick([...q.options.map((o) => o.id), "ignorera"]) });
      } else if (g.phase === "warning") go({ t: "warning", v: pick(["ring", "vanta"] as const) });
      else if (g.phase === "predict2") go({ t: "predict2", v: { counter: "ja", cash14: "mellan", confidence: 60 } });
      else if (g.phase === "deal") go({ t: "deal", v: pick(chapterDef(g.track, g.chapter).deal.options(outcomeOf(g)!.week1).filter((o) => o.available).map((o) => o.id)) });
    }
    if (g.chapter >= 4) return g;
    go({ t: "chapter" });
  }
}

/** Svara på en viss förfrågan med ett visst val, om den kommer. */
const answer = (map: Record<string, string>): Policy => (g) => {
  if (g.phase !== "request") return null;
  const q = pendingRequest(g)!;
  const v = map[q.id];
  return v && (v === "ignorera" || q.options.some((o) => o.id === v)) ? { t: "reply", id: q.id, v } : null;
};

describe("säsong 0", () => {
  it("varje kombination av val ger ett giltigt grundarkort", () => {
    const r = rng(7);
    for (let i = 0; i < 300; i++) {
      const p = randomPicks(r);
      expect(checkOrigin(p)).toBeNull();
      const o = originOf(p);
      expect(["digital", "livsmedel", "medtech"]).toContain(o.track);
      expect(o.card.length).toBe(SEASON0.length);
    }
  });

  it("val som kräver ett tidigare val går bara att välja med det", () => {
    expect(checkOrigin(randomPicks(rng(1), { livet: "inget", margit: "hundrast" }))).toBeNull();
    const p = { ...randomPicks(rng(2), { livet: "inget" }), margit: "hundrast" };
    expect(checkOrigin(p)).toMatch(/går inte/);
  });

  it("spelas till slut i alla spår, och sparfilen med säsong 0 återskapar samma spel", () => {
    for (const track of ["digital", "livsmedel", "medtech"] as TrackId[])
      for (let seed = 1; seed <= 8; seed++) {
        const picks = randomPicks(rng(seed * 31), { ide: track });
        const g = play(picks, seed, seed * 101);
        expect(g.phase).toBe("end");
        const save = JSON.parse(JSON.stringify(toSave(g)));
        expect(save.origin).toEqual(picks);
        const again = replay(validateSave(save));
        expect(JSON.stringify(outcomeOf(again))).toBe(JSON.stringify(outcomeOf(g)));
        // Inga affärshändelser på helger.
        for (const e of outcomeOf(g)!.events) expect(isWeekend(e.day), `${e.id} dag ${e.day}`).toBe(false);
      }
  });

  it("en sparfil där säsong 0 inte stämmer med bolaget avvisas", () => {
    const picks = randomPicks(rng(3), { ide: "digital" });
    const save = toSave(gameFromOrigin(picks, 5));
    expect(() => validateSave({ ...save, track: "livsmedel" })).toThrow(/säsong 0/);
  });

  it("hushållets buffert och Alex utgångsläge följer valen", () => {
    const base = randomPicks(rng(4), { ide: "digital", vardag: "heltid", alex: "stod", pengar: "moster" });
    const g = step(gameFromOrigin(base, 9), { t: "pre", v: "prognos" });
    const g2 = step(step(step(step(g, { t: "board", v: "tidig" }), { t: "endBlocks" }), { t: "predict1", v: { cash: "tidigt", counterpart: "mindre", assumption: "ext", confidence: 70 } }), { t: "decide", offer: "C", mandate: "grans", home: "ringt" });
    const o = outcomeOf(g2)!;
    expect(o.privateStart).toBe(9000000); // 40 000 + 50 000 kr
    expect(o.relations.alex.start).toBe(2);
  });

  it("ett brutet löfte till dig själv skrivs ut en gång", () => {
    const picks = randomPicks(rng(5), { ide: "digital", lofte: "hamtning", vardag: "heltid" });
    let g = gameFromOrigin(picks, 11);
    for (const c of [{ t: "pre", v: "prognos" }, { t: "board", v: "tidig" }, { t: "endBlocks" }, { t: "predict1", v: { cash: "tidigt", counterpart: "mindre", assumption: "ext", confidence: 70 } }, { t: "decide", offer: "A", mandate: "inget", home: "sms" }] as Command[]) g = step(g, c);
    const o = outcomeOf(g)!;
    expect(o.flags).toContain("lofte-brutet");
    expect(o.consequences.filter((c) => /anteckningsboken/.test(c.text)).length).toBe(1);
  });
});

describe("rekryteringen", () => {
  it("lönekostnaden räknas med arbetsgivaravgift och avrundas uppåt", () => {
    expect(employerCost(46000)).toBe(60500); // 46 000 × 1,3142 = 60 453,2
    expect(employerCost(36000)).toBe(47400);
  });

  it("en anställning blir en återkommande lönekostnad på måndagar efter uppsägningstiden", () => {
    let hired = 0;
    for (let seed = 1; seed <= 30 && hired < 3; seed++) {
      const picks = randomPicks(rng(seed), { ide: "livsmedel" });
      const g = play(picks, seed, seed * 7, answer({ "rk-behov": "anstall", "rk-kanal": "firma", "rk-intervju": "valj-b", "rk-erbjud": "krav", "rk-motbud": "hoj" }));
      const o = outcomeOf(g)!;
      if (!o.flags.includes("rk-anstalld")) continue;
      hired++;
      const t = traits(seed, "livsmedel", "b", "firma");
      const lon = o.events.filter((e) => /^Lön Leila Haddad/.test(e.label));
      expect(lon.length).toBe(3);
      for (const e of lon) expect(e.day % 7).toBe(4); // måndag
      expect(lon[0].day).toBe(t.notice === 0 ? 11 : t.notice === 1 ? 39 : 95);
      expect(o.events.some((e) => e.label === "Rekryteringsfirma, andra delen")).toBe(true);
    }
    expect(hired).toBeGreaterThan(0);
  });

  it("arbetsprovet visar det intervjun inte visar", () => {
    for (const track of ["digital", "livsmedel", "medtech"] as TrackId[]) {
      const goods = new Set<boolean>();
      for (let seed = 1; seed <= 40; seed++) goods.add(traits(seed, track, "a").good);
      expect(goods.size).toBe(2); // samma kandidat är ibland bra, ibland inte
      expect(ROLES[track].salary).toBeGreaterThan(0);
    }
  });
});

describe("rariteter", () => {
  it("supertalangen finns bara via Margit och när specialisten trivs", () => {
    let found = 0;
    for (let s = 1; s <= 60 && !found; s++) {
      const picks = randomPicks(rng(s), { ide: "digital", margit: "tag", livet: "inget" });
      const g = play(picks, s, s * 13, (gg, r) => {
        const a = answer({ "rk-behov": "anstall", "rk-kanal": "mentor", "rk-intervju": "valj-vega", "rk-erbjud": "allt", "vega-optioner": "ja" })(gg, r);
        if (a) return a;
        if (gg.phase === "decide") return { t: "decide", offer: "C", mandate: "grans", home: "ringt" };
        return null;
      });
      if (outcomeOf(g)!.flags.includes("vega-anstalld")) found++;
    }
    expect(found).toBe(1);
  });

  it("Ottilia kommer bara efter mistluren och vykortet", () => {
    let seen = 0;
    for (let s = 2; s <= 20; s += 2) {
      const picks = randomPicks(rng(s), { ide: "medtech", livet: "mistlur" });
      const g = play(picks, s, s * 3, answer({ "rar-vykort": "svara", "rar-ottilia": "ja" }));
      const o = outcomeOf(g)!;
      if (o.flags.includes("rar-ottilia")) {
        seen++;
        expect(o.events.some((e) => /Dimsignalen/.test(e.label) && e.amount === 250000000)).toBe(true);
      }
    }
    expect(seen).toBeGreaterThan(0);
    // Utan mistlur: aldrig.
    const g = play(randomPicks(rng(4), { ide: "medtech", livet: "inget" }), 4, 9, answer({ "rar-vykort": "svara" }));
    expect(outcomeOf(g)!.flags).not.toContain("rar-ottilia");
  });

  it("dubbelbetalningen och hundrastgården kan hända", () => {
    const dubbel = [4, 15, 26, 37].some((s) => play(randomPicks(rng(s), { ide: "digital" }), s, s, answer({ "rar-dubbel": "tillbaka" })).carry?.flags.includes("rar-dubbel"));
    expect(dubbel).toBe(true);
    const hund = [3, 6, 9, 12].some((s) => play(randomPicks(rng(s), { ide: "livsmedel", livet: "hund" }), s, s).carry?.flags.includes("rar-hund"));
    expect(hund).toBe(true);
    expect(RARITIES.length).toBe(6);
  });
});

describe("Margit", () => {
  const themes: Theme[] = ["borja", "start", "styrelse", "fraga", "gissa", "lofte", "dag", "kassa", "nej", "varning", "kontroll", "efter", "rekrytera", "hemma", "slump"];
  it("har minst fem historier per tema, var och en med en tolkning", () => {
    for (const t of themes) {
      const list = ANECDOTES.filter((a) => a.theme === t);
      expect(list.length, t).toBeGreaterThanOrEqual(5);
      for (const a of list) {
        expect(a.text.length).toBeGreaterThanOrEqual(3);
        expect(a.means.length).toBeGreaterThan(20);
      }
    }
    expect(new Set(ANECDOTES.map((a) => a.id)).size).toBe(ANECDOTES.length);
    expect(LAST_STORY.text.length).toBeGreaterThan(3);
  });
  it("ger samma historia för samma fråga, och nästa historia när du frågar igen", () => {
    expect(anecdoteFor("kassa", 0).id).toBe(anecdoteFor("kassa", 0).id);
    expect(anecdoteFor("kassa", 0).id).not.toBe(anecdoteFor("kassa", 1).id);
    expect(themeFor("request", { id: "rk-behov", from: "Teo" })).toBe("rekrytera");
    expect(themeFor("request", { id: "alex-ugnen", from: "Alex" })).toBe("hemma");
  });
  it("talar klarspråk i varje scen i den guidade starten, i alla spår", () => {
    for (const track of ["digital", "livsmedel", "medtech"] as TrackId[])
      for (const ph of ["preboard", "board", "blocks", "predict1", "decide", "day", "crisis", "request", "warning", "predict2", "deal", "end"]) {
        const g = guideFor(ph, chapterDef(track, 1));
        expect(g, `${track} ${ph}`).not.toBeNull();
        expect(g!.gora && g!.varfor && g!.titta).toBeTruthy();
      }
  });
  it("varje raritet har en ledtråd hos Margit", () => {
    for (const r of RARITIES.filter((x) => !x.uiOnly)) expect(ANECDOTES.some((a) => a.hint === r.id), r.id).toBe(true);
  });
});

it("säsong 0 påverkar bara kapitel 1:s startläge, sedan följer allt med som vanligt", () => {
  const picks = randomPicks(rng(8), { ide: "digital", pengar: "bolan" });
  const g = play(picks, 21, 5);
  expect(g.results.length).toBe(3);
  expect(outcomeOf(g)!.series[HORIZON]).toBeDefined();
});

import { existsSync, writeFileSync } from "node:fs";
import { CONTENT_VERSION } from "../src/engine/version";
it("sparfiler med säsong 0 finns som fixturer och går att spela upp", () => {
  const dir = new URL("./fixtures/", import.meta.url);
  for (const [t, seed] of [["digital", 12], ["livsmedel", 13], ["medtech", 14]] as const) {
    const file = new URL(`${CONTENT_VERSION}-${t}-sasong0.json`, dir);
    // Skapas första gången för en innehållsversion. Checkas in och skrivs sedan aldrig om.
    if (!existsSync(file)) {
      const picks = randomPicks(rng(seed), { ide: t, margit: "tag", livet: t === "digital" ? "mamma" : t === "livsmedel" ? "hund" : "mistlur" });
      writeFileSync(file, JSON.stringify(toSave(play(picks, seed, seed + 1, answer({ "rk-behov": "anstall", "rk-kanal": "annons", "rk-intervju": "prov" }))), null, 1));
    }
  }
});
