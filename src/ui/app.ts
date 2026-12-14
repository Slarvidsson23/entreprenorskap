import { formatKr, type Ore } from "../engine/core";
import { TRACKS, TRACK_ORDER } from "../engine/content";
import {
  INTRO, PROFILES, FACTS, PREBOARD, preBoardResult, BOARD_OPENING, BOARD, boardResult,
  BLOCKS_OPENING, actionLabel, actionCost, actionResult, PREDICTION_INTRO, HOME, MEDAL_TEXT, CAUSE_TEXT,
} from "../engine/common";
import { telemetryEnabled, sendPlaythrough, clientId, APP_VERSION } from "../data/telemetry";
import { simulate, knowledgeFrom, availableActions, scorePrediction, dayLabel, makeWorld, BLOCKS, HORIZON } from "../engine/sim";
import type { ActionId, Board, Choices, Home, Mandate, Offer, Outcome, PreBoard, Prediction, ProfileId, TrackId } from "../engine/types";

type Stage = "start" | "preboard" | "board" | "blocks" | "predict" | "decide" | "result";

interface State {
  v: 1;
  stage: Stage;
  track: TrackId;
  profile: ProfileId;
  seed: number;
  preBoard: PreBoard | null;
  board: Board | null;
  actions: ActionId[];
  done: boolean; // spelaren har avslutat blocken i förtid
  prediction: Prediction | null;
  offer: Offer | null;
  mandate: Mandate | null;
  home: Home | null;
  runs: number;
}

const KEY = "entreprenorskapslyftet-v1";
const fresh = (): State => ({
  v: 1, stage: "start", track: "digital", profile: "forskare", seed: newSeed(),
  preBoard: null, board: null, actions: [], done: false, prediction: null, offer: null, mandate: null, home: null, runs: 0,
});

function newSeed(): number {
  return (Math.floor(Math.random() * 2 ** 31) ^ Date.now()) >>> 0 || 1;
}

let s: State = load() ?? fresh();

function load(): State | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return v && v.v === 1 ? (v as State) : null;
  } catch {
    return null;
  }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* lagring saknas – spelet fungerar ändå */
  }
}

const esc = (x: string) => x.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const p = (lines: string[]) => lines.map((l) => (l.startsWith("–") ? `<p class="line">${esc(l)}</p>` : `<p>${esc(l)}</p>`)).join("");
const $ = (sel: string) => document.querySelector(sel) as HTMLElement;
const T = () => TRACKS[s.track];

const CLOCK: Record<Stage, string> = {
  start: "", preboard: "torsdag 13.48", board: "torsdag 14.00", blocks: "", predict: "torsdag 15.55", decide: "torsdag 16.00", result: "torsdag dag 14",
};
const blockClock = () => ["torsdag 14.30", "torsdag 15.00", "torsdag 15.30", "torsdag 16.00"][Math.min(s.actions.length, 3)];

function go(stage: Stage) {
  s.stage = stage;
  save();
  render();
  const h = document.querySelector("#story h2") as HTMLElement | null;
  if (h) h.focus();
  window.scrollTo({ top: 0 });
}

// ---------------- Rendering ----------------

function render() {
  const clock = s.stage === "blocks" ? blockClock() : CLOCK[s.stage];
  $("#clock").textContent = clock ? `Vecka ${s.stage === "result" ? 5 : 3} · ${clock}` : "";
  $("#story").innerHTML = STAGES[s.stage]();
  $("#side").innerHTML = s.stage === "start" || s.stage === "result" ? "" : side();
  document.body.dataset.stage = s.stage;
  if (s.stage === "result") drawChart();
}

