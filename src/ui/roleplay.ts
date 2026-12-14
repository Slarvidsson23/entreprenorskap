/**
 * Rollövningen i webbläsaren. Solo: spelet spelar den andra parten. Par: två personer på samma
 * skärm, som lämnar över mellan sig så att var och en bara ser sitt eget underlag.
 */
import { formatKr } from "../engine/core";
import {
  type Assessment, type FounderNeed, type ObserverDecision,
  OBSERVER_CHOICES, BOARD_LIMITS, BOARD_REPORTS, BOARD_REVIEWS, type LivNeed, type LivReply, type Point, type RoleId,
  FOUNDER_NEED, LIV_NEED, OBSERVERS, POINTS, QUESTIONS, ROLE_NAMES, SHARED,
  forward, founderPolicy, livAnswer, privateCard, roleWorld, scoreAssessment, termsFor,
} from "../engine/roleplay";

const KEY = "entreprenorskapslyftet-v4-rollovning";

type Step = "intro" | "handover" | "underlag" | "fragor" | "bedomning" | "eget-beslut" | "forhandling" | "svar" | "framat" | "las-motpart" | "slut";

interface Round {
  role: RoleId; // spelarens roll i solo; grundarens plats i par
  point: Point | null;
  livReply: LivReply | null;
  livMissing: string | null; // i par: det Liv säger saknas
  founderFinal: "original" | "avsta" | null;
  deal: boolean | null;
  dealPoint: Point | null;
  obs?: ObserverDecision; // ett observerande perspektivs eget beslut
}

interface RP {
  seed: number;
  mode: "solo" | "par";
  step: Step;
  next: Step; // steget efter en överlämning
  turn: "grundare" | "liv"; // vem som har skärmen i par
  round: 1 | 2;
  rounds: Round[];
  asked: Record<string, string[]>;
  assess: Record<string, Assessment>;
  notes: Record<string, string>;
  swapped: boolean; // i omgång 2 i par har deltagarna bytt plats
  finalQuestion: string;
}

let rp: RP | null = null;

function persist() {
  try {
    if (rp) localStorage.setItem(KEY, JSON.stringify(rp));
    else localStorage.removeItem(KEY);
  } catch {
    /* övningen fungerar utan lagring */
  }
}
export function resumeRole(): boolean {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) rp = JSON.parse(raw);
  } catch {
    rp = null;
  }
  return !!rp;
}
export function hasSavedRole(): boolean {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
}
export function startRole(seed: number) {
  rp = {
    seed, mode: "solo", step: "intro", next: "underlag", turn: "grundare", round: 1,
    rounds: [], asked: {}, assess: {}, notes: {}, swapped: false, finalQuestion: "",
  };
  persist();
}
export function leaveRole() {
  rp = null;
  persist();
}

const esc = (x: string) => x.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const p = (xs: string[]) => xs.map((x) => `<p>${esc(x)}</p>`).join("");

/** Vilken roll som sitter vid skärmen just nu. */
function seat(): RoleId {
  const r = rp!;
  const cur = r.rounds[r.round - 1];
  if (r.mode === "solo") return cur.role;
  return r.turn === "grundare" ? "grundare" : "liv";
}
function key(role: RoleId) {
  return `${rp!.round}:${role}`;
}
function cur(): Round {
  return rp!.rounds[rp!.round - 1];
}

export function roleTitle(): string {
  return "Rollövning · Pengar, kontroll och nästa bevis";
}

