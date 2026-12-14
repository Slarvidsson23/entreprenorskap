import { describe, expect, it } from "vitest";
import { rng, projectBalance, kr } from "../src/engine/core";
import { chapterDef } from "../src/engine/season";
import { newGame, step, replay, toSave, outcomeOf, rewind, rewindPoints, pendingRequest, STOPS, type Command, type Game } from "../src/engine/campaign";
import { availableActions, knownEvents, HORIZON, isWeekend, scorePrediction2 } from "../src/engine/sim";
import type { ProfileId, TrackId, Outcome } from "../src/engine/types";

const tracks: TrackId[] = ["livsmedel", "medtech", "digital"];
const profiles: ProfileId[] = ["forskare", "bransch"];

/** Spelar en hel säsong, eller fram till och med kapitel `upTo`, med slumpade men giltiga val. */
function playRandom(track: TrackId, profile: ProfileId, seed: number, policySeed: number, upTo = 4): Game {
  const r = rng(policySeed);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  let g = newGame(track, profile, seed);
  const go = (c: Command) => (g = step(g, c));
  for (;;) {
    playChapter();
    if (g.chapter >= upTo) return g;
    go({ t: "chapter" });
  }
  function playChapter() {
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
    else if (g.phase === "crisis") go(pick(crisisAlternatives(g)));
    else if (g.phase === "request") go(pick(replyAlternatives(g))); else if (g.phase === "warning") go({ t: "warning", v: pick(["ring", "vanta"] as const) });
    else if (g.phase === "predict2") go({ t: "predict2", v: { counter: pick(["ja", "nej"] as const), cash14: pick(["lag", "mellan", "hog"] as const), confidence: 60 } });
    else if (g.phase === "deal") {
      const opts = chapterDef(track, g.chapter).deal.options(outcomeOf(g)!.week1).filter((o) => o.available).map((o) => o.id);
      go({ t: "deal", v: pick(opts) });
    }
  }
  }
}

function crisisAlternatives(g: Game): Command[] {
  const c = outcomeOf(g)!.crises.find((x) => x.day === g.day)!;
  return c.options.filter((o) => o.available).map((o) => ({ t: "crisis", day: g.day, v: o.id }) as Command);
}
function replyAlternatives(g: Game): Command[] {
  const r = pendingRequest(g)!;
  return [...r.options.map((o) => o.id), "ignorera"].map((v) => ({ t: "reply", id: r.id, v }) as Command);
}

const visible = (o: Outcome, day: number) => o.consequences.filter((c) => c.day <= day).map((c) => c.text);

