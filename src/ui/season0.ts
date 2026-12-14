// Säsong 0 i gränssnittet: en scen i taget, sedan grundarkortet. Valen sparas som utkast tills
// spelaren börjar säsong 1. Då blir de en del av sparfilen.
import { SEASON0, nextScene, optionsFor, originOf } from "../engine/origin";
import { formatKr, kr } from "../engine/core";
import { LIFE } from "../engine/common";

const esc = (x: string) => x.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const p = (lines: string[]) => lines.map((l) => `<p${l.startsWith("–") ? ' class="line"' : ""}>${esc(l)}</p>`).join("");

export interface S0State {
  picks: Record<string, string>;
  last: string | null; // scenen som just valdes, för att visa vad som hände
}

/** Ta bort val som inte längre går ihop med tidigare val, till exempel hundrastgården utan hund. */
export function clean(picks: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of SEASON0) {
    const v = picks[s.id];
    if (v === undefined) break;
    if (!optionsFor(s, out).some((o) => o.id === v)) break;
    out[s.id] = v;
  }
  return out;
}

export function season0View(st: S0State): string {
  const scene = nextScene(st.picks);
  const done = SEASON0.filter((s) => s.id in st.picks).length;
  const lastScene = st.last ? SEASON0.find((s) => s.id === st.last) : null;
  const lastOpt = lastScene ? lastScene.options.find((o) => o.id === st.picks[lastScene.id]) : null;
  const result = lastScene && lastOpt
    ? `<div class="result" role="status"><p class="when">${esc(lastScene.when)} · ${esc(lastOpt.label)}</p>${p(lastOpt.text)}<p class="carry"><b>Det här tar du med dig:</b> ${esc(lastOpt.carry)}</p></div>`
    : "";
  const progress = `<p class="chapter-tag">Säsong 0 · Innan bolaget · ${scene ? `scen ${done + 1} av ${SEASON0.length}` : "klart"}</p>`;
  const back = done ? `<button class="small-btn ghost" data-act="s0-back">Ändra förra valet</button>` : "";
  if (!scene) {
    const o = originOf(st.picks);
    return `${progress}${result}<h2 tabindex="-1">Ditt grundarkort</h2>
      <p class="lead">Det här är du när vecka 1 börjar. Allt på kortet följer med in i säsong 1.</p>
      <dl class="origin-card">${o.card.map((c) => `<dt>${esc(c.scene)}</dt><dd><b>${esc(c.label)}.</b> ${esc(c.carry)}</dd>`).join("")}</dl>
      <p class="small">Hushållets buffert när vecka 1 börjar: ${esc(formatKr(kr(bufferOf(st.picks))))}.</p>
      <div class="row"><button class="primary" data-act="s0-begin">Börja säsong 1</button>${back}<button class="ghost" data-act="s0-leave">Till startsidan</button></div>`;
  }
  return `${progress}${result}
    <h2 tabindex="-1">${esc(scene.title)}</h2>
    <p class="when">${esc(scene.when)}</p>
    ${p(scene.text(st.picks))}
    <h3>${esc(scene.question)}</h3>
    <div class="choices">${optionsFor(scene, st.picks).map((o) => `<button class="choice" data-s0="${esc(o.id)}"><span>${esc(o.label)}</span></button>`).join("")}</div>
    <div class="row">${back}<button class="small-btn ghost" data-act="s0-leave">Spara och gå till startsidan</button></div>`;
}

function bufferOf(picks: Record<string, string>): number {
  const o = originOf(picks);
  return LIFE[o.life].privateCash + o.household;
}

/** Välj ett alternativ i den scen som väntar. */
export function choose(st: S0State, id: string): S0State {
  const scene = nextScene(st.picks);
  if (!scene || !optionsFor(scene, st.picks).some((o) => o.id === id)) return st;
  return { picks: { ...st.picks, [scene.id]: id }, last: scene.id };
}

export function back(st: S0State): S0State {
  const done = SEASON0.filter((s) => s.id in st.picks);
  if (!done.length) return st;
  const picks = { ...st.picks };
  delete picks[done[done.length - 1].id];
  return { picks, last: null };
}