export function roleView(): string {
  const r = rp!;
  const w = roleWorld(r.seed);
  const head = `<p class="chapter-tag">Rollövning · omgång ${r.round} av 2${r.mode === "par" ? " · två spelare" : ""}</p>`;
  switch (r.step) {
    case "intro":
      return `${head}<h2 tabindex="-1">Pengar, kontroll och nästa bevis</h2>
        <p>Ett möte ur medicintekniks kapitel 3. Liv Noréns syndikat erbjuder 1,5 miljoner kronor mot en plats i styrelsen och vetorätt. Övningen tar ungefär 15 minuter.</p>
        <p>Du får ett eget underlag, ställer två frågor, låser en bedömning, förhandlar om en punkt och ser vad som händer de följande 90 dagarna. Sedan byter du roll och spelar om samma läge.</p>
        <form id="rp-intro">
        <fieldset class="q"><legend>Hur spelar ni?</legend>
          <label class="opt"><input type="radio" name="mode" value="solo" checked> <span>En spelare. Spelet spelar den andra parten.</span></label>
          <label class="opt"><input type="radio" name="mode" value="par"> <span>Två spelare på samma skärm: en grundare och en Liv. Ni lämnar över mellan stegen.</span></label></fieldset>
        <fieldset class="q"><legend>Din roll, om du spelar ensam</legend>
          ${(["grundare", "liv", ...OBSERVERS] as RoleId[]).map((id, i) => `<label class="opt"><input type="radio" name="role" value="${id}" ${i === 0 ? "checked" : ""}> <span><b>${esc(ROLE_NAMES[id])}</b>${OBSERVERS.includes(id) ? ". Du följer mötet, fattar ett eget beslut och ser vad det ledde till." : ". Du förhandlar."}</span></label>`).join("")}</fieldset>
        <div class="row"><button class="primary" type="submit">Börja</button><button type="button" class="ghost" data-rp="leave">Tillbaka till startsidan</button></div></form>`;
    case "handover": {
      const to = r.turn === "grundare" ? "grundaren" : "Liv";
      return `${head}<h2 tabindex="-1">Lämna över till ${to}</h2>
        <p>${r.turn === "grundare" ? "Liv" : "Grundaren"} tittar bort. Det som kommer nu är bara för ${to}.</p>
        <div class="row"><button class="primary" data-rp="taken">Jag är ${to}. Visa mitt underlag.</button></div>`;
    }
    case "underlag": {
      const role = seat();
      return `${head}<h2 tabindex="-1">Ditt underlag: ${esc(ROLE_NAMES[role])}</h2>
        <section><h3>Det alla vet</h3>${p(SHARED)}</section>
        <section class="note private"><h3>Bara för dig</h3>${p(privateCard(role, w))}</section>
        ${r.swapped && r.round === 2 ? `<section class="note"><h3>Det den andra sidan visste i omgång 1</h3>${p(privateCard(role === "grundare" ? "liv" : "grundare", w))}</section>` : ""}
        <div class="row"><button class="primary" data-rp="to-fragor">Ställ två frågor</button></div>`;
    }
    case "fragor": {
      const role = seat();
      const asked = r.asked[key(role)] ?? [];
      const answered = QUESTIONS.filter((q) => asked.includes(q.id));
      return `${head}<h2 tabindex="-1">Två frågor innan du bestämmer dig</h2>
        <p>Du har tid för två meningsfulla frågor. Välj dem som skulle ändra ditt besked mest.</p>
        ${answered.map((q) => `<div class="result"><p class="when">${esc(q.text)}</p><p>${esc(q.answer(w, role))}</p></div>`).join("")}
        ${asked.length < 2 ? `<div class="choices">${QUESTIONS.filter((q) => !asked.includes(q.id)).map((q) => `<button class="choice" data-rp-ask="${q.id}"><span>${esc(q.text)}</span><span class="cost">${2 - asked.length} kvar</span></button>`).join("")}</div>` : ""}
        <div class="row"><button class="${asked.length >= 2 ? "primary" : ""}" data-rp="to-bedomning">${asked.length >= 2 ? "Lås din bedömning" : "Hoppa över och lås din bedömning"}</button></div>`;
    }
    case "bedomning": {
      const role = seat();
      const other = role === "liv" ? "grundaren" : "Liv";
      const limits: [string, string][] = role === "liv"
        ? (Object.keys(FOUNDER_NEED) as FounderNeed[]).map((k) => [k, FOUNDER_NEED[k]])
        : (Object.keys(LIV_NEED) as LivNeed[]).map((k) => [k, LIV_NEED[k]]);
      const task = OBSERVERS.includes(role) ? privateCard(role, w)[privateCard(role, w).length - 1] : null;
      return `${head}<h2 tabindex="-1">Lås din bedömning</h2>
        <p>Det du skriver nu kan du inte ändra i den här omgången. Efter 90 dagar jämförs det med utfallet.</p>
        <form id="rp-assess">
        <fieldset class="q"><legend>Vad är den viktigaste osäkerheten?</legend>
          ${[["test", "Om den kliniska utvärderingen håller"], ["kassa", "Om pengarna kommer i tid"], ["kontroll", "Vem som får bestämma efter avtalet"], ["team", "Om teamet orkar leverera"]].map(([v, l]) => `<label class="opt"><input type="radio" name="uncertainty" value="${v}" required> <span>${esc(l)}</span></label>`).join("")}</fieldset>
        <fieldset class="q"><legend>Vad skulle ändra ditt beslut?</legend>
          ${[["utvardering", "Ett godkänt resultat i den kliniska utvärderingen"], ["etapper", "Att pengarna kommer i etapper"], ["insyn", "Att investeraren bara får insyn, inte veto"], ["tid", "Mer tid innan kassan tar slut"]].map(([v, l]) => `<label class="opt"><input type="radio" name="changer" value="${v}" required> <span>${esc(l)}</span></label>`).join("")}</fieldset>
        <fieldset class="q"><legend>${OBSERVERS.includes(role) ? "Vad tror du att Liv inte kan släppa?" : `Vad tror du att ${other} inte kan släppa?`}</legend>
          ${limits.map(([v, l]) => `<label class="opt"><input type="radio" name="otherLimit" value="${v}" required> <span>${esc(l)}</span></label>`).join("")}
          <label class="opt"><input type="radio" name="otherLimit" value="vet-inte"> <span>Jag vet inte</span></label></fieldset>
        ${task ? `<label for="rp-note" class="small">${esc(task)}</label><textarea id="rp-note" name="note" rows="4"></textarea>` : ""}
        <div class="row"><button class="primary" type="submit">Lås bedömningen</button></div></form>`;
    }
    case "eget-beslut": {
      const role = seat();
      const def = OBSERVER_CHOICES[role]!;
      const radio = (name: string, opts: readonly (readonly [string, string])[]) => opts.map(([v, l], i) => `<label class="opt"><input type="radio" name="${name}" value="${v}" ${i === 0 ? "" : ""} required> <span>${esc(l)}</span></label>`).join("");
      return `${head}<h2 tabindex="-1">Ditt beslut: ${esc(ROLE_NAMES[role])}</h2>
        <p>Mötet mellan grundaren och Liv pågår. Ditt beslut gäller oavsett hur det går, och du ser följderna efter 90 dagar.</p>
        <form id="rp-obs">
        ${role === "styrelse"
          ? `<fieldset class="q"><legend>Vd:s beloppsgräns utan styrelsebeslut</legend>${radio("limit", BOARD_LIMITS)}</fieldset>
             <fieldset class="q"><legend>När ska vd rapportera?</legend>${radio("report", BOARD_REPORTS)}</fieldset>
             <fieldset class="q"><legend>När ska beslutet prövas om?</legend>${radio("review", BOARD_REVIEWS)}</fieldset>`
          : `<fieldset class="q"><legend>${esc(def.question)}</legend>${def.options.map((o) => `<label class="opt"><input type="radio" name="choice" value="${o.id}" required> <span><b>${esc(o.label)}</b><br><span class="small">${esc(o.detail)}</span></span></label>`).join("")}</fieldset>`}
        <div class="row"><button class="primary" type="submit">Fatta beslutet</button></div></form>`;
    }
    case "forhandling": {
      const role = seat();
      if (role === "grundare") {
        return `${head}<h2 tabindex="-1">Förhandla om en punkt</h2>
          <p>Du har tid att ta upp en sak med Liv. Välj den som betyder mest för dig. Liv kan säga nej och förklara vad som saknas.</p>
          <div class="choices">
          ${(Object.keys(POINTS) as (keyof typeof POINTS)[]).map((k) => `<button class="choice" data-rp-point="${k}"><span>${esc(POINTS[k].label)}<span class="why" style="color:var(--muted)">${esc(POINTS[k].terms)}</span></span></button>`).join("")}
          <button class="choice" data-rp-point="original"><span>Ta erbjudandet som det står</span><span class="cost">styrelseplats och veto</span></button>
          <button class="choice" data-rp-point="avsta"><span>Avstå och finansiera på annat sätt</span><span class="cost">Almi, borgen</span></button></div>`;
      }
      // Liv, eller en observatör som ser datorns grundare.
      const c = cur();
      const pt = c.point!;
      const proposal = pt === "original" ? "tar erbjudandet som det står" : pt === "avsta" ? "avstår" : `vill ändra en punkt: ${POINTS[pt].label.toLowerCase()}`;
      return `${head}<h2 tabindex="-1">Grundaren ${esc(proposal)}</h2>
        ${pt !== "original" && pt !== "avsta" ? `<p>${esc(POINTS[pt].terms)}</p>` : ""}
        <div class="choices">
          <button class="choice" data-rp-reply="ja"><span>Säg ja</span><span class="cost">avtalet skrivs om</span></button>
          <button class="choice" data-rp-reply="nej-ursprungligt"><span>Säg nej och håll fast vid ursprungliga villkor</span><span class="cost">grundaren väljer</span></button>
          <button class="choice" data-rp-reply="nej-avsta"><span>Säg nej och avsluta förhandlingen</span><span class="cost">syndikatet möts om sex veckor</span></button></div>
        ${r.mode === "par" ? `<form id="rp-missing"><label for="rp-miss" class="small">Om du säger nej: vad saknas för syndikatet? Grundaren får läsa det.</label><textarea id="rp-miss" rows="2"></textarea></form>` : ""}`;
    }
    case "svar": {
      const c = cur();
      const role = seat();
      if (role === "liv") {
        return `${head}<h2 tabindex="-1">Grundarens svar</h2><div class="result"><p>${esc(c.livMissing ?? "")}</p></div>
          <div class="row"><button class="primary" data-rp="to-framat">Spola fram 90 dagar</button></div>`;
      }
      const ans = c.livReply === "ja" ? { accepted: true, reason: "– Det kan jag försvara inför syndikatet. Vi skriver om avtalet." } : { accepted: false, reason: c.livMissing ? `– ${c.livMissing}` : "– Det räcker inte för syndikatet." };
      return `${head}<h2 tabindex="-1">Livs svar</h2>
        <div class="result"><p>${esc(ans.reason)}</p></div>
        ${ans.accepted || role !== "grundare" ? `<div class="row"><button class="primary" data-rp="to-framat">Spola fram 90 dagar</button></div>` : `<p>Liv står fast vid de ursprungliga villkoren: styrelseplats och vetorätt över budget, anställningar och nästa runda.</p>
          <div class="choices"><button class="choice" data-rp-final="original"><span>Ta erbjudandet som det står</span></button>
          <button class="choice" data-rp-final="avsta"><span>Avstå. Sök Almis lån och verifieringsmedel</span><span class="cost">borgen 200 000 kr</span></button></div>`}`;
    }
    case "framat":
      return framat(head);
    case "las-motpart":
      return `${head}<h2 tabindex="-1">Läs den andra sidans underlag</h2>
        <section class="note"><h3>Grundarens kort</h3>${p(privateCard("grundare", w))}</section>
        <section class="note"><h3>Livs kort</h3>${p(privateCard("liv", w))}</section>
        <p>I omgång 2 byter ni roll och spelar om samma läge. Ni får revidera er bedömning.</p>
        <div class="row"><button class="primary" data-rp="round2">Börja omgång 2</button></div>`;
    case "slut":
      return slut(head);
  }
}

