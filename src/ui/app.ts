import { formatKr, projectBalance, type Ore } from "../engine/core";
import { TRACK_ORDER } from "../engine/content";
import { chapterDef, chapterInfo, firstWeek, SEASON_LENGTH } from "../engine/season";
import { previewDeal, firstDifference } from "../engine/compare";
import { afterCalendar, standingCommitments, deliverySignals } from "../engine/after";
import { clockFor, clockLine, dayRange, hedvigAbsence, seasonWeek } from "../engine/calendar";
import {
  INTRO, ABOUT, PROFILES, LIFE, FACTS, PREBOARD, preBoardResult, BOARD_OPENING, BOARD, boardResult,
  BLOCKS_OPENING, actionLabel, actionCost, actionResult, PREDICTION_INTRO, HOME, MEDAL_TEXT, CAUSE_TEXT,
  CRISIS_OPENING, CRISIS_TEXT, WARNING_CHOICES, PREDICTION2_INTRO,
} from "../engine/common";
import { telemetryEnabled, sendPlaythrough, clientId, cohort, leaveCohort, submissionId, APP_VERSION, SURVEY_QUESTIONS, BACKGROUNDS, type Survey } from "../data/telemetry";
import {
  knowledgeFrom, availableActions, scorePrediction, scorePrediction2, dayLabel, dayName, makeWorld, knownEvents, hedvigAway,
  BLOCKS, HORIZON, DEAL_DAY, GRANT, isWeekend, outlook, opening, carryFrom, freshCarry, outstandingDebts, debtDueDay, openReceivablesAt,
} from "../engine/sim";
import {
  newGame, step, blocksFor, replay, replayPartial, choicesOf, toSave, outcomeOf, rewind, rewindPoints, pendingRequest, summarize, type ChapterSummary, STOPS, SAVE_VERSION, validateSave, type Command, type Game, type SaveFile,
} from "../engine/campaign";
import { Store, newId, KEY, type Slot } from "./storage";
import { termsIn, GLOSSARY, SCENE_TERMS, type Term } from "./glossary";
import { roleView, roleClick, roleSubmit, startRole, resumeRole, hasSavedRole } from "./roleplay";
import { exerciseView, exerciseClick, exerciseSubmit, exerciseInput, inExercise, openList, openGuided, openHandledare, openPerspectives, openTask } from "./exercises";
import { originOf, selfPromiseStatus } from "../engine/origin";
import { themeFor } from "../engine/mentor";
import { RARITIES } from "../engine/rarities";
import { readMemory, writeMemory, nextAnecdote, anecdoteHtml, margitButton, guideHtml, guideFor } from "./companion";
import { season0View, choose as s0choose, back as s0back, clean as s0clean, type S0State } from "./season0";
import { gameFromOrigin } from "../engine/campaign";
import type { Board, Home, Mandate, Offer, Outcome, PreBoard, Prediction, Prediction2, ProfileId, LifeId, TrackId, CrisisChoice, WarningChoice, DealChoice, PersonKey } from "../engine/types";

// ---------------- Tillstånd och lagring ----------------

let game: Game | null = null;
let pick = { track: "digital" as TrackId, profile: "forskare" as ProfileId, life: "heltid" as LifeId };
let notice = "";
const store = new Store((() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})());
/** Det aktiva genomspelets id och namn. Följer med i sparfilen. */
let slot: { id: string; name: string; parent?: Slot["parent"] } = { id: newId(), name: "" };
/** Senaste sparningens utfall, visas i sidhuvudet. */
let saveState: { ok: boolean; text: string } | null = null;
/** Ett beslut som ersätter det aktiva genomspelet och väntar på bekräftelse. */
let pendingConfirm: { what: string; go: () => void } | null = null;
/** En sparfil som bara gick att spela upp en bit, och väntar på att spelaren väljer att fortsätta. */
let pendingPartial: { game: Game; name: string } | null = null;
/** Rollövningen ligger vid sidan av säsongen och rör inte det sparade genomspelet. */
let roleMode = false;
/** Säsong 0 pågår: valen sparas som utkast tills säsong 1 börjar. */
let s0: S0State | null = null;
/** Samlingen av rariteter visas. */
let rarMode = false;
/** Margits berättelse som är öppen i den här scenen. */
let margitOpen: { key: string; html: string } | null = null;

// ---------------- Margit, handledning och rariteter ----------------

