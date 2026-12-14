/**
 * Jämförelser för spelaren: alternativen på fredagens möte, och ett omspel mot sitt original.
 * Allt räknas med samma simulering som spelet, och bara med det grundaren vet på beslutsdagen.
 */
import type { Ore } from "./core";
import type { Carry, Choices, DealChoice, Outcome, ProfileId, TrackId } from "./types";
import { chapterDef } from "./season";
import { simulate, knownEvents, DEAL_DAY, HORIZON } from "./sim";
import { PPM, kr } from "./core";

export const WINDOWS = [30, 60, 90] as const;

/** Nettoflödet i kassan från dag `from` till och med `until`, så som det ser ut dag `known`. */
export function knownCashFlow(o: Outcome, known: number, from: number, until: number): Ore {
  let sum = 0;
  for (const e of knownEvents(o, known)) if (e.day >= from && e.day <= until) sum += e.amount;
  // Fordringar efter kapitlet är inte kassaposter ännu. De räknas på förfallodagen.
  for (const r of o.receivables) if (r.known <= known && !r.sold && r.due > HORIZON && r.due >= from && r.due <= until) sum += r.amount;
  // Lån som ännu inte har en kassapost räknas på förfallodagen.
  for (const d of o.debts) if (d.day <= known && !d.scheduled && d.due > HORIZON && d.due >= from && d.due <= until) sum -= d.amount;
  return sum;
}

export interface OptionPreview {
  id: DealChoice;
  /** null när utfallet beror på motpartens svar, som grundaren inte känner till. */
  cash: { until14: Ore; d30: Ore; d60: Ore; d90: Ore } | null;
  commitments: string[];
  control: string;
  founders: number | null; // grundarnas andel i ppm efter beslutet
  decides: string;
}

/** Vad varje alternativ på mötet betyder, jämfört med att tacka nej. */
export function previewDeal(track: TrackId, profile: ProfileId, choices: Choices, seed: number, carry: Carry): OptionPreview[] {
  const def = chapterDef(track, carry.chapter).deal;
  const base = simulate(track, profile, { ...choices, deal: undefined }, seed, carry);
  const opts = def.options(base.week1).filter((x) => x.available);
  const isCounter = (id: DealChoice) => id === "b" && !def.predict;
  // Nästa kapitels grundflöden beror på flaggorna beslutet sätter (till exempel en andra delbetalning).
  // De räknas med här, på de dagar de faller i nästa kapitel, så att jämförelsen inte stannar vid dag 14.
  const next = carry.chapter < 4 ? chapterDef(track, carry.chapter + 1) : null;
  const nextBase = (o: Outcome, until: number): Ore => {
    if (!next) return 0;
    const b = next.baseFor?.(o.flags) ?? {};
    const E = next.econ;
    let sum = 0;
    if (HORIZON + 4 <= until) sum -= kr((b.monday ?? E.monday).amount);
    if (HORIZON + 7 <= until) sum -= kr((b.running ?? E.running).amount);
    if (HORIZON + 11 <= until) sum += kr((b.inflow ?? E.inflow).amount);
    return sum;
  };
  const flow = (o: Outcome, until: number) => knownCashFlow(o, DEAL_DAY, DEAL_DAY, until) + nextBase(o, until);
  return opts.map((opt) => {
    const o = simulate(track, profile, { ...choices, deal: opt.id }, seed, carry);
    const newBinds = o.binds.filter((b) => !base.binds.some((x) => x.text === b.text)).map((b) => b.text);
    const founders = o.captable["Grundarna"] ?? null;
    const counter = isCounter(opt.id);
    const cash = counter
      ? null
      : {
          until14: flow(o, HORIZON) - flow(base, HORIZON),
          d30: flow(o, DEAL_DAY + 30) - flow(base, DEAL_DAY + 30),
          d60: flow(o, DEAL_DAY + 60) - flow(base, DEAL_DAY + 60),
          d90: flow(o, DEAL_DAY + 90) - flow(base, DEAL_DAY + 90),
        };
    return {
      id: opt.id,
      cash,
      commitments: counter ? [opt.binds] : newBinds.length ? newBinds : opt.binds && opt.binds !== "Inget." ? [opt.binds] : [],
      control: opt.control ?? controlFrom(opt.binds, counter ? null : founders, base.captable["Grundarna"] ?? PPM),
      founders: counter ? null : founders,
      decides: counter
        ? `Du lägger motbudet. ${def.who.name.split(" ")[0]} avgör om det godtas.`
        : opt.id === "c"
          ? "Du avgör. Inget nytt avtal."
          : `Du avgör. Avtalet gäller när du säger ja.`,
    };
  });
}

function controlFrom(binds: string, founders: number | null, before: number): string {
  const b = binds.toLowerCase();
  const parts: string[] = [];
  if (founders !== null && founders < before) parts.push(`Ny delägare. Grundarna äger ${(founders / 10000).toLocaleString("sv-SE", { maximumFractionDigits: 1 })} % efteråt.`);
  if (/ensamrätt|exklusiv|förtur/.test(b) && !/(utan|ingen) (ensamrätt|exklusivitet|förtur)/.test(b)) parts.push("Motparten får ensamrätt eller förtur. Ni kan inte sälja samma sak till andra under avtalstiden.");
  if (/borgen/.test(b)) parts.push("Ditt hushåll står för lånet om bolaget inte kan betala.");
  if (/volymgaranti|minst|i månaden/.test(b) && !parts.length) parts.push("Motparten räknar med volymen. Att ändra den kräver en ny förhandling.");
  return parts.join(" ") || "Ni och styrelsen beslutar som i dag.";
}

/** Var två genomspel av samma kapitel först skiljer sig: dag och händelse. */
export function firstDifference(a: Outcome, b: Outcome): { day: number; a: string; b: string } | null {
  const n = Math.max(a.consequences.length, b.consequences.length);
  for (let i = 0; i < n; i++) {
    const x = a.consequences[i];
    const y = b.consequences[i];
    if (!x || !y || x.text !== y.text || x.day !== y.day) {
      return { day: Math.min(x?.day ?? 99, y?.day ?? 99), a: x?.text ?? "Inget mer hände.", b: y?.text ?? "Inget mer hände." };
    }
  }
  return null;
}