function framat(head: string): string {
  const r = rp!;
  const w = roleWorld(r.seed);
  const c = cur();
  const f = forward(termsFor(c.dealPoint ?? "avsta", !!c.deal), w, c.obs);
  const role = r.mode === "solo" ? c.role : "grundare";
  const a = r.assess[key(r.mode === "solo" ? role : "grundare")];
  const b = r.mode === "par" ? r.assess[key("liv")] : null;
  const score = (who: RoleId, x: Assessment | undefined) => {
    if (!x) return "";
    const s = scoreAssessment(who, x, w);
    return `<li><b>${esc(ROLE_NAMES[who])}:</b> ${x.otherLimit === "vet-inte" ? "du visste inte" : s.hit ? "du läste den andra sidan rätt" : "du läste den andra sidan fel"}. Den andra sidan kunde inte släppa ${esc(s.truth)}.</li>`;
  };
  const dealText = c.deal ? (c.dealPoint === "original" ? "Avtal på Livs ursprungliga villkor." : `Avtal: ${POINTS[c.dealPoint as keyof typeof POINTS].label.toLowerCase()}.`) : "Ingen affär.";
  const last = f.cash[f.cash.length - 1].balance;
  const low = f.cash.reduce((m, x) => (x.balance < m.balance ? x : m), f.cash[0]);
  return `${head}<h2 tabindex="-1">90 dagar senare</h2>
    <p class="lead">${esc(dealText)}</p>
    <section class="note"><h3>Mötet</h3><ul class="facts">
      <li>Grundaren tog upp: ${esc(c.point === "original" ? "inget, tog erbjudandet som det stod" : c.point === "avsta" ? "inget, avstod" : POINTS[c.point as keyof typeof POINTS].label.toLowerCase())}.</li>
      ${c.point !== "original" && c.point !== "avsta" ? `<li>Liv svarade ${c.livReply === "ja" ? "ja" : "nej"}.${c.livMissing ? ` ${esc(c.livMissing)}` : ""}</li>` : ""}
      ${c.founderFinal ? `<li>Grundaren ${c.founderFinal === "original" ? "tog de ursprungliga villkoren" : "avstod"}.</li>` : ""}</ul></section>
    <ol class="letter">${f.events.map((e) => `<li><p class="when">Dag ${e.day}</p><p>${esc(e.text)}${e.amount ? ` <b>${formatKr(e.amount, { sign: true })}</b>` : ""}</p></li>`).join("")}</ol>
    <div class="facts-grid">
      <div><span class="k">Kassa dag 90</span><span class="v">${formatKr(last)}</span></div>
      <div><span class="k">Lägst</span><span class="v">${formatKr(low.balance)}, dag ${low.day}</span></div>
      <div><span class="k">Grundarna äger</span><span class="v">${(f.founders / 10000).toLocaleString("sv-SE")} %</span></div>
    </div>
    <section class="note"><h3>När avtalet användes</h3><p>${esc(f.rightUsed)}</p></section>
    ${c.obs ? `<section class="note private"><h3>Ditt beslut</h3><p><b>${esc(f.verdict)}</b></p>${f.personal.map((x) => `<p>${esc(x)}</p>`).join("")}</section>` : ""}
    <section><h3>Bedömningen du låste</h3><ul class="facts">${score(r.mode === "solo" ? role : "grundare", a)}${b ? score("liv", b) : ""}</ul>
      ${r.mode === "solo" && OBSERVERS.includes(role) ? `<p class="small">Din uppgift: ${esc(r.notes[key(role)] || "inget skrivet")}</p>` : ""}</section>
    <div class="row">${r.round === 1 ? `<button class="primary" data-rp="swap">Byt roll och spela om samma läge</button>` : `<button class="primary" data-rp="to-slut">Avsluta övningen</button>`}</div>`;
}