const STAGES: Record<Stage, () => string> = {
  start: () => `
    <div class="hero">
      <h2 tabindex="-1">Vad gör du före klockan 16?</h2>
      ${p(INTRO)}
      <p class="small">Prototyp, steg 1. En spelbar torsdag i tre branscher. Ett genomspel tar ungefär tio minuter. Allt i spelet är fiktivt.</p>
    </div>
    <fieldset class="tracks"><legend>Välj bolag</legend>
      ${TRACK_ORDER.map((id) => {
        const t = TRACKS[id];
        return `<label class="card"><input type="radio" name="track" value="${id}" ${s.track === id ? "checked" : ""}>
          <span class="t-name">${esc(t.name)}</span><span class="t-tag">${esc(t.tagline)}</span><span class="t-teaser">${esc(t.teaser)}</span></label>`;
      }).join("")}
    </fieldset>
    <fieldset class="profiles"><legend>Vem är du?</legend>
      ${(Object.keys(PROFILES) as ProfileId[]).map((id) => `<label class="card slim"><input type="radio" name="profile" value="${id}" ${s.profile === id ? "checked" : ""}>
        <span class="t-name">${esc(PROFILES[id].name)}</span><span class="t-tag">${esc(PROFILES[id].line)}</span><span class="t-teaser">${esc(PROFILES[id].detail)}</span></label>`).join("")}
    </fieldset>
    <div class="row"><button class="primary" data-act="begin">Börja torsdagen</button>
    ${load() && s.runs > 0 ? `<span class="small">Du har spelat ${s.runs} gång${s.runs === 1 ? "" : "er"} i den här webbläsaren.</span>` : ""}</div>`,

  preboard: () => {
    const t = T();
    const res = s.preBoard ? `<div class="result" role="status">${p(preBoardResult(s.preBoard, t, world()))}</div>
      <div class="row"><button class="primary" data-act="to-board">Gå in till styrelsen</button></div>` : "";
    return `<h2 tabindex="-1">Om tolv minuter börjar styrelsemötet</h2>
      <p class="profile-line">${esc(PROFILES[s.profile].line)}</p>
      ${p(t.opening.slice(1))}
      ${s.preBoard ? "" : `<h3>Du hinner en sak innan mötet</h3>
      <div class="choices">${(Object.keys(PREBOARD) as PreBoard[]).map((k) => choiceBtn("pre", k, k === "specialist" ? `Fråga ${t.specialist.name} hur läget ser ut` : PREBOARD[k].label, PREBOARD[k].cost)).join("")}</div>`}
      ${res}`;
  },

  board: () => {
    const res = s.board ? `<div class="result" role="status">${p(boardResult(s.board, s.preBoard === "prognos"))}</div>
      <div class="row"><button class="primary" data-act="to-blocks">Lämna mötet</button></div>` : "";
    return `<h2 tabindex="-1">Styrelsen vill veta läget</h2>${p(BOARD_OPENING)}
      ${s.board ? "" : `<div class="choices">${(Object.keys(BOARD) as Board[]).map((k) => choiceBtn("board", k, BOARD[k].label, BOARD[k].detail)).join("")}</div>`}${res}`;
  },

  blocks: () => {
    const t = T();
    const k = knowledgeFrom(world(), s.preBoard, s.actions);
    const left = BLOCKS - s.actions.length;
    const avail = availableActions(s.profile).filter((a) => !s.actions.includes(a) && !(a === "alex" && k.alexArranged));
    const log = s.actions.map((a, i) => `<div class="result"><p class="when">${["14.30", "15.00", "15.30"][i]} · ${esc(actionLabel(a, t))}</p>${p(actionResult(a, t, world(), knowledgeFrom(world(), s.preBoard, s.actions.slice(0, i))))}</div>`).join("");
    const more = left > 0 && !s.done;
    return `<h2 tabindex="-1">Tre halvtimmar till klockan 16</h2>${p(BLOCKS_OPENING)}
      ${log}
      ${more ? `<h3>${left === 3 ? "Vad gör du först?" : `Du har ${left} spelblock kvar`}</h3>
        <div class="choices">${avail.map((a) => choiceBtn("choice", a, actionLabel(a, t), actionCost(a, t))).join("")}</div>
        <div class="row"><button class="ghost" data-act="done-blocks">Jag har det jag behöver</button></div>`
        : `<div class="row"><button class="primary" data-act="to-predict">Klockan är snart 16</button></div>`}`;
  },

  predict: () => {
    const t = T();
    const q = (name: string, legend: string, opts: [string, string][]) => `<fieldset class="q"><legend>${esc(legend)}</legend>
      ${opts.map(([v, l]) => `<label class="opt"><input type="radio" name="${name}" value="${v}" required> <span>${esc(l)}</span></label>`).join("")}</fieldset>`;
    return `<h2 tabindex="-1">Skriv ner vad du tror</h2>${p(PREDICTION_INTRO)}
      <form id="pred">
      ${q("cash", "Hamnar kassan under noll de närmaste två veckorna?", [["aldrig", "Nej, den räcker hela perioden"], ["tidigt", "Ja, redan till måndagens förfall"], ["senare", "Ja, men senare under perioden"]])}
      ${q("counterpart", `Vad gör ${t.motpart.name} inom en vecka?`, [["hela", "Binder sig till hela nästa steg med oss"], ["mindre", "Går med på ett mindre steg"], ["vantar", "Väntar på bättre underlag"], ["annan", "Går vidare med någon annan"]])}
      ${q("assumption", "Vilket antagande är mest osäkert?", [["ext", t.extAssumption], ["betalning", `Att ${t.base.inflowLabel.charAt(0).toLowerCase() + t.base.inflowLabel.slice(1)} kommer dag 11`], ["hemma", "Att hämtningen löser sig"], ["inget", "Inget av dem, planen håller"]])}
      <fieldset class="q"><legend>Hur säker är du?</legend><div class="conf">
      ${[50, 60, 70, 80, 90].map((c) => `<label class="pill"><input type="radio" name="confidence" value="${c}" required> <span>${c} %</span></label>`).join("")}</div></fieldset>
      <div class="row"><button class="primary" type="submit">Spara förutsägelsen</button></div></form>`;
  },

  decide: () => {
    const t = T();
    const k = knowledgeFrom(world(), s.preBoard, s.actions);
    const offer = (o: Offer) => `<label class="card"><input type="radio" name="offer" value="${o}" required ${s.offer === o ? "checked" : ""}>
      <span class="t-name">${esc(t.offers[o].label)}</span><span class="t-tag">${esc(t.offers[o].detail)}</span><span class="t-teaser"><b>Blir bindande:</b> ${esc(t.offers[o].binds)}</span></label>`;
    return `<h2 tabindex="-1">${esc(t.motpart.name)} behöver besked nu</h2>
      <p>Klockan är 16.00. ${esc(t.specialist.name)} väntar på att få veta vad som gäller. ${esc(t.afterFour)}</p>
      <form id="decide">
      <fieldset class="offers"><legend>Ditt besked till ${esc(t.motpart.name)}</legend>${(["A", "B", "C"] as Offer[]).map(offer).join("")}</fieldset>
      <fieldset class="q"><legend>Vad får ${esc(t.specialist.name)} göra utan dig?</legend>
        ${(["inget", "grans", "fritt"] as Mandate[]).map((m) => `<label class="opt"><input type="radio" name="mandate" value="${m}" required ${s.mandate === m ? "checked" : ""}> <span>${esc(t.mandateText[m])}</span></label>`).join("")}</fieldset>
      ${k.alexArranged ? `<p class="note">Alex vet redan att det kan bli sent och har lovat att hämta.</p>` :
        `<fieldset class="q"><legend>Hämtningen klockan 17</legend><p class="small">Om du lovar något som kräver dig efter 16, eller inte delegerar, hinner du inte till förskolan.</p>
        ${(["ringt", "sms", "inget"] as Home[]).map((h) => `<label class="opt"><input type="radio" name="home" value="${h}" required ${s.home === h ? "checked" : ""}> <span>${esc(HOME[h])}</span></label>`).join("")}</fieldset>`}
      <div id="preview" class="preview" aria-live="polite"></div>
      <div class="row"><button class="primary" type="submit">Ge beskedet</button></div></form>`;
  },

  result: () => resultView(),
};

