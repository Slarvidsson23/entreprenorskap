// Texter som är gemensamma för alla tre spår.
import { formatKr, kr } from "./core";
import { dayLabel, type Opening } from "./sim";
import type { TrackDef } from "./track";
import type { LifeId, ActionId, Board, CrisisChoice, Home, PreBoard, ProfileId, World, Knowledge } from "./types";

const lc = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
const f = (n: number) => formatKr(kr(n));

export const INTRO = [
  "Åtta veckor, fyra torsdagar. Varje gång behöver någon ett besked före klockan 16, och någon annan har planerat sin kväll kring ett löfte du redan gett.",
  "Du kan ringa och ändra på det mesta. De kommer att höra hur du säger det.",
];

export const ABOUT =
  "Säsong 1: åtta spelveckor i fyra kapitel, från det första behovet till nästa finansiering. Kassa, avtal, lån och relationer följer med från kapitel till kapitel. Varje kapitel tar 25–30 minuter och spelet sparas mellan gångerna. Beloppen bygger på svenska exempel från 2026. Allt i spelet är fiktivt.";

export const PROFILES: Record<ProfileId, { name: string; line: string; detail: string }> = {
  forskare: {
    name: "Forskare med ett resultat",
    line: "Resultatet bolaget bygger på kommer från din forskning på institutionen. Du känner dem som arbetar med det.",
    detail: "Kontakt: Noor på universitetets innovationskontor.",
  },
  bransch: {
    name: "Branscherfaren grundare",
    line: "Du arbetade femton år i branschen innan du startade. Folk svarar när du ringer.",
    detail: "Kontakt: en tidigare kollega som känner motparten.",
  },
};

/** Grundarens vardag: tid och försörjning. Väljs vid start och påverkar hushållets buffert och tiden före 16. */
export const LIFE: Record<LifeId, { name: string; line: string; privateCash: number; blocks: number; mustArrange: boolean }> = {
  heltid: {
    name: "Heltid i bolaget",
    line: "Du lever på sparpengar. Bufferten på sparkontot är 40 000 kr, och ingen annan lön kommer in.",
    privateCash: 40000, blocks: 3, mustArrange: false,
  },
  deltid: {
    name: "Deltidsjobb vid sidan av",
    line: "Du arbetar halvtid som handläggare. Lönen täcker hyran, och bufferten är 60 000 kr. På torsdagar går du från jobbet 14.30, så du har en halvtimme mindre före klockan 16.",
    privateCash: 60000, blocks: 2, mustArrange: false,
  },
  studier: {
    name: "Studier eller doktorandtjänst",
    line: "Du läser sista terminen med studiemedel. Tiden är din, men bufferten är 15 000 kr.",
    privateCash: 15000, blocks: 3, mustArrange: false,
  },
  omsorg: {
    name: "Omsorg om barn",
    line: "Du har barnen den här veckan och Alex arbetar till 18. Bufferten är 25 000 kr. Hämtningen 17.00 går inte att flytta utan att du frågar någon.",
    privateCash: 25000, blocks: 3, mustArrange: true,
  },
};

export const FACTS = (op: Opening) => [
  `Kassa: ${formatKr(op.start)} på kontot.`,
  ...op.events.slice(0, 6).map((e) => {
    const cap = dayLabel(e.day).charAt(0).toUpperCase() + dayLabel(e.day).slice(1);
    return `${cap} ${e.amount < 0 ? "förfaller" : "väntas"} ${formatKr(Math.abs(e.amount))}: ${lc(e.label)}. ${e.status.charAt(0).toUpperCase() + e.status.slice(1)}.`;
  }),
  "Klockan 17 ska barnet hämtas på förskolan. Det är din tur.",
];

export const PREBOARD: Record<PreBoard, { label: string; cost: string }> = {
  prognos: { label: "Öppna kassaprognosen", cost: "12 minuter" },
  specialist: { label: "Fråga specialisten hur läget ser ut", cost: "12 minuter" },
  alex: { label: "Skriv till Alex om hämtningen", cost: "12 minuter" },
};