function slut(head: string): string {
  const r = rp!;
  const w = roleWorld(r.seed);
  const rows = r.rounds.map((c, i) => {
    const f = forward(termsFor(c.dealPoint ?? "avsta", !!c.deal), w, c.obs);
    return `<tr><td>Omgång ${i + 1}</td><td>${esc(r.mode === "solo" ? ROLE_NAMES[c.role] : i === 0 ? "Som i början" : "Bytta roller")}</td><td>${esc(c.deal ? (c.dealPoint === "original" ? "ursprungliga villkor" : POINTS[c.dealPoint as keyof typeof POINTS].label.split(":")[0].toLowerCase()) : "ingen affär")}</td><td class="num">${formatKr(f.cash[f.cash.length - 1].balance)}</td><td>${(f.founders / 10000).toLocaleString("sv-SE")} %</td></tr>`;
  });
  return `${head}<h2 tabindex="-1">Vilken fråga hade gjort det möjligt att ge ett bättre besked första gången?</h2>
    <div class="scroll"><table class="stack"><thead><tr><th>Omgång</th><th>Roll</th><th>Avtal</th><th class="num">Kassa dag 90</th><th>Grundarna äger</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>
    <p>Liv kunde inte släppa ${esc(LIV_NEED[w.livNeed])}. Grundaren kunde inte släppa ${esc(FOUNDER_NEED[w.founderNeed])}.</p>
    <form id="rp-final"><label for="rp-q">Skriv frågan. Den sparas bara i den här webbläsaren.</label><textarea id="rp-q" rows="3">${esc(r.finalQuestion)}</textarea>
    <div class="row"><button class="primary" type="submit">Spara frågan</button><button type="button" data-rp="again">Spela ett nytt läge</button><button type="button" class="ghost" data-rp="leave">Tillbaka till startsidan</button></div>
    <p id="rp-status" class="small" role="status"></p></form>
    <section class="note"><h3>Att titta efter</h3><ul class="facts">
      <li><b>Ekonomisk realism:</b> när kom kapitalet, vilket arbete finansierade det och vad flyttade likviddagen?</li>
      <li><b>Rollförståelse:</b> vem fattade nästa beslut, och vilka uppgifter saknade den andra rollen?</li>
      <li><b>Omprövning:</b> vilket bevis ändrade beskedet i omgång 2, eller motiverade att avstå?</li></ul></section>`;
}

