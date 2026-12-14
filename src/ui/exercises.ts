/**
 * Övningarna i webbläsaren: lista, träningsrundan, enskilda uppgifter, perspektiv och handledarvy.
 * Utkast och låsta försök sparas lokalt, skilt från säsongens sparfil. Inget här påverkar kassan.
 */
import {
  type Answer, type Assessment, type Field, type PerspectiveContext, type PerspectiveId, type Task,
  ALL_TASKS, DEFAULT_CONTEXT, GUIDED_PATH, PERSPECTIVES, PITCH_TASKS, RECIPIENTS, anyTask,
} from "../engine/exercises";

const KEY = "entreprenorskapslyftet-v4-ovningar";

interface Attempt { answer: Answer; support: string; total: number; max: number; at: string }
interface Store { [taskId: string]: { draft?: Answer; attempts: Attempt[] } }

type View =
  | { v: "list" }
  | { v: "task"; id: string; path?: string[]; shown: ("show" | "hint" | "example")[]; result?: Assessment; round: number }
  | { v: "persp-pick"; ctx: PerspectiveContext; fromSeason: boolean }
  | { v: "persp"; id: PerspectiveId; ctx: PerspectiveContext; fromSeason: boolean; result?: Assessment }
  | { v: "handledare" };

let view: View | null = null;

function load(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}
function persist(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* övningarna fungerar utan lagring */
  }
}

const esc = (x: string) => String(x).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const p = (xs: string[]) => xs.map((x) => `<p>${esc(x)}</p>`).join("");

export const inExercise = () => view !== null;
export function openList() { view = { v: "list" }; }
export function openGuided() { view = { v: "task", id: GUIDED_PATH[0], path: GUIDED_PATH, shown: [], round: 1 }; }
export function openHandledare() { view = { v: "handledare" }; }
export function openTask(id: string) { if (anyTask(id)) view = { v: "task", id, shown: [], round: 1 }; }
export function openPerspectives(ctx: PerspectiveContext, fromSeason: boolean) { view = { v: "persp-pick", ctx, fromSeason }; }
export function closeExercise() { view = null; }
export const returnsToSeason = () => !!view && "fromSeason" in view && view.fromSeason;

function fieldHtml(f: Field, val: string, formId: string): string {
  const id = `${formId}-${f.id}`;
  if (f.kind === "choice" || f.kind === "status") {
    return `<fieldset class="q ${f.kind === "status" ? "status" : ""}"><legend>${esc(f.label)}</legend>${f.options!.map((o) => `<label class="opt"><input type="radio" name="${f.id}" value="${esc(o.id)}" ${val === o.id ? "checked" : ""}> <span>${esc(o.label)}</span></label>`).join("")}</fieldset>`;
  }
  if (f.kind === "long") return `<label for="${id}">${esc(f.label)}</label><textarea id="${id}" name="${f.id}" rows="4" placeholder="${esc(f.placeholder ?? "")}">${esc(val)}</textarea>`;
  return `<label for="${id}">${esc(f.label)}</label><input id="${id}" name="${f.id}" type="${f.kind === "number" ? "number" : "text"}" inputmode="${f.kind === "number" ? "numeric" : "text"}" placeholder="${esc(f.placeholder ?? "")}" value="${esc(val)}">`;
}

function resultHtml(r: Assessment): string {
  const dots = (s: number) => `<span class="score s${s}" aria-label="${s} av 2">${"●".repeat(s)}${"○".repeat(2 - s)}</span>`;
  return `<section class="note result-box" aria-labelledby="h-res"><h3 id="h-res">Återkoppling: ${r.total} av ${r.max}</h3>
    ${r.reply?.length ? `<div class="result">${p(r.reply)}</div>` : ""}
    ${r.retell ? `<p><b>Återberättat.</b> ${esc(r.retell)}</p>` : ""}
    ${r.followUp ? `<p><b>Följdfråga.</b> ${esc(r.followUp)}</p>` : ""}
    <ul class="facts criteria">${r.criteria.map((c) => `<li>${dots(c.score)} <b>${esc(c.label)}.</b> ${esc(c.comment)}${c.quote ? `<br><span class="small">Gäller: ”${esc(c.quote)}”</span>` : ""}</li>`).join("")}</ul>
    <p><b>Härnäst.</b> ${esc(r.next)}</p></section>`;
}

const SOURCE_LABEL: Record<string, string> = { antagande: "antagande", "en persons utsaga": "utsaga", observerat: "observerat", avtalat: "avtalat", spelantagande: "spelets antagande" };