function choiceBtn(kind: string, value: string, label: string, cost: string) {
  return `<button class="choice" data-${kind}="${value}"><span>${esc(label)}</span><span class="cost">${esc(cost)}</span></button>`;
}

function world() {
  return makeWorld(s.track, s.seed);
}

function side(): string {
  const t = T();
  const k = knowledgeFrom(world(), s.preBoard, s.actions);
  const known: string[] = [];
  if (k.prognos) known.push("9 000 kr saknas på måndag om inget händer.");
  if (k.hint !== null) known.push(`${t.specialist.name} tror att det ${k.hint ? "håller" : "inte håller"}. Bedömning, inte mätt.`);
  if (k.truth !== null) known.push(`Kontrollerat: ${k.truth ? t.extOkText : t.extBadText}`);
  if (k.advance) known.push(`${t.motpart.name} kan erbjuda bättre villkor om du binder dig.`);
  if (k.competitor) known.push(`${t.competitor} väntar på ${t.slot}.`);
  if (k.noor) known.push("Verifieringsmedel kan täcka upp till 5 000 kr av ett avgränsat test.");
  if (k.alexArranged) known.push("Alex hämtar i kväll.");
  if (s.board === "tidig") known.push("Styrelsen har gett bryggmandat: ägarlån högst 20 000 kr.");
  const rows = [
    ["14.00", "Styrelsemöte", s.board ? "klart" : "avtalat"],
    ["16.00", `${t.motpart.name} behöver besked`, "avtalat"],
    ["17.00", "Hämta på förskolan", k.alexArranged ? "Alex hämtar" : "ditt löfte"],
  ];
  return `<section aria-labelledby="h-today"><h3 id="h-today">I dag</h3>
      <ul class="cal">${rows.map(([a, b, c]) => `<li><span class="time">${a}</span><span>${esc(b)}</span><span class="status">${esc(c)}</span></li>`).join("")}</ul></section>
    <section aria-labelledby="h-cash"><h3 id="h-cash">Kassa</h3><ul class="facts">${FACTS(t).slice(0, 3).map((f) => `<li>${esc(f)}</li>`).join("")}</ul></section>
    <section aria-labelledby="h-known"><h3 id="h-known">Det du vet</h3>${known.length ? `<ul class="facts">${known.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : `<p class="small">Inget mer än det alla vet.</p>`}</section>
    <section aria-labelledby="h-people"><h3 id="h-people">Personer</h3><ul class="facts">
      <li><b>${esc(t.motpart.name)}</b>, ${esc(t.motpart.role)}</li><li><b>${esc(t.specialist.name)}</b>, ${esc(t.specialist.role)}</li>
      <li><b>Hedvig Marklund</b>, styrelsens ordförande</li><li><b>Alex</b>, din partner</li></ul></section>`;
}

// ---------------- Resultat ----------------

let lastOutcome: Outcome | null = null;

function choices(): Choices {
  return { preBoard: s.preBoard!, board: s.board!, actions: s.actions, offer: s.offer!, mandate: s.mandate!, home: s.home ?? "ringt", prediction: s.prediction ?? undefined };
}

const LEVEL = (n: number) => (n >= 3 ? "litar på dig" : n >= 1 ? "positiv men avvaktande" : n === 0 ? "avvaktande" : n >= -2 ? "tvivlar" : "har stängt dörren tills vidare");
const MOVE: Record<string, string> = { hela: "band sig till hela nästa steg", mindre: "gick med på ett mindre steg", vantar: "väntar på bättre underlag", annan: "gick vidare med någon annan" };
const CASHQ: Record<string, string> = { aldrig: "kassan räcker hela perioden", tidigt: "under noll redan till måndag", senare: "under noll senare under perioden" };

function resultView(): string {
  const t = T();
  const o = (lastOutcome = simulate(s.track, s.profile, choices(), s.seed));
  const names: Record<string, string> = { hedvig: "Hedvig Marklund", alex: "Alex", motpart: t.motpart.name, specialist: t.specialist.name };
  const byDay = new Map<number, typeof o.consequences>();
  o.consequences.forEach((c) => byDay.set(c.day, [...(byDay.get(c.day) ?? []), c]));
  const letter = [...byDay.entries()].map(([d, cs]) => `<li><p class="when">${esc(cap(dayLabel(d)))}</p>
      ${cs.map((c) => `<p>${esc(c.text)} <span class="cause">Orsak: ${esc(CAUSE_TEXT(c.cause, t))}</span></p>`).join("")}</li>`).join("");
  const sc = s.prediction ? scorePrediction(s.prediction, o) : null;
  const assumptionText = (a: string) => ({ ext: t.extAssumption, betalning: `att ${t.base.inflowLabel.charAt(0).toLowerCase() + t.base.inflowLabel.slice(1)} kommer dag 11`, hemma: "att hämtningen löser sig", inget: "inget av dem" })[a] ?? a;
  const k = o.knowledge;
  const fu = o.firstUnpaid;
  const cashTitle = fu ? `Kassan räckte inte dag ${fu.day}: ${formatKr(fu.shortfall)} saknades` : `Kassan räckte hela perioden. Lägst: ${formatKr(o.lowest.balance)} ${dayName(o.lowest.day)}`;
  return `<h2 tabindex="-1">Veckobrev: två veckor senare</h2>
    <p class="lead">${esc(t.motpart.name)} ${esc(MOVE[o.counterpartMove])}. ${esc(o.world.extOk ? t.extOkText : t.extBadText)}</p>
    ${o.medals.length ? `<div class="medals">${o.medals.map((m) => `<div class="medal"><b>Medalj: ${esc(m)}</b><span>${esc(MEDAL_TEXT[m] ?? "")}</span></div>`).join("")}</div>` : ""}
    <section><h3>Vad som hände</h3><ol class="letter">${letter}</ol></section>
    <section><h3>${esc(cashTitle)}</h3>
      <figure><svg id="chart" role="img" aria-label="Kassans saldo dag för dag, dag 0 till ${HORIZON}"></svg>
      <figcaption>Saldo vid dagens slut. Under noll betyder ett ofinansierat behov.</figcaption></figure>
      <details><summary>Alla poster i kassan</summary><div class="scroll"><table><thead><tr><th>Dag</th><th>Post</th><th>Status</th><th class="num">Belopp</th></tr></thead><tbody>
      ${[...o.events].sort((a, b) => a.day - b.day).map((e) => `<tr class="${e.day > HORIZON ? "later" : ""}"><td>${e.day}</td><td>${esc(e.label)}</td><td>${e.day > HORIZON ? "efter perioden" : esc(e.status)}</td><td class="num">${formatKr(e.amount, { sign: true })}</td></tr>`).join("")}
      </tbody></table></div>
      ${o.receivables.length ? `<p class="small">Fordringar som ännu inte är pengar: ${o.receivables.map((r) => `${esc(r.label)} ${formatKr(r.amount)}, förfaller dag ${r.due}`).join("; ")}.</p>` : ""}</details>
    </section>
    <section><h3>Relationer</h3><div class="rels">${(Object.keys(o.relations) as (keyof typeof o.relations)[]).map((key) => {
      const r = o.relations[key];
      return `<div class="rel"><p><b>${esc(names[key])}</b> ${esc(LEVEL(r.end))}${r.end !== r.start ? ` <span class="delta ${r.end < r.start ? "down" : ""}">${r.end > r.start ? "↑" : "↓"} ${Math.abs(r.end - r.start)}</span>` : ""}</p>
        ${r.changes.filter((c) => c.delta !== 0 || c.reason).map((c) => `<p class="small">${c.delta > 0 ? "+" : c.delta < 0 ? "−" : "±"}${Math.abs(c.delta)} ${esc(c.reason)}</p>`).join("")}</div>`;
    }).join("")}</div></section>
    <section><h3>Löften</h3><ul class="promises">${o.promises.map((pr) => `<li><span class="st st-${pr.status}">${esc(pr.status)}</span> Till ${esc(pr.to)}: ${esc(pr.text)}</li>`).join("")}</ul></section>
    ${sc ? `<section class="compare"><h3>Din förutsägelse mot utfallet</h3>
      <table class="stack"><thead><tr><th>Fråga</th><th>Du trodde</th><th>Det blev</th><th></th></tr></thead><tbody>
      <tr><td>Kassan</td><td>${esc(CASHQ[sc.cash.predicted])}</td><td>${esc(CASHQ[sc.cash.actual])}</td><td>${sc.cash.hit ? "Stämde" : "Stämde inte"}</td></tr>
      <tr><td>${esc(t.motpart.name)}</td><td>${esc(MOVE[sc.counterpart.predicted])}</td><td>${esc(MOVE[sc.counterpart.actual])}</td><td>${sc.counterpart.hit ? "Stämde" : "Stämde inte"}</td></tr>
      <tr><td>Antagandet</td><td>${esc(assumptionText(sc.assumption.predicted))}</td><td>${esc(sc.assumption.actual.map(assumptionText).join(", "))} ${sc.assumption.actual[0] === "inget" ? "" : "sprack"}</td><td>${sc.assumption.hit ? "Stämde" : "Stämde inte"}</td></tr>
      </tbody></table>
      <p>${sc.hits} av 3 stämde. Du angav ${sc.confidence} % säkerhet. ${calibration(sc.hits, sc.confidence)}</p>
      <div class="two"><div><h4>Det du visste klockan 16</h4><ul class="facts">${knownList(k, t).map((x) => `<li>${esc(x)}</li>`).join("") || "<li>Bara det alla visste.</li>"}</ul></div>
      <div><h4>Det som blev känt senare</h4><ul class="facts"><li>${esc(o.world.extOk ? t.extOkText : t.extBadText)}</li><li>${esc(o.world.paymentLate ? "Den planerade inbetalningen kom fyra dagar sent." : "Den planerade inbetalningen kom i tid.")}</li></ul></div></div>
    </section>` : ""}
    <section class="reflect"><h3>Att fundera på</h3><p>${esc(reflection(o))}</p></section>
    ${telemetryEnabled() ? `<section class="share"><h3>Hjälp oss att förbättra spelet</h3>
      <p class="small">Om du vill kan du skicka det här genomspelet anonymt: bolag, profil, dina val, din förutsägelse och utfallet. Inget namn, ingen mejladress. Kommentaren är frivillig. Skriv inget i den som avslöjar vem du är.</p>
      <label for="comment" class="small">Kommentar (valfri, högst 1 000 tecken)</label>
      <textarea id="comment" maxlength="1000" rows="3"></textarea>
      <div class="row"><button data-act="share">Skicka anonymt</button><span id="share-status" class="small" role="status"></span></div></section>` : ""}
    <div class="row replay">
      <button class="primary" data-act="replay-16">Spela om klockan 16, samma omvärld</button>
      <button data-act="replay-day">Spela om hela dagen, samma omvärld</button>
      <button data-act="new-world">Ny omvärld</button>
      <button class="ghost" data-act="restart">Byt bolag</button>
    </div>
    <details class="debug"><summary>Felsökningsvy för speltestare</summary>
      <pre>${esc(JSON.stringify({ spår: s.track, profil: s.profile, frö: s.seed, omvärld: o.world, val: choices(), kassaserie: o.series.map((x) => x.balance / 100) }, null, 2))}</pre>
      <button data-act="copy-debug">Kopiera</button></details>`;
}

function knownList(k: Outcome["knowledge"], t: ReturnType<typeof T>): string[] {
  const out: string[] = [];
  if (k.prognos) out.push("Exakt hur mycket som saknades på måndag.");
  if (k.hint !== null) out.push(`${t.specialist.name}s bedömning: ${k.hint ? "det håller" : "det håller inte"}.`);
  if (k.truth !== null) out.push(k.truth ? t.extOkText : t.extBadText);
  if (k.advance) out.push(`Vad ${t.motpart.name} kunde erbjuda.`);
  if (k.competitor) out.push(`Att ${t.competitor} väntade på ${t.slot}.`);
  if (k.noor) out.push("Att verifieringsmedel fanns att söka.");
  return out;
}

function calibration(hits: number, conf: number): string {
  const rate = Math.round((hits / 3) * 100);
  if (conf - rate >= 30) return "Du var säkrare än utfallet gav stöd för. Vad visste du inte som du trodde att du visste?";
  if (rate - conf >= 30) return "Du träffade bättre än du trodde. Vilket underlag var starkare än det kändes?";
  return "Din säkerhet låg ungefär i nivå med utfallet.";
}

function reflection(o: Outcome): string {
  const t = T();
  if (o.promises.some((p) => p.to !== "Alex" && p.status === "brutet"))
    return `Vilket villkor hade behövt ändras före klockan 16 för att ${t.motpart.name} skulle ha fått veta i tid? Spela om klockan 16 i samma omvärld och pröva ett annat mandat.`;
  if (o.postponed) return "Måndagens förfall fick flyttas. Vem bar kostnaden för det, och vad hade styrelsen behövt veta klockan 14?";
  if (o.firstUnpaid)
    return `Kassan räckte inte dag ${o.firstUnpaid.day}. Vilket förfall eller vilken inbetalning byggde planen på, och vem hade kunnat få veta tidigare? Spela om och pröva en större buffert eller ett annat besked.`;
  if (o.medals.length) return `${t.specialist.name} agerade utan dig. Vad i mandatet gjorde det möjligt, och vad hade hänt utan beloppsgränsen?`;
  if (o.counterpartMove === "annan") return `Du avstod. Vad frigjorde det, och vad kostade det? Fanns det ett mindre steg som hade hållit ${t.motpart.name} kvar?`;
  return "Det gick att hålla ihop. Spela om i samma omvärld med ett djärvare eller försiktigare besked och se vad som ändras.";
}

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const dayName = (d: number) => dayLabel(d);

// ---------------- Diagram ----------------

let ro: ResizeObserver | null = null;
const tkr = (v: Ore) => `${(v / 100000).toLocaleString("sv-SE", { maximumFractionDigits: 1 }).replace("-", "−")} tkr`;
function drawChart() {
  const svg = document.getElementById("chart") as unknown as SVGSVGElement | null;
  if (!svg || !lastOutcome) return;
  const draw = () => {
    const o = lastOutcome!;
    const W = svg.clientWidth || 600, H = 220, padL = 64, padR = 12, padT = 14, padB = 30;
    const vals = o.series.map((x) => x.balance);
    const max = Math.max(0, ...vals), min = Math.min(0, ...vals);
    const span = max - min || 1;
    const x = (d: number) => padL + (d / HORIZON) * (W - padL - padR);
    const y = (v: Ore) => padT + ((max - v) / span) * (H - padT - padB);
    const path = o.series.map((pt, i) => `${i ? "L" : "M"}${x(pt.day).toFixed(1)},${y(pt.balance).toFixed(1)}`).join("");
    const ticks = [max, 0, min].filter((v, i, a) => a.indexOf(v) === i);
    const fu = o.firstUnpaid;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("height", String(H));
    svg.innerHTML = `
      <rect x="${padL}" y="${y(0)}" width="${W - padL - padR}" height="${Math.max(0, H - padB - y(0))}" class="neg"/>
      ${ticks.map((v) => `<line x1="${padL}" x2="${W - padR}" y1="${y(v)}" y2="${y(v)}" class="${v === 0 ? "zero" : "grid"}"/><text x="${padL - 6}" y="${y(v) + 4}" text-anchor="end" class="lbl">${tkr(v)}</text>`).join("")}
      ${[0, 4, 7, 11, 14].map((d) => `<text x="${x(d)}" y="${H - 8}" text-anchor="${d === 0 ? "start" : d === HORIZON ? "end" : "middle"}" class="lbl">${d === 0 ? "i dag" : "dag " + d}</text>`).join("")}
      <path d="${path}" class="line"/>
      ${o.series.map((pt) => `<circle cx="${x(pt.day)}" cy="${y(pt.balance)}" r="3" class="${pt.balance < 0 ? "dot-neg" : "dot"}"/>`).join("")}
      ${fu ? `<text x="${Math.min(x(fu.day) + 6, W - 150)}" y="${Math.min(y(-fu.shortfall) + 16, H - padB - 4)}" class="lbl warn">${formatKr(-fu.shortfall)} dag ${fu.day}</text>` : ""}`;
  };
  ro?.disconnect();
  ro = new ResizeObserver(draw);
  ro.observe(svg);
  draw();
}

// ---------------- Händelser ----------------

document.addEventListener("click", (ev) => {
  const el = (ev.target as HTMLElement).closest("button") as HTMLButtonElement | null;
  if (!el) return;
  const d = el.dataset;
  if (d.act === "begin") {
    const tr = (document.querySelector("input[name=track]:checked") as HTMLInputElement | null)?.value as TrackId | undefined;
    const pr = (document.querySelector("input[name=profile]:checked") as HTMLInputElement | null)?.value as ProfileId | undefined;
    s = { ...fresh(), runs: s.runs, track: tr ?? s.track, profile: pr ?? s.profile };
    go("preboard");
  } else if (d.pre) {
    s.preBoard = d.pre as PreBoard;
    save(); render(); focusResult();
  } else if (d.board) {
    s.board = d.board as Board;
    save(); render(); focusResult();
  } else if (d.choice && s.stage === "blocks") {
    const a = d.choice as ActionId;
    if (s.actions.includes(a) || s.actions.length >= BLOCKS) return;
    s.actions = [...s.actions, a];
    save(); render();
    const results = document.querySelectorAll("#story .result");
    const last = results[results.length - 1] as HTMLElement | undefined;
    last?.setAttribute("tabindex", "-1");
    last?.focus();
  } else if (d.act === "to-board") go("board");
  else if (d.act === "to-blocks") go("blocks");
  else if (d.act) handleAct(d.act);
});

function handleAct(a: string) {
  switch (a) {
    case "done-blocks":
      s.done = true; save(); render(); focusLast(); break;
    case "to-predict":
      go("predict"); break;
    case "replay-16":
      s.offer = null; s.mandate = null; s.home = null; s.prediction = null; go("predict"); break;
    case "replay-day":
      s = { ...fresh(), runs: s.runs, track: s.track, profile: s.profile, seed: s.seed }; go("preboard"); break;
    case "new-world":
      s = { ...fresh(), runs: s.runs, track: s.track, profile: s.profile }; go("preboard"); break;
    case "restart":
      s = { ...fresh(), runs: s.runs }; go("start"); break;
    case "share": {
      if (!lastOutcome || !s.offer) break;
      const btn = document.querySelector("[data-act=share]") as HTMLButtonElement | null;
      const st = $("#share-status");
      const comment = ((document.getElementById("comment") as HTMLTextAreaElement | null)?.value ?? "").trim().slice(0, 1000);
      if (btn) btn.disabled = true;
      st.textContent = "Skickar …";
      const o = lastOutcome;
      void sendPlaythrough({
        client_id: clientId(), app_version: APP_VERSION, track: s.track, profile: s.profile, seed: s.seed,
        choices: { preBoard: s.preBoard, board: s.board, actions: s.actions, offer: s.offer, mandate: s.mandate, home: s.home },
        prediction: s.prediction,
        outcome: { world: o.world, firstUnpaid: o.firstUnpaid, lowest: o.lowest, counterpartMove: o.counterpartMove, medals: o.medals,
          promises: o.promises.map((x) => x.status), relations: Object.fromEntries(Object.entries(o.relations).map(([k, r]) => [k, r.end - r.start])),
          hits: s.prediction ? scorePrediction(s.prediction, o).hits : null },
        comment: comment || null,
      }).then((ok) => {
        st.textContent = ok ? "Tack. Genomspelet är skickat." : "Det gick inte att skicka just nu.";
        if (btn) btn.disabled = ok;
      });
      break;
    }
    case "copy-debug": {
      const txt = document.querySelector(".debug pre")?.textContent ?? "";
      navigator.clipboard?.writeText(txt).catch(() => undefined);
      break;
    }
  }
}

function focusResult() {
  const r = document.querySelector("#story .result:last-of-type") as HTMLElement | null;
  const btn = document.querySelector("#story .result ~ .row button") as HTMLElement | null;
  r?.scrollIntoView({ block: "nearest" });
  btn?.focus();
}
function focusLast() {
  const btn = document.querySelector("#story .row button.primary, #story .choice") as HTMLElement | null;
  btn?.focus();
}

document.addEventListener("submit", (ev) => {
  const f = ev.target as HTMLFormElement;
  ev.preventDefault();
  const fd = new FormData(f);
  if (f.id === "pred") {
    s.prediction = {
      cash: fd.get("cash") as Prediction["cash"],
      counterpart: fd.get("counterpart") as Prediction["counterpart"],
      assumption: fd.get("assumption") as Prediction["assumption"],
      confidence: Number(fd.get("confidence")),
    };
    go("decide");
  } else if (f.id === "decide") {
    s.offer = fd.get("offer") as Offer;
    s.mandate = fd.get("mandate") as Mandate;
    s.home = (fd.get("home") as Home | null) ?? "ringt";
    s.runs += 1;
    go("result");
  }
});

document.addEventListener("change", (ev) => {
  const f = (ev.target as HTMLElement).closest("form#decide") as HTMLFormElement | null;
  if (!f) return;
  const fd = new FormData(f);
  const o = fd.get("offer") as Offer | null;
  const m = fd.get("mandate") as Mandate | null;
  const t = T();
  const k = knowledgeFrom(world(), s.preBoard, s.actions);
  const parts: string[] = [];
  if (o) parts.push(`Blir bindande: ${t.offers[o].binds}`);
  if (m) parts.push(m === "inget" ? `${t.specialist.name} väntar på dig vid varje avvikelse.` : m === "grans" ? `${t.specialist.name} kan agera själv inom 5 000 kr.` : `${t.specialist.name} kan agera själv utan beloppsgräns.`);
  if (o && m) {
    const late = o === "A" || (o === "B" && m === "inget");
    parts.push(late ? (k.alexArranged ? "Du blir sen, men Alex hämtar." : "Du blir kvar efter 16 och hinner inte till förskolan själv.") : "Du hinner till förskolan klockan 17.");
  }
  $("#preview").innerHTML = parts.length ? `<h4>Inför beslutet</h4><ul>${parts.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
});

render();