/** Spelets drag när datorn spelar den andra parten. */
function computerMoves() {
  const r = rp!;
  const c = cur();
  const w = roleWorld(r.seed);
  if (r.mode !== "solo") return;
  if (c.role === "grundare" && c.point && c.livReply === null) {
    const a = livAnswer(c.point, w);
    if (c.point === "avsta") { c.deal = false; c.dealPoint = "avsta"; c.livReply = "nej-avsta"; return; }
    c.livReply = a.accepted ? "ja" : "nej-ursprungligt";
    c.livMissing = a.accepted ? null : a.reason.replace(/^– /, "");
    if (a.accepted) { c.deal = true; c.dealPoint = c.point; }
  }
  if (c.role !== "grundare" && c.point === null) {
    c.point = founderPolicy(w).point;
  }
  if (OBSERVERS.includes(c.role) && c.livReply === null && c.point) {
    const a = livAnswer(c.point, w);
    c.livReply = a.accepted ? "ja" : "nej-ursprungligt";
    c.livMissing = a.accepted ? null : a.reason.replace(/^– /, "");
    if (a.accepted) { c.deal = true; c.dealPoint = c.point; }
    else {
      const fp = founderPolicy(w);
      c.founderFinal = fp.acceptsOriginal ? "original" : "avsta";
      c.deal = fp.acceptsOriginal;
      c.dealPoint = fp.acceptsOriginal ? "original" : "avsta";
    }
  }
}

