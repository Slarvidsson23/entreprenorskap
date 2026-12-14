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

export async function sendPlaythrough(row: PlaythroughRow): Promise<boolean> {
  if (!telemetryEnabled()) return false;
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
    return r.ok;
  } catch {
    return false;
  }
}