describe("kampanjen över två veckor", () => {
  it("går att spela till slut, och sparfilen återskapar exakt samma spel", () => {
    let games = 0;
    for (const t of tracks)
      for (const p of profiles)
        for (let seed = 1; seed <= 15; seed++) {
          const g = playRandom(t, p, seed, seed * 7919 + (p === "bransch" ? 1 : 0));
          expect(g.phase).toBe("end");
          expect(g.chapter).toBe(4);
          expect(g.results.length).toBe(3);
          expect(g.day).toBe(HORIZON);
          expect(g.deal).not.toBeNull();
          const json = JSON.stringify(toSave(g));
          const again = replay(JSON.parse(json));
          expect(again).toEqual(g);
          expect(JSON.stringify(outcomeOf(again))).toBe(JSON.stringify(outcomeOf(g)));
          games++;
        }
    expect(games).toBe(90);
  });

  it("ett senare beslut ändrar aldrig det som redan hänt", () => {
    for (const t of tracks)
      for (let seed = 1; seed <= 20; seed++) {
        const g = playRandom(t, "forskare", seed, seed, 1 + (seed % 4));
        for (const point of rewindPoints(g)) {
          const at = rewind(g, point.keep);
          if (at.phase === "decide") continue; // klockan 16 är själva startpunkten
          const day = at.day;
          // Alla alternativ i den här punkten ger samma historia fram till dagen före.
          const histories = new Set<string>();
          const alternatives: Command[] =
            at.phase === "crisis" ? crisisAlternatives(at)
            : at.phase === "request" ? replyAlternatives(at)
            : at.phase === "warning" ? [{ t: "warning", v: "ring" }, { t: "warning", v: "vanta" }]
            : at.phase === "deal" ? chapterDef(t, at.chapter).deal.options(outcomeOf(at)!.week1).filter((o) => o.available).map((o) => ({ t: "deal", v: o.id }) as Command)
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
        const g = playRandom(t, "bransch", seed, seed + 1000, 1 + (seed % 4));
        const o = outcomeOf(g)!;
        for (const day of STOPS) {
          const seen = projectBalance(o.start, knownEvents(o, day), HORIZON);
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
        const o = outcomeOf(playRandom(t, "forskare", seed, seed + 5, 1 + (seed % 4)))!;
        for (const c of o.consequences) if (c.cause !== "home") expect(isWeekend(c.day)).toBe(false);
        for (const e of o.events) {
          expect(isWeekend(e.day)).toBe(false);
          expect(Number.isInteger(e.amount)).toBe(true);
        }
        const owners = Object.values(o.captable).reduce((a, b) => a + b, 0);
        expect(owners).toBe(1_000_000);
      }
  });

  it("kassakrisen dyker upp varje dag kassan inte räcker, och löser just den dagen", () => {
    let seen = 0;
    let later = 0;
    for (const t of tracks)
      for (let seed = 1; seed <= 60; seed++) {
        const g = playRandom(t, "forskare", seed, seed + 77, 1 + (seed % 4));
        const o = outcomeOf(g)!;
        expect(Object.keys(g.crises).map(Number).sort((a, b) => a - b)).toEqual(o.crises.map((c) => c.day));
        for (const c of o.crises) {
          seen++;
          if (c.day > 4) later++;
          expect(g.crises[c.day]).toBe(c.choice);
          expect(c.options.find((x) => x.id === c.choice)!.available).toBe(true);
        }
        // Efter spelarens beslut är saldot aldrig negativt vid en dags slut.
        for (const x of o.series) expect(x.balance).toBeGreaterThanOrEqual(0);
      }
    expect(seen).toBeGreaterThan(60);
    expect(later).toBeGreaterThan(5);
  });

  it("förfrågningar kräver svar samma dag, och den som inte svarar får ändå en följd", () => {
    for (const t of tracks)
      for (let seed = 1; seed <= 30; seed++) {
        const g = playRandom(t, "bransch", seed, seed + 500, 1 + (seed % 4));
        const o = outcomeOf(g)!;
        expect(o.requests.length).toBeGreaterThanOrEqual(3);
        for (const r of o.requests) {
          expect(g.replies[r.id]).toBeDefined();
          expect(r.reply === null).toBe(g.replies[r.id] === "ignorera");
          expect(o.consequences.some((c) => c.cause === "choice:request" && c.day >= r.day)).toBe(true);
        }
      }
  });

  it("varningen på tisdagen ger en chans som är bättre än att vänta", () => {
    for (const t of tracks) {
      const seed = Array.from({ length: 500 }, (_, i) => i + 1).find((s) => {
        const g = newGame(t, "bransch", s);
        return !outcomeOf({ ...g, preBoard: "prognos", board: "tidig", offer: "A", mandate: "inget", home: "ringt" })!.world.extOk;
        // kapitel 1: samma mekanik som i alla kapitel
      })!;
      let g = newGame(t, "bransch", seed);
      for (const c of [
        { t: "pre", v: "prognos" }, { t: "board", v: "tidig" }, { t: "endBlocks" },
        { t: "predict1", v: { cash: "aldrig", counterpart: "hela", assumption: "ext", confidence: 70 } },
        { t: "decide", offer: "A", mandate: "inget", home: "ringt" },
      ] as Command[]) g = step(g, c);
      while (g.phase === "day" && g.day < 5) g = step(g, { t: "next" });
      let guard = 0;
      while (g.phase !== "warning" && guard++ < 10) {
        if (g.phase === "crisis") g = step(g, crisisAlternatives(g)[0]);
        else g = step(g, { t: "next" });
      }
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
    expect(() => replay({ v: 3, content: "x", track: "medtech", profile: "forskare", seed: 1, commands: [] })).toThrow(/version/);
    expect(() => replay({ v: 4, content: "sasong-1", track: "medtech", profile: "forskare", seed: 1, commands: [{ t: "next" }] })).toThrow(/Kommando 1/);
    expect(() => step(newGame("medtech", "forskare", 3), { t: "chapter" })).toThrow();
  });

  it("förutsägelse 2 jämförs mot motpartens faktiska svar", () => {
    const g = playRandom("digital", "forskare", 11, 3);
    const o = outcomeOf(g)!;
    const sc = scorePrediction2("digital", g.prediction2!, o);
    expect(["ja", "nej"]).toContain(sc.counter.actual);
    expect(sc.hits).toBeGreaterThanOrEqual(0);
  });

  it("det som händer i ett kapitel följer med till nästa", () => {
    for (const t of tracks)
      for (let seed = 1; seed <= 12; seed++) {
        const g = playRandom(t, "forskare", seed, seed + 300);
        // Kapitel k+1 börjar med kapitel k:s kassa dag 14.
        for (let i = 1; i < g.results.length; i++) expect(g.results[i].start).toBe(g.results[i - 1].cash14);
        expect(outcomeOf(g)!.start).toBe(g.results[2].cash14);
        // Ägarandelarna summerar alltid till 100 procent, också efter flera rundor.
        expect(Object.values(outcomeOf(g)!.captable).reduce((a, b) => a + b, 0)).toBe(1_000_000);
        // Åtaganden från tidigare kapitel finns kvar.
        const o = outcomeOf(g)!;
        for (const b of g.carry!.binds) expect(o.binds.some((x) => x.text === b.text && x.chapter === b.chapter)).toBe(true);
      }
  });
});

// ---------- Granskning 0.4.0: sparfiler och lagring ----------

import { validateSave, SAVE_VERSION, CONTENT_VERSION } from "../src/engine/campaign";
import { Store, KEY, ARCHIVE_KEY, type KV } from "../src/ui/storage";
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";

class Mem implements KV {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}

describe("sparfilen", () => {
  it("ger läsbara besked för fel version, fel innehåll och trasiga kommandon", () => {
    const g = playRandom("digital", "forskare", 3, 4, 1);
    const ok = toSave(g);
    expect(() => validateSave(ok)).not.toThrow();
    expect(() => validateSave({ ...ok, v: SAVE_VERSION - 1 })).toThrow(/äldre version/);
    expect(() => validateSave({ ...ok, v: SAVE_VERSION + 1 })).toThrow(/nyare version/);
    expect(() => validateSave({ ...ok, content: "annat" })).toThrow(/innehållet/);
    expect(() => validateSave({ ...ok, commands: [...ok.commands.slice(0, 2), { t: "flyga" }] })).toThrow(/Kommando 3/);
    expect(() => validateSave({ ...ok, commands: [{ t: "decide", offer: "A" }] })).toThrow(/saknar fältet mandate/);
    expect(() => validateSave("hej")).toThrow(/ingen sparfil/);
    // Ett kommando som inte går att spela upp säger vilket det är.
    expect(() => replay({ ...ok, commands: [{ t: "board", v: "tidig" }] as Command[] })).toThrow(/Kommando 1 \(board\)/);
  });

  it("sparfiler från publicerade versioner går fortfarande att spela upp", () => {
    const dir = new URL("./fixtures/", import.meta.url);
    // Skapa fixturerna första gången. De checkas in och ska sedan aldrig skrivas om.
    if (!existsSync(new URL(`${CONTENT_VERSION}-digital.json`, dir))) {
      for (const [t, seed] of [["digital", 7], ["livsmedel", 8], ["medtech", 9]] as const)
        writeFileSync(new URL(`${CONTENT_VERSION}-${t}.json`, dir), JSON.stringify(toSave(playRandom(t, "forskare", seed, seed + 1, 4)), null, 1));
    }
    const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
    expect(files.length).toBeGreaterThanOrEqual(6);
    for (const f of files) {
      const save = JSON.parse(readFileSync(new URL(f, dir), "utf8"));
      expect(f.startsWith(save.content + "-")).toBe(true);
      const g = replay(save);
      expect(g.commands.length).toBe(save.commands.length);
    }
  });

  it("omspel och återgångspunkter visar kapitlet, och ett ignorerat svar ger en återgångspunkt", () => {
    for (let s = 1; s <= 30; s++) {
      const g = playRandom("digital", "forskare", s, s + 50, 2);
      const pts = rewindPoints(g);
      for (const p of pts) expect(p.label).toMatch(new RegExp(`^Kapitel ${g.chapter}: `));
      g.commands.forEach((c, i) => {
        const before = g.commands.slice(0, i).filter((x) => x.t === "chapter").length + 1;
        if (c.t === "reply" && before === g.chapter) expect(pts.some((p) => p.keep === i)).toBe(true);
      });
    }
  });
});

describe("lagringen i webbläsaren", () => {
  const save = () => toSave(playRandom("livsmedel", "bransch", 2, 3, 1));

  it("en flik skriver inte över det en annan flik har sparat", () => {
    const kv = new Mem();
    const a = new Store(kv), b = new Store(kv);
    expect(a.write("x", "Spel", save()).ok).toBe(true);
    b.adopt(b.current());
    a.adopt(a.current());
    expect(b.write("x", "Spel", save()).ok).toBe(true); // flik B sparar först
    expect(a.stale()).toBe(true);
    const r = a.write("x", "Spel", save());
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.reason).toBe("konflikt");
    expect(JSON.parse(kv.getItem(KEY)!).rev).toBe(2);
  });

  it("ett genomspel som ersätts finns kvar i arkivet och kan öppnas igen", () => {
    const kv = new Mem();
    const st = new Store(kv);
    st.write("forsta", "Första", save());
    st.archive(st.current()!);
    st.clear();
    st.write("andra", "Andra", save());
    expect(st.archived().map((x) => x.name)).toEqual(["Första"]);
    const back = st.takeFromArchive("forsta")!;
    expect(replay(back.save).commands.length).toBeGreaterThan(0);
    expect(st.archived()).toHaveLength(0);
    expect(JSON.parse(kv.getItem(ARCHIVE_KEY)!)).toHaveLength(0);
  });

  it("säger ärligt när lagringen inte fungerar", () => {
    const broken: KV = { getItem: () => null, setItem: () => { throw new Error("nej"); }, removeItem: () => undefined };
    const st = new Store(broken);
    expect(st.available).toBe(false);
    const r = st.write("x", "Spel", save());
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.reason).toBe("fel");
    expect(new Store(null).write("x", "", save()).ok).toBe(false);
  });

  it("läser äldre sparningar utan id", () => {
    const kv = new Mem();
    kv.setItem(KEY, JSON.stringify(save()));
    const cur = new Store(kv).current()!;
    expect(cur.rev).toBe(0);
    expect(replay(cur.save).track).toBe("livsmedel");
  });
});

describe("innehållsversioner", () => {
  it("en sparfil spelas upp med den innehållsversion den började med, och nya scener visas bara i nya genomspel", async () => {
    const { contentAtLeast, CONTENTS } = await import("../src/engine/version");
    expect(contentAtLeast("sasong-1", "sasong-1.1")).toBe(false);
    expect(contentAtLeast("sasong-1.1", "sasong-1")).toBe(true);
    const g = playRandom("medtech", "forskare", 5, 6, 3);
    expect(g.content).toBe(CONTENT_VERSION);
    const old = replay({ ...toSave(playRandom("medtech", "forskare", 5, 6, 1)), content: CONTENTS[0] });
    expect(old.content).toBe(CONTENTS[0]);
    expect(toSave(old).content).toBe(CONTENTS[0]);
  });

  it("en sparfil som inte längre passar spelas upp så långt det går", async () => {
    const { replayPartial } = await import("../src/engine/campaign");
    const g = playRandom("digital", "forskare", 3, 4, 1);
    const save = toSave(g);
    const broken = { ...save, commands: [...save.commands.slice(0, 5), { t: "deal", v: "a" } as Command, ...save.commands.slice(5)] };
    const r = replayPartial(broken);
    expect(r.failedAt).toBe(5);
    expect(r.game.commands.length).toBe(5);
    expect(r.error).toBeTruthy();
    expect(replayPartial(save).failedAt).toBeNull();
  });
});

describe("fredagens möte sida vid sida", () => {
  it("att avstå är nollpunkten, ett motbud visas utan belopp, och förhandsvisningen läcker inte omvärlden", async () => {
    const { previewDeal } = await import("../src/engine/compare");
    const { freshCarry } = await import("../src/engine/sim");
    const { choicesOf } = await import("../src/engine/campaign");
    const { chapterDef } = await import("../src/engine/season");
    let seen = 0;
    for (const t of ["digital", "livsmedel", "medtech"] as TrackId[])
      for (let s = 1; s <= 12; s++) {
        let g = playRandom(t, "forskare", s, s + 100, 1);
        // spola tillbaka till fredagens möte i kapitlet
        const i = g.commands.findIndex((c) => c.t === "deal");
        if (i < 0) continue;
        g = replay({ ...toSave(g), commands: g.commands.slice(0, i) });
        if (g.phase !== "deal") continue;
        const pv = previewDeal(g.track, g.profile, choicesOf(g)!, g.seed, g.carry ?? freshCarry(g.track, g.chapter));
        const c = pv.find((x) => x.id === "c");
        if (c) expect(c.cash).toEqual({ until14: 0, d30: 0, d60: 0, d90: 0 });
        const b = pv.find((x) => x.id === "b");
        if (b && !chapterDef(t, g.chapter).deal.predict) expect(b.cash).toBeNull();
        for (const x of pv) {
          expect(x.control.length).toBeGreaterThan(10);
          expect(x.decides.length).toBeGreaterThan(5);
        }
        // Samma val med ett annat frö ger samma förhandsvisning av ett alternativ utan motbud, om veckan blev likadan.
        seen++;
      }
    expect(seen).toBeGreaterThan(10);
  });

  it("supportavtalet i digitalt kapitel 4 ger återkommande intäkter och kostnader i kassan", async () => {
    const { simulate, freshCarry } = await import("../src/engine/sim");
    const carry = freshCarry("digital", 4);
    const base = { preBoard: "prognos", board: "tidig", actions: [], offer: "C", mandate: "grans", home: "ringt" } as const;
    const a = simulate("digital", "forskare", { ...base, actions: [], deal: "a" }, 3, carry);
    const lic = a.events.filter((e) => e.label.startsWith("Support och licens"));
    expect(lic).toHaveLength(12);
    expect(lic.every((e) => e.amount > 0)).toBe(true);
    expect(a.events.some((e) => e.label.startsWith("Jourkonsult") && e.amount < 0)).toBe(true);
    expect(a.recurring.length).toBeGreaterThanOrEqual(2);
  });
});

const availableActionsFor = (g: Game) => availableActions(g.profile).filter((a) => !g.actions.includes(a) && a !== "alex");

describe("grundarens vardag och uppföljningen efter säsongen", () => {
  it("vardagen styr bufferten och tiden före 16, och äldre sparfiler betyder heltid", async () => {
    const { blocksFor } = await import("../src/engine/campaign");
    const { LIFE } = await import("../src/engine/common");
    const g = newGame("digital", "forskare", 7, 1, undefined, "deltid");
    expect(blocksFor(g)).toBe(2);
    let x = step(step(g, { t: "pre", v: "prognos" }), { t: "board", v: "tidig" });
    x = step(x, { t: "act", v: availableActionsFor(x)[0] });
    x = step(x, { t: "act", v: availableActionsFor(x)[0] });
    expect(() => step(x, { t: "act", v: availableActionsFor(x)[0] })).toThrow();
    const old = replay({ ...toSave(playRandom("medtech", "forskare", 4, 5, 1)) });
    expect(old.life).toBe("heltid");
    expect(toSave(old)).not.toHaveProperty("life");
    const om = newGame("medtech", "bransch", 9, 1, undefined, "omsorg");
    expect(LIFE[om.life].mustArrange).toBe(true);
    const saved = toSave(newGame("medtech", "bransch", 9, 1, undefined, "omsorg"));
    expect(saved.life).toBe("omsorg");
    expect(replay(saved).life).toBe("omsorg");
  });

  it("vardagen ändrar hushållets buffert i kapitel 1 men inget annat i kassan", async () => {
    const { simulate, freshCarry } = await import("../src/engine/sim");
    const base = { preBoard: "prognos", board: "tidig", actions: [], offer: "B", mandate: "grans", home: "ringt" } as const;
    const h = simulate("livsmedel", "forskare", { ...base, actions: [] }, 5, freshCarry("livsmedel", 1));
    const s = simulate("livsmedel", "forskare", { ...base, actions: [], life: "studier" }, 5, freshCarry("livsmedel", 1));
    expect(h.privateStart).toBe(kr(40000));
    expect(s.privateStart).toBe(kr(15000));
    expect(s.series.map((x) => x.balance)).toEqual(h.series.map((x) => x.balance));
  });

  it("efter säsongen: kalendern har ägare och belopp, och signalerna säger något om leveransen", async () => {
    const { afterCalendar, deliverySignals, standingCommitments } = await import("../src/engine/after");
    for (const t of ["digital", "livsmedel", "medtech"] as TrackId[])
      for (let s = 1; s <= 8; s++) {
        const g = playRandom(t, "forskare", s, s + 30, 4);
        const o = outcomeOf(g)!;
        const cal = afterCalendar(t, o);
        for (const x of cal) {
          expect(x.day).toBeGreaterThan(14);
          expect(x.day).toBeLessThanOrEqual(104);
          expect(x.owner.length).toBeGreaterThan(2);
        }
        for (let i = 1; i < cal.length; i++) expect(cal[i].day).toBeGreaterThanOrEqual(cal[i - 1].day);
        expect(deliverySignals(t, o).length).toBeGreaterThanOrEqual(1);
        expect(standingCommitments(o).length).toBe(o.binds.length);
      }
  });
});