function go(step: Step) {
  rp!.step = step;
  persist();
}

/** Hanterar klick i övningen. Returnerar true om klicket hörde hit. */
export function roleClick(el: HTMLElement): "render" | "leave" | null {
  if (!rp) return null;
  const d = el.dataset;
  const r = rp;
  if (d.rp === "leave") { leaveRole(); return "leave"; }
  if (d.rp === "taken") { go(r.next); return "render"; }
  if (d.rp === "to-fragor") { go("fragor"); return "render"; }
  if (d.rpAsk) {
    const k = key(seat());
    const list = (r.asked[k] ??= []);
    if (list.length < 2 && !list.includes(d.rpAsk)) list.push(d.rpAsk);
    persist();
    return "render";
  }
  if (d.rp === "to-bedomning") { go("bedomning"); return "render"; }
  if (d.rpPoint) {
    const c = cur();
    c.point = d.rpPoint as Point;
    if (r.mode === "solo") {
      computerMoves();
      go(c.point === "avsta" ? "framat" : "svar");
    } else if (c.point === "avsta" || c.point === "original") {
      c.deal = c.point === "original";
      c.dealPoint = c.point;
      c.livReply = c.point === "original" ? "ja" : "nej-avsta";
      go("framat");
    } else {
      r.turn = "liv";
      r.next = "forhandling";
      go("handover");
    }
    return "render";
  }
  if (d.rpReply) {
    const c = cur();
    c.livReply = d.rpReply as LivReply;
    if (r.mode === "par") c.livMissing = (document.getElementById("rp-miss") as HTMLTextAreaElement | null)?.value.trim() || null;
    const w = roleWorld(r.seed);
    if (c.livReply === "ja") { c.deal = true; c.dealPoint = c.point; }
    else if (c.livReply === "nej-avsta") { c.deal = false; c.dealPoint = "avsta"; }
    else if (r.mode === "solo") {
      // Datorns grundare väljer mellan ursprungliga villkor och att avstå.
      const fp = founderPolicy(w);
      c.founderFinal = fp.acceptsOriginal ? "original" : "avsta";
      c.deal = fp.acceptsOriginal;
      c.dealPoint = fp.acceptsOriginal ? "original" : "avsta";
      c.livMissing = `Grundaren: ${fp.why} ${fp.acceptsOriginal ? "Grundaren tar de ursprungliga villkoren." : "Grundaren avstår."}`;
    } else {
      r.turn = "grundare";
      r.next = "svar";
      go("handover");
      return "render";
    }
    go(r.mode === "solo" && c.livReply === "nej-ursprungligt" ? "svar" : "framat");
    return "render";
  }
  if (d.rpFinal) {
    const c = cur();
    c.founderFinal = d.rpFinal as "original" | "avsta";
    c.deal = c.founderFinal === "original";
    c.dealPoint = c.founderFinal;
    go("framat");
    return "render";
  }
  if (d.rp === "to-framat") { go("framat"); return "render"; }
  if (d.rp === "swap") {
    if (r.mode === "par") { r.swapped = true; go("las-motpart"); return "render"; }
    const prev = cur().role;
    const role: RoleId = prev === "grundare" ? "liv" : prev === "liv" ? "grundare" : prev; // observatörer behåller sin roll, men ser omgång 2 med nya bedömningar
    r.round = 2;
    r.rounds.push({ role, point: null, livReply: null, livMissing: null, founderFinal: null, deal: null, dealPoint: null });
    go("underlag");
    return "render";
  }
  if (d.rp === "round2") {
    r.round = 2;
    r.rounds.push({ role: "grundare", point: null, livReply: null, livMissing: null, founderFinal: null, deal: null, dealPoint: null });
    // I omgång 2 sitter den som var Liv som grundare. Grundarens plats börjar.
    r.turn = "grundare";
    r.next = "underlag";
    go("handover");
    return "render";
  }
  if (d.rp === "to-slut") { go("slut"); return "render"; }
  if (d.rp === "again") { startRole(((r.seed * 48271) % 2147483647) || 1); return "render"; }
  return null;
}