function taskHtml(t: Task, v: Extract<View, { v: "task" }>): string {
  const st = load()[t.id];
  const draft = st?.draft ?? {};
  const attempts = st?.attempts ?? [];
  const tried = attempts.length > 0;
  const pos = v.path ? `${v.path.indexOf(t.id) + 1} av ${v.path.length} · ` : "";
  const canHelp = t.guided || tried;
  const first = v.path && v.path.indexOf(t.id) === 0 && !tried;
  return `<p class="chapter-tag">${v.path ? "Träningsrunda · " : "Övning · "}${pos}cirka ${t.minutes} minuter</p>
    <h2 tabindex="-1">${esc(t.title)}</h2>
    ${first ? `<div class="note worked"><h3>Det här är träningsrundan</h3>
      <p><b>Vad du gör:</b> sex korta uppgifter om ett och samma kundbeslut. Du läser underlaget, svarar och låser svaret. Sedan får du återkoppling på ditt resonemang, och går vidare.</p>
      <p><b>Varför:</b> spelet kräver samma fyra saker hela tiden. Att se vem som bestämmer, räkna på kassan, ställa frågan som kan ändra beslutet och ge ett besked du kan hålla. Här övar du dem en i taget, innan du spelar.</p>
      <p><b>Poängen</b> säger hur väl du har motiverat svaret, inte om du ”vann”. Ingenting här påverkar säsongen. Vill du hellre spela på riktigt med stöd, välj Guidad start på startsidan.</p></div>` : ""}
    <p class="lead">${esc(t.goal)}</p>
    ${p(t.intro)}
    <section class="facts-box"><h3>Underlag</h3><ul class="facts">${t.facts.map((f) => `<li><span class="src src-${f.source.replace(/\s/g, "-")}">${esc(SOURCE_LABEL[f.source])}${f.who ? `, ${esc(f.who)}` : ""}</span> ${esc(f.text)}</li>`).join("")}</ul></section>
    <div class="row help">
      <button data-ex="show" ${canHelp ? "" : "disabled"}>Visa hur</button>
      <button data-ex="hint" ${canHelp ? "" : "disabled"}>Ge en ledtråd</button>
      ${tried ? `<button data-ex="example">Visa exemplen</button>` : ""}
      ${!t.guided && !tried ? `<span class="small">Försök själv först. Stödet öppnas efter ditt första försök.</span>` : ""}
    </div>
    ${v.shown.includes("show") ? `<div class="note worked"><h3>Så här kan det se ut</h3>${p(t.show)}</div>` : ""}
    ${v.shown.includes("hint") ? `<div class="note"><p><b>Ledtråd.</b> ${esc(t.hint)}</p></div>` : ""}
    ${v.shown.includes("example") ? `<div class="note"><h3>Två godtagbara svar</h3><ul class="facts">${t.examples.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><p class="small"><b>Vanligt missförstånd:</b> ${esc(t.misconception)}</p></div>` : ""}
    <form id="ex-form" data-task="${esc(t.id)}">
      ${t.fields.map((f) => fieldHtml(f, draft[f.id] ?? "", "ex")).join("")}
      <div class="row"><button class="primary" type="submit">${v.result ? "Lås det nya försöket" : "Lås svaret"}</button><span class="small">Utkastet sparas medan du skriver. Hjälpen ändrar inget i spelet.</span></div>
    </form>
    ${v.result ? resultHtml(v.result) : ""}
    ${attempts.length > 1 ? `<p class="small">Dina försök: ${attempts.map((a, i) => `${i + 1}: ${a.total} av ${a.max}${a.support !== "ingen" ? ` (${a.support})` : ""}`).join(" · ")}</p>` : ""}
    <div class="row">
      ${v.result ? nextButtons(t, v) : ""}
      <button class="ghost" data-ex="${v.path ? "leave" : "list"}">${v.path ? "Avsluta träningsrundan" : "Till övningarna"}</button>
    </div>`;
}

function nextButtons(t: Task, v: Extract<View, { v: "task" }>): string {
  const i = v.path ? v.path.indexOf(t.id) : -1;
  const next = v.path ? v.path[i + 1] : t.next;
  return next ? `<button class="primary" data-ex-next="${esc(next)}">Nästa: ${esc(anyTask(next)!.title)}</button>` : v.path ? `<button class="primary" data-ex="done">Klart. Se vad du gjort</button>` : "";
}

function listHtml(): string {
  const st = load();
  const row = (t: Task) => {
    const a = st[t.id]?.attempts ?? [];
    const best = a.length ? Math.max(...a.map((x) => x.total)) : null;
    return `<li><button class="choice" data-ex-open="${esc(t.id)}"><span><b>${esc(t.title)}</b><br><span class="small">${esc(t.goal)}</span></span><span class="cost">${t.minutes} min${best !== null ? ` · bäst ${best} av ${a[0].max}` : ""}</span></button></li>`;
  };
  const guided = ALL_TASKS.filter((t) => GUIDED_PATH.includes(t.id));
  const other = ALL_TASKS.filter((t) => !GUIDED_PATH.includes(t.id) && !t.id.startsWith("pitch-"));
  return `<h2 tabindex="-1">Övningar</h2>
    <p>Varje övning har ett lärandemål, ett underlag där det står var varje uppgift kommer ifrån, stöd i tre steg och återkoppling på ditt resonemang. Inget påverkar säsongen. Dina svar sparas bara i den här webbläsaren.</p>
    <div class="row"><button class="primary" data-ex="guided">Träningsrundan, cirka 25 minuter</button><button data-ex="handledare">För handledare</button><button data-ex="export">Ladda ned mina svar</button></div>
    <h3>Träningsrundan, steg för steg</h3><ul class="plain">${guided.map(row).join("")}</ul>
    <h3>Affärsidé, test och rekrytering</h3><ul class="plain">${other.map(row).join("")}</ul>
    <h3>Pitch till olika mottagare</h3><ul class="plain">${PITCH_TASKS.map(row).join("")}</ul>
    <h3>Byt perspektiv</h3><p class="small">Samma läge, en annan stol: klockan 16 i digitalspåret. I en pågående säsong finns knappen Byt perspektiv vid beskedet klockan 16 och vid fredagens möte.</p>
    <ul class="plain">${PERSPECTIVES.map((x) => `<li><button class="choice" data-ex-persp="${x.id}"><span><b>${esc(x.name)}</b>: ${esc(x.person)}<br><span class="small">${esc(x.goal)}</span></span></button></li>`).join("")}</ul>
    <div class="row"><button class="ghost" data-ex="leave">Tillbaka till startsidan</button></div>`;
}

function perspPickHtml(v: Extract<View, { v: "persp-pick" }>): string {
  return `<h2 tabindex="-1">Byt perspektiv</h2>
    <p class="lead">${esc(v.ctx.company)}. ${esc(v.ctx.situation)}</p>
    <p>Välj en stol. Du ser bara det den rollen ser, och gör rollens uppgift. Grundarens spel står still under tiden.</p>
    <ul class="plain">${PERSPECTIVES.map((x) => `<li><button class="choice" data-ex-persp="${x.id}"><span><b>${esc(x.name)}</b>: ${esc(x.person)}<br><span class="small">${esc(x.task)}</span></span></button></li>`).join("")}</ul>
    <div class="row"><button class="ghost" data-ex="${v.fromSeason ? "leave" : "list"}">${v.fromSeason ? "Tillbaka till grundaren" : "Till övningarna"}</button></div>`;
}

function perspHtml(v: Extract<View, { v: "persp" }>): string {
  const per = PERSPECTIVES.find((x) => x.id === v.id)!;
  const draft = load()[`persp-${per.id}`]?.draft ?? {};
  return `<p class="chapter-tag">Perspektiv · ${esc(per.name)}</p>
    <h2 tabindex="-1">${esc(per.person)}</h2>
    <p class="lead">${esc(v.ctx.company)}. ${esc(v.ctx.situation)}</p>
    <div class="two"><div class="note"><h3>Du ser</h3><p>${esc(per.sees)}</p></div><div class="note private"><h3>Du ser inte</h3><p>${esc(per.doesNotSee)}</p></div></div>
    <section class="facts-box"><h3>Underlag</h3><ul class="facts"><li>Kassa i dag: ${(v.ctx.cash / 100).toLocaleString("sv-SE")} kr.</li>${v.ctx.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
      ${v.ctx.options.length ? `<h4>Det som ligger på bordet</h4><ul class="facts">${v.ctx.options.map((o) => `<li>${esc(o)}</li>`).join("")}</ul>` : ""}</section>
    <p><b>Uppgift.</b> ${esc(per.task)}</p>
    <form id="ex-persp" data-persp="${per.id}">${per.fields.map((f) => fieldHtml(f, draft[f.id] ?? "", "px")).join("")}
      <div class="row"><button class="primary" type="submit">Lås svaret</button></div></form>
    ${v.result ? resultHtml(v.result) : ""}
    <div class="row"><button data-ex="persp-back">Byt till en annan stol</button><button class="ghost" data-ex="${v.fromSeason ? "leave" : "list"}">${v.fromSeason ? "Tillbaka till grundaren" : "Till övningarna"}</button></div>`;
}

function handledareHtml(): string {
  const st = load();
  return `<h2 tabindex="-1">För handledare</h2>
    <p class="lead">Lärandemål, bedömningsgrunder, vanliga missförstånd och upplägg för ett pass.</p>
    <section><h3>Två upplägg</h3>
      <p><b>25 minuter, enskilt.</b> Träningsrundan: vem bestämmer (3 min), kassan (4), en fråga till Petra (5), beskedet (5), vad drev utfallet (5), ny situation utan stöd (3).</p>
      <p><b>60–75 minuter, i grupp.</b> Träningsrundan enskilt (25). Parjämförelse (15): den ena läser upp sitt besked, den andra återberättar vad hen hörde innan hen ger synpunkter. Byt perspektiv (15): samma läge som investerare, ordförande, stödaktör eller coach. Gemensam genomgång (10–20): skriv först individuellt vad ni visste när ni valde. Jämför två olika välgrundade beslut, gärna med samma frö. Visa sedan vad som hände.</p>
      <p><b>Före och efter.</b> Före: kassaövningen utan att öppna stödet. Direkt efter: den nya situationen i livsmedel och en pitch till en ny mottagare. Efter en till två veckor: testloggen eller rekryteringen, utan påminnelse.</p></section>
    <section><h3>Varifrån kommer det här?</h3>
      <ul class="facts"><li><b>Forskning om lärande:</b> genomgångna exempel följda av egna problem, förklarande frågor och återkallning efter ett uppehåll (IES What Works Clearinghouse), formativ återkoppling som är konkret och användbar (Shute 2008), träning i att pröva idéer som hypoteser (Camuffo med flera).</li>
      <li><b>Praktiskt metodstöd:</b> affärsidéns frågor (Verksamt), kundintervjuer (NSF I-Corps), tydlig pitch (Y Combinator), strukturerad intervju med samma frågor och skala för alla (OPM).</li>
      <li><b>Spelantagande:</b> belopp, personer och utfall i scenerna är fiktiva. De är märkta ”spelets antagande” i underlaget.</li></ul>
      <p class="small">Om övningarna faktiskt förbättrar hur deltagare resonerar i nya situationer behöver prövas med deltagare.</p></section>
    <section><h3>Övningarna</h3>
      ${[...ALL_TASKS, ...PITCH_TASKS.filter((t) => t.id === "pitch-petra")].map((t) => {
        const a = st[t.id]?.attempts ?? [];
        return `<details><summary><b>${esc(t.title)}</b> · ${t.minutes} min · ${esc(t.entrecomp.join(", "))}</summary>
        <p><b>Lärandemål.</b> ${esc(t.goal)}</p>
        <p><b>Bedöms (0 saknas, 1 vagt, 2 konkret och belagt i scenen).</b> ${esc(t.assess({}).criteria.map((c) => c.label).join(", "))}.</p>
        <p><b>Vanligt missförstånd.</b> ${esc(t.misconception)}</p>
        <p><b>Två godtagbara svar.</b></p><ul class="facts">${t.examples.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        ${a.length ? `<p class="small">I den här webbläsaren: ${a.length} försök.</p>` : ""}</details>`;
      }).join("")}
      ${PERSPECTIVES.map((x) => `<details><summary><b>Perspektiv: ${esc(x.name)}</b> · ${esc(x.entrecomp.join(", "))}</summary><p><b>Lärandemål.</b> ${esc(x.goal)}</p><p><b>Uppgift.</b> ${esc(x.task)}</p><p><b>Bedöms.</b> ${esc(x.assess({}, DEFAULT_CONTEXT).criteria.map((c) => c.label).join(", "))}.</p></details>`).join("")}</section>
    <section><h3>Diskussionsfrågor</h3><ul class="facts">
      <li>Vad visste du när du valde, och vad trodde du?</li><li>Vilken fråga hade gjort det möjligt att ge ett bättre besked första gången?</li>
      <li>Vad i utfallet kom från ditt beslut, och vad kom från omvärlden?</li><li>Vem fick bestämma efter avtalet, och vad kunde den personen stoppa?</li>
      <li>Vad är ett bra nej, och vad är nästa steg efter det?</li></ul></section>
    <div class="row"><button class="ghost" data-ex="leave">Tillbaka till startsidan</button><button data-ex="list">Till övningarna</button></div>`;
}

export function exerciseView(): string {
  const v = view!;
  switch (v.v) {
    case "list": return listHtml();
    case "task": return taskHtml(anyTask(v.id)!, v);
    case "persp-pick": return perspPickHtml(v);
    case "persp": return perspHtml(v);
    case "handledare": return handledareHtml();
  }
}

function formAnswer(f: HTMLFormElement): Answer {
  const a: Answer = {};
  new FormData(f).forEach((val, k) => (a[k] = String(val).slice(0, 2000)));
  return a;
}

/** Spara utkastet medan spelaren skriver. */
export function exerciseInput(f: HTMLFormElement) {
  const id = f.id === "ex-form" ? f.dataset.task : f.id === "ex-persp" ? `persp-${f.dataset.persp}` : null;
  if (!id) return;
  const s = load();
  s[id] = { ...(s[id] ?? { attempts: [] }), draft: formAnswer(f) };
  persist(s);
}

export function exerciseSubmit(f: HTMLFormElement): boolean {
  if (!view) return false;
  if (f.id === "ex-form" && view.v === "task") {
    const t = anyTask(view.id)!;
    const a = formAnswer(f);
    const r = t.assess(a);
    const s = load();
    const support = view.shown.length ? view.shown.map((x) => ({ show: "visade hur", hint: "ledtråd", example: "exempel" })[x]).join(", ") : "ingen";
    s[t.id] = { draft: a, attempts: [...(s[t.id]?.attempts ?? []), { answer: a, support, total: r.total, max: r.max, at: new Date().toISOString() }] };
    persist(s);
    view = { ...view, result: r, round: view.round + 1 };
    return true;
  }
  if (f.id === "ex-persp" && view.v === "persp") {
    const per = PERSPECTIVES.find((x) => x.id === (view as Extract<View, { v: "persp" }>).id)!;
    const a = formAnswer(f);
    const r = per.assess(a, view.ctx);
    const s = load();
    const key = `persp-${per.id}`;
    s[key] = { draft: a, attempts: [...(s[key]?.attempts ?? []), { answer: a, support: "ingen", total: r.total, max: r.max, at: new Date().toISOString() }] };
    persist(s);
    view = { ...view, result: r };
    return true;
  }
  return false;
}

/** "render": rita om. "leave": lämna övningarna. "season": tillbaka till säsongen. null: klicket hörde inte hit. */
export function exerciseClick(el: HTMLElement): "render" | "leave" | null {
  if (!view) return null;
  const d = el.dataset;
  if (d.ex === "leave") { view = null; return "leave"; }
  if (d.ex === "list") { view = { v: "list" }; return "render"; }
  if (d.ex === "guided") { openGuided(); return "render"; }
  if (d.ex === "handledare") { view = { v: "handledare" }; return "render"; }
  if (d.exOpen) { view = { v: "task", id: d.exOpen, shown: [], round: 1 }; return "render"; }
  if (d.exNext && view.v === "task") { view = { v: "task", id: d.exNext, path: view.path, shown: [], round: 1 }; return "render"; }
  if (d.ex === "done") { view = { v: "list" }; return "render"; }
  if ((d.ex === "show" || d.ex === "hint" || d.ex === "example") && view.v === "task") {
    if (!view.shown.includes(d.ex)) view = { ...view, shown: [...view.shown, d.ex] };
    return "render";
  }
  if (d.exPersp) {
    const ctx = view.v === "persp-pick" || view.v === "persp" ? view.ctx : DEFAULT_CONTEXT;
    const fromSeason = view.v === "persp-pick" || view.v === "persp" ? view.fromSeason : false;
    view = { v: "persp", id: d.exPersp as PerspectiveId, ctx, fromSeason };
    return "render";
  }
  if (d.ex === "persp-back" && view.v === "persp") { view = { v: "persp-pick", ctx: view.ctx, fromSeason: view.fromSeason }; return "render"; }
  if (d.ex === "export") { exportAnswers(); return null; }
  return null;
}

function exportAnswers() {
  try {
    const url = URL.createObjectURL(new Blob([JSON.stringify(load(), null, 1)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "entreprenorskapslyftet-ovningar.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch {
    /* nedladdning går inte här */
  }
}

export { RECIPIENTS };
