// Margit i gränssnittet: knappen, berättelsen och handledningen i den guidade starten.
// Inget här påverkar simuleringen. Hur många gånger spelaren har frågat sparas per genomspel.
import { anecdoteFor, guideFor, LAST_AFTER, LAST_STORY, OPENERS, type Anecdote, type Guide, type Theme } from "../engine/mentor";

const esc = (x: string) => x.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export interface Memory {
  total: number;
  byTheme: Record<string, number>;
  seen: string[]; // tillfällen då Margit redan har hört av sig själv
  last: boolean; // har den sista historien berättats?
}

export function readMemory(raw: Record<string, string> | undefined): Memory {
  try {
    const m = JSON.parse(raw?.m ?? "{}");
    return { total: Number(m.total) || 0, byTheme: m.byTheme ?? {}, seen: Array.isArray(m.seen) ? m.seen : [], last: !!m.last };
  } catch {
    return { total: 0, byTheme: {}, seen: [], last: false };
  }
}

export const writeMemory = (m: Memory): Record<string, string> => ({ m: JSON.stringify(m) });

/** Nästa historia för temat. Efter LAST_AFTER historier kommer den sista, en gång. */
export function nextAnecdote(m: Memory, theme: Theme, chapter: number): { a: Anecdote; opener: string; memory: Memory; isLast: boolean } {
  const isLast = !m.last && m.total >= LAST_AFTER;
  const n = m.byTheme[theme] ?? 0;
  const a = isLast ? LAST_STORY : anecdoteFor(theme, n, chapter - 1);
  const opener = OPENERS[(m.total + chapter) % OPENERS.length];
  const memory: Memory = {
    total: m.total + 1,
    byTheme: isLast ? m.byTheme : { ...m.byTheme, [theme]: n + 1 },
    seen: m.seen,
    last: m.last || isLast,
  };
  return { a, opener, memory, isLast };
}

export function anecdoteHtml(a: Anecdote, opener: string, isLast: boolean): string {
  return `<aside class="margit" aria-labelledby="margit-h">
    <p class="margit-who">${esc(opener)}</p>
    <h3 id="margit-h">${esc(a.title)}</h3>
    ${a.text.map((t) => `<p>${esc(t)}</p>`).join("")}
    ${isLast ? `<p class="small"><b>Raritet:</b> Margits sista historia. Den finns nu i samlingen på startsidan.</p>` : ""}
    <details><summary>Vad menar hon?</summary><p>${esc(a.means)}</p></details>
    <div class="row"><button class="small-btn" data-act="margit-more">Fråga igen</button><button class="small-btn ghost" data-act="margit-close">Tack, Margit</button></div>
  </aside>`;
}

export function margitButton(): string {
  return `<p class="mentor-row"><button class="small-btn margit-btn" data-act="margit">Fråga Margit</button></p>`;
}

export function guideHtml(g: Guide): string {
  return `<div class="guide" role="note" aria-label="Handledning">
    <p class="guide-h">Margit går bredvid dig. Här talar hon klarspråk.</p>
    <dl><dt>Gör nu</dt><dd>${esc(g.gora)}</dd><dt>Varför</dt><dd>${esc(g.varfor)}</dd><dt>Titta efter</dt><dd>${esc(g.titta)}</dd></dl>
    <button class="small-btn ghost" data-act="guide-off">Stäng av handledningen</button>
  </div>`;
}

export { guideFor };