export function preBoardResult(pb: PreBoard, t: TrackDef, w: World, op: Opening): string[] {
  if (pb === "prognos")
    return [
      `Kassaprognosen visar ${formatKr(op.start)} i dag. ${formatKr(op.mondayDue)} förfaller på måndag. ${op.gap > 0 ? `Om inget annat händer saknas ${formatKr(op.gap)} på måndag morgon.` : `Det räcker till måndag, med ${formatKr(op.balanceMonday)} kvar.`}`,
      op.nextInflow
        ? `Nästa inbetalning, ${formatKr(op.nextInflow.amount)}, är planerad till ${dayLabel(op.nextInflow.day)}. Allt du lovar i dag som kostar pengar före dess ${op.gap > 0 ? "gör glappet större" : "äter av marginalen"}.`
        : "Ingen inbetalning är planerad de närmaste två veckorna.",
    ];
  if (pb === "specialist") {
    const hintOk = w.hintCorrect ? w.extOk : !w.extOk;
    return [`Du hinner fråga ${t.specialist.name} i korridoren.`, hintOk ? t.hint.ok : t.hint.bad, "Det är en bedömning, inte ett provsvar."];
  }
  return ["Du skriver att det kan bli sent i kväll.", "Alex svarar efter två minuter: ”Okej. Jag hämtar. Säg till om du ändå hinner.”"];
}

export const BOARD_OPENING = [
  "Klockan 14.00. Styrelsemötet hålls i det lilla mötesrummet. Hedvig Marklund, ordförande, har kaffekoppen i ena handen och dagordningen i den andra.",
  "– Kassan, säger hon. Vad behöver vi veta i dag och vad behöver du av oss?",
];

export const BOARD = (t: TrackDef): Record<Board, { label: string; detail: string }> => ({
  tidig: { label: "Visa kassaprognosen och be om ett bryggmandat", detail: `Styrelsen får veta läget nu. Du ber om ett räntefritt ägarlån på ${f(t.econ.bridge)} som återbetalas om sex veckor.` },
  optimistisk: { label: "Säg att planen håller", detail: "Inbetalningen dag 11 täcker. Mötet går vidare." },
  vanta: { label: "Säg att du återkommer i morgon med siffror", detail: "Du köper en dag." },
});

export function boardResult(b: Board, prognos: boolean, t: TrackDef, op: Opening): string[] {
  if (b === "tidig" && prognos)
    return [
      op.gap > 0
        ? `Du har siffrorna framför dig: ${formatKr(op.gap)} saknas på måndag${op.nextInflow ? `, nästa inbetalning kommer ${dayLabel(op.nextInflow.day)}` : ""}.`
        : `Du har siffrorna framför dig: måndagen klaras med ${formatKr(op.balanceMonday)} kvar, men marginalen är liten om något går snett.`,
      `Hedvig ställer två frågor och dikterar sedan till protokollet: VD får ta upp ett ägarlån på ${f(t.econ.bridge)}, med återbetalning om sex veckor. Avvikelser rapporteras samma dag.`,
    ];
  if (b === "tidig")
    return [
      "Du säger att det kan bli tight. Hedvig frågar hur mycket. Du har inte siffran framför dig.",
      "– Mejla den i kväll, så tar vi beslutet per mejl. Pengarna kan komma på måndag morgon.",
    ];
  if (b === "optimistisk") return ["Hedvig nickar och går vidare till nästa punkt. Ingen frågar om måndagen."];
  return ["– Då vill jag ha det före lunch i morgon, säger Hedvig. Hon skriver något i marginalen."];
}

export const BLOCKS_OPENING = [
  "Klockan 14.30. Mötet är slut. Du har tre halvtimmar kvar till klockan 16.",
  "Allt du vill hinna går inte att hinna.",
];

export function actionLabel(a: ActionId, t: TrackDef): string {
  switch (a) {
    case "motpart":
      return `Ring ${t.motpart.name}, ${t.motpart.role}`;
    case "genomgang":
      return `Gå igenom underlaget med ${t.specialist.name}`;
    case "kontroll":
      return t.kontroll.label;
    case "alex":
      return "Ring Alex om hämtningen";
    case "noor":
      return "Ring Noor på innovationskontoret";
    case "kollega":
      return "Ring en tidigare kollega i branschen";
  }
}

export function actionCost(a: ActionId, t: TrackDef): string {
  if (a === "kontroll" && t.econ.kontroll > 0) return `1 spelblock · ${f(t.econ.kontroll)}`;
  return "1 spelblock";
}