export function roleSubmit(f: HTMLFormElement): boolean {
  if (!rp) return false;
  const r = rp;
  const fd = new FormData(f);
  if (f.id === "rp-intro") {
    r.mode = (fd.get("mode") as "solo" | "par") ?? "solo";
    const role = (fd.get("role") as RoleId) ?? "grundare";
    r.rounds = [{ role: r.mode === "par" ? "grundare" : role, point: null, livReply: null, livMissing: null, founderFinal: null, deal: null, dealPoint: null }];
    if (r.mode === "par") { r.turn = "grundare"; r.next = "underlag"; go("handover"); }
    else go("underlag");
    return true;
  }
  if (f.id === "rp-assess") {
    const role = seat();
    r.assess[key(role)] = { uncertainty: fd.get("uncertainty") as Assessment["uncertainty"], changer: String(fd.get("changer")), otherLimit: (fd.get("otherLimit") as Assessment["otherLimit"]) ?? "vet-inte" };
    const note = fd.get("note");
    if (note) r.notes[key(role)] = String(note).slice(0, 1000);
    if (r.mode === "par" && r.turn === "grundare" && !r.assess[key("liv")]) {
      r.turn = "liv";
      r.next = "underlag";
      go("handover");
    } else if (r.mode === "par") {
      r.turn = "grundare";
      r.next = "forhandling";
      go("handover");
    } else {
      computerMoves();
      go(OBSERVERS.includes(cur().role) ? "eget-beslut" : "forhandling");
    }
    return true;
  }
  if (f.id === "rp-obs") {
    const c = cur();
    c.obs = c.role === "styrelse"
      ? { role: "styrelse", choice: "beslut", limit: String(fd.get("limit") ?? "100000"), report: String(fd.get("report") ?? "30"), review: String(fd.get("review") ?? "inget") }
      : { role: c.role, choice: String(fd.get("choice") ?? "") };
    go("framat");
    return true;
  }
  if (f.id === "rp-final") {
    r.finalQuestion = String((document.getElementById("rp-q") as HTMLTextAreaElement).value).slice(0, 1000);
    persist();
    const st = document.getElementById("rp-status");
    if (st) st.textContent = "Frågan är sparad i den här webbläsaren.";
    return false;
  }
  return false;
}
