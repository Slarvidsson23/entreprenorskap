// Säsong 1: fyra kapitel à två spelveckor. Kapitel k börjar torsdag i vecka 2k − 1.
// Utvecklingsdokumentet: behov (v1–2), genomförbarhet (v3–4), motbevis (v5–6), nästa finansiering (v7–8).

import { TRACKS as K2, COMMON_REQUESTS as R2 } from "./content";
import { KAPITEL1, KAPITEL1_INFO } from "./kapitel1";
import { KAPITEL3, KAPITEL3_INFO } from "./kapitel3";
import { KAPITEL4, KAPITEL4_INFO } from "./kapitel4";
import type { ChapterInfo, TrackDef } from "./track";
import type { TrackId } from "./types";

export const SEASON_LENGTH = 4;

const CHAPTER_DEFS: Record<number, Record<TrackId, TrackDef>> = { 1: KAPITEL1, 2: K2, 3: KAPITEL3, 4: KAPITEL4 };

export const CHAPTERS: Record<number, ChapterInfo> = {
  1: KAPITEL1_INFO,
  2: {
    n: 2,
    title: "Genomförbarhet",
    weeks: "vecka 3–4",
    theme: "Går det att göra det du lovar, med de människor och pengar du har?",
    requests: R2,
    hedvigAway: [11, 12],
    hedvigAwayText: "Hedvig sitter i ett annat bolags styrelse i Göteborg och svarar inte i telefon.",
  },
  3: KAPITEL3_INFO,
  4: KAPITEL4_INFO,
};

export function chapterDef(track: TrackId, chapter: number): TrackDef {
  const d = (CHAPTER_DEFS[chapter] ?? CHAPTER_DEFS[2])[track];
  if (!d) throw new Error(`Okänt spår ${track}`);
  return d;
}

export function chapterInfo(chapter: number): ChapterInfo {
  return CHAPTERS[chapter] ?? CHAPTERS[2];
}

/** Första spelveckan i kapitlet. Dag 0 är torsdag den veckan. */
export function firstWeek(chapter: number): number {
  return 2 * chapter - 1;
}
