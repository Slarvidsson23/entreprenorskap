// Kärnan: pengar, slump, huvudbok och ägartabell.
// Alla belopp är heltal i öre. Inga flyttal används för pengar.

export type Ore = number;

export function kr(amount: number): Ore {
  const ore = Math.round(amount * 100);
  if (!Number.isSafeInteger(ore)) throw new Error(`Ogiltigt belopp: ${amount}`);
  return ore;
}

export function formatKr(ore: Ore, opts: { sign?: boolean } = {}): string {
  const neg = ore < 0;
  const abs = Math.abs(ore);
  const whole = Math.floor(abs / 100);
  const rest = abs % 100;
  const grouped = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const body = rest === 0 ? grouped : `${grouped},${rest.toString().padStart(2, "0")}`;
  const sign = neg ? "−" : opts.sign && ore > 0 ? "+" : "";
  return `${sign}${body} kr`;
}

// Mulberry32: liten, snabb och deterministisk.
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type CashStatus = "bokfört" | "avtalat" | "planerat" | "osäkert";

export interface CashEvent {
  id: string; // stabilt id, avgör ordning inom samma dag
  day: number;
  amount: Ore;
  label: string;
  status: CashStatus;
  cause?: string; // id för beslutet eller händelsen som skapade posten
  known?: number; // dag då grundaren får veta om posten (standard: dagen beslutet fattades)
  expectedDay?: number; // dag grundaren tror att posten infaller, tills den blir känd
  voided?: number; // dag då posten ersattes av en annan, t.ex. vid anstånd. Räknas inte i saldot.
  ref?: string; // id för fordran eller lån som posten betalar
}

export interface DayBalance {
  day: number;
  balance: Ore;
}

/** Saldo vid slutet av varje dag 0..horizon. Händelser efter horisonten räknas inte. */
export function projectBalance(start: Ore, events: CashEvent[], horizon: number): DayBalance[] {
  const ids = new Set<string>();
  for (const e of events) {
    if (ids.has(e.id)) throw new Error(`Dubblett-id i huvudboken: ${e.id}`);
    ids.add(e.id);
    if (!Number.isSafeInteger(e.amount)) throw new Error(`Belopp är inte heltal öre: ${e.id}`);
  }
  const out: DayBalance[] = [];
  let bal = start;
  for (let d = 0; d <= horizon; d++) {
    for (const e of sortEvents(events)) if (e.day === d && e.voided === undefined) bal += e.amount;
    out.push({ day: d, balance: bal });
  }
  return out;
}

export function sortEvents(events: CashEvent[]): CashEvent[] {
  return [...events].sort((a, b) => a.day - b.day || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** Första dag då saldot vid dagens slut är negativt, och hur mycket som saknas. */
export function firstUnpaid(start: Ore, events: CashEvent[], horizon: number): { day: number; shortfall: Ore } | null {
  for (const p of projectBalance(start, events, horizon)) {
    if (p.balance < 0) return { day: p.day, shortfall: -p.balance };
  }
  return null;
}

export function lowestBalance(start: Ore, events: CashEvent[], horizon: number): DayBalance {
  const series = projectBalance(start, events, horizon);
  return series.reduce((min, p) => (p.balance < min.balance ? p : min), series[0]);
}

// ---------- Ägartabell ----------
// Andelar lagras i miljondelar (ppm) för att summan alltid ska bli exakt 1 000 000.

export type CapTable = Record<string, number>;
export const PPM = 1_000_000;

/** Ny ägare får `postPpm` av bolaget efter rundan. Befintliga späds ut proportionellt. */
export function dilute(table: CapTable, newOwner: string, postPpm: number): CapTable {
  if (postPpm <= 0 || postPpm >= PPM) throw new Error("Andelen måste ligga mellan 0 och 100 %");
  const keep = PPM - postPpm;
  const out: CapTable = {};
  const owners = Object.keys(table).sort();
  let given = 0;
  owners.forEach((o, i) => {
    const v = i === owners.length - 1 ? keep - given : Math.floor((table[o] * keep) / PPM);
    out[o] = v;
    given += v;
  });
  out[newOwner] = (out[newOwner] ?? 0) + postPpm;
  return out;
}

export function sumPpm(t: CapTable): number {
  return Object.values(t).reduce((a, b) => a + b, 0);
}

/** Investerarens förtur: väljer det högsta av beloppet först och sin andel. */
export function preferenceSplit(proceeds: Ore, prefAmount: Ore, sharePpm: number): { investor: Ore; others: Ore } {
  const asShare = Math.floor((proceeds * sharePpm) / PPM);
  const investor = Math.min(proceeds, Math.max(prefAmount, asShare));
  return { investor, others: proceeds - investor };
}

/** Ränta i hela öre: belopp × årsränta × dagar / 365, avrundat nedåt. Räntan anges i ppm (10 % = 100 000). */
export function interest(amount: Ore, ratePpm: number, days: number): Ore {
  return Math.floor((Math.abs(amount) * ratePpm * days) / (PPM * 365));
}

/** Avgift som andel i ppm, avrundad uppåt till hela kronor. */
export function feeOf(amount: Ore, ratePpm: number): Ore {
  return Math.ceil((Math.abs(amount) * ratePpm) / PPM / 100) * 100;
}

/** Avrunda uppåt till närmaste steg i kronor. */
export function roundUpKr(ore: Ore, stepKr: number): Ore {
  const step = stepKr * 100;
  return Math.ceil(ore / step) * step;
}
