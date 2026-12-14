// Texter som är gemensamma för alla tre spår.
import type { TrackDef } from "./track";
import type { ActionId, Board, Home, PreBoard, ProfileId, World, Knowledge } from "./types";

const lc = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);

export const INTRO = [
  "Du har elva tusen kronor på företagskontot. På måndag förfaller tjugo tusen. Någon behöver ett besked i dag, någon annan har planerat sin kväll kring ett löfte du redan gett.",
  "Du kan ringa och ändra på det mesta. De kommer att höra hur du säger det.",
];

export const ABOUT = "Prototyp, steg 2. Två spelveckor i tre branscher: torsdagens beslut, veckan som följer och fredagens möte. Ett genomspel tar 20–25 minuter och kan sparas och återupptas. Allt i spelet är fiktivt.";

export const PROFILES: Record<ProfileId, { name: string; line: string; detail: string }> = {
  forskare: {
    name: "Forskare med ett resultat",
    line: "Du har kvar halva din tjänst på institutionen. Resultatet bolaget bygger på är ditt.",
    detail: "Kontakt: Noor på universitetets innovationskontor.",
  },
  bransch: {
    name: "Branscherfaren grundare",
    line: "Du arbetade femton år i branschen innan du startade. Folk svarar när du ringer.",
    detail: "Kontakt: en tidigare kollega som känner motparten.",
  },
};

export const FACTS = (t: TrackDef) => [
  "Kassa: 11 000 kr på kontot.",
  `Måndag dag 4 förfaller 20 000 kr: ${lc(t.base.mondayLabel)}. Avtalat.`,
  `Dag 11 väntas 18 000 kr: ${lc(t.base.inflowLabel)}. Planerat.`,
  "Klockan 17 ska barnet hämtas på förskolan. Det är din tur.",
];

export const PREBOARD: Record<PreBoard, { label: string; cost: string }> = {
  prognos: { label: "Öppna kassaprognosen", cost: "12 minuter" },
  specialist: { label: "Fråga specialisten hur läget ser ut", cost: "12 minuter" },
  alex: { label: "Skriv till Alex om hämtningen", cost: "12 minuter" },
};

export function preBoardResult(pb: PreBoard, t: TrackDef, w: World): string[] {
  if (pb === "prognos")
    return [
      "Kassaprognosen visar det du anade. 11 000 kr i dag. 20 000 kr förfaller på måndag. Om inget annat händer saknas 9 000 kr på måndag kväll.",
      "Nästa inbetalning är planerad till dag 11. Den täcker glappet, men först en vecka efter förfallet.",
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

export const BOARD: Record<Board, { label: string; detail: string }> = {
  tidig: { label: "Berätta om måndagens glapp och be om ett bryggmandat", detail: "Styrelsen får veta nu. Du ber om ett ägarlån på högst 20 000 kr." },
  optimistisk: { label: "Säg att planen håller", detail: "Kundbetalningen dag 11 täcker. Mötet går vidare." },
  vanta: { label: "Säg att du återkommer i morgon med siffror", detail: "Du köper en dag." },
};

export function boardResult(b: Board, prognos: boolean): string[] {
  if (b === "tidig" && prognos)
    return [
      "Du har siffrorna framför dig: 9 000 kr saknas på måndag, inbetalningen kommer dag 11.",
      "Hedvig ställer två frågor och dikterar sedan till protokollet: VD får ta upp ett ägarlån på högst 20 000 kr till och med dag 14. Avvikelser rapporteras samma dag.",
    ];
  if (b === "tidig")
    return [
      "Du säger att det blir tight på måndag. Hedvig frågar hur mycket. Du har inte siffran framför dig.",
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
  if (a === "kontroll" && t.kontroll.cost > 0) return `1 spelblock · ${t.kontroll.cost / 100} kr`;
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
        "Noor har en lucka mellan två möten. – Verifieringsmedel kan täcka ett avgränsat test, upp till 5 000 kronor. Ansökan tar en kväll. Beslut om en vecka, inget är lovat.",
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
    case "choice:monday":
      return "ditt beslut på måndagsmorgonen";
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

export const MONDAY_OPENING = (bal: string, gap: string, label: string) => [
  "Måndag klockan 07.30. Banken drar betalningen klockan 10.",
  `${label}: 20 000 kr. På kontot finns ${bal}. Det saknas ${gap}.`,
];

export const MONDAY_TEXT = {
  flytta: { label: "Be mottagaren flytta förfallet till tisdag dag 12", detail: "Kostar 1 500 kr i dröjsmålsavgift. Mottagaren minns det." },
  hedvig: { label: (amount: string) => `Ring Hedvig och be om ett ägarlån på ${amount}`, detail: "Återbetalas dag 14 med 500 kr i avgift. Hedvig får veta läget nu." },
  privat: { label: (amount: string) => `Låna ut ${amount} till bolaget från ert privata sparande`, detail: "Ni har 25 000 kr i buffert. Alex vet inte om det än." },
};

export const WARNING_CHOICES = (motpart: string) => ({
  ring: { label: `Ring ${motpart} själv i kväll`, detail: "Ett obekvämt samtal nu. Du får inte tillbaka de förlorade dagarna." },
  vanta: { label: "Vänta och se om det löser sig till fredag", detail: "Ingen behöver få veta något i kväll." },
});

export const PREDICTION2_INTRO = [
  "Fredag dag 8, före mötet. Skriv ner vad du tror innan du hör budet i detalj.",
];
