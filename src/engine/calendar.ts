/**
 * Spelets enda kalender. Ett kapitel är dag 0–14. Dag 0 är torsdag i säsongsvecka 2k−1,
 * och dag 14 är torsdagen två veckor senare, säsongsvecka 2k+1. Nästa kapitel börjar
 * klockan 13.48 samma torsdag, alltså är dag 14 i kapitel k samma dag som dag 0 i kapitel k+1.
 */
import { chapterInfo, firstWeek } from "./season";
import { dayName } from "./sim";

export type ClockPhase = "start" | "preboard" | "board" | "blocks" | "predict1" | "decide" | "day" | "crisis" | "request" | "warning" | "predict2" | "deal" | "end" | "result";

/** Säsongsveckan för en dag i ett kapitel. Veckan börjar på måndag. */
export function seasonWeek(chapter: number, day: number): number {
  return firstWeek(chapter) + Math.floor((day + 3) / 7);
}

/** Torsdagens klockslag medan grundaren använder blocken före 16.00. */
const BLOCK_TIMES = ["14.30", "15.00", "15.30", "16.00"];

const FIXED: Partial<Record<ClockPhase, { day: number; time: string }>> = {
  preboard: { day: 0, time: "13.48" },
  board: { day: 0, time: "14.00" },
  predict1: { day: 0, time: "15.55" },
  decide: { day: 0, time: "16.00" },
  predict2: { day: 8, time: "09.00" },
  deal: { day: 8, time: "09.00" },
  end: { day: 14, time: "13.30" },
};

export interface ClockPoint {
  chapter: number;
  day: number;
  week: number;
  weekday: string;
  time: string;
}

/** Var i säsongen spelet står. `day` är spelarens aktuella dag; den används för faser utan fast dag. */
export function clockFor(chapter: number, phase: ClockPhase, day: number, actionsUsed = 0): ClockPoint {
  const fixed = FIXED[phase];
  let d = fixed?.day ?? day;
  let time = fixed?.time ?? "";
  if (phase === "blocks") {
    d = 0;
    time = BLOCK_TIMES[Math.min(actionsUsed, 3)];
  } else if (phase === "crisis") time = "07.30";
  else if (phase === "warning") time = "16.40";
  else if (phase === "request") time = "";
  return { chapter, day: d, week: seasonWeek(chapter, d), weekday: dayName(d), time };
}

/** Kort rad för klockan överst: "Vecka 5 · torsdag 14.30 · dag 0". */
export function clockLine(p: ClockPoint): string {
  return `Vecka ${p.week} · ${p.weekday}${p.time ? ` ${p.time}` : ""} · dag ${p.day}`;
}

/** Hedvigs frånvaro i kapitlet, för sidokalendern och kristexten. */
export function hedvigAbsence(chapter: number): { days: number[]; text: string } | null {
  const info = chapterInfo(chapter);
  return info.hedvigAway.length ? { days: [...info.hedvigAway], text: info.hedvigAwayText } : null;
}

/** "dag 11–12", "dag 6" eller "dag 4 och 9". */
export function dayRange(days: number[]): string {
  if (!days.length) return "";
  const s = [...days].sort((a, b) => a - b);
  const contiguous = s.every((d, i) => i === 0 || d === s[i - 1] + 1);
  if (s.length === 1) return `dag ${s[0]}`;
  return contiguous ? `dag ${s[0]}–${s[s.length - 1]}` : `dag ${s.slice(0, -1).join(", ")} och ${s[s.length - 1]}`;
}
