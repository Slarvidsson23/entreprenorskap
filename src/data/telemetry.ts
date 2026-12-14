// Frivillig, anonym insamling av speltestresultat till Supabase.
// Inget skickas utan att spelaren själv trycker på knappen.
// Utan konfigurerad URL och publik nyckel är funktionen avstängd och syns inte.

declare const __SUPABASE_URL__: string;
declare const __SUPABASE_ANON_KEY__: string;
declare const __APP_VERSION__: string;

export const APP_VERSION = typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "dev";
const URL_ = typeof __SUPABASE_URL__ === "string" ? __SUPABASE_URL__ : "";
const KEY = typeof __SUPABASE_ANON_KEY__ === "string" ? __SUPABASE_ANON_KEY__ : "";

export function telemetryEnabled(): boolean {
  return URL_.startsWith("https://") && KEY.length > 20;
}

export interface PlaythroughRow {
  client_id: string;
  app_version: string;
  track: string;
  profile: string;
  seed: number;
  choices: unknown;
  prediction: unknown;
  outcome: unknown;
  comment: string | null;
  survey: Survey | null;
  cohort: string | null;
  submission_id: string;
}

/** Frivillig enkät efter spelet. Skalfrågor 1–5 och en grov bakgrundsfråga. Inga personuppgifter. */
export interface Survey {
  begriplig?: number;
  trovardig?: number;
  insikt?: number;
  rekommendera?: number;
  svarighet?: number;
  bakgrund?: "startat" | "funderar" | "forskare" | "radgivare" | "annat";
}

export const SURVEY_QUESTIONS: { key: Exclude<keyof Survey, "bakgrund">; text: string; low: string; high: string }[] = [
  { key: "begriplig", text: "Jag förstod vad som hände och varför.", low: "Inte alls", high: "Helt" },
  { key: "trovardig", text: "Beloppen och situationerna kändes trovärdiga.", low: "Inte alls", high: "Helt" },
  { key: "insikt", text: "Jag fick syn på något i mitt eget sätt att fatta beslut.", low: "Inte alls", high: "Tydligt" },
  { key: "rekommendera", text: "Jag skulle rekommendera spelet till någon som funderar på att starta företag.", low: "Nej", high: "Absolut" },
  { key: "svarighet", text: "Hur svårt var spelet?", low: "För lätt", high: "För svårt" },
];

export const BACKGROUNDS: [NonNullable<Survey["bakgrund"]>, string][] = [
  ["startat", "Jag har startat eller driver ett företag"],
  ["funderar", "Jag funderar på att starta"],
  ["forskare", "Jag forskar och har ett resultat som kanske kan bli ett företag"],
  ["radgivare", "Jag är rådgivare, coach eller arbetar på en inkubator eller ett innovationskontor"],
  ["annat", "Annat"],
];

const COHORT_KEY = "entreprenorskapslyftet-testkod";

/** Testkod från länken (?test=pilot1). Sparas i webbläsaren så att den följer med vid omladdning. */
export function cohort(): string | null {
  try {
    const fromUrl = new URLSearchParams(location.search).get("test");
    if (fromUrl !== null) {
      const clean = fromUrl.toLowerCase().trim();
      if (/^[a-z0-9-]{1,32}$/.test(clean)) {
        localStorage.setItem(COHORT_KEY, clean);
        return clean;
      }
      if (clean === "") localStorage.removeItem(COHORT_KEY);
    }
    const saved = localStorage.getItem(COHORT_KEY);
    return saved && /^[a-z0-9-]{1,32}$/.test(saved) ? saved : null;
  } catch {
    return null;
  }
}

/** Lämna testomgången: testkoden tas bort ur webbläsaren och ur adressen. */
export function leaveCohort() {
  try {
    localStorage.removeItem(COHORT_KEY);
    const u = new URL(location.href);
    if (u.searchParams.has("test")) {
      u.searchParams.delete("test");
      history.replaceState(null, "", u.toString());
    }
  } catch {
    /* ingen lagring */
  }
}

/** Ett stabilt id per inskick. Samma genomspel och kapitel ger samma id, så en dubblett avvisas av databasen. */
export function submissionId(key: string): string {
  const k = `entreprenorskapslyftet-inskick-${key}`;
  try {
    const old = localStorage.getItem(k);
    if (old) return old;
    const id = crypto.randomUUID();
    localStorage.setItem(k, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

/** Slumpat id per webbläsare, så att omspel kan kopplas ihop utan att veta vem spelaren är. */
export function clientId(): string {
  const k = "entreprenorskapslyftet-klient";
  try {
    const old = localStorage.getItem(k);
    if (old) return old;
    const id = crypto.randomUUID();
    localStorage.setItem(k, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

/** "ok" när raden sparats, "redan" när samma inskick redan finns, "fel" annars. */
export async function sendPlaythrough(row: PlaythroughRow): Promise<"ok" | "redan" | "fel"> {
  if (!telemetryEnabled()) return "fel";
  try {
    const r = await fetch(`${URL_}/rest/v1/playthroughs`, {
      method: "POST",
      headers: {
        apikey: KEY,
        Authorization: `Bearer ${KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(row),
    });
    if (r.ok) return "ok";
    return r.status === 409 ? "redan" : "fel";
  } catch {
    return "fel";
  }
}