const RAR_KEY = "entreprenorskapslyftet-v4-rariteter";
function collection(): string[] {
  try {
    const x = JSON.parse(localStorage.getItem(RAR_KEY) ?? "[]");
    return Array.isArray(x) ? x.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
}
function collect(ids: string[]) {
  const have = collection();
  const add = ids.filter((i) => !have.includes(i));
  if (!add.length) return;
  try {
    localStorage.setItem(RAR_KEY, JSON.stringify([...have, ...add]));
  } catch {
    /* sparas inte i den här webbläsaren */
  }
}
/** Rariteter som har visat sig fram till i dag. Framtida dagar räknas inte, även om utfallet redan är uträknat. */
function foundNow(g: Game): string[] {
  const out = new Set<string>();
  for (const r of RARITIES) if (!r.uiOnly && g.carry?.flags.includes(r.flag)) out.add(r.id);
  const o = outcomeOf(g);
  if (o && g.offer) {
    const shown = (id: string) => o.requests.some((r) => r.id === id && r.day <= g.day);
    if (shown("rar-hundrast")) out.add("hund");
    if (shown("rar-dubbel")) out.add("dubbel");
    if (shown("rar-ottilia")) out.add("ottilia");
    if (shown("rar-kronan")) out.add("kronan");
    if (shown("rk-intervju") && o.flags.includes("rar-vega")) out.add("vega");
  }
  return [...out];
}
const guideKey = () => `${slot.id}:guidad`;
const isGuided = () => !!game && store.drafts()[guideKey()]?.on === "1";
const memKey = () => `${slot.id}:margit`;
const sceneKey = () => (game ? `${game.chapter}:${game.phase}:${game.day}:${game.phase === "request" ? pendingRequest(game)?.id ?? "" : ""}` : "s0");
function originFlags(g: Game | null): string[] {
  return g?.origin ? originOf(g.origin).flags : [];
}
function askMargit(auto?: string) {
  const mem = readMemory(store.drafts()[memKey()]);
  const req = game && game.phase === "request" ? pendingRequest(game) : null;
  const theme = themeFor(game ? game.phase : "s0", req ? { id: req.id, from: req.from } : null);
  const r = nextAnecdote(mem, theme, game?.chapter ?? 1);
  if (auto) r.memory.seen = [...r.memory.seen, auto];
  store.setDraft(memKey(), writeMemory(r.memory));
  if (r.isLast) collect(["margit"]);
  margitOpen = { key: sceneKey(), html: anecdoteHtml(r.a, r.opener, r.isLast) };
}
/** Margit hör av sig själv vid några tillfällen, om du har träffat henne i säsong 0. */
function autoMargit() {
  if (!game || isGuided() || (margitOpen && margitOpen.key === sceneKey())) return;
  const flags = originFlags(game);
  if (!flags.includes("margit") && !flags.includes("margit-sen")) return;
  const mem = readMemory(store.drafts()[memKey()]);
  const req = game.phase === "request" ? pendingRequest(game) : null;
  const when =
    game.phase === "crisis" ? "kris" :
    flags.includes("margit-sen") ? null :
    game.chapter === 1 && game.phase === "preboard" ? "start" :
    game.chapter === 1 && game.phase === "deal" ? "mote" :
    req?.id === "rk-behov" ? "rekrytering" :
    game.chapter === 4 && game.phase === "end" ? "slut" : null;
  if (when && !mem.seen.includes(when)) askMargit(when);
}
function companionHtml(): string {
  if (!game) return "";
  const guide = isGuided() ? guideFor(game.phase, T(), { blocks: blocksFor(game), from: game.phase === "request" ? pendingRequest(game)?.from : undefined }) : null;
  const open = margitOpen && margitOpen.key === sceneKey() ? margitOpen.html : "";
  return (guide ? guideHtml(guide) : "") + margitButton() + open;
}

const S0_KEY = "s0";
function s0Saved(): S0State | null {
  try {
    const raw = store.drafts()[S0_KEY]?.picks;
    if (!raw) return null;
    return { picks: s0clean(JSON.parse(raw)), last: null };
  } catch {
    return null;
  }
}
function s0Persist() {
  store.setDraft(S0_KEY, s0 ? { picks: JSON.stringify(s0.picks) } : null);
}

function raritiesView(): string {
  const have = collection();
  return `<p class="chapter-tag">Rariteter · ${have.length} av ${RARITIES.length} hittade</p>
    <h2 tabindex="-1">Rariteter</h2>
    <p>Sällsynta saker som kan hända i en säsong. De flesta kräver ett visst val i säsong 0, lite tur och ett beslut i rätt ögonblick. Margit har ledtrådar, om du lyssnar.</p>
    <ul class="rarities">${RARITIES.map((r) => have.includes(r.id)
      ? `<li class="found"><b>${esc(r.name)}.</b> ${esc(r.found)}</li>`
      : `<li class="hidden"><b>Inte hittad.</b> <span class="riddle">${esc(r.hint)}</span></li>`).join("")}</ul>
    <p class="small">Samlingen sparas i den här webbläsaren och gäller alla genomspel.</p>
    <div class="row"><button data-act="rar-leave">Till startsidan</button></div>`;
}

function newSeed(): number {
  return ((Math.floor(Math.random() * 2 ** 31) ^ Date.now()) >>> 0) || 1;
}

function trackName(t: TrackId): string {
  return chapterDef(t, 1).name;
}
function freshName(t: TrackId): string {
  const n = store.archived().filter((x) => x.save.track === t).length + (store.current()?.save.track === t ? 1 : 0) + 1;
  return `${trackName(t)}, genomspel ${n}`;
}

/** Det sparade genomspelet i den här webbläsaren, om det går att spela upp. */
function loadSaved(): { slot: Slot; game: Game; partial?: string } | null {
  const s = store.current();
  if (!s) return null;
  try {
    return { slot: s, game: replay(s.save) };
  } catch {
    // Spela upp så långt det går, så att genomspelet inte försvinner efter en uppdatering.
    try {
      const p = replayPartial(s.save);
      if (p.failedAt && p.failedAt > 0) return { slot: s, game: p.game, partial: `Efter en uppdatering av spelet gick genomspelet att återskapa till ${p.where}. Därefter passar ett beslut inte längre, så du fortsätter därifrån. Den ursprungliga sparfilen ligger kvar i arkivet.` };
    } catch {
      /* inget att återskapa */
    }
    return null;
  }
}

function save() {
  if (!game) return;
  const r = store.write(slot.id, slot.name, toSave(game), slot.parent);
  saveState = r.ok
    ? { ok: true, text: "Sparad i den här webbläsaren" }
    : r.reason === "konflikt"
      ? { ok: false, text: "Inte sparad: spelet har ändrats i en annan flik" }
      : { ok: false, text: "Kunde inte spara här. Ladda ned sparfilen innan du stänger sidan." };
}

/** Lägg det aktiva genomspelet i arkivet och börja ett annat. Används för allt som annars skulle skriva över. */
function replaceWith(next: Game | null, name: string, id = newId(), parent?: Slot["parent"]) {
  const cur = store.current();
  if (cur && !store.conflict) store.archive(cur);
  if (!store.conflict) store.clear();
  game = next;
  slot = { id, name, parent };
  saveState = null;
  if (game) save();
}

/** Be om bekräftelse innan det aktiva genomspelet ersätts, om det finns något att förlora. */
function confirmReplace(what: string, go: () => void) {
  if (store.conflict) {
    notice = "Spelet har ändrats i en annan flik. Ladda den nyare versionen eller exportera den här innan du börjar om.";
    render();
    focusTop();
    return;
  }
  const cur = store.current();
  if (!cur || !cur.save.commands.length) {
    go();
    return;
  }
  pendingConfirm = { what, go };
  render();
  focusTop();
}

function run(cmd: Command) {
  if (!game) return;
  try {
    game = step(game, cmd);
    notice = "";
  } catch (e) {
    notice = (e as Error).message;
  }
  save();
  render();
  focusTop();
}

// ---------------- Hjälpare ----------------

const esc = (x: string) => x.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const p = (lines: string[]) => lines.map((l) => `<p${l.startsWith("–") ? ' class="line"' : ""}>${esc(l)}</p>`).join("");
const $ = (sel: string) => document.querySelector(sel) as HTMLElement;
const T = () => chapterDef(game!.track, game!.chapter);
const OP = () => opening(game!.track, game!.chapter, game!.carry);
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const lc = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
const world = () => makeWorld(game!.track, game!.seed, game!.chapter);
const know = () => knowledgeFrom(world(), game!.preBoard, game!.actions);

function stopLabel(day: number): string {
  if (day === 3 || day === 10) return `Helgen efter vecka ${week(day) - 1}`;
  return cap(dayLabel(day));
}
/** Säsongsveckan för en dag i det pågående kapitlet. All kalenderlogik ligger i engine/calendar.ts. */
function week(day: number): number {
  return seasonWeek(game?.chapter ?? 2, day);
}

function clockText(): string {
  if (!game) return "";
  const p = clockFor(game.chapter, game.phase, game.day, game.actions.length);
  if (game.phase === "day" && (game.day === 3 || game.day === 10)) return `Vecka ${p.week} · helg`;
  return clockLine(p);
}

function choiceBtn(attr: string, value: string, label: string, cost: string, disabled = false, why = "") {
  return `<button class="choice" data-${attr}="${esc(value)}" ${disabled ? "disabled" : ""}><span>${esc(label)}${why ? `<span class="why">${esc(why)}</span>` : ""}</span><span class="cost">${esc(cost)}</span></button>`;
}

// ---------------- Rendering ----------------

function render() {
  if (inExercise()) {
    $("#clock").textContent = "Övning · påverkar inte säsongen";
    $("#savestate").innerHTML = game ? `<span class="slot-name">${esc(slot.name)}</span> väntar` : "";
    document.body.dataset.stage = "ovning";
    $("#story").innerHTML = exerciseView();
    $("#side").innerHTML = "";
    $("#savebox").innerHTML = "";
    addGlossary("ovning");
    return;
  }
  if (s0) {
    $("#clock").textContent = "Säsong 0 · innan vecka 1";
    $("#savestate").innerHTML = "";
    document.body.dataset.stage = "s0";
    const open = margitOpen && margitOpen.key === "s0" ? margitOpen.html : "";
    $("#story").innerHTML = season0View(s0).replace(/(<\/h2>)/, `$1${margitButton()}${open}`);
    $("#side").innerHTML = "";
    $("#savebox").innerHTML = "";
    return;
  }
  if (rarMode) {
    $("#clock").textContent = "Rariteter";
    $("#savestate").innerHTML = "";
    document.body.dataset.stage = "rar";
    $("#story").innerHTML = raritiesView();
    $("#side").innerHTML = "";
    $("#savebox").innerHTML = "";
    return;
  }
  if (roleMode) {
    $("#clock").textContent = "Rollövning · medicinteknik, kapitel 3";
    $("#savestate").innerHTML = "";
    document.body.dataset.stage = "roll";
    $("#story").innerHTML = roleView();
    $("#side").innerHTML = "";
    $("#savebox").innerHTML = "";
    addGlossary("roll");
    return;
  }
  const code = cohort();
  $("#clock").textContent = clockText() + (code ? ` · speltest ${code}` : "");
  $("#savestate").innerHTML = game
    ? `<span class="slot-name">${esc(slot.name)}</span>${saveState ? ` · <span class="${saveState.ok ? "" : "save-bad"}">${esc(saveState.text)}</span>` : ""}`
    : "";
  const phase = game ? game.phase : "start";
  document.body.dataset.stage = phase;
  const side = !game || phase === "end" ? "" : game.offer ? sideDays() : sideBefore();
  // På smala skärmar ligger sidopanelen under berättelsen. Länken tar spelaren dit vid besluten.
  const jump = side && ["decide", "crisis", "request", "deal", "warning", "blocks", "board", "preboard"].includes(phase)
    ? `<p class="jump-row"><a class="jump button" href="#side">Kassa och kalender</a></p>` : "";
  if (game) {
    autoMargit();
    collect(foundNow(game));
  }
  $("#story").innerHTML = conflictBox() + confirmBox() + (notice ? `<p class="notice" role="alert">${esc(notice)}</p>` : "") + VIEWS[phase]().replace(/(<\/h2>)/, `$1${jump}${companionHtml()}`);
  $("#side").innerHTML = side;
  addGlossary(phase);
  $("#savebox").innerHTML = game ? saveBox() : "";
  restoreDrafts();
  drawCharts();
}

/** Ord som påverkar beslutet förklaras där de står: scenens nyckelbegrepp först, sedan andra ord i texten. */
function addGlossary(phase: string) {
  if (!game && phase !== "roll" && phase !== "ovning") return;
  const story = document.getElementById("story")!;
  const scene = SCENE_TERMS[phase] ?? [];
  const keyTerms = scene.map((x) => ({ g: GLOSSARY.find((g) => g.term === x.term), here: x.here })).filter((x) => x.g) as { g: Term; here: string }[];
  const extra = termsIn(story.textContent ?? "").filter((g) => !keyTerms.some((k) => k.g.term === g.term)).map((g) => ({ g, here: "" }));
  const found = [...keyTerms, ...extra].slice(0, 5);
  if (!found.length) return;
  const h = story.querySelector("h2");
  const box = document.createElement("details");
  box.className = "gloss";
  box.innerHTML = `<summary>Ord i det här beslutet (${found.length})</summary><dl>${found.map(({ g, here }) => `<dt>${esc(g.term)}</dt><dd><b>Betyder:</b> ${esc(g.text)}${here ? `<br><b>Här:</b> ${esc(here)}` : ""}${g.you ? `<br><b>För dig:</b> ${esc(g.you)}` : ""}</dd>`).join("")}</dl>`;
  const after = story.querySelector(".jump-row") ?? story.querySelector(".persp-row") ?? h;
  after?.insertAdjacentElement("afterend", box);
}

function confirmBox(): string {
  if (!pendingConfirm) return "";
  return `<div class="note confirm" role="alertdialog" aria-labelledby="confirm-h"><h2 id="confirm-h" tabindex="-1">${esc(pendingConfirm.what)}?</h2>
    <p>Genomspelet ”${esc(store.current()?.name || slot.name)}” läggs i arkivet på startsidan. Där kan du öppna det igen i den här webbläsaren. Vill du ha det på en annan dator, exportera sparfilen först.</p>
    <div class="row"><button data-act="download">Exportera sparfil</button><button class="primary" data-act="confirm-yes">Börja om</button><button class="ghost" data-act="confirm-no">Avbryt</button></div>
    <span id="confirm-status" class="small" role="status"></span></div>`;
}

function conflictBox(): string {
  if (!store.conflict || !game) return "";
  const other = store.current();
  return `<div class="note conflict" role="alert"><p><b>Spelet har ändrats i en annan flik.</b> ${other ? `Där är ”${esc(other.name)}” sparat${other.savedAt ? ` ${esc(new Date(other.savedAt).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" }))}` : ""}.` : "Där har genomspelet tagits bort."} Den här fliken sparar inte längre, så att inget skrivs över.</p>
    <div class="row">${other ? `<button class="primary" data-act="load-newer">Ladda den nyare versionen</button>` : ""}<button data-act="download">Exportera den här versionen</button><button data-act="keep-both">Lägg den här versionen i arkivet</button></div></div>`;
}

// ---------------- Utkast till formulär ----------------

const DRAFT_FORMS = ["pred1", "decide", "pred2", "deal", "survey"];
function draftKey(formId: string): string | null {
  return game ? `${slot.id}:${game.chapter}:${game.phase}:${formId}` : null;
}
function saveDraft(f: HTMLFormElement) {
  const key = draftKey(f.id);
  if (!key) return;
  const values: Record<string, string> = {};
  new FormData(f).forEach((v, k) => (values[k] = String(v)));
  const comment = document.getElementById("comment") as HTMLTextAreaElement | null;
  if (f.id === "survey" && comment?.value) values.__comment = comment.value;
  store.setDraft(key, values);
}
function restoreDrafts() {
  const all = store.drafts();
  for (const id of DRAFT_FORMS) {
    const f = document.getElementById(id) as HTMLFormElement | null;
    const key = draftKey(id);
    if (!f || !key || !all[key]) continue;
    for (const [name, value] of Object.entries(all[key])) {
      if (name === "__comment") {
        const c = document.getElementById("comment") as HTMLTextAreaElement | null;
        if (c && !c.value) c.value = value;
        continue;
      }
      const els = f.querySelectorAll<HTMLInputElement>(`[name="${CSS.escape(name)}"]`);
      els.forEach((el) => {
        if (el.type === "radio" || el.type === "checkbox") el.checked = el.value === value;
        else el.value = value;
      });
    }
    f.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

function focusTop() {
  const h = document.querySelector("#story h2") as HTMLElement | null;
  h?.focus();
  window.scrollTo({ top: 0 });
}

const VIEWS: Record<Game["phase"] | "start", () => string> = {
  start: () => {
    const saved = loadSaved();
    const older = store.archived();
    const when = (iso: string) => (iso ? new Date(iso).toLocaleString("sv-SE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");
    return `
    <div class="hero">
      <h2 tabindex="-1">Vad gör du före klockan 16?</h2>
      ${p(INTRO)}
      <p class="small">${esc(ABOUT)} Version ${esc(APP_VERSION)}.</p>
      ${cohort() ? `<p class="note small">Du spelar i speltestomgången <b>${esc(cohort()!)}</b>. Genomspel du väljer att skicka märks med den koden. <button class="small-btn" data-act="leave-test">Lämna testomgången</button></p>` : ""}
    </div>
    ${!store.available ? `<p class="notice" role="alert">Den här webbläsaren tillåter inte att spelet sparas. Du kan spela, men ladda ned eller kopiera sparfilen innan du stänger sidan.</p>` : ""}
    ${saved ? `<div class="note"><p><b>Du har ett sparat spel:</b> ${esc(saved.slot.name)}. Kapitel ${saved.game.chapter}, ${esc(clockOf(saved.game))}.</p><div class="row"><button class="primary" data-act="resume">Fortsätt där du slutade</button></div></div>` : ""}
    ${older.length ? `<details class="archive"><summary>Tidigare genomspel i den här webbläsaren (${older.length})</summary><ul class="facts">
      ${older.map((x) => `<li><span>${esc(x.name)}${x.savedAt ? ` <span class="small">· ${esc(when(x.savedAt))}</span>` : ""}</span> <button class="small-btn" data-open="${esc(x.id)}">Öppna</button></li>`).join("")}</ul>
      <p class="small">Ett genomspel hamnar här när du börjar om, spelar om eller läser in ett annat. De tolv senaste sparas.</p></details>` : ""}
    <details class="import"><summary>Läs in sparfil</summary>${importFields("start")}</details>
    <section class="paths" aria-labelledby="h-paths"><h3 id="h-paths">Tre sätt att börja</h3>
    <div class="path-grid">
      <div class="path"><p class="path-n">1</p><h4>Säsong 0: Innan bolaget</h4><p>Åtta korta scener från mars till kvällen före vecka 1. Du väljer idén, varifrån du kommer, hur du ska leva, vad Alex säger, vad mer som finns i ditt liv, pengarna, var du träffar mentorn Margit och vad du lovar dig själv. Allt följer med in i säsong 1. Cirka 10–15 minuter.</p>
        <div class="row"><button class="primary" data-act="s0-start">${s0Saved() ? "Fortsätt säsong 0" : "Börja med säsong 0"}</button></div></div>
      <div class="path"><p class="path-n">2</p><h4>Guidad start</h4><p>Spela kapitel 1 på riktigt i bolaget du väljer nedan, med Margit bredvid dig. I varje scen står det vad du ska göra, varför det spelar roll och vad du ska titta efter. Du kan stänga av handledningen när du vill.</p>
        <div class="row"><button data-act="begin-guided">Börja med handledning</button></div></div>
      <div class="path"><p class="path-n">3</p><h4>Snabbstart</h4><p>Välj bolag, bakgrund och vardag själv nedan och börja direkt i vecka 1. Margit finns om du frågar henne.</p></div>
    </div></section>
    <fieldset class="tracks"><legend>Välj bolag (guidad start och snabbstart)</legend>
      ${TRACK_ORDER.map((id) => {
        const t = chapterDef(id, 1);
        return `<label class="card"><input type="radio" name="track" value="${id}" ${pick.track === id ? "checked" : ""}>
          <span class="t-name">${esc(t.name)}</span><span class="t-tag">${esc(t.tagline)}</span><span class="t-teaser">${esc(t.teaser)}</span></label>`;
      }).join("")}
    </fieldset>
    <fieldset class="profiles"><legend>Vem är du? (snabbstart)</legend>
      ${(Object.keys(PROFILES) as ProfileId[]).map((id) => `<label class="card slim"><input type="radio" name="profile" value="${id}" ${pick.profile === id ? "checked" : ""}>
        <span class="t-name">${esc(PROFILES[id].name)}</span><span class="t-tag">${esc(PROFILES[id].line)}</span><span class="t-teaser">${esc(PROFILES[id].detail)}</span></label>`).join("")}
    </fieldset>
    <fieldset class="profiles"><legend>Din vardag (snabbstart)</legend>
      ${(Object.keys(LIFE) as LifeId[]).map((id) => `<label class="card slim"><input type="radio" name="life" value="${id}" ${pick.life === id ? "checked" : ""}>
        <span class="t-name">${esc(LIFE[id].name)}</span><span class="t-tag">${esc(LIFE[id].line)}</span></label>`).join("")}
    </fieldset>
    <p class="small">Vill du börja kort? Med <b>Hoppa till nästa beslut</b> under spelets dagar tar kapitel 1 cirka 10–15 minuter. Kapitlet slutar med ett löfte du har levererat eller inte, och ett besked från motparten.</p>
    <div class="row"><button data-act="begin">${saved ? "Börja en ny säsong med snabbstart" : "Snabbstart: börja vecka 1"}</button></div>
    <div class="note role-card"><p><b>Övningar.</b> Träna det spelet kräver, utan att säsongen påverkas: en träningsrunda om kundbeslutet (25 minuter), pitch till fem mottagare, affärsidékort, testlogg och rekrytering.</p>
      <div class="row"><button data-act="ex-guided">Träningsrundan</button><button data-act="ex-list">Alla övningar</button><button class="ghost" data-act="ex-handledare">För handledare</button></div></div>
    <div class="note role-card"><p><b>Rollövning: Pengar, kontroll och nästa bevis.</b> Ett fristående möte på cirka 15 minuter. Spela grundaren eller investeraren, ensam eller två på samma skärm, eller följ mötet som affärsängel, medinvesterare, innovationsstöd, styrelseledamot eller erfaren företagsledare. Säsongen påverkas inte.</p>
      <div class="row"><button data-act="role-start">Börja rollövningen</button>${hasSavedRole() ? `<button class="ghost" data-act="role-resume">Fortsätt rollövningen</button>` : ""}</div></div>
    <div class="note role-card"><p><b>Rariteter: ${collection().length} av ${RARITIES.length} hittade.</b> Sällsynta saker som bara händer ibland. En del kräver ett visst val i säsong 0.</p>
      <div class="row"><button class="ghost" data-act="rarities">Visa rariteter</button></div></div>`;
  },

  preboard: () => {
    const t = T();
    const info = chapterInfo(game!.chapter);
    return `<p class="chapter-tag">Kapitel ${info.n} av ${SEASON_LENGTH} · ${esc(info.title)} · ${esc(info.weeks)}</p>
      <h2 tabindex="-1">Om tolv minuter börjar styrelsemötet</h2>
      <p class="lead">${esc(info.theme)}</p>
      ${game!.carry ? carriedBox() : game!.origin ? originBox() : `<p class="profile-line">${esc(PROFILES[game!.profile].line)} ${esc(LIFE[game!.life].line)}</p>`}
      ${p(t.opening.slice(1))}
      ${situationMap()}
      <h3>Du hinner en sak innan mötet</h3>
      <div class="choices">${(Object.keys(PREBOARD) as PreBoard[]).map((k) => choiceBtn("pre", k, k === "specialist" ? `Fråga ${t.specialist.name} hur läget ser ut` : PREBOARD[k].label, PREBOARD[k].cost)).join("")}</div>`;
  },

  board: () => `<div class="result" role="status"><p class="when">13.48 · ${esc(PREBOARD[game!.preBoard!].label)}</p>${p(preBoardResult(game!.preBoard!, T(), world(), OP()))}</div>
      <h2 tabindex="-1">Styrelsen vill veta läget</h2>${p(BOARD_OPENING)}
      <div class="choices">${(Object.keys(BOARD(T())) as Board[]).map((k) => choiceBtn("board", k, BOARD(T())[k].label, BOARD(T())[k].detail)).join("")}</div>`,

  blocks: () => {
    const g = game!;
    const t = T();
    const k = know();
    const total = blocksFor(g);
    const left = total - g.actions.length;
    const avail = availableActions(g.profile).filter((a) => !g.actions.includes(a) && !(a === "alex" && k.alexArranged));
    return `<div class="result"><p class="when">14.00 · Styrelsen</p>${p(boardResult(g.board!, g.preBoard === "prognos", t, OP()))}</div>
      <h2 tabindex="-1">${total === 3 ? "Tre" : "Två"} halvtimmar till klockan 16</h2>${p(total === 3 ? BLOCKS_OPENING : ["Du kommer från jobbet 14.30. Två halvtimmar kvar. Varje halvtimme räcker till en sak."])}
      ${blockLog()}
      <h3>${left === total ? "Vad gör du först?" : `Du har ${left} spelblock kvar`}</h3>
      <div class="choices">${avail.map((a) => choiceBtn("choice", a, actionLabel(a, t), actionCost(a, t))).join("")}</div>
      <div class="row"><button class="ghost" data-act="end-blocks">Jag har det jag behöver</button></div>`;
  },

  predict1: () => {
    const t = T();
    // Antagandet gäller den inbetalning grundaren faktiskt väntar sig i det här kapitlet.
    const inflow = OP().inflow;
    const payment = `Att ${lc(inflow.label)} kommer ${dayLabel(inflow.day)}`;
    return `${blockLog()}<h2 tabindex="-1">Skriv ner vad du tror</h2>${p(PREDICTION_INTRO)}
      <form id="pred1">
      ${radios("lean", "Vilket besked lutar du åt just nu? Förutsägelsen gäller det beskedet.", (["A", "B", "C"] as Offer[]).map((k) => [k, t.offers[k].label] as [string, string])).replace(/ required>/g, ">")}
      ${radios("cash", "Räcker kassan till alla förfall den närmaste veckan?", [["aldrig", "Ja, hela veckan"], ["tidigt", "Nej, inte till måndagens förfall"], ["senare", "Nej, men det tar slut senare i veckan"]])}
      ${radios("counterpart", `Vad gör ${t.motpart.name} inom en vecka?`, [["hela", "Binder sig till hela nästa steg med oss"], ["mindre", "Går med på ett mindre steg"], ["vantar", "Väntar på bättre underlag"], ["annan", "Går vidare med någon annan"]])}
      ${radios("assumption", "Vilket antagande är mest osäkert?", [["ext", t.extAssumption], ["betalning", payment], ["hemma", "Att hämtningen löser sig"], ["inget", "Inget av dem, planen håller"]])}
      ${confidence()}
      <p class="small">Säkerhet: 70 procent betyder att ungefär sju av tio sådana bedömningar skulle stämma. Är du osäker, välj det troligaste och sätt en låg siffra.</p>
      <label for="pred-missing" class="small">Otillräckligt underlag? Vilken uppgift saknar du? (frivilligt, sparas bara här)</label>
      <textarea id="pred-missing" name="missing" rows="2"></textarea>
      <div class="row"><button class="primary" type="submit">Spara förutsägelsen</button></div></form>`;
  },

  decide: () => {
    const t = T();
    const k = know();
    const offer = (o: Offer) => `<label class="card"><input type="radio" name="offer" value="${o}" required>
      <span class="t-name">${esc(t.offers[o].label)}</span><span class="t-tag">${esc(t.offers[o].detail)}</span><span class="t-teaser"><b>Blir bindande:</b> ${esc(t.offers[o].binds)}</span></label>`;
    return `<h2 tabindex="-1">${esc(t.motpart.name)} behöver besked nu</h2>
      <p class="persp-row"><button class="small-btn" data-act="perspective">Byt perspektiv: investerare, ordförande, stödaktör eller coach</button></p>
      <p>Klockan är 16.00. ${esc(t.specialist.name)} väntar på att få veta vad som gäller. ${esc(t.afterFour)}</p>
      <form id="decide">
      <fieldset class="offers"><legend>Ditt besked till ${esc(t.motpart.name)}</legend>${(["A", "B", "C"] as Offer[]).map(offer).join("")}</fieldset>
      <fieldset class="q"><legend>Vad får ${esc(t.specialist.name)} göra utan dig?</legend>
        ${(["inget", "grans", "fritt"] as Mandate[]).map((m) => `<label class="opt"><input type="radio" name="mandate" value="${m}" required> <span>${esc(t.mandateText[m])}</span></label>`).join("")}</fieldset>
      ${k.alexArranged ? `<p class="note">Alex vet redan att det kan bli sent och har lovat att hämta.</p>` :
        `<fieldset class="q"><legend>Hämtningen klockan 17</legend><p class="small">Om du lovar något som kräver dig efter 16, eller inte delegerar, hinner du inte till förskolan själv.</p>
        ${(["ringt", "sms", "inget"] as Home[]).filter((h) => !(h === "inget" && LIFE[game!.life].mustArrange)).map((h) => `<label class="opt"><input type="radio" name="home" value="${h}" required> <span>${esc(HOME[h])}</span></label>`).join("")}</fieldset>`}
      <div id="preview" class="preview" aria-live="polite"></div>
      <div class="row"><button class="primary" type="submit">Ge beskedet</button></div></form>`;
  },

  day: () => dayView(),

  crisis: () => {
    const g = game!;
    const o = outcomeOf(g)!;
    const c = o.crises.find((x) => x.day === g.day)!;
    const due = c.outflows.reduce((a, e) => a - e.amount, 0);
    return `${dayEvents(fromDay(g), g.day - 1)}<h2 tabindex="-1">Kassan räcker inte i dag</h2>${p(CRISIS_OPENING(cap(dayLabel(g.day)), formatKr(c.balanceBefore), formatKr(due), formatKr(c.gap)))}
      <ul class="facts">${c.outflows.map((e) => `<li>${esc(e.label)}: ${formatKr(-e.amount)}</li>`).join("")}</ul>
      ${hedvigAway(g.day, g.chapter) ? `<p class="small">${esc(chapterInfo(g.chapter).hedvigAwayText)} Hon går inte att nå i dag.</p>` : ""}
      ${originFlags(g).includes("alex-grans") ? `<p class="small">Du lovade Alex i april: inga pengar från sparkontot till bolaget utan att ni pratat först.</p>` : ""}
      ${originFlags(g).includes("lofte-privat") ? `<p class="small">I anteckningsboken står det: ”Jag sätter inte in våra sparpengar i bolaget.”</p>` : ""}
      <div class="choices">${c.options.map((x) => choiceBtn("crisis", x.id, (x.available || x.id !== "faktura" ? CRISIS_TEXT[x.id].label(formatKr(x.amount)) : "Sälj en skickad faktura"), x.cost > 0 ? `${x.detail} Kostnad: ${formatKr(x.cost)}.` : x.detail, !x.available, x.available ? "" : x.why ?? "")).join("")}</div>`;
  },

  request: () => {
    const g = game!;
    const r = pendingRequest(g)!;
    return `${dayEvents(fromDay(g), g.day - 1)}<h2 tabindex="-1">${esc(r.from)} hör av sig</h2>
      <p class="small">${esc(r.from)}, ${esc(r.role)}</p>${p(r.text)}
      <div class="choices">${r.options.map((x) => choiceBtn("reply", x.id, x.label, x.detail)).join("")}
      ${choiceBtn("reply", "ignorera", "Svara inte nu", "Dagen går vidare. Det som händer då händer utan ditt svar.")}</div>`;
  },

  warning: () => {
    const t = T();
    const ch = WARNING_CHOICES(t.motpart.name);
    return `<h2 tabindex="-1">Det går inte som planerat</h2>${p(t.warning)}
      <div class="choices">${(Object.keys(ch) as WarningChoice[]).map((k) => choiceBtn("warning", k, ch[k].label, ch[k].detail)).join("")}</div>`;
  },

  predict2: () => {
    const t = T();
    const o = outcomeOf(game!)!;
    const opts = t.deal.options(o.week1);
    return `${dayEvents(fromDay(game!), DEAL_DAY)}<h2 tabindex="-1">${esc(t.deal.title)}</h2>${p(PREDICTION2_INTRO)}
      <p>${esc(t.deal.who.name)}, ${esc(t.deal.who.role)}, har bett om ett möte. Du vet att det handlar om pengar mot ett åtagande. Villkoren har kommit i förväg:</p>
      <ul class="facts terms">${opts.map((x) => `<li><b>${esc(x.label)}.</b> ${esc(x.detail)}${x.available ? "" : ` <span class="why">Stängt: ${esc(x.why ?? "")}</span>`}</li>`).join("")}</ul>
      <form id="pred2">
      ${t.deal.predict
        ? radios("counter", t.deal.predict.question, [["ja", t.deal.predict.yes], ["nej", t.deal.predict.no]])
        : radios("counter", `Om du lägger ett motbud, tror du att ${t.deal.who.name.split(" ")[0]} säger ja?`, [["ja", "Ja"], ["nej", "Nej"]])}
      ${radios("cash14", "Hur mycket finns i kassan torsdag dag 14?", [["lag", "Under 25 000 kr"], ["mellan", "Mellan 25 000 och 100 000 kr"], ["hog", "Mer än 100 000 kr"]])}
      ${confidence()}
      <div class="row"><button class="primary" type="submit">Spara förutsägelsen</button></div></form>`;
  },

  deal: () => {
    const t = T();
    const o = outcomeOf(game!)!;
    const opts = t.deal.options(o.week1);
    return `<h2 tabindex="-1">${esc(t.deal.title)}</h2>${p(t.deal.intro(o.week1))}
      <p class="persp-row"><button class="small-btn" data-act="perspective">Byt perspektiv: investerare, ordförande, stödaktör eller coach</button></p>
      ${dealComparison()}
      <form id="deal"><fieldset class="offers"><legend>Ditt besked på mötet</legend>
      ${opts.map((x) => `<label class="card ${x.available ? "" : "closed"}"><input type="radio" name="deal" value="${x.id}" required ${x.available ? "" : "disabled"}>
        <span class="t-name">${esc(x.label)}</span><span class="t-tag">${esc(x.detail)}</span><span class="t-teaser"><b>Blir bindande:</b> ${esc(x.binds)}</span>
        ${x.why ? `<span class="why">Stängt: ${esc(x.why)}</span>` : ""}</label>`).join("")}</fieldset>
      <div class="row"><button class="primary" type="submit">Ge beskedet</button></div></form>`;
  },

  end: () => endView(),
};

/** Alternativen sida vid sida: pengar 30, 60 och 90 dagar framåt, åtaganden och vem som bestämmer. */
function dealComparison(): string {
  const g = game!;
  const t = T();
  const o = outcomeOf(g)!;
  const opts = t.deal.options(o.week1);
  const pv = previewDeal(g.track, g.profile, choicesOf(g)!, g.seed, g.carry ?? freshCarry(g.track, g.chapter));
  const money = (v: Ore) => (v === 0 ? "±0 kr" : formatKr(v, { sign: true }));
  const label = (id: string) => opts.find((x) => x.id === id)!.label;
  return `<section class="compare" aria-labelledby="h-compare"><h3 id="h-compare">Alternativen sida vid sida</h3>
    <ol class="reading"><li><b>Vad händer med kontanterna?</b> Kolumnerna med kronor. Jämförelsen är att tacka nej: ±0 kr. +50 000 kr betyder 50 000 kr mer på kontot den dagen än om du tackar nej.</li>
      <li><b>Vad blir bindande?</b> Det du lovar i gengäld, och hur länge.</li>
      <li><b>Vem får besluta?</b> Vem som bestämmer efter avtalet, och vem som avgör nu.</li></ol>
    <p class="small">Pengar räknas med det du vet i dag, dag 8: inbetalningar, fordringar på förfallodagen, återkommande poster, lån och nästa kapitels avtalade flöden. Om ${esc(t.deal.who.name.split(" ")[0])} säger nej till ett motbud blir det som att tacka nej, och relationen kan påverkas.</p>
    <div class="scroll"><table class="stack compare-table"><thead><tr><th>Alternativ</th><th class="num">Till dag 14</th><th class="num">30 dagar</th><th class="num">60 dagar</th><th class="num">90 dagar</th><th>Binder bolaget</th><th>Vem bestämmer sedan</th></tr></thead><tbody>
    ${pv.map((x) => `<tr><td><b>${esc(lc(label(x.id)).replace(/^./, (c) => c.toUpperCase()))}</b><br><span class="small">${esc(x.decides)}</span></td>
      ${x.cash ? [x.cash.until14, x.cash.d30, x.cash.d60, x.cash.d90].map((v) => `<td class="num">${money(v)}</td>`).join("") : `<td colspan="4">Beror på svaret. Om ${esc(t.deal.who.name.split(" ")[0])} säger ja liknar det första alternativet, med villkoren i motbudet.</td>`}
      <td>${x.commitments.length ? x.commitments.map(esc).join(" ") : "Inget nytt."}</td><td>${esc(x.control)}</td></tr>`).join("")}
    </tbody></table></div></section>`;
}

/** Vem är vem i kapitlet: du, teamet, den som ska ha besked, den som kan godkänna köpet och styrelsen. */
function situationMap(): string {
  const t = T();
  const rows: [string, string][] = [
    ["Du", `grundare och vd${game!.profile === "forskare" ? ", med resultatet från din forskning" : ""}`],
    ["Teamet", `${t.specialist.name}, ${t.specialist.role}`],
    [`Ska ha besked klockan 16`, `${t.motpart.name}, ${t.motpart.role}`],
    ["Fredagens möte", `${t.deal.who.name}, ${t.deal.who.role}. Det är den personen som kan säga ja till nästa steg.`],
    ["Styrelsen", "Hedvig Marklund, ordförande. Hon kan ge dig mandat och lån till ett glapp."],
  ];
  return `<section class="map" aria-labelledby="h-map"><h3 id="h-map">Vem är vem</h3><dl class="map-list">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></section>`;
}

/** Det ett annat perspektiv får veta om läget: kassan i dag, det grundaren vet och det som ligger på bordet. */
function perspectiveContext(): import("../engine/exercises").PerspectiveContext {
  const g = game!;
  const t = T();
  const o = outcomeOf(g);
  const today = g.phase === "deal" ? DEAL_DAY : 0;
  const cash = o ? projectBalance(o.start, knownEvents(o, today), today)[today].balance : OP().start;
  const facts = g.phase === "deal" && o ? [...t.deal.intro(o.week1), ...knownList(o)] : FACTS(OP());
  const options = g.phase === "deal" && o
    ? t.deal.options(o.week1).filter((x) => x.available).map((x) => `${x.label}. ${x.detail} Binder: ${x.binds}`)
    : (["A", "B", "C"] as Offer[]).map((k) => `${t.offers[k].label}. ${t.offers[k].detail}`);
  return {
    company: `${trackName(g.track)}, kapitel ${g.chapter}`,
    situation: g.phase === "deal" ? `Fredag dag 8. ${t.deal.who.name}, ${t.deal.who.role}, lägger fram ett förslag.` : `Torsdag 15.55. ${t.motpart.name} behöver besked klockan 16.`,
    cash,
    facts,
    options,
  };
}

function clockOf(g: Game): string {
  if (g.phase === "end") return `slutbrevet, vecka ${seasonWeek(g.chapter, HORIZON)}`;
  return clockLine(clockFor(g.chapter, g.phase, g.day, g.actions.length));
}

function radios(name: string, legend: string, opts: [string, string][]) {
  return `<fieldset class="q"><legend>${esc(legend)}</legend>
    ${opts.map(([v, l]) => `<label class="opt"><input type="radio" name="${name}" value="${v}" required> <span>${esc(l)}</span></label>`).join("")}</fieldset>`;
}
function confidence() {
  return `<fieldset class="q"><legend>Hur säker är du?</legend><div class="conf">
    ${[50, 60, 70, 80, 90].map((c) => `<label class="pill"><input type="radio" name="confidence" value="${c}" required> <span>${c} %</span></label>`).join("")}</div></fieldset>`;
}

function blockLog(): string {
  const g = game!;
  const t = T();
  return g.actions.map((a, i) => `<div class="result"><p class="when">${["14.30", "15.00", "15.30"][i]} · ${esc(actionLabel(a, t))}</p>${p(actionResult(a, t, world(), knowledgeFrom(world(), g.preBoard, g.actions.slice(0, i))))}</div>`).join("");
}

// ---------------- Dagar ----------------

function dayEvents(from: number, to: number): string {
  const o = outcomeOf(game!)!;
  const t = T();
  const items = o.consequences.filter((c) => c.day >= from && c.day <= to);
  if (!items.length) return "";
  const byDay = new Map<number, typeof items>();
  items.forEach((c) => byDay.set(c.day, [...(byDay.get(c.day) ?? []), c]));
  return `<ol class="letter inbox">${[...byDay.entries()].map(([d, cs]) => `<li><p class="when">${esc(cap(dayLabel(d)))}</p>
    ${cs.map((c) => `<p>${esc(c.text)} <span class="cause">Orsak: ${esc(CAUSE_TEXT(c.cause, t))}</span></p>`).join("")}</li>`).join("")}</ol>`;
}

function dayView(): string {
  const g = game!;
  const o = outcomeOf(g)!;
  const from = fromDay(g);
  const quiet = !o.consequences.some((c) => c.day >= from && c.day <= g.day);
  const next = STOPS.find((d) => d > g.day);
  const nextLabel = g.day >= HORIZON ? "Läs slutbrevet" : `Vidare till ${stopLabel(next!).toLowerCase()}`;
  return `<h2 tabindex="-1">${esc(stopLabel(g.day))}</h2>
    ${dayEvents(from, g.day) || `<p class="small">${quiet && g.day === 0 ? "Kvällen går." : "Inget nytt i inkorgen. Arbetet går vidare enligt planen."}</p>`}
    ${g.day === 7 ? weekLetter(o) : ""}
    <section><h3>Kassan som du ser den ${g.day === 0 ? "i kväll" : "nu"}</h3>
      <figure><svg class="chart" data-day="${g.day}" role="img" aria-label="Kassans saldo dag för dag, bokfört till i dag och prognos framåt"></svg>
      <figcaption>Heldragen linje: bokfört. Streckad: prognos utifrån det du vet i dag.</figcaption></figure>
      ${chartSummary(o, g.day)}
      ${upcoming(o, g.day)}</section>
    <div class="row"><button class="primary" data-act="next">${esc(nextLabel)}</button>${g.day < HORIZON - 1 ? `<button data-act="skip">Hoppa till nästa beslut</button>` : ""}</div>`;
}

/** Första dagen vyn ska visa händelser för. Efter ett hopp visas allt som hänt sedan hoppet började. */
let skipFrom: number | null = null;
function fromDay(g: Game): number {
  return skipFrom ?? g.prevDay + 1;
}

/** Diagrammet i ord: saldo i dag, första gap och lägsta saldo. Läses av skärmläsare och syns på smala skärmar. */
function chartSummary(o: Outcome, today: number): string {
  const series = projectBalance(o.start, knownEvents(o, today), HORIZON);
  const now = series[Math.min(today, HORIZON)].balance;
  const gap = series.find((x) => x.balance < 0);
  const low = series.reduce((m, x) => (x.balance < m.balance ? x : m), series[0]);
  const parts = [`${today >= HORIZON ? "Saldo dag 14" : "Saldo i dag"}: ${formatKr(now)}.`];
  if (gap) parts.push(`Första gap: ${dayLabel(gap.day)}, ${formatKr(gap.balance)}.`);
  parts.push(`Lägst: ${formatKr(low.balance)} ${dayLabel(low.day)}.`);
  return `<p class="chart-summary">${esc(parts.join(" "))}</p>`;
}

function upcoming(o: Outcome, day: number): string {
  const ev = knownEvents(o, day).filter((e) => e.day > day && e.day <= HORIZON + 7).sort((a, b) => a.day - b.day).slice(0, 6);
  if (!ev.length) return "";
  return `<div class="scroll"><table class="upcoming"><caption class="sr-only">Kommande poster i kassan</caption><thead><tr><th>Dag</th><th>Kommande post</th><th>Status</th><th class="num">Belopp</th></tr></thead><tbody>
    ${ev.map((e) => `<tr><td>dag ${e.day}</td><td>${esc(e.label)}</td><td>${esc(e.status)}</td><td class="num">${formatKr(e.amount, { sign: true })}</td></tr>`).join("")}</tbody></table></div>`;
}

function weekLetter(o: Outcome): string {
  const t = T();
  const settled = o.promises.filter((pr) => (pr.settledDay ?? 99) <= 7);
  const changes = (Object.keys(o.relations) as PersonKey[]).map((k) => [k, o.relations[k].changes.filter((c) => c.day <= 7 && c.delta !== 0)] as const).filter(([, cs]) => cs.length);
  return `<section class="week"><h3>Veckobrev: en vecka senare</h3>
    <p>En vecka sedan torsdagens besked. ${o.series[7].balance < 0 ? `Kassan är ${formatKr(o.series[7].balance)}.` : `På kontot finns ${formatKr(o.series[7].balance)}.`}</p>
    ${settled.length ? `<ul class="promises">${settled.map((pr) => `<li><span class="st st-${pr.status}">${esc(pr.status)}</span> Till ${esc(pr.to)}: ${esc(pr.text)}</li>`).join("")}</ul>` : ""}
    ${changes.length ? `<ul class="facts">${changes.map(([k, cs]) => { const n = personName(k as PersonKey, t); return `<li><b>${esc(n)}:</b> ${cs.map((c) => esc(c.reason.startsWith(n + " ") ? cap(c.reason.slice(n.length + 1)).replace(/^Fick/, "Fick") : c.reason)).join(" ")}</li>`; }).join("")}</ul>` : ""}
    <p class="small">I morgon, fredag dag 8, har ${esc(t.deal.who.name)} bett om ett möte.</p></section>`;
}

function personName(k: PersonKey, t: ReturnType<typeof T>): string {
  return { hedvig: "Hedvig Marklund", alex: "Alex", motpart: t.motpart.name, specialist: t.specialist.name }[k];
}

const LEVEL = (n: number) => (n >= 3 ? "litar på dig" : n >= 1 ? "positiv men avvaktande" : n === 0 ? "avvaktande" : n >= -2 ? "tvivlar" : "har stängt dörren tills vidare");

function sideBefore(): string {
  const t = T();
  const g = game!;
  const k = know();
  const known: string[] = [];
  const op = OP();
  if (k.prognos) known.push(op.gap > 0 ? `${formatKr(op.gap)} saknas på måndag om inget händer.` : `Måndagen klaras med ${formatKr(op.balanceMonday)} kvar om inget händer.`);
  if (k.hint !== null) known.push(`${t.specialist.name} tror att det ${k.hint ? "håller" : "inte håller"}. Bedömning, inte mätt.`);
  if (k.truth !== null) known.push(`Kontrollerat: ${k.truth ? t.extOkText : t.extBadText}`);
  if (k.advance) known.push(`${t.motpart.name} kan erbjuda bättre villkor om du binder dig.`);
  if (k.competitor) known.push(`${t.competitor} väntar på ${t.slot}.`);
  if (k.noor) known.push(`Verifieringsmedel på upp till ${formatKr(GRANT)} kan sökas. Beslut om två veckor, utbetalning mot kostnader.`);
  if (k.alexArranged) known.push("Alex hämtar i kväll.");
  if (g.board === "tidig") known.push(`Styrelsen har gett bryggmandat: ägarlån på ${formatKr(t.econ.bridge * 100)}.`);
  const rows = [
    ["14.00", "Styrelsemöte", g.board ? "klart" : "avtalat"],
    ["16.00", `${t.motpart.name} behöver besked`, "avtalat"],
    ["17.00", "Hämta på förskolan", k.alexArranged ? "Alex hämtar" : "ditt löfte"],
  ];
  return `<section aria-labelledby="h-today"><h3 id="h-today">I dag</h3>
      <ul class="cal">${rows.map(([a, b, c]) => `<li><span class="time">${a}</span><span>${esc(b)}</span><span class="status">${esc(c)}</span></li>`).join("")}</ul></section>
    <section aria-labelledby="h-cash"><h3 id="h-cash">Kassa</h3><ul class="facts">${FACTS(op).map((f) => `<li>${esc(f)}</li>`).join("")}</ul></section>
    <section aria-labelledby="h-known"><h3 id="h-known">Det du vet</h3>${known.length ? `<ul class="facts">${known.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : `<p class="small">Inget mer än det alla vet.</p>`}</section>
    <section aria-labelledby="h-people"><h3 id="h-people">Personer</h3><ul class="facts">
      <li><b>${esc(t.motpart.name)}</b>, ${esc(t.motpart.role)}</li><li><b>${esc(t.specialist.name)}</b>, ${esc(t.specialist.role)}</li>
      <li><b>Hedvig Marklund</b>, styrelsens ordförande</li><li><b>Alex</b>, din partner</li></ul></section>`;
}

function sideDays(): string {
  const g = game!;
  const t = T();
  const o = outcomeOf(g)!;
  // Under morgonens kris har grundaren inte valt än: visa läget som det var i går kväll.
  const today = g.phase === "crisis" ? g.day - 1 : g.day;
  const ev = knownEvents(o, today);
  const series = projectBalance(o.start, ev, HORIZON);
  const now = series[Math.min(today, HORIZON)].balance;
  const future = series.slice(today + 1).filter((x) => !isWeekend(x.day));
  const low = future.length ? future.reduce((m, x) => (x.balance < m.balance ? x : m), future[0]) : null;
  const gapAhead = now < 0 ? null : future.find((x) => x.balance < 0);
  const promises = o.promises.map((pr) => ({ ...pr, status: (pr.settledDay ?? 99) <= today ? pr.status : "öppet" }));
  const rel = (Object.keys(o.relations) as PersonKey[]).map((k) => {
    const r = o.relations[k];
    return [k, r.start + r.changes.filter((c) => c.day <= today).reduce((a, c) => a + c.delta, 0)] as const;
  });
  const cal = ev.filter((e) => e.day > today && e.day <= HORIZON).sort((a, b) => a.day - b.day).slice(0, 4);
  const meetings = today < DEAL_DAY && today >= 7 ? [`Fredag dag 8: möte med ${t.deal.who.name}`] : [];
  const abs = hedvigAbsence(g.chapter);
  const away = abs && today <= Math.max(...abs.days)
    ? `<li><span class="time">${dayRange(abs.days)}</span><span>Hedvig går inte att nå</span><span class="status">${abs.days.includes(today) ? "i dag" : "känt"}</span></li>`
    : "";
  // Lån grupperade per dag då återbetalningen ska göras. Ett uppskjutet lån står kvar tills det är betalt.
  const byDue = new Map<number, Ore>();
  for (const d of outstandingDebts(o, today)) byDue.set(debtDueDay(o, d), (byDue.get(debtDueDay(o, d)) ?? 0) + d.amount);
  const debtLines = [...byDue].sort((a, b) => a[0] - b[0]).map(([due, sum]) => `<li>Lån att betala tillbaka ${due > HORIZON ? `dag ${due}, efter kapitlet` : esc(dayLabel(due))}: ${formatKr(sum)}</li>`).join("");
  return `<section aria-labelledby="h-cash2"><h3 id="h-cash2">Kassa</h3><ul class="facts">
      <li${now < 0 ? ' class="warn"' : ""}>På kontot nu: <b>${formatKr(now)}</b>${now < 0 ? ". Ofinansierat." : ""}</li>
      ${low ? `<li>Lägst framåt, enligt det du vet: ${formatKr(low.balance)} ${esc(dayLabel(low.day))}</li>` : ""}
      ${gapAhead ? `<li class="warn">Första glapp: ${esc(dayLabel(gapAhead.day))}</li>` : ""}
      ${debtLines}
      ${o.crises.some((c) => c.choice === "privat" && c.day <= today) ? `<li>Privat buffert kvar: ${formatKr(privateLeft(o, today))}</li>` : ""}</ul></section>
    <section aria-labelledby="h-cal"><h3 id="h-cal">Kalender</h3><ul class="cal">
      ${away}${meetings.map((m) => `<li><span class="time">dag 8</span><span>${esc(m.replace(/^Fredag dag 8: /, ""))}</span><span class="status">avtalat</span></li>`).join("")}
      ${cal.map((e) => `<li><span class="time">dag ${e.day}</span><span>${esc(e.label)}</span><span class="status">${esc(e.status)}</span></li>`).join("") || "<li>Inga kända förfall.</li>"}</ul></section>
    <section aria-labelledby="h-prom"><h3 id="h-prom">Löften</h3><ul class="facts">${promises.map((pr) => `<li><span class="st st-${pr.status}">${esc(pr.status)}</span> ${esc(pr.to)}: ${esc(pr.text)}</li>`).join("")}</ul></section>
    <section aria-labelledby="h-rel"><h3 id="h-rel">Relationer</h3><ul class="facts">${rel.map(([k, v]) => `<li><b>${esc(personName(k, t))}</b> ${esc(LEVEL(v))}</li>`).join("")}</ul></section>`;
}

// ---------------- Slutbrev ----------------

const MOVE: Record<string, string> = { hela: "band sig till hela nästa steg", mindre: "gick med på ett mindre steg", vantar: "väntar på bättre underlag", annan: "gick vidare med någon annan" };
const CASHQ: Record<string, string> = { aldrig: "kassan räcker hela veckan", tidigt: "räcker inte till måndag", senare: "tar slut senare i veckan" };
const CASH14: Record<string, string> = { lag: "under 25 000 kr", mellan: "25 000–100 000 kr", hog: "mer än 100 000 kr" };

function privateLeft(o: Outcome, day: number): Ore {
  return o.privateStart - o.crises.filter((c) => c.choice === "privat" && c.day <= day).reduce((a, c) => a + c.options.find((x) => x.id === "privat")!.amount, 0);
}

const CRISIS_DONE: Record<CrisisChoice, string> = { anstand: "anstånd", hedvig: "ägarlån från Hedvig", privat: "privat lån", faktura: "såld faktura", paminnelse: "obetald, påminnelse" };

function endView(): string {
  const g = game!;
  const t = T();
  const o = outcomeOf(g)!;
  const s1 = g.prediction ? scorePrediction(g.prediction, o) : null;
  const s2 = g.prediction2 ? scorePrediction2(g.track, g.prediction2, o) : null;
  const assumptionText = (a: string) => ({ ext: t.extAssumption, betalning: `att ${lc(o.base.inflow.label)} kommer dag 11`, hemma: "att hämtningen löser sig", inget: "inget av dem" })[a] ?? a;
  const owners = Object.entries(o.captable).map(([k, v]) => `${k} ${(v / 10000).toLocaleString("sv-SE", { maximumFractionDigits: 1 })} %`).join(", ");
  const dealOpt = t.deal.options(o.week1).find((x) => x.id === g.deal);
  const cashTitle = o.crises.length
    ? `Kassan räckte inte ${o.crises.length === 1 ? "en dag" : `${o.crises.length} dagar`}: ${o.crises.map((c) => `dag ${c.day} (${CRISIS_DONE[c.choice]})`).join(", ")}`
    : `Kassan räckte hela perioden. Lägst ${formatKr(o.lowest.balance)} ${dayLabel(o.lowest.day)}`;
  const owed = outstandingDebts(o, HORIZON);
  const debtSum = owed.reduce((a, d) => a + d.amount, 0);
  const open = openReceivablesAt(o, HORIZON);
  const last = g.chapter >= SEASON_LENGTH;
  const nextInfo = last ? null : chapterInfo(g.chapter + 1);
  return `<h2 tabindex="-1">${last ? "Säsongsbrev: åtta veckor senare" : `Kapitelbrev: ${esc(chapterInfo(g.chapter).title.toLowerCase())}, ${esc(chapterInfo(g.chapter).weeks)}`}</h2>
    ${last ? seasonLetter(o) : ""}
    ${nextInfo ? `<div class="note next-chapter"><p><b>Nästa: kapitel ${nextInfo.n}, ${esc(nextInfo.title.toLowerCase())}, ${esc(nextInfo.weeks)}.</b> ${esc(nextInfo.theme)}</p>
      <p class="small">Kassan, lånen, fordringarna, avtalen och relationerna följer med. Läs brevet först om du vill.</p>
      <div class="row"><button class="primary" data-act="next-chapter">Vidare till kapitel ${nextInfo.n}</button></div></div>` : ""}
    <p class="lead">${esc(t.motpart.name)} ${esc(MOVE[o.counterpartMove])}. På fredagens möte valde du: ${esc(lc(dealOpt?.label ?? "–"))}${o.dealAccepted === false ? ", men motbudet godtogs inte" : ""}.</p>
    <div class="facts-grid">
      <div><span class="k">Kassa dag 14</span><span class="v">${formatKr(o.series[HORIZON].balance)}</span></div>
      <div><span class="k">Ägande</span><span class="v small">${esc(owners)}</span></div>
      <div><span class="k">Lån att betala tillbaka</span><span class="v">${formatKr(debtSum)}</span></div>
      <div><span class="k">Kundfordringar, ej betalda</span><span class="v">${formatKr(open.filter((r) => !r.grant).reduce((a, r) => a + r.amount, 0))}</span></div>
      <div><span class="k">Beviljade medel, ej utbetalda</span><span class="v">${formatKr(open.filter((r) => r.grant).reduce((a, r) => a + r.amount, 0))}</span></div>
      <div><span class="k">Privat buffert kvar av ${formatKr(o.privateStart)}</span><span class="v">${formatKr(o.privateCash)}</span></div>
    </div>
    ${o.medals.length || o.proofs.length ? `<div class="medals">${o.medals.map((m) => `<div class="medal"><b>Medalj: ${esc(m)}</b><span>${esc(MEDAL_TEXT[m] ?? "")}</span></div>`).join("")}
      ${o.proofs.map((pf) => `<div class="medal proof"><b>Företagsbevis</b><span>${esc(pf.text)}</span></div>`).join("")}</div>` : ""}
    ${o.binds.length ? `<section class="binds"><h3>Det här binder bolaget framåt</h3><ul class="facts">${o.binds.map((b) => `<li>${esc(b.text)}</li>`).join("")}</ul></section>` : ""}
    <section><h3>Från fredagens möte till i dag</h3>${dayEvents(8, 14)}</section>
    <section><h3>${esc(cashTitle)}</h3>
      <figure><svg class="chart" data-day="${HORIZON}" role="img" aria-label="Kassans saldo dag för dag, dag 0 till ${HORIZON}"></svg><figcaption>Saldo vid dagens slut. Under noll betyder ett ofinansierat behov.</figcaption></figure>
      ${chartSummary(o, HORIZON)}
      <details><summary>Alla poster i kassan</summary><div class="scroll"><table><thead><tr><th>Dag</th><th>Post</th><th>Status</th><th class="num">Belopp</th></tr></thead><tbody>
      ${o.events.filter((e) => e.voided === undefined).sort((a, b) => a.day - b.day).map((e) => `<tr class="${e.day > HORIZON ? "later" : ""}"><td>${e.day}</td><td>${esc(e.label)}</td><td>${e.day > HORIZON ? "efter perioden" : esc(e.status)}</td><td class="num">${formatKr(e.amount, { sign: true })}</td></tr>`).join("")}
      </tbody></table></div>
      ${open.length ? `<p class="small">Fordringar och beviljade medel som ännu inte är pengar: ${open.map((r) => `${esc(r.label)} ${formatKr(r.amount)}, väntas dag ${r.due}`).join("; ")}.</p>` : ""}
      ${o.receivables.some((r) => r.sold) ? `<p class="small">Sålda fakturor: ${o.receivables.filter((r) => r.sold).map((r) => `${esc(r.label)}, ${formatKr(r.amount)} såld dag ${r.sold!.day} för ${formatKr(r.sold!.net)}`).join("; ")}.</p>` : ""}
      ${owed.length ? `<p class="small">Lån som inte är betalda: ${owed.map((d) => `${esc(d.label)} ${formatKr(d.amount)}, återbetalas dag ${debtDueDay(o, d)}`).join("; ")}.</p>` : ""}</details>
    </section>
    ${last ? outlookView(o) + afterSeasonView(o) : carryOverView(o)}
    <section><h3>Relationer</h3><div class="rels">${(Object.keys(o.relations) as PersonKey[]).map((key) => {
      const r = o.relations[key];
      return `<div class="rel"><p><b>${esc(personName(key, t))}</b> ${esc(LEVEL(r.end))}${r.end !== r.start ? ` <span class="delta ${r.end < r.start ? "down" : ""}">${r.end > r.start ? "↑" : "↓"} ${Math.abs(r.end - r.start)}</span>` : ""}</p>
        ${r.changes.filter((c) => c.delta !== 0).map((c) => `<p class="small">${c.delta > 0 ? "+" : "−"}${Math.abs(c.delta)} ${esc(c.reason)}</p>`).join("")}</div>`;
    }).join("")}</div></section>
    <section><h3>Löften</h3><ul class="promises">${o.promises.map((pr) => `<li><span class="st st-${pr.status}">${esc(pr.status)}</span> Till ${esc(pr.to)}: ${esc(pr.text)}</li>`).join("")}</ul></section>
    ${s1 ? `<section class="compare"><h3>Dina förutsägelser mot utfallet</h3>
      <table class="stack"><thead><tr><th>Fråga</th><th>Du trodde</th><th>Det blev</th><th>Resultat</th></tr></thead><tbody>
      <tr><td>Kassan, första veckan</td><td>${esc(CASHQ[s1.cash.predicted])}</td><td>${esc(CASHQ[s1.cash.actual])}</td><td>${s1.cash.hit ? "Stämde" : "Stämde inte"}</td></tr>
      <tr><td>${esc(t.motpart.name)}</td><td>${esc(MOVE[s1.counterpart.predicted])}</td><td>${esc(MOVE[s1.counterpart.actual])}</td><td>${s1.counterpart.hit ? "Stämde" : "Stämde inte"}</td></tr>
      <tr><td>Antagandet</td><td>${esc(assumptionText(s1.assumption.predicted))}</td><td>${esc(s1.assumption.actual.map(assumptionText).join(", "))}${s1.assumption.actual[0] === "inget" ? "" : " sprack"}</td><td>${s1.assumption.hit ? "Stämde" : "Stämde inte"}</td></tr>
      ${s2 ? `<tr><td>${t.deal.predict ? esc(t.deal.predict.question) : "Motbudet"}</td><td>${t.deal.predict ? esc(lc(s2.counter.predicted === "ja" ? t.deal.predict.yes : t.deal.predict.no)) : s2.counter.predicted === "ja" ? "godtas" : "godtas inte"}</td><td>${t.deal.predict ? esc(lc(s2.counter.actual === "ja" ? t.deal.predict.yes : t.deal.predict.no)) : s2.counter.actual === "ja" ? "hade godtagits" : "hade inte godtagits"}</td><td>${s2.counter.hit ? "Stämde" : "Stämde inte"}</td></tr>
      <tr><td>Kassan dag 14</td><td>${esc(CASH14[s2.cash14.predicted])}</td><td>${esc(CASH14[s2.cash14.actual])}</td><td>${s2.cash14.hit ? "Stämde" : "Stämde inte"}</td></tr>` : ""}
      </tbody></table>
      <p>Torsdag: ${s1.hits} av 3 stämde vid ${s1.confidence} % säkerhet. ${s2 ? `Fredag: ${s2.hits} av 2 stämde vid ${s2.confidence} % säkerhet.` : ""} ${calibration(s1.hits + (s2?.hits ?? 0), 3 + (s2 ? 2 : 0), Math.round((s1.confidence * 3 + (s2 ? s2.confidence * 2 : 0)) / (3 + (s2 ? 2 : 0))))}</p>
      <p class="small">Det som blev känt senare: ${esc(o.world.extOk ? t.extOkText : t.extBadText)} ${esc(o.world.paymentLate ? "Den planerade inbetalningen kom fyra dagar sent." : "Den planerade inbetalningen kom i tid.")}</p>
    </section>` : ""}
    ${replayComparison(o)}
    ${reflectionSection(o)}
    ${telemetryEnabled() ? `<section class="share"><h3>Hjälp oss att förbättra spelet</h3>
      <p class="small">Om du vill kan du skicka det här genomspelet anonymt: bolag, profil, dina val, dina förutsägelser, utfallet och dina svar nedan. Inget namn, ingen mejladress. Med följer ett slumpat id för den här webbläsaren, så att omspel kan kopplas ihop. Id:t säger inget om vem du är. Alla frågor är frivilliga. Skriv inget i kommentaren som avslöjar vem du är.${cohort() ? ` Genomspelet märks med testkoden ${esc(cohort()!)}.` : ""}</p>
      <form id="survey">${SURVEY_QUESTIONS.map((q) => `<fieldset class="q scale"><legend>${esc(q.text)}</legend><div class="conf">
        <span class="small">${esc(q.low)}</span>${[1, 2, 3, 4, 5].map((v) => `<label class="pill"><input type="radio" name="${q.key}" value="${v}"> <span>${v}</span></label>`).join("")}<span class="small">${esc(q.high)}</span></div></fieldset>`).join("")}
        <fieldset class="q"><legend>Vilket stämmer bäst på dig?</legend>${BACKGROUNDS.map(([v, l]) => `<label class="opt"><input type="radio" name="bakgrund" value="${v}"> <span>${esc(l)}</span></label>`).join("")}</fieldset></form>
      <label for="comment" class="small">Vad var mest otydligt eller minst trovärdigt? (valfritt, högst 1 000 tecken)</label>
      <textarea id="comment" maxlength="1000" rows="3"></textarea>
      <div class="row"><button data-act="share">Skicka anonymt</button><span id="share-status" class="small" role="status"></span></div></section>` : ""}
    <h3>Spela om</h3>
    <div class="row replay">
      ${rewindPoints(g).map((pt) => `<button data-rewind="${pt.keep}" data-label="${esc(pt.label.replace(/^Kapitel \d+: /, ""))}">${esc(pt.label)}, samma omvärld</button>`).join("")}
      <button data-act="new-world">Ny omvärld</button>
      <button class="ghost" data-act="restart">Byt bolag</button>
    </div>
    <details class="debug"><summary>Felsökningsvy för speltestare</summary>
      <pre>${esc(JSON.stringify({ spår: g.track, profil: g.profile, frö: g.seed, omvärld: o.world, vecka1: o.week1, kassaserie: o.series.map((x) => x.balance / 100) }, null, 2))}</pre></details>`;
}

/** Grundarkortet från säsong 0, överst i kapitel 1. */
function originBox(): string {
  const o = originOf(game!.origin!);
  return `<details class="note origin" open><summary>Ditt grundarkort från säsong 0</summary><dl class="origin-card">${o.card.map((c) => `<dt>${esc(c.scene)}</dt><dd>${esc(c.carry)}</dd>`).join("")}</dl></details>`;
}

/** Det som följer med från förra kapitlet, överst i kapitlets första vy. */
function carriedBox(): string {
  const c = game!.carry!;
  const prev = game!.results[game!.results.length - 1];
  const op = OP();
  const due = op.events.filter((e) => e.cause === "carry" || /^k\d-/.test(e.id));
  const binds = c.binds.slice(-4);
  return `<div class="note carried"><h3>Det här följer med från kapitel ${c.chapter - 1}</h3><ul class="facts">
    <li>Kassa: <b>${formatKr(c.cash)}</b>${prev ? ` (${prev.crises.length ? `kassan räckte inte ${prev.crises.length === 1 ? "en dag" : `${prev.crises.length} dagar`}` : "kassan räckte hela kapitlet"})` : ""}</li>
    ${due.map((e) => `<li>${esc(cap(dayLabel(e.day)))}: ${esc(e.label)} ${formatKr(e.amount, { sign: true })}</li>`).join("")}
    ${c.debts.length ? `<li>Lån att betala tillbaka senare: ${formatKr(c.debts.reduce((a, d) => a + d.amount, 0))}</li>` : ""}
    ${c.receivables.length ? `<li>Fordringar som förfaller senare: ${formatKr(c.receivables.reduce((a, r) => a + r.amount, 0))}</li>` : ""}
    ${binds.map((b) => `<li>${esc(b.text)}</li>`).join("")}
    ${prev ? `<li>${esc(prev.motpart)}: ${esc(LEVEL(prev.relations.motpart))}. Hedvig: ${esc(LEVEL(prev.relations.hedvig))}. Alex: ${esc(LEVEL(prev.relations.alex))}.</li>` : ""}
  </ul></div>`;
}

function carryOverView(o: Outcome): string {
  const c = carryFrom(game!.track, o);
  const inNext = [...c.events.filter((e) => e.day <= HORIZON).map((e) => ({ day: e.day, label: e.label, amount: e.amount })),
    ...c.receivables.filter((r) => r.due <= HORIZON).map((r) => ({ day: r.due, label: `Betalning: ${r.label}`, amount: r.amount })),
    ...c.debts.filter((d) => !d.scheduled && d.due <= HORIZON).map((d) => ({ day: d.due, label: `Återbetalning: ${d.label}`, amount: -d.amount }))].sort((a, b) => a.day - b.day);
  return `<section class="outlook"><h3>Det här följer med till kapitel ${c.chapter}</h3>
    <p>Kassa vid kapitlets start: <b>${formatKr(c.cash)}</b>.</p>
    ${inNext.length ? `<div class="scroll"><table><thead><tr><th>Dag i nästa kapitel</th><th>Post</th><th class="num">Belopp</th></tr></thead><tbody>
      ${inNext.map((l) => `<tr><td>${l.day}</td><td>${esc(l.label)}</td><td class="num">${formatKr(l.amount, { sign: true })}</td></tr>`).join("")}</tbody></table></div>` : `<p class="small">Inga avtalade poster flyttas till nästa kapitel.</p>`}
    ${c.debts.filter((d) => d.due > HORIZON).length ? `<p class="small">Lån som förfaller senare: ${c.debts.filter((d) => d.due > HORIZON).map((d) => `${esc(d.label)} ${formatKr(d.amount)}, dag ${d.due} i nästa kapitel`).join("; ")}.</p>` : ""}
    ${c.receivables.filter((r) => r.due > HORIZON).length ? `<p class="small">Fordringar som förfaller senare: ${c.receivables.filter((r) => r.due > HORIZON).map((r) => `${esc(r.label)} ${formatKr(r.amount)}, dag ${r.due} i nästa kapitel`).join("; ")}.</p>` : ""}
  </section>`;
}

const SEASON_MOVE: Record<string, string> = { hela: "band sig", mindre: "mindre steg", vantar: "väntar", annan: "gick vidare" };

function seasonLetter(o: Outcome): string {
  const g = game!;
  const rows: ChapterSummary[] = [...g.results, summarize(g, o)];
  const ol = outlook(g.track, o);
  const debts = outstandingDebts(o, HORIZON).reduce((a, d) => a + d.amount, 0);
  const hits = rows.reduce((a, r) => a + r.hits, 0);
  const of = rows.reduce((a, r) => a + r.of, 0);
  const conf = rows.filter((r) => r.confidence !== null);
  const avgConf = conf.length ? Math.round(conf.reduce((a, r) => a + r.confidence!, 0) / conf.length) : 0;
  const owners = Object.entries(o.captable).map(([k, v]) => `${k} ${(v / 10000).toLocaleString("sv-SE", { maximumFractionDigits: 1 })} %`).join(", ");
  const crises = rows.reduce((a, r) => a + r.crises.length, 0);
  const viable = !ol.firstGap
    ? `Bolaget klarar sig till ${dayLabel(ol.day)} utan nya pengar. Lägst ${formatKr(ol.lowest.balance)}.`
    : `Utan nya pengar tar kassan slut ${dayLabel(ol.firstGap.day)}. Det största finansieringsbehovet är ${formatKr(-ol.lowest.balance)} ${dayLabel(ol.lowest.day)}.`;
  const costs: string[] = [];
  const startRel = { hedvig: 1, alex: 1, specialist: 1 };
  if (o.relations.alex.end < startRel.alex) costs.push("Alex: hushållets tid och trygghet");
  if (o.privateCash < o.privateStart) costs.push(`hushållets buffert: ${formatKr(o.privateStart - o.privateCash)} ligger i bolaget`);
  if (o.flags.includes("borgen")) costs.push("hushållet: en personlig borgen");
  if (o.relations.specialist.end < startRel.specialist) costs.push(`${T().specialist.name}: beslut som fattades utan ${T().specialist.pron === "han" ? "honom" : T().specialist.pron === "hon" ? "henne" : "hen"}`);
  if (o.relations.hedvig.end < startRel.hedvig) costs.push("Hedvig: besked som kom sent");
  if (rows.some((r) => r.promise === "brutet")) costs.push("motparter som fick veta för sent");
  return `<section class="season"><p class="lead">${esc(chapterDef(g.track, 1).name)}. Åtta veckor, fyra kapitel, ${crises === 0 ? "ingen dag då kassan inte räckte" : crises === 1 ? "en dag då kassan inte räckte" : `${crises} dagar då kassan inte räckte`}.</p>
    <div class="scroll"><table class="stack"><thead><tr><th>Kapitel</th><th>Kassa in</th><th>Kassa ut</th><th>Kriser</th><th>Motpart</th><th>Löftet</th><th>Fredagens möte</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${r.chapter}. ${esc(chapterInfo(r.chapter).title)}</td><td class="num">${formatKr(r.start)}</td><td class="num">${formatKr(r.cash14)}</td><td>${r.crises.length}</td><td>${esc(r.motpart)}: ${esc(SEASON_MOVE[r.move] ?? r.move)}</td><td>${esc(r.promise ?? "–")}</td><td>${esc(r.dealLabel ? lc(r.dealLabel) : "–")}${r.dealAccepted === false ? " (inte godtaget)" : ""}</td></tr>`).join("")}
    </tbody></table></div>
    <div class="three">
      <div><h4>Hur bärkraftigt blev bolaget?</h4><p>${esc(viable)}</p><p class="small">Kassa nu ${formatKr(o.series[HORIZON].balance)}. Lån ${formatKr(debts)}. Ägande: ${esc(owners)}.</p></div>
      <div><h4>Hur väl stämde dina bedömningar?</h4><p>${of ? `${hits} av ${of} förutsägelser stämde. Du var i snitt ${avgConf} procent säker.` : "Inga förutsägelser."}</p><p class="small">${of ? esc(calibration(hits, of, avgConf)) : ""}</p></div>
      <div><h4>Vem tog kostnaden för dina beslut?</h4><p>${costs.length ? esc(cap(costs.join("; ")) + ".") : "Ingen bar en synlig kostnad den här säsongen."}</p></div>
    </div>
    ${selfPromiseHtml(o)}
    ${o.proofs.length ? `<h4>Företagsbevis under säsongen</h4><ul class="facts">${o.proofs.map((pf) => `<li>Kapitel ${pf.chapter}: ${esc(pf.text)}</li>`).join("")}</ul>` : ""}
  </section>`;
}

function selfPromiseHtml(o: Outcome): string {
  const sp = selfPromiseStatus(o.flags);
  const found = foundNow(game!);
  const lines: string[] = [];
  if (sp) lines.push(`<p><b>Löftet till dig själv:</b> ”${esc(sp.text)}”. ${sp.kept ? "Du höll det hela säsongen." : "Du bröt det. Det står i kapitlets följder vilken dag."}</p>`);
  if (found.length) lines.push(`<p><b>Rariteter den här säsongen:</b> ${found.map((id) => esc(RARITIES.find((r) => r.id === id)!.name)).join(", ")}.</p>`);
  return lines.length ? `<div class="note self">${lines.join("")}</div>` : "";
}

const KIND: Record<string, string> = { avtalat: "avtalat", fordran: "fordran", lan: "lån", fast: "fast kostnad" };

/** De 90 dagarna efter säsongen: kalender med ägare och belopp, åtaganden och om leveransen håller. */
function afterSeasonView(o: Outcome): string {
  const g = game!;
  const cal = afterCalendar(g.track, o);
  const standing = standingCommitments(o);
  const signals = deliverySignals(g.track, o);
  const mark = { håller: "Håller", spricker: "Spricker", osäkert: "Osäkert" } as const;
  return `<section class="after" aria-labelledby="h-after"><h3 id="h-after">Efter säsongen: 90 dagar med ägare</h3>
    <p class="small">Det som redan är avtalat efter vecka 9, vem som ska se till att det blir gjort och vad det kostar eller ger.</p>
    ${cal.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Vecka</th><th>Post</th><th>Ägare</th><th class="num">Belopp</th></tr></thead><tbody>
      ${cal.map((x) => `<tr><td>vecka ${x.week}</td><td>${esc(x.label)}</td><td>${esc(x.owner)}</td><td class="num">${x.amount === null ? "–" : formatKr(x.amount, { sign: true })}</td></tr>`).join("")}</tbody></table></div>` : "<p>Inga avtalade poster efter vecka 9.</p>"}
    ${standing.length ? `<h4>Åtaganden som gäller hela perioden</h4><ul class="facts">${standing.map((x) => `<li>${esc(x.text)} <span class="small">· ${esc(x.owner)}</span></li>`).join("")}</ul>` : ""}
    <h4>Kan bolaget leverera igen utan dig?</h4>
    <ul class="facts signals">${signals.map((x) => `<li class="sig-${x.verdict}"><b>${mark[x.verdict]}.</b> ${esc(x.text)}</li>`).join("")}</ul>
  </section>`;
}

function outlookView(o: Outcome): string {
  const g = game!;
  const ol = outlook(g.track, o);
  const verdict = ol.firstGap
    ? `Om inget nytt händer räcker kassan inte. Finansiering som Almis mikrolån eller Vinnovas Innovativa Startups tar flera veckor från ansökan till pengar, så ansökan behöver gå i väg nu.`
    : `Om inget nytt händer räcker kassan fram till ${dayLabel(ol.day)}. Lägst ${formatKr(ol.lowest.balance)} ${dayLabel(ol.lowest.day)}.`;
  return `<section class="outlook"><h3>Sex veckor framåt: fram till ${esc(dayLabel(ol.day))}</h3>
    ${ol.firstGap ? `<div class="facts-grid">
      <div><span class="k">Första kassagap</span><span class="v">${esc(cap(dayLabel(ol.firstGap.day)))}: ${formatKr(ol.firstGap.balance)}</span></div>
      <div><span class="k">Största finansieringsbehov</span><span class="v">${formatKr(-ol.lowest.balance)}, ${esc(dayLabel(ol.lowest.day))}</span></div></div>` : ""}
    <p>${esc(verdict)}</p>
    <p class="small">Saldot räknas vid varje dags slut.</p>
    <div class="scroll"><table><thead><tr><th>Dag</th><th>Post</th><th>Slag</th><th class="num">Belopp</th></tr></thead><tbody>
    <tr><td>${HORIZON}</td><td>Kassa i dag</td><td></td><td class="num">${formatKr(ol.start)}</td></tr>
    ${ol.lines.map((l) => `<tr><td>${l.day}</td><td>${esc(l.label)}</td><td>${KIND[l.kind]}</td><td class="num">${formatKr(l.amount, { sign: true })}</td></tr>`).join("")}
    <tr class="sum"><td>${ol.day}</td><td>Kassa om inget annat händer</td><td></td><td class="num">${formatKr(ol.end)}</td></tr></tbody></table></div>
    <p class="small">Prognosen räknar med att fordringar betalas i tid och att förfallen från dag 4 och dag 7 kommer igen efter fyra veckor. Nya affärer räknas inte.</p></section>`;
}

function knownList(o: Outcome): string[] {
  const t = T();
  const k = o.knowledge;
  const out: string[] = [];
  if (k.prognos) out.push("Exakt hur mycket som saknades på måndag.");
  if (k.hint !== null) out.push(`${t.specialist.name}s bedömning: ${k.hint ? "det håller" : "det håller inte"}.`);
  if (k.truth !== null) out.push(k.truth ? t.extOkText : t.extBadText);
  if (k.advance) out.push(`Vad ${t.motpart.name} kunde erbjuda.`);
  if (k.competitor) out.push(`Att ${t.competitor} väntade på ${t.slot}.`);
  if (k.noor) out.push("Att verifieringsmedel fanns att söka.");
  return out;
}

function calibration(hits: number, of: number, conf: number): string {
  const rate = Math.round((hits / of) * 100);
  if (conf - rate >= 30) return "Du var säkrare än utfallet gav stöd för. Vad visste du inte som du trodde att du visste?";
  if (rate - conf >= 30) return "Du träffade bättre än du trodde. Vilket underlag var starkare än det kändes?";
  return "Din säkerhet låg ungefär i nivå med utfallet.";
}

const DECISION_CAUSES = /^(preboard|board|offer|mandate|home|choice:|action:)/;

/** Det du visste, det dina beslut ändrade och det oväntade, följt av ett lärandekvitto. */
function reflectionSection(o: Outcome): string {
  const g = game!;
  const t = T();
  // De beslut som betydde mest: beskedet klockan 16, mandatet och fredagens möte går före förfrågningar.
  const order = ["offer", "mandate", "choice:deal", "board", "choice:crisis", "choice:warning", "choice:request", "home", "preboard"];
  const rank = (c: string) => { const i = order.findIndex((x) => c === x); return i < 0 ? order.length : i; };
  const yours = order
    .concat(["action:"])
    .map((k) => o.consequences.find((c) => DECISION_CAUSES.test(c.cause) && (c.cause === k || (k === "action:" && c.cause.startsWith("action:")))))
    .filter((c): c is NonNullable<typeof c> => !!c)
    .sort((x, y) => rank(x.cause) - rank(y.cause))
    .slice(0, 3)
    .sort((x, y) => x.day - y.day);
  const world = o.consequences.filter((c) => c.cause === "world");
  const item = (c: { day: number; text: string; cause: string }) => `<li><span class="small">${esc(cap(dayLabel(c.day)))}, ${esc(CAUSE_TEXT(c.cause, t))}:</span> ${esc(c.text)}</li>`;
  const p16 = rewindPoints(g).find((x) => /klockan 16/.test(x.label));
  return `<section class="reflect"><h3>Att fundera på</h3>
    <div class="three">
      <div><h4>Det du visste</h4><ul class="facts">${knownList(o).map((x) => `<li>${esc(x)}</li>`).join("") || "<li>Bara det alla visste klockan 16.</li>"}</ul></div>
      <div><h4>Det dina beslut ändrade</h4><ul class="facts">${yours.map(item).join("") || "<li>Inget som syntes i kassan eller hos någon annan.</li>"}</ul></div>
      <div><h4>Det oväntade</h4><ul class="facts">${world.map(item).join("") || `<li>${esc(o.world.extOk ? t.extOkText : t.extBadText)}</li>`}</ul></div>
    </div>
    ${learningReceipt(o)}
    <p><b>Fråga att ta vidare:</b> ${esc(reflection(o))}</p>
    ${p16 ? `<div class="row"><button data-rewind="${p16.keep}" data-label="${esc(p16.label.replace(/^Kapitel \d+: /, ""))}">Jämför ett annat besked vid 16</button></div>` : ""}
  </section>`;
}

/**
 * Lärandekvittot i fyra rader: det du visste, det du valde, hur utfallet påverkades och vad du kan pröva nu.
 * Varje rad bygger på något spelet har registrerat, inte på en gissning om hur du tänkte.
 */
function learningReceipt(o: Outcome): string {
  const g = game!;
  const t = T();
  const s1 = g.prediction ? scorePrediction(g.prediction, o) : null;
  const p = o.promises.find((x) => x.to !== "Alex");
  const known = knownList(o);
  const reasonKey = `${slot.id}:${g.chapter}:skal`;
  const reason = store.drafts()[reasonKey]?.y ?? "";
  const offerLabel = g.offer ? t.offers[g.offer].label : "";
  const decided = o.consequences.find((c) => c.cause === "offer");
  const world = o.consequences.find((c) => c.cause === "world");
  const lines: string[] = [];
  lines.push(`<b>Du visste</b> ${esc(known.length ? lc(known[0]) : "bara det alla visste klockan 16")}.`);
  lines.push(`<b>Du valde</b> ${esc(lc(offerLabel))}${g.mandate === "grans" ? `, och ${esc(t.specialist.name)} fick mandat med gräns` : g.mandate === "fritt" ? `, och ${esc(t.specialist.name)} fick fria händer` : ""}${reason ? `. Du skrev: ”${esc(reason)}”` : ""}.`);
  const effect: string[] = [];
  if (decided) effect.push(decided.text);
  if (p) effect.push(p.status === "hållet" ? `Löftet till ${p.to} hölls.` : p.status === "omförhandlat" ? `Löftet till ${p.to} omförhandlades innan det brast.` : p.status === "brutet" ? `Löftet till ${p.to} brast.` : "");
  effect.push(world ? `Från omvärlden: ${world.text}` : o.world.extOk ? `Från omvärlden: ${t.extOkText}` : `Från omvärlden: ${t.extBadText}`);
  if (o.world.paymentLate) effect.push("Den planerade inbetalningen kom sent. Det kom också från omvärlden.");
  lines.push(`<b>Så påverkades utfallet.</b> ${esc(effect.filter(Boolean).join(" "))}`);
  // Vad som är värt att öva, utifrån det som registrerats.
  const tryTask = s1 && !s1.cash.hit ? "g6-overforing" : p?.status === "brutet" ? "g5-utfall" : o.crises.length ? "g2-kassa" : "testlogg";
  const tryText = { "g6-overforing": "Pröva nu att räkna kassan i ett annat bolag, där råvaran betalas före leveransen.", "g5-utfall": "Pröva nu att skilja på vad ditt beslut orsakade och vad som kom från omvärlden, i ett nytt läge.", "g2-kassa": "Pröva nu att skilja på en faktura som skickats och en betalning som kommit in.", testlogg: "Pröva nu att skriva ett test med ett kriterium du bestämmer innan du ser utfallet." }[tryTask];
  lines.push(`<b>Pröva nu.</b> ${esc(tryText!)} <button class="small-btn" data-act="ex-task" data-id="${tryTask}">Öppna övningen</button>`);
  // Delen av skälet som stöds av det du visste.
  let support = "";
  if (reason) {
    const words = reason.toLowerCase().split(/[^a-zåäö0-9]+/).filter((w) => w.length > 4);
    const hit = known.find((k) => words.some((w) => k.toLowerCase().includes(w)));
    support = hit ? `Det du skrev bygger på något du visste: ”${hit}”.` : "Det du skrev bygger inte på något spelet visar att du hade kontrollerat. Det kan ändå ha varit rimligt, men det var ett antagande.";
  }
  return `<div class="note receipt"><h4>Lärandekvitto</h4>
    ${reason ? "" : `<form id="reason-form"><label for="reason-y">Innan du läser vidare: skriv ”Jag valde X därför att Y”.</label><textarea id="reason-y" name="y" rows="2" placeholder="Jag valde … därför att …"></textarea><div class="row"><button type="submit">Spara</button><span class="small">Sparas bara i den här webbläsaren och påverkar inte kassan.</span></div></form>`}
    <ol>${lines.map((x) => `<li>${x}</li>`).join("")}</ol>${support ? `<p class="small">${esc(support)}</p>` : ""}</div>`;
}

/** Ett omspel bredvid sitt original: samma omvärld, ett annat beslut. */
function replayComparison(o: Outcome): string {
  const g = game!;
  if (!slot.parent) return "";
  const parent = store.archived().find((x) => x.id === slot.parent!.id);
  if (!parent) return "";
  let pg: Game;
  try {
    pg = replay(parent.save);
  } catch {
    return "";
  }
  const mine = summarize(g, o);
  let theirs: ChapterSummary | null = null;
  let theirOutcome: Outcome | null = null;
  if (pg.chapter === g.chapter && pg.phase === "end") {
    theirOutcome = outcomeOf(pg);
    theirs = theirOutcome ? summarize(pg, theirOutcome) : null;
  } else if (pg.chapter > g.chapter) theirs = pg.results[g.chapter - 1] ?? null;
  if (!theirs) return `<section class="replay-compare"><h3>Jämfört med originalet</h3><p class="small">Originalet ”${esc(parent.name)}” har inte kommit till slutet av kapitel ${g.chapter}. Spela klart det för att jämföra.</p></section>`;
  const rel = (s: ChapterSummary) => Object.entries(s.relations).map(([k, v]) => `${personName(k as PersonKey, T())} ${v >= 0 ? "+" : ""}${v}`).join(", ");
  const rows: [string, string, string][] = [
    ["Beskedet klockan 16", theirs.offer ?? "–", mine.offer ?? "–"],
    ["Fredagens möte", theirs.dealLabel ?? "–", mine.dealLabel ?? "–"],
    ["Lägsta kassa", formatKr(theirs.lowest), formatKr(mine.lowest)],
    ["Kassa dag 14", formatKr(theirs.cash14), formatKr(mine.cash14)],
    ["Löftet till motparten", theirs.promise ?? "inget", mine.promise ?? "inget"],
    ["Obetalda lån", formatKr(theirs.debts ?? 0), formatKr(mine.debts)],
    ["Dagar då kassan inte räckte", String(theirs.crises.length), String(mine.crises.length)],
    ["Relationer", rel(theirs), rel(mine)],
  ];
  const diff = theirOutcome ? firstDifference(theirOutcome, o) : null;
  return `<section class="replay-compare"><h3>Jämfört med originalet</h3>
    <p class="small">Samma omvärld. Omspelet började vid ${esc(lc(slot.parent.from))}.</p>
    <div class="scroll"><table class="stack"><thead><tr><th>Mått</th><th>Originalet</th><th>Omspelet</th></tr></thead><tbody>
    ${rows.map(([a, b, c]) => `<tr${b !== c ? ' class="differs"' : ""}><td>${esc(a)}</td><td>${esc(b)}</td><td>${esc(c)}</td></tr>`).join("")}</tbody></table></div>
    ${diff ? `<p><b>Första scenen som skiljer, ${esc(dayLabel(diff.day))}.</b> Originalet: ${esc(diff.a)} Omspelet: ${esc(diff.b)}</p>` : ""}
  </section>`;
}

function reflection(o: Outcome): string {
  const t = T();
  if (o.promises.some((pr) => pr.to !== "Alex" && pr.status === "brutet"))
    return `Vilket villkor hade behövt ändras för att ${t.motpart.name} skulle ha fått veta i tid? Spela om från klockan 16 eller från tisdagens samtal i samma omvärld.`;
  if (o.binds.some((b) => /ensamrätt|exklusiv/i.test(b.text)))
    return "Pengarna kom snabbt, men något binder bolaget i ett år eller mer. Vem stängdes ute, och vad hade ett motbud kostat? Spela om från fredagens möte.";
  if (o.crises.length > 1)
    return `Kassan räckte inte ${o.crises.length} gånger. Den andra gången berodde på hur den första löstes. Vad hade styrelsen behövt veta klockan 14 på torsdagen?`;
  if (o.crises.some((c) => c.choice === "paminnelse"))
    return "En betalning gick tillbaka utan att mottagaren fick veta i förväg. Vem bar kostnaden, och vad hade ett samtal före nio kostat?";
  if (o.postponed) return "Ett förfall fick skjutas upp. Vem bar kostnaden för det, och vad hade styrelsen behövt veta klockan 14 på torsdagen?";
  if (o.medals.length) return `${t.specialist.name} agerade utan dig. Vad i mandatet gjorde det möjligt, och vad hade hänt utan beloppsgränsen?`;
  if (o.counterpartMove === "annan") return `Du avstod på torsdagen. Vad frigjorde det, och vad kostade det på fredagens möte?`;
  return "Det gick att hålla ihop. Spela om i samma omvärld med ett djärvare eller försiktigare besked och se vad som ändras.";
}

// ---------------- Sparfil ----------------

/** Sparfilen som den exporteras: spelets sparfil plus genomspelets namn och spelets version. */
function exportJson(): string {
  return JSON.stringify({ ...toSave(game!), name: slot.name, id: slot.id, app: APP_VERSION });
}

function saveBox(): string {
  const json = exportJson();
  return `<details><summary>Sparfil</summary>
    <p class="small">Spelet sparas automatiskt i den här webbläsaren. Vill du fortsätta på en annan dator, eller skicka ditt genomspel till någon, laddar du ned eller kopierar sparfilen. Den innehåller bara dina val, omvärldens frö, genomspelets namn och spelets version (${esc(APP_VERSION)}).</p>
    <label for="save-out" class="small">Sparfilen för ”${esc(slot.name)}”</label>
    <textarea id="save-out" rows="3" readonly>${esc(json)}</textarea>
    <div class="row"><button data-act="download">Ladda ned</button><button data-act="copy-save">Kopiera</button><span id="save-status" class="small" role="status"></span></div>
    <p class="small">Om nedladdningen inte startar, till exempel i en förhandsvisning, kopierar du texten i stället.</p>
    ${importFields("box")}
  </details>`;
}

function importFields(where: string): string {
  return `<label for="save-in-${where}" class="small">Klistra in en sparfil</label>
    <textarea id="save-in-${where}" class="save-in" rows="3"></textarea>
    <div class="row"><button data-act="load-save" data-src="save-in-${where}">Läs in</button>
      <label class="file small">eller välj en fil <input type="file" class="save-file" accept="application/json,.json"></label></div>
    <p id="import-status-${where}" class="small import-status" role="status"></p>`;
}

/** Läs en sparfil. Det aktiva genomspelet rörs inte förrän den nya filen har spelats upp utan fel. */
function importSave(text: string) {
  const status = (msg: string) => document.querySelectorAll(".import-status").forEach((el) => (el.textContent = msg));
  let parsed: SaveFile & { name?: string; id?: string };
  try {
    parsed = JSON.parse(text);
  } catch {
    status("Kunde inte läsa sparfilen: texten är inte en hel sparfil. Kontrollera att du fått med allt från { till }.");
    return;
  }
  let next: Game;
  try {
    next = replay(validateSave(parsed));
  } catch (e) {
    // Gick det att spela upp en del? Då kan spelaren fortsätta från den sista punkten som fungerade.
    let partial: ReturnType<typeof replayPartial> | null = null;
    try {
      partial = replayPartial(validateSave(parsed));
    } catch {
      partial = null;
    }
    if (partial && partial.failedAt !== null && partial.failedAt > 0) {
      pendingPartial = { game: partial.game, name: `${typeof parsed.name === "string" ? parsed.name : trackName(partial.game.track)} (fortsatt från ${partial.where})` };
      document.querySelectorAll(".import-status").forEach((el) => {
        el.innerHTML = `${esc(`Sparfilen gick att spela upp till och med kommando ${partial!.failedAt} av ${parsed.commands.length}, ${partial!.where}. Kommando ${partial!.failedAt! + 1} passar inte längre: ${partial!.error}`)} <button class="small-btn" data-act="load-partial">Fortsätt därifrån</button> <span class="small">Ditt nuvarande genomspel är orört tills du väljer.</span>`;
      });
      return;
    }
    status(`Kunde inte läsa sparfilen. ${(e as Error).message} Ditt nuvarande genomspel är orört.`);
    return;
  }
  const name = typeof parsed.name === "string" && parsed.name.length < 120 ? `${parsed.name} (inläst)` : `${trackName(next.track)}, inläst sparfil`;
  confirmReplace("Läs in sparfilen", () => {
    replaceWith(next, name);
    notice = "";
    render();
    focusTop();
  });
}

/** Ladda ned sparfilen. På claude.ai går det via artefaktens nedladdningsfunktion, annars som vanlig fil. */
async function download() {
  if (!game) return;
  const st = document.getElementById("save-status") ?? document.getElementById("confirm-status");
  const filename = `${slot.name.replace(/[^A-Za-zÅÄÖåäö0-9 _.-]/g, "").trim() || "entreprenorskapslyftet"}.json`;
  const data = exportJson();
  const claude = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude;
  if (claude?.use) {
    const dl = (await Promise.race([claude.use("downloads"), new Promise((r) => setTimeout(() => r(null), 3000))])) as { save(x: { filename: string; data: string }): Promise<unknown> } | null;
    if (dl) {
      try {
        await dl.save({ filename, data });
        if (st) st.textContent = "Sparfilen är nedladdad.";
      } catch {
        if (st) st.textContent = "Nedladdningen avbröts. Du kan kopiera texten under Sparfil längst ned i stället.";
      }
      return;
    }
  }
  try {
    const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    if (st) st.textContent = "Sparfilen laddas ned. Startar den inte, kopiera texten under Sparfil längst ned.";
  } catch {
    if (st) st.textContent = "Nedladdning går inte här. Kopiera texten under Sparfil längst ned.";
  }
}

// ---------------- Diagram ----------------

const observers: ResizeObserver[] = [];
function drawCharts() {
  observers.splice(0).forEach((r) => r.disconnect());
  if (!game || !game.offer) return;
  const o = outcomeOf(game)!;
  document.querySelectorAll<SVGSVGElement>("svg.chart").forEach((svg) => {
    const today = Number(svg.dataset.day);
    const draw = () => {
      const series = projectBalance(o.start, knownEvents(o, today), HORIZON);
      const W = svg.clientWidth || 600, H = 200, padL = 66, padR = 14, padT = 14, padB = 30;
      const vals = series.map((x) => x.balance);
      const max = Math.max(0, ...vals), min = Math.min(0, ...vals);
      const span = max - min || 1;
      const x = (d: number) => padL + (d / HORIZON) * (W - padL - padR);
      const y = (v: Ore) => padT + ((max - v) / span) * (H - padT - padB);
      const path = (pts: typeof series) => pts.map((pt, i) => `${i ? "L" : "M"}${x(pt.day).toFixed(1)},${y(pt.balance).toFixed(1)}`).join("");
      const past = series.filter((pt) => pt.day <= today);
      const fut = series.filter((pt) => pt.day >= today);
      const ticks = [max, 0, min].filter((v, i, a) => a.indexOf(v) === i);
      const neg = series.find((pt) => pt.balance < 0);
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.setAttribute("height", String(H));
      svg.innerHTML = `
        <rect x="${padL}" y="${y(0)}" width="${W - padL - padR}" height="${Math.max(0, H - padB - y(0))}" class="neg"/>
        ${ticks.map((v) => `<line x1="${padL}" x2="${W - padR}" y1="${y(v)}" y2="${y(v)}" class="${v === 0 ? "zero" : "grid"}"/><text x="${padL - 6}" y="${y(v) + 4}" text-anchor="end" class="lbl">${tkr(v)}</text>`).join("")}
        ${(W < 440 ? [0, 7, 14] : [0, 4, 7, 11, 14]).map((d) => `<text x="${x(d)}" y="${H - 8}" text-anchor="${d === 0 ? "start" : d === HORIZON ? "end" : "middle"}" class="lbl">${d === 0 ? "dag 0" : "dag " + d}</text>`).join("")}
        ${today < HORIZON ? `<line x1="${x(today)}" x2="${x(today)}" y1="${padT}" y2="${H - padB}" class="today"/><text x="${x(today) + 4}" y="${padT + 10}" class="lbl">i dag</text>` : ""}
        <path d="${path(past)}" class="line"/>
        ${fut.length > 1 ? `<path d="${path(fut)}" class="line dashed"/>` : ""}
        ${series.map((pt) => `<circle cx="${x(pt.day)}" cy="${y(pt.balance)}" r="${pt.day <= today ? 3 : 2}" class="${pt.balance < 0 ? "dot-neg" : "dot"}"/>`).join("")}
        ${neg ? `<text x="${Math.min(x(neg.day) + 6, W - 150)}" y="${Math.min(y(neg.balance) + 16, H - padB - 4)}" class="lbl warn">${formatKr(neg.balance)} ${esc(dayLabel(neg.day))}</text>` : ""}`;
    };
    const r = new ResizeObserver(draw);
    r.observe(svg);
    observers.push(r);
    draw();
  });
}
const tkr = (v: Ore) => `${(v / 100000).toLocaleString("sv-SE", { maximumFractionDigits: 1 }).replace("-", "−")} tkr`;

// ---------------- Händelser ----------------

document.addEventListener("click", (ev) => {
  const el = (ev.target as HTMLElement).closest("button") as HTMLButtonElement | null;
  if (!el || el.disabled) return;
  const d = el.dataset;
  if (roleMode) {
    const res = roleClick(el);
    if (res === "leave") roleMode = false;
    if (res) {
      render();
      focusTop();
      return;
    }
  }
  if (inExercise()) {
    const res = exerciseClick(el);
    if (res) {
      render();
      focusTop();
    }
    return;
  }
  if (d.act === "ex-task" && d.id) {
    openTask(d.id);
    render();
    focusTop();
    return;
  }
  if (d.act === "ex-guided" || d.act === "ex-list" || d.act === "ex-handledare") {
    if (d.act === "ex-guided") openGuided();
    else if (d.act === "ex-list") openList();
    else openHandledare();
    render();
    focusTop();
    return;
  }
  if (d.act === "perspective" && game) {
    openPerspectives(perspectiveContext(), true);
    render();
    focusTop();
    return;
  }
  if (d.act === "role-start" || d.act === "role-resume") {
    if (d.act === "role-start" || !resumeRole()) startRole(newSeed());
    roleMode = true;
    render();
    focusTop();
    return;
  }
  if (s0) {
    if (d.s0) {
      s0 = s0choose(s0, d.s0);
      margitOpen = null;
      s0Persist();
    } else if (d.act === "s0-back") {
      s0 = s0back(s0);
      margitOpen = null;
      s0Persist();
    } else if (d.act === "s0-leave") {
      s0 = null;
      margitOpen = null;
    } else if (d.act === "margit" || d.act === "margit-more") {
      const mem = readMemory(store.drafts()["s0:margit"]);
      const r = nextAnecdote(mem, "borja", 1);
      store.setDraft("s0:margit", writeMemory(r.memory));
      margitOpen = { key: "s0", html: anecdoteHtml(r.a, r.opener, r.isLast) };
      if (r.isLast) collect(["margit"]);
      render();
      document.getElementById("margit-h")?.focus();
      return;
    } else if (d.act === "margit-close") {
      margitOpen = null;
    } else if (d.act === "s0-begin") {
      const picks = s0.picks;
      confirmReplace("Börja säsong 1", () => {
        const g = gameFromOrigin(picks, newSeed());
        s0 = null;
        margitOpen = null;
        store.setDraft(S0_KEY, null);
        replaceWith(g, freshName(g.track));
        render(); focusTop();
      });
      return;
    }
    render(); focusTop();
    return;
  }
  if (d.act === "s0-start") {
    s0 = s0Saved() ?? { picks: {}, last: null };
    margitOpen = null;
    render(); focusTop();
    return;
  }
  if (d.act === "rarities" || d.act === "rar-leave") {
    rarMode = d.act === "rarities";
    render(); focusTop();
    return;
  }
  if (d.act === "margit" || d.act === "margit-more") {
    askMargit();
    render();
    document.getElementById("margit-h")?.setAttribute("tabindex", "-1");
    document.getElementById("margit-h")?.focus();
    return;
  }
  if (d.act === "margit-close") {
    margitOpen = null;
    render();
    (document.querySelector(".margit-btn") as HTMLElement | null)?.focus();
    return;
  }
  if (d.act === "guide-off" && game) {
    store.setDraft(guideKey(), null);
    render(); focusTop();
    return;
  }
  if (d.act === "begin-guided") {
    pick.track = ((document.querySelector("input[name=track]:checked") as HTMLInputElement | null)?.value as TrackId) ?? pick.track;
    confirmReplace("Börja en guidad säsong", () => {
      replaceWith(newGame(pick.track, "bransch", newSeed(), 1, undefined, "heltid"), `${freshName(pick.track)}, guidad`);
      store.setDraft(guideKey(), { on: "1" });
      render(); focusTop();
    });
    return;
  }
  if (d.act === "begin") {
    pick.track = ((document.querySelector("input[name=track]:checked") as HTMLInputElement | null)?.value as TrackId) ?? pick.track;
    pick.profile = ((document.querySelector("input[name=profile]:checked") as HTMLInputElement | null)?.value as ProfileId) ?? pick.profile;
    pick.life = ((document.querySelector("input[name=life]:checked") as HTMLInputElement | null)?.value as LifeId) ?? pick.life;
    confirmReplace("Börja en ny säsong", () => {
      replaceWith(newGame(pick.track, pick.profile, newSeed(), 1, undefined, pick.life), freshName(pick.track));
      render(); focusTop();
    });
  } else if (d.act === "resume") {
    const s = loadSaved();
    if (s) {
      store.adopt(s.slot);
      if (s.partial) store.archive({ ...s.slot, id: newId(), name: `${s.slot.name} (före uppdateringen)` });
      game = s.game;
      slot = { id: s.slot.id, name: s.slot.name, parent: s.slot.parent };
      notice = s.partial ?? "";
      if (s.partial) save();
      else saveState = { ok: true, text: "Sparad i den här webbläsaren" };
    }
    render(); focusTop();
  } else if (d.open) {
    const id = d.open;
    const open = () => {
      const s = store.takeFromArchive(id);
      if (!s) return;
      try {
        const g = replay(s.save);
        replaceWith(g, s.name, s.id, s.parent);
      } catch (e) {
        store.archive(s);
        notice = `Genomspelet kunde inte öppnas: ${(e as Error).message}`;
      }
      render(); focusTop();
    };
    const cur = store.current();
    if (cur && cur.save.commands.length && !game) {
      // På startsidan: det sparade spelet läggs i arkivet när ett annat öppnas.
      store.adopt(cur);
      slot = { id: cur.id, name: cur.name };
    }
    confirmReplace("Öppna ett tidigare genomspel", open);
  } else if (d.act === "confirm-yes") {
    const go = pendingConfirm?.go;
    pendingConfirm = null;
    go?.();
  } else if (d.act === "confirm-no") {
    pendingConfirm = null;
    render(); focusTop();
  } else if (d.act === "load-partial" && pendingPartial) {
    const pp = pendingPartial;
    pendingPartial = null;
    confirmReplace("Fortsätt från den del av sparfilen som fungerade", () => {
      replaceWith(pp.game, pp.name);
      render(); focusTop();
    });
  } else if (d.act === "download") void download();
  else if (d.act === "leave-test") {
    leaveCohort();
    render(); focusTop();
  }
  else if (d.act === "load-newer") {
    const s = loadSaved();
    if (s) {
      store.adopt(s.slot);
      game = s.game;
      slot = { id: s.slot.id, name: s.slot.name, parent: s.slot.parent };
      saveState = { ok: true, text: "Sparad i den här webbläsaren" };
      notice = "";
    }
    render(); focusTop();
  } else if (d.act === "keep-both") {
    if (game) store.archive({ id: newId(), rev: 0, name: `${slot.name} (från en annan flik)`, savedAt: new Date().toISOString(), save: toSave(game) });
    const s = loadSaved();
    store.adopt(s?.slot ?? null);
    game = s?.game ?? null;
    if (s) slot = { id: s.slot.id, name: s.slot.name, parent: s.slot.parent };
    notice = "";
    saveState = s ? { ok: true, text: "Sparad i den här webbläsaren" } : null;
    render(); focusTop();
  } else if (d.pre) run({ t: "pre", v: d.pre as PreBoard });
  else if (d.board) run({ t: "board", v: d.board as Board });
  else if (d.choice) {
    run({ t: "act", v: d.choice as never });
    const results = document.querySelectorAll("#story .result");
    const last = results[results.length - 1] as HTMLElement | undefined;
    last?.setAttribute("tabindex", "-1");
    last?.focus();
  } else if (d.act === "end-blocks") run({ t: "endBlocks" });
  else if (d.act === "next") run({ t: "next" });
  else if (d.act === "skip") {
    // Spela fram dag för dag tills spelet stannar för ett beslut eller kapitlet tar slut.
    const start = game!.prevDay + 1;
    try {
      while (game && game.phase === "day") game = step(game, { t: "next" });
      notice = "";
    } catch (e) {
      notice = (e as Error).message;
    }
    skipFrom = start;
    save();
    render();
    skipFrom = null;
    focusTop();
  }
  else if (d.crisis) run({ t: "crisis", day: game!.day, v: d.crisis as CrisisChoice });
  else if (d.reply) run({ t: "reply", id: pendingRequest(game!)!.id, v: d.reply });
  else if (d.warning) run({ t: "warning", v: d.warning as WarningChoice });
  else if (d.rewind) {
    // Ett omspel är ett eget genomspel. Det ursprungliga läggs i arkivet och kan öppnas igen.
    const keep = Number(d.rewind);
    const label = d.label ?? "en tidigare punkt";
    const base = slot.name.replace(/ – omspel \d+ från .*$/, "");
    const g0 = game!;
    if (store.conflict) return confirmReplace("", () => undefined);
    store.archive({ id: slot.id, rev: 0, name: slot.name, savedAt: new Date().toISOString(), save: toSave(g0), ...(slot.parent ? { parent: slot.parent } : {}) });
    store.clear();
    game = rewind(g0, keep);
    const parentId = slot.id;
    const n = store.archived().filter((x) => x.name.startsWith(`${base} – omspel`)).length + 1;
    slot = { id: newId(), name: `${base} – omspel ${n} från ${lc(label)}`, parent: { id: parentId, from: label } };
    save(); render(); focusTop();
  } else if (d.act === "new-world") {
    const g0 = game!;
    confirmReplace("Spela samma bolag i en ny omvärld", () => {
      replaceWith(newGame(g0.track, g0.profile, newSeed(), 1, undefined, g0.life, g0.origin), freshName(g0.track));
      render(); focusTop();
    });
  } else if (d.act === "restart") {
    pick = { track: game!.track, profile: game!.profile, life: game!.life };
    confirmReplace("Byt bolag", () => {
      replaceWith(null, "");
      render(); focusTop();
    });
  } else if (d.act === "copy-save") {
    const txt = (document.getElementById("save-out") as HTMLTextAreaElement).value;
    navigator.clipboard?.writeText(txt).then(() => ($("#save-status").textContent = "Kopierad."), () => ($("#save-status").textContent = "Markera texten och kopiera den själv."));
  } else if (d.act === "load-save") {
    importSave((document.getElementById(d.src ?? "save-in-box") as HTMLTextAreaElement | null)?.value ?? "");
  } else if (d.act === "share") share(el);
  else if (d.act === "next-chapter") run({ t: "chapter" });
});

document.addEventListener("change", (ev) => {
  const input = ev.target as HTMLInputElement;
  if (input.classList?.contains("save-file") && input.files?.[0]) {
    input.files[0].text().then(importSave);
    return;
  }
  const form = input.closest?.("form") as HTMLFormElement | null;
  if (form && DRAFT_FORMS.includes(form.id)) saveDraft(form);
  const f = input.closest("form#decide") as HTMLFormElement | null;
  if (!f) return;
  const fd = new FormData(f);
  const o = fd.get("offer") as Offer | null;
  const m = fd.get("mandate") as Mandate | null;
  const t = T();
  const parts: string[] = [];
  if (o) parts.push(`Blir bindande: ${t.offers[o].binds}`);
  if (m) parts.push(m === "inget" ? `${t.specialist.name} väntar på dig vid varje avvikelse.` : m === "grans" ? `${t.specialist.name} kan agera själv inom 10 000 kr.` : `${t.specialist.name} kan agera själv utan beloppsgräns.`);
  if (o && m) {
    const late = o === "A" || (o === "B" && m === "inget");
    parts.push(late ? (know().alexArranged ? "Du blir sen, men Alex hämtar." : "Du blir kvar efter 16 och hinner inte till förskolan själv.") : "Du hinner till förskolan klockan 17.");
  }
  $("#preview").innerHTML = parts.length ? `<h4>Inför beslutet</h4><ul>${parts.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
});

document.addEventListener("input", (ev) => {
  const el = ev.target as HTMLElement;
  const exf = el.closest?.("form#ex-form, form#ex-persp") as HTMLFormElement | null;
  if (exf) exerciseInput(exf);
  if (el.id === "comment") {
    const s = document.getElementById("survey") as HTMLFormElement | null;
    if (s) saveDraft(s);
  }
});

// En annan flik har sparat: sluta skriva och fråga spelaren vad som gäller.
window.addEventListener("storage", (ev) => {
  if (ev.key !== KEY || !game) return;
  const cur = store.current();
  if (!cur || cur.id !== slot.id || store.stale()) {
    store.conflict = true;
    saveState = { ok: false, text: "Inte sparad: spelet har ändrats i en annan flik" };
    render();
  }
});

document.addEventListener("submit", (ev) => {
  const f = ev.target as HTMLFormElement;
  ev.preventDefault();
  if (f.id === "reason-form" && game) {
    const y = String(new FormData(f).get("y") ?? "").trim().slice(0, 500);
    if (y) store.setDraft(`${slot.id}:${game.chapter}:skal`, { y });
    render();
    return;
  }
  if (inExercise()) {
    if (exerciseSubmit(f)) {
      render();
      focusTop();
      document.getElementById("h-res")?.scrollIntoView({ block: "start" });
    }
    return;
  }
  if (roleMode) {
    if (roleSubmit(f)) {
      render();
      focusTop();
    }
    return;
  }
  const dk = draftKey(f.id);
  if (dk) store.setDraft(dk, null);
  const fd = new FormData(f);
  if (f.id === "pred1" && game) {
    // Det preliminära beskedet och den saknade uppgiften sparas för reflektionen, utan att påverka spelet.
    const lean = String(fd.get("lean") ?? ""), missing = String(fd.get("missing") ?? "").slice(0, 500);
    if (lean || missing) store.setDraft(`${slot.id}:${game.chapter}:pred1-extra`, { lean, missing });
  }
  if (f.id === "pred1") {
    run({ t: "predict1", v: { cash: fd.get("cash") as Prediction["cash"], counterpart: fd.get("counterpart") as Prediction["counterpart"], assumption: fd.get("assumption") as Prediction["assumption"], confidence: Number(fd.get("confidence")) } });
  } else if (f.id === "decide") {
    run({ t: "decide", offer: fd.get("offer") as Offer, mandate: fd.get("mandate") as Mandate, home: ((fd.get("home") as Home | null) ?? "ringt") });
  } else if (f.id === "pred2") {
    run({ t: "predict2", v: { counter: fd.get("counter") as Prediction2["counter"], cash14: fd.get("cash14") as Prediction2["cash14"], confidence: Number(fd.get("confidence")) } });
  } else if (f.id === "deal") {
    run({ t: "deal", v: fd.get("deal") as DealChoice });
  }
});

function readSurvey(): Survey | null {
  const f = document.getElementById("survey") as HTMLFormElement | null;
  if (!f) return null;
  const fd = new FormData(f);
  const out: Survey = {};
  for (const q of SURVEY_QUESTIONS) {
    const v = Number(fd.get(q.key));
    if (v >= 1 && v <= 5) out[q.key] = v;
  }
  const b = fd.get("bakgrund") as Survey["bakgrund"] | null;
  if (b && BACKGROUNDS.some(([k]) => k === b)) out.bakgrund = b;
  return Object.keys(out).length ? out : null;
}

function share(btn: HTMLButtonElement) {
  const g = game!;
  const o = outcomeOf(g)!;
  const st = $("#share-status");
  const comment = ((document.getElementById("comment") as HTMLTextAreaElement | null)?.value ?? "").trim().slice(0, 1000);
  btn.disabled = true;
  st.textContent = "Skickar …";
  void sendPlaythrough({
    client_id: clientId(), app_version: APP_VERSION, track: g.track, profile: g.profile, seed: g.seed,
    choices: { v: SAVE_VERSION, chapter: g.chapter, commands: g.commands },
    prediction: { p1: g.prediction, p2: g.prediction2 },
    outcome: {
      chapter: g.chapter, season: g.results.map((r) => ({ chapter: r.chapter, cash14: r.cash14, crises: r.crises.length, promise: r.promise, deal: r.deal, hits: r.hits })),
      world: o.world, week1: o.week1, crises: o.crises.map((c) => ({ day: c.day, gap: c.gap, choice: c.choice })), requests: o.requests.map((r) => ({ id: r.id, reply: r.reply })), lowest: o.lowest, cash14: o.series[HORIZON].balance, counterpartMove: o.counterpartMove,
      medals: o.medals, proofs: o.proofs.map((x) => x.text), binds: o.binds.map((x) => x.text), captable: o.captable, dealAccepted: o.dealAccepted,
      promises: o.promises.map((x) => x.status), relations: Object.fromEntries(Object.entries(o.relations).map(([k, r]) => [k, r.end - r.start])),
      hits1: g.prediction ? scorePrediction(g.prediction, o).hits : null, hits2: g.prediction2 ? scorePrediction2(g.track, g.prediction2, o).hits : null,
    },
    comment: comment || null,
    survey: readSurvey(),
    cohort: cohort(),
    submission_id: submissionId(`${slot.id}-${g.chapter}`),
  }).then((res) => {
    st.textContent = res === "ok" ? "Tack. Genomspelet är skickat." : res === "redan" ? "Det här kapitlet är redan skickat. Tack." : "Det gick inte att skicka just nu. Försök igen om en stund.";
    btn.disabled = res !== "fel";
  });
}

{
  const s = loadSaved();
  if (s) pick = { track: s.game.track, profile: s.game.profile, life: s.game.life };
}
game = null; // startskärmen visar alltid valet att fortsätta eller börja om
render();