export function actionResult(a: ActionId, t: TrackDef, w: World, k: Knowledge): string[] {
  switch (a) {
    case "motpart":
      return [t.motpartCall];
    case "genomgang": {
      const hintOk = w.hintCorrect ? w.extOk : !w.extOk;
      return [
        `Ni sätter er med underlaget i en halvtimme. ${t.specialist.name} går igenom vad som är mätt och vad som är antaget.`,
        hintOk ? t.hint.ok : t.hint.bad,
        `– Om något går snett vill jag kunna ringa ${t.motpart.name} själv, säger ${t.specialist.name}.`,
      ];
    }
    case "kontroll":
      return [w.extOk ? t.kontroll.ok : t.kontroll.bad];
    case "alex":
      return k.alexArranged
        ? ["Alex svarar direkt. – Jag har redan sagt att jag hämtar. Är det ändrat?", "Det är det inte. Samtalet tar ändå en halvtimme."]
        : ["Alex svarar på tredje signalen. Det är tyst en stund.", "– Okej. Jag flyttar min träning. Tack för att du ringde före fyra."];
    case "noor":
      return [
        "Noor har en lucka mellan två möten. – Verifieringsmedel kan täcka ett avgränsat test. Första steget är upp till 50 000 kronor. Ansökan tar en kväll och beslut kommer om två veckor. Pengarna betalas ut mot redovisade kostnader, så de hjälper inte kassan nästa vecka.",
        "– Och gör inga offentliga presentationer av resultatet innan ni pratat med oss om patent.",
      ];
    case "kollega":
      return [`Din tidigare kollega lovar att säga ett gott ord till ${t.motpart.name}.`, `– Men du ska veta att ${t.competitor} väntar på ${t.slot}.`];
  }
}

export const PREDICTION_INTRO = [
  "Klockan 15.55. Innan du bestämmer dig: skriv ner vad du tror.",
  "Spelet sparar din bedömning innan någon vet hur det gick. Du får se den igen när följderna har märkts.",
];

export const HOME: Record<Home, string> = {
  ringt: "Ring Alex nu",
  sms: "Skicka ett sms när du vet hur det blir",
  inget: "Inget, du hinner",
};

export const MEDAL_TEXT: Record<string, string> = {
  "Rätt fråga i tid": "Du kontrollerade det avgörande antagandet innan du band dig.",
  "Tidigt besked": "En avvikelse flaggades innan motparten behövde planera om, och motparten hann ändra sin plan.",
  "Mandat som höll": "En kollega hade ett uttryckligt mandat och fattade rätt slags beslut medan du inte var där.",
};

export const CAUSE_TEXT = (c: string, t: TrackDef): string => {
  switch (c) {
    case "preboard":
      return "det du gjorde före styrelsemötet";
    case "board":
      return "det du sa till styrelsen";
    case "offer":
      return "ditt besked klockan 16";
    case "mandate":
      return `mandatet du gav ${t.specialist.name}`;
    case "home":
      return "hur du hanterade hämtningen";
    case "world":
      return "omvärlden, inte ditt val";
    case "choice:crisis":
      return "hur du löste en dag då kassan inte räckte";
    case "choice:request":
      return "ditt svar på en förfrågan";
    case "choice:warning":
      return "ditt beslut på tisdagskvällen";
    case "choice:deal":
      return "ditt besked på fredagens möte";
    case "action:motpart":
      return `samtalet med ${t.motpart.name}`;
    case "action:genomgang":
      return `genomgången med ${t.specialist.name}`;
    case "action:kontroll":
      return "kontrollen före klockan 16";
    case "action:alex":
      return "samtalet med Alex";
    case "action:noor":
      return "samtalet med Noor";
    case "action:kollega":
      return "samtalet med din tidigare kollega";
    default:
      return c;
  }
};

export const CRISIS_OPENING = (dayText: string, bal: string, due: string, gap: string) => [
  `${dayText}, klockan 07.30. Banken drar dagens betalningar klockan 10.`,
  `På kontot finns ${bal}. I dag förfaller ${due}. Det saknas ${gap}.`,
];

export const CRISIS_TEXT: Record<CrisisChoice, { label: (amount: string) => string }> = {
  anstand: { label: () => "Ring och be om anstånd en vecka" },
  hedvig: { label: (a) => `Ring Hedvig och be om ett ägarlån på ${a}` },
  privat: { label: (a) => `Låna ut ${a} till bolaget från ert privata sparande` },
  faktura: { label: (a) => `Sälj en skickad faktura och få ${a} i dag` },
  paminnelse: { label: () => "Låt betalningen gå tillbaka och ta påminnelsen" },
};

export const WARNING_CHOICES = (motpart: string) => ({
  ring: { label: `Ring ${motpart} själv i kväll`, detail: "Ett obekvämt samtal nu. Du får inte tillbaka de förlorade dagarna." },
  vanta: { label: "Vänta och se om det löser sig till fredag", detail: "Ingen behöver få veta något i kväll." },
});

export const PREDICTION2_INTRO = [
  "Fredag dag 8, före mötet. Skriv ner vad du tror innan du hör budet i detalj.",
];
