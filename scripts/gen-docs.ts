import { writeFileSync, mkdirSync } from "fs";
import { formatKr } from "../src/engine/core";
import { TRACKS, TRACK_ORDER } from "../src/engine/content";
import { chapterDef, chapterInfo, SEASON_LENGTH } from "../src/engine/season";
import { newGame, step, outcomeOf, pendingRequest, type Command, type Game } from "../src/engine/campaign";
import { rng } from "../src/engine/core";
import { freshCarry, availableActions, outlook } from "../src/engine/sim";
import type { TrackDef } from "../src/engine/track";
import { formatKr as fk, kr } from "../src/engine/core";
import { simulate, makeWorld, dayLabel, requestsFor, PRIVATE_CASH, LATE_FEE, REMINDER_FEE, LATE_RATE_PPM, FACTOR_FEE_PPM, OWNER_LOAN_MIN, OWNER_LOAN_MAX, POSTPONE_DAYS, LOAN_DUE, GRANT, CASH_BANDS } from "../src/engine/sim";
import { PROFILES, BOARD, PREBOARD, CRISIS_TEXT, WARNING_CHOICES } from "../src/engine/common";
import type { WeekSummary } from "../src/engine/types";
import { ROLES, employerCost, RECRUITER_SHARE, AD_COST, TEST_FEE } from "../src/engine/recruit";
import type { Choices, Offer, Mandate, Board, TrackId } from "../src/engine/types";

const seedFor = (t: TrackId, ok: boolean, ch = 2) => {
  for (let s = 1; s < 5000; s++) {
    const w = makeWorld(t, s, ch);
    if (w.extOk === ok && !w.paymentLate) return s;
  }
  throw new Error("inget frö");
};
const lateSeed = (t: TrackId) => {
  for (let s = 1; s < 5000; s++) if (makeWorld(t, s).paymentLate && makeWorld(t, s).extOk) return s;
  throw new Error("inget frö");
};

const today = "2026-12-14";
const UNIT: Record<string, string> = {
  orderA: "hinkar", smallerA: "hinkar", orderB: "hinkar", dealMin: "hinkar", counterMin: "hinkar", rebuy: "hinkar", counterVolume: "hinkar",
  karinUnits: "exemplar", kg: "kilo", kgSmall: "kilo", jarsA: "burkar", jarsB: "burkar",
};
const PER: Record<string, string> = { price: "per hink", unitCost: "per hink", counterPrice: "per hink", kgPrice: "per kilo", kgCost: "per kilo", jarPrice: "per burk", jarCost: "per burk", karinPrice: "per exemplar" };
const PARAM: Record<string, string> = {
  start: "Startkassa", monday: "Förfall måndag dag 4", running: "Löpande kostnader dag 7", inflow: "Inbetalning dag 11", bridge: "Bryggmandat från styrelsen", kontroll: "Kontroll före klockan 16",
  price: "Pris till grossisten", unitCost: "Råvara och produktionstid", orderA: "Order i besked A", smallerA: "Mindre leverans vid bakslag", orderB: "Order i besked B", provB: "Provpass i besked B",
  omprov: "Omprov", extraBatch: "Extra råvaruparti (fria händer)", dealCover: "Distributörens bidrag, avtal med ensamrätt", dealMin: "Volymlöfte med ensamrätt, per månad", counterCover: "Distributörens bidrag, motbud", counterMin: "Volymlöfte i motbud, per månad", rebuy: "Återköp", sharedBatch: "Halvt råvaruparti med Åker & Kvarn",
  verification: "Verifieringstest hos testpartnern", deposit: "Förskott för verifieringsplatsen", milestone: "Etappbetalning vid godkänt test", review: "Extern granskning (fria händer)", subtest: "Smalare delprov",
  adrian: "Distributörens utvecklingskapital", adrianLow: "Distributörens utvecklingskapital efter missat test", ester: "Esters investering, hela", esterPpm: "Esters andel, hela", esterLow: "Esters investering, mindre", esterLowPpm: "Esters andel, mindre",
  integratorWeek: "Integratören, en vecka (32 h à 1 100 kr)", studyPart2: "Förstudien, andra delen", license: "Pilotlicens per månad", extraDays: "Extra integratörsdagar (fria händer)", analysisCost: "Beräkningskostnad, avgränsad analys", analysisPrice: "Pris för avgränsad analys",
  deal: "Integrationsprojekt med exklusivitet", dealLow: "Integrationsprojekt efter försening", counter: "Motbud", teoRaise: "Löneökning för Teo i december",
  mockups: "Modeller för användartest", remake: "Omgjorda modeller (mandat med gräns)", sensor: "Modeller med sensor (fria händer)", giftcards: "Presentkort, intervjuer", partner: "Utvecklingsavtal, totalt", partnerHalf: "Utvecklingsavtal, per del", counterHalf: "Motbud, per del", provisional: "Första patentansökan",
  counterVolume: "Volym i motbud, per månad", advance: "Förskott", replace: "Ersättning och körning (mandat med gräns)", replaceAll: "Ersättning (fria händer)", extraRun: "Extra körning", driving: "Körning", courier: "Bud", monthly: "Belopp per månad", counterPrice: "Pris i motbud",
  dataPrep: "Datatvätt, frilansare", extraPrep: "Datatvätt, extra timmar", synth: "Beräkning på syntetiska data", forstudie: "Förstudie, totalt", forstudieHalf: "Förstudie, per del", booth: "Halv monter",
  regSupport: "Regulatoriskt stöd", clinical: "Klinisk utvärdering (fria händer)", nbDeposit: "Anmält organ, förskott", nbRest: "Anmält organ, resten", karinUnits: "Mottagningens köp", karinPrice: "Pris", liv: "Syndikatet, fullt", livLow: "Syndikatet, sänkt", livMin: "Syndikatet, lägst", livPpm: "Syndikatets andel",
  newSpec: "Ny specifikation och testbatch", adjusted: "Justerad batch (mandat med gräns)", twoBatches: "Två batcher (fria händer)", twoGrowers: "Två odlare, merkostnad", sample: "Provbatch, insatsvara", kgPrice: "Pris för insatsvara", kg: "Volym, insatsvara", kgCost: "Råvara, insatsvara", kgSmall: "Volym i motbud", haccp: "HACCP-konsult", reinspection: "Uppföljande kontroll",
  mlConsultant: "ML-konsult, tre dagar", mlExtra: "ML-konsult, två dagar till (fria händer)", evaluation: "Utvärdering med stoppkriterium", pilot: "Pilot hos andra kunden", pilotSmall: "Pilot, bara bemanning", recruiter: "Rekryteringsarvode", ad: "Platsannons",
  writer: "Teknisk skribent", express: "Expresstest av material (fria händer)", etapp: "Etapp", etappTotal: "Etappavtal, totalt", almi: "Lån från Almi", guarantee: "Personlig borgen",
  jarPrice: "Pris per burk", jarCost: "Råvara och burk", jarsA: "Burkar i besked A", jarsB: "Burkar i besked B", setupA: "Uppställning och streckkoder", setupB: "Uppställning, mindre", spareLids: "Reservlock", newSeal: "Ny tätning (fria händer)", creditShare: "Fakturakredit, andel", creditShareCounter: "Fakturakredit i motbud, andel", creditFee: "Fakturakredit, avgift",
  oncall: "Jourkonsult per månad", tempEnv: "Tillfällig miljö (fria händer)", routine: "Reservrutin och utbildning", rollout: "Införande", counterMonthly: "Licens i motbud per månad", lawyer: "Jurist, biträdesavtal",
};
mkdirSync("docs", { recursive: true });

// ---------------- Ekonomimodell ----------------
let e = `# Entreprenörskapslyftet – ekonomimodell och testfall

Version 0.4 · ${today} · Genererad ur spelets kod (\`scripts/gen-docs.ts\`). Ändra i koden, inte här. Källor och motiveringar till beloppen finns i \`docs/ekonomiskt-underlag.md\`.

## Modellen

- Alla belopp lagras som heltal i öre och är exklusive moms. Saldo räknas vid slutet av varje dag, dag 0 (torsdag) till dag 14.
- Varje spår har en egen ekonomitabell (\`econ\` i \`src/engine/content.ts\`). Texterna hämtar sina siffror därifrån.
- Omvärlden bestäms av spår och startfrö: spårets avgörande osäkerhet, om specialistens bedömning stämmer (75 %) och om inbetalningen dag 11 blir sen (20 %, kommer då dag 15).
- Styrelsen: ett tidigt besked ger ett räntefritt ägarlån (dag 1 med prognos, annars dag 4). Det återbetalas ${dayLabel(LOAN_DUE)}, efter spelets två veckor, och visas som skuld.
- En faktura är en fordran, inte kassa. Fordringar visas separat och påverkar inte saldot, tills de betalas eller säljs.
- Händelser med samma id avvisas, så att ett förfall aldrig bokas två gånger. En uppskjuten post får ett nytt id och den gamla markeras som ersatt den dag beslutet fattas, så att det grundaren såg tidigare inte ändras i efterhand.

## Kassakriser

Varje vardag kontrolleras saldot. Räcker det inte till dagens förfall stannar spelet klockan 07.30 och grundaren väljer hur dagen ska lösas. Utan val gäller anstånd, eller påminnelse om anstånd inte går.

| Alternativ | Villkor | Kostnad |
|---|---|---|
| ${CRISIS_TEXT.anstand.label("")} | Inte om förfallet redan skjutits upp en gång | ${fk(LATE_FEE)} i förseningsersättning per mottagare och ${LATE_RATE_PPM / 10000} % i årlig dröjsmålsränta i ${POSTPONE_DAYS} dagar. Löner har ingen förseningsersättning men kostar relationen till Teo. |
| Ägarlån från Hedvig | Glappet högst ${fk(OWNER_LOAN_MAX)}. Hedvig går inte att nå vissa dagar i kapitel 1, 2 och 4. | Räntefritt, ${fk(OWNER_LOAN_MIN)}–${fk(OWNER_LOAN_MAX)} i jämna 10 000 kr. Återbetalas dag ${LOAN_DUE}. |
| Privat lån | Hushållets buffert räcker (${fk(PRIVATE_CASH)} från början) | Ingen avgift. Relationen till Alex. |
| ${CRISIS_TEXT.faktura.label("…")} | En skickad kundfaktura som är känd och inte förfallen | ${FACTOR_FEE_PPM / 10000} % av fakturabeloppet. Beviljade bidrag går inte att sälja. |
| ${CRISIS_TEXT.paminnelse.label("")} | Alltid | ${fk(LATE_FEE)} + ${fk(REMINDER_FEE)} i påminnelseavgift per mottagare, plus ränta. Ordföranden får veta från någon annan. |

Förutsägelsen om kassan dag 14 har tre band: under ${fk(CASH_BANDS.low)}, ${fk(CASH_BANDS.low)}–${fk(CASH_BANDS.high)} och över ${fk(CASH_BANDS.high)}. Verifieringsmedel via innovationskontoret är ${fk(GRANT)}, beviljas dag 13 och betalas ut efter perioden.

## Ekonomitabell per spår och kapitel

Kapitel 1 börjar med spårets startkassa. Senare kapitel börjar med kassan från föregående kapitel, så deras startkassa används bara när kapitlet spelas fristående i tester.

`;
for (const t of TRACK_ORDER) for (let ch = 1; ch <= SEASON_LENGTH; ch++) {
  const d = chapterDef(t, ch);
  const rows = Object.entries(d.econ).flatMap(([k, v]) => {
    const name = PARAM[k] ?? k;
    if (typeof v === "number") {
      const val = k.endsWith("Ppm") ? `${v / 10000} %` : UNIT[k] ? `${v.toLocaleString("sv-SE")} ${UNIT[k]}` : PER[k] ? `${fk(kr(v))} ${PER[k]}` : v > 0 && v < 1 ? `${Math.round(v * 100)} %` : fk(kr(v));
      return [[name, val, ""]];
    }
    if (v && typeof v === "object" && "amount" in (v as object)) return [[name, fk(kr((v as { amount: number }).amount)), (v as { label: string }).label]];
    return [];
  });
  e += `### ${d.name}, kapitel ${ch}: ${chapterInfo(ch).title.toLowerCase()}\n\n| Parameter | Belopp | Post |\n|---|---:|---|\n${rows.map((r) => `| ${r[0]} | ${r[1]} | ${r[2]} |`).join("\n")}\n\n`;
}
e += `
## Kontrollerade räkneexempel ur utvecklingsdokumentet

Alla körs som automatiska tester och stämmer: kassan i avsnitt 4, kassakurvan i avsnitt 21 och figur 1, de fyra vägvalen i avsnitt 50, utspädningen i avsnitt 6, förtursrätten i avsnitt 50 och förlagsavräkningen i avsnitt 62.

## Testfall per spår, kapitel 2 spelat fristående

Fasta val i tabellerna: prognos före mötet, inga samtal under spelblocken, Alex ringd klockan 16. Profil: forskare.
"Kassa dag 4" är saldot efter måndagens förfall och eventuell kris. "Kriser" visar de dagar kassan inte räckte och hur de löstes med standardvalet.

`;
const offers: Offer[] = ["A", "B", "C"];
const mandates: Mandate[] = ["inget", "grans", "fritt"];
const boards: Board[] = ["tidig", "optimistisk"];
for (const t of TRACK_ORDER) {
  const d = TRACKS[t];
  e += `### ${d.name}\n\nOsäkerhet: ${d.extAssumption.toLowerCase()} (sannolikhet ${Math.round(d.pOk * 100)} %).\n\n`;
  e += `| Styrelsen | Besked | Omvärld | Mandat | Kassa dag 4 | Lägst | Kriser | Kassa dag 14 | Löfte till ${d.motpart.name} | ${d.motpart.name} |\n|---|---|---|---|---:|---:|---|---:|---|---|\n`;
  for (const b of boards)
    for (const o of offers)
      for (const ok of [true, false])
        for (const m of mandates) {
          if (o === "C" && (!ok || m !== "grans")) continue;
          const ch: Choices = { preBoard: "prognos", board: b, actions: [], offer: o, mandate: m, home: "ringt" };
          const r = simulate(t, "forskare", ch, seedFor(t, ok));
          const pr = r.promises.find((p) => p.to !== "Alex");
          e += `| ${b === "tidig" ? "tidigt besked" : "planen håller"} | ${o} | ${o === "C" ? "–" : ok ? "gynnsam" : "ogynnsam"} | ${m} | ${formatKr(r.series[4].balance)} | ${formatKr(r.lowest.balance)} | ${r.crises.length ? r.crises.map((c) => `dag ${c.day}: ${formatKr(c.gap)}`).join(", ") : "inga"} | ${formatKr(r.series[14].balance)} | ${pr?.status ?? "–"} | ${r.relations.motpart.end - r.relations.motpart.start >= 0 ? "+" : ""}${r.relations.motpart.end - r.relations.motpart.start} |\n`;
        }
  const late = simulate(t, "forskare", { preBoard: "prognos", board: "tidig", actions: [], offer: "A", mandate: "grans", home: "ringt" }, lateSeed(t));
  e += `\nMed sen inbetalning (A, tidigt besked, mandat med gräns): lägst ${formatKr(late.lowest.balance)}, kriser ${late.crises.length ? late.crises.map((c) => `dag ${c.day}: ${formatKr(c.gap)}`).join(", ") : "inga"}.\n\n`;
}
e += `## Iakttagelser för balansering

- Måndagens förfall är större än startkassan i alla tre spår. Ett tidigt besked till styrelsen med prognos täcker glappet när beskedet klockan 16 inte kostar pengar före måndag. Beskedet A gör glappet större än bryggmandatet i medicinteknik och digitalt beslutsstöd.
- Ett anstånd på måndag flyttar förfallet till måndag dag 11. Samma dag kan inbetalningen bli sen och Hedvig går inte att nå. Den andra krisen är avsiktlig: den visar att ett anstånd flyttar problemet.
- En såld faktura är det enda sättet att få pengar från en leverans före förfallodagen. Den kostar 3 % och finns bara när leveransen är gjord och fakturan skickad.
- Medicintekniks kapital på fredagens möte är en storleksordning större än de andra spårens. Det speglar att utvecklingen kostar mer, inte att spåret är lättare: Ester tar 6–10 % av bolaget.
- Att avstå (C) är fortfarande kassamässigt tryggast. Kostnaden syns i relationer och nästa möjlighet. Bör prövas i speltest.
`;
writeFileSync("docs/ekonomimodell.md", e);


// ---------------- Säsongen: automatiska genomspel ----------------
function playSeason(track: TrackId, seed: number, ps: number): Game {
  const r = rng(ps);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  let g = newGame(track, "forskare", seed);
  const go = (c: Command) => (g = step(g, c));
  for (;;) {
    go({ t: "pre", v: pick(["prognos", "specialist", "alex"] as const) });
    go({ t: "board", v: pick(["tidig", "optimistisk", "vanta"] as const) });
    const n = Math.floor(r() * 4);
    for (let i = 0; i < n && g.phase === "blocks"; i++) {
      const o = availableActions("forskare").filter((a) => !g.actions.includes(a) && !(a === "alex" && g.preBoard === "alex"));
      go({ t: "act", v: pick(o) });
    }
    if (g.phase === "blocks") go({ t: "endBlocks" });
    go({ t: "predict1", v: { cash: "aldrig", counterpart: "hela", assumption: "ext", confidence: 70 } });
    go({ t: "decide", offer: pick(["A", "B", "C"] as const), mandate: pick(["inget", "grans", "fritt"] as const), home: "ringt" });
    let guard = 0;
    while (g.phase !== "end" && guard++ < 60) {
      if (g.phase === "day") go({ t: "next" });
      else if (g.phase === "crisis") {
        const c = outcomeOf(g)!.crises.find((x) => x.day === g.day)!;
        go({ t: "crisis", day: g.day, v: pick(c.options.filter((o) => o.available).map((o) => o.id)) });
      } else if (g.phase === "request") {
        const q = pendingRequest(g)!;
        go({ t: "reply", id: q.id, v: pick([...q.options.map((o) => o.id), "ignorera"]) });
      } else if (g.phase === "warning") go({ t: "warning", v: pick(["ring", "vanta"] as const) });
      else if (g.phase === "predict2") go({ t: "predict2", v: { counter: "ja", cash14: "mellan", confidence: 60 } });
      else if (g.phase === "deal") go({ t: "deal", v: pick(chapterDef(track, g.chapter).deal.options(outcomeOf(g)!.week1).filter((x) => x.available).map((x) => x.id)) });
    }
    if (g.chapter >= SEASON_LENGTH) return g;
    go({ t: "chapter" });
  }
}

const N = 150;
let bal = `\n## Säsongen: ${N} slumpade genomspel per spår\n\nVarje val slumpas bland de tillgängliga. Siffrorna visar spridningen, inte vad en eftertänksam spelare får.\n\n| Spår | Kassa vecka 9, median | Lägst / högst | Kassakriser per säsong | Brutna löften per säsong | Tar slut före vecka 15 utan nya pengar |\n|---|---:|---:|---:|---:|---:|\n`;
for (const t of TRACK_ORDER) {
  const cash: number[] = [];
  let crises = 0, broken = 0, runsOut = 0;
  for (let i = 1; i <= N; i++) {
    const g = playSeason(t, i, i * 7 + 3);
    const o = outcomeOf(g)!;
    cash.push(o.series[14].balance);
    crises += g.results.reduce((a, r) => a + r.crises.length, 0) + o.crises.length;
    broken += g.results.filter((r) => r.promise === "brutet").length + (o.promises.some((p) => p.to !== "Alex" && p.status === "brutet") ? 1 : 0);
    if (outlook(t, o).firstGap) runsOut++;
  }
  cash.sort((a, b) => a - b);
  bal += `| ${chapterDef(t, 1).name} | ${formatKr(cash[Math.floor(N / 2)])} | ${formatKr(cash[0])} / ${formatKr(cash[N - 1])} | ${(crises / N).toFixed(1).replace(".", ",")} | ${(broken / N).toFixed(1).replace(".", ",")} | ${Math.round((runsOut / N) * 100)} % |\n`;
}
e += bal;
writeFileSync("docs/ekonomimodell.md", e);

// ---------------- Scenpaket och granskningspaket ----------------
const offersAll: Offer[] = ["A", "B", "C"];
const mandatesAll: Mandate[] = ["inget", "grans", "fritt"];
const states: [string, WeekSummary][] = [
  ["Efter en vecka där löftet hölls", { motpartTrust: 3, promise: "hållet", extOk: true, move: "hela", offer: "A", specialistTrust: 2, flags: ["verifierad"], openReceivables: kr(96000) }],
  ["Efter ett mindre steg", { motpartTrust: 2, promise: "hållet", extOk: true, move: "mindre", offer: "B", specialistTrust: 1, flags: [], openReceivables: kr(28800) }],
  ["Efter ett brutet löfte", { motpartTrust: -2, promise: "brutet", extOk: false, move: "vantar", offer: "A", specialistTrust: -1, flags: [], openReceivables: 0 }],
];

function chapterSection(t: TrackId, ch: number, level = "##"): string {
  const d: TrackDef = chapterDef(t, ch);
  const info = chapterInfo(ch);
  const h3 = level + "#";
  let out = `${level} Kapitel ${ch}: ${info.title.toLowerCase()}, ${info.weeks}\n\n*${info.theme}*\n\n${h3} Öppning\n\n${d.opening.map((l) => `> ${l}`).join("\n>\n")}\n\n`;
  out += `${h3} Personer\n\n- **${d.motpart.name}**, ${d.motpart.role}\n- **${d.specialist.name}**, ${d.specialist.role}\n- Konkurrent om ${d.slot}: ${d.competitor}\n- Fredagens möte: **${d.deal.who.name}**, ${d.deal.who.role}\n\n`;
  out += `${h3} Avgörande osäkerhet\n\n${d.extAssumption}. Sannolikhet att det håller: ${Math.round(d.pOk * 100)} %.\n\n- Specialistens bedömning om det håller: ${d.hint.ok}\n- Om det inte håller: ${d.hint.bad}\n- Kontroll (${d.kontroll.label.toLowerCase()}): ${d.kontroll.ok} / ${d.kontroll.bad}\n- Samtal med motparten: ${d.motpartCall}\n\n`;
  out += `${h3} Besked klockan 16\n\n| | Besked | Pris och tid | Blir bindande |\n|---|---|---|---|\n${offersAll.map((o) => `| ${o} | ${d.offers[o].label} | ${d.offers[o].detail} | ${d.offers[o].binds} |`).join("\n")}\n\n`;
  out += `Mandat: ${mandatesAll.map((m) => `*${d.mandateText[m]}*`).join(" / ")}.\n\n${h3} Följder\n\n`;
  for (const o of offersAll)
    for (const ok of o === "C" ? [true] : [true, false])
      for (const m of (o === "C" ? ["grans"] : ["grans", "inget"]) as Mandate[]) {
        const r = simulate(t, "bransch", { preBoard: "prognos", board: "vanta", actions: [], offer: o, mandate: m, home: "ringt" }, seedFor(t, ok, ch), freshCarry(t, ch));
        const lines = r.consequences.filter((c) => ["offer", "mandate", "world", "action:kontroll", "choice:warning"].includes(c.cause));
        out += `**${o}${o === "C" ? "" : ok ? ", gynnsam omvärld" : ", ogynnsam omvärld"}, mandat ${m === "grans" ? "med gräns" : "saknas"}:** ${lines.map((c) => `${dayLabel(c.day)}: ${c.text}`).join(" ")}${r.medals.length ? ` *Medaljer: ${r.medals.join(", ")}.*` : ""}\n\n`;
      }
  out += `${h3} Tisdagens varning\n\n${d.warning.map((l) => `> ${l}`).join("\n>\n")}\n\n`;
  out += `${h3} Fredagens möte: ${d.deal.title.toLowerCase()}\n\n`;
  for (const [name, w] of states) {
    out += `**${name}**\n\n${d.deal.intro(w).map((l) => `> ${l}`).join("\n>\n")}\n\n| | Alternativ | Pengar | Blir bindande | Öppet |\n|---|---|---|---|---|\n`;
    for (const o of d.deal.options(w)) out += `| ${o.id} | ${o.label} | ${o.detail} | ${o.binds} | ${o.available ? "ja" : `nej: ${o.why}`} |\n`;
    out += `\nMotbudet godtas i det här läget: **${d.deal.counterAccepted(w) ? "ja" : "nej"}**.\n\n`;
  }
  out += `${h3} Förfrågningar\n\n`;
  for (const r of requestsFor(t, ch).filter((x) => !x.until)) {
    const text = r.textFor ? "Texten beror på läget, till exempel vilka kandidater fröet ger." : r.text.join(" ");
    const opts = r.optionsFor ? "alternativen beror på läget" : r.options.map((o) => `${o.label.charAt(0).toLowerCase() + o.label.slice(1)} (${o.detail})`).join("; ");
    out += `- *${dayLabel(r.day)}, ${r.from}, ${r.role}.*${r.since ? ` (Från innehållsversion ${r.since}${/^rar-/.test(r.id) ? ", raritet" : ""}.)` : ""} ${text} Svar: ${opts}; eller inget svar.\n`;
  }
  if (ch === 3) {
    const role = ROLES[t];
    out += `\n**Rekryteringen (från innehållsversion sasong-1.2).** Roll: ${role.title}. Lön ${formatKr(kr(role.salary))} i månaden, ${formatKr(kr(employerCost(role.salary)))} med arbetsgivaravgift 31,42 procent. Konsult ${formatKr(kr(role.rate))} i timmen, 80 timmar. Rekryteringsfirma 18 procent av årslönen, ${formatKr(kr(Math.round(role.salary * 12 * RECRUITER_SHARE)))}, hälften vid uppdrag. Sponsrad annons ${formatKr(kr(AD_COST))}. Arbetsprov ${formatKr(kr(TEST_FEE))} i ersättning per kandidat. Uppsägningstid 0, 1 eller 3 månader beroende på kandidat och frö. Kandidater, egenskaper och svar: \`src/engine/recruit.ts\`.\n`;
  }
  return out + "\n";
}

let sp = `# Entreprenörskapslyftet – scenpaket, säsong 1

Version 0.4 · ${today} · Genererad ur spelets innehåll. Ändra i \`src/engine/\` (content.ts och kapitel1–4) och kör \`npm run docs\`.

## Gemensam struktur

Säsong 1 är åtta spelveckor i fyra kapitel. Varje kapitel börjar en torsdag klockan 13.48 och slutar torsdagen två veckor senare. Kassa, lån, fordringar, avtal, ägande och relationer följer med till nästa kapitel.

1. **13.48 – Före styrelsen (ett val):** ${Object.values(PREBOARD).map((x) => x.label.toLowerCase()).join(" / ")}.
2. **14.00 – Styrelsen:** ${Object.values(BOARD(TRACKS.digital)).map((x) => x.label.toLowerCase()).join(" / ")}.
3. **14.30–16.00 – Tre spelblock** av fem möjliga samtal.
4. **15.55 – Förutsägelse.** 5. **16.00 – Beslut:** besked A/B/C, mandat, hämtningen.
6. **Dag för dag** till dag 14: kassakriser varje vardag kassan inte räcker, förfrågningar med tidsfrist, tisdagens varning.
7. **Fredag dag 8:** andra förutsägelsen och fredagens möte.
8. **Kapitelbrev** och det som följer med. Efter kapitel 4: säsongsbrev.

| Kapitel | Veckor | Tema |
|---|---|---|
${[1, 2, 3, 4].map((n) => `| ${n}. ${chapterInfo(n).title} | ${chapterInfo(n).weeks} | ${chapterInfo(n).theme} |`).join("\n")}

## Profiler

${Object.values(PROFILES).map((p) => `- **${p.name}.** ${p.line} ${p.detail}`).join("\n")}

## Kassakriser

${Object.entries(CRISIS_TEXT).map(([, v]) => `- ${v.label("…")}`).join("\n")}

Tisdagens varning: *${WARNING_CHOICES("motparten").ring.label.toLowerCase()}* eller *${WARNING_CHOICES("motparten").vanta.label.toLowerCase()}*.

`;
for (const t of TRACK_ORDER) {
  sp += `# ${chapterDef(t, 1).name} – ${chapterDef(t, 1).tagline.toLowerCase()}\n\n`;
  for (let ch = 1; ch <= SEASON_LENGTH; ch++) sp += chapterSection(t, ch, "##");
}
writeFileSync("docs/scenpaket-fore-klockan-16.md", sp);

const EXPERTS: Record<TrackId, string> = {
  medtech: "regulatorisk expert inom medicinteknik (MDR, klassning, teknisk dokumentation), en fysioterapeut eller verksamhetschef inom rehabilitering, ett patentombud och någon som har förhandlat utvecklings- och licensavtal med en tillverkare.",
  livsmedel: "en livsmedelsinspektör eller konsult i livsmedelssäkerhet (HACCP, hållbarhet, märkning), en inköpare på en grossist eller restauranggrupp och en företagsrådgivare på en bank med erfarenhet av fakturakredit.",
  digital: "en jurist inom dataskydd (personuppgiftsbiträdesavtal, underbiträden), en IT- eller driftchef på en grossist och en grundare som har sålt och infört ett mjukvarusystem i logistik.",
};

mkdirSync("docs/granskning", { recursive: true });
for (const t of TRACK_ORDER) {
  const name = chapterDef(t, 1).name;
  let g = `# Granskningspaket: ${name}

Version 0.4 · ${today} · Genererat ur spelets innehåll. Ändra i koden och kör \`npm run docs\`.

## Till granskaren

Entreprenörskapslyftet är ett textdrama för vuxna som funderar på att starta företag. Spelaren fattar beslut under tidspress och ser följderna dag för dag. Bolagen och personerna är påhittade, men situationerna, beloppen och reglerna ska vara trovärdiga för någon som arbetar i branschen.

Vi vill att du läser kapitlen nedan och svarar på frågorna under varje kapitel. Skriv gärna direkt i dokumentet. Allt du inte hinner med är också värdefullt att få veta.

**Kompetens vi söker för det här spåret:** ${EXPERTS[t]}

Belopp är exklusive moms. Gemensamma regler för förseningsersättning, dröjsmålsränta, ägarlån och fakturaköp står i \`docs/ekonomimodell.md\`, med källor i \`docs/ekonomiskt-underlag.md\`.

`;
  for (let ch = 1; ch <= SEASON_LENGTH; ch++) {
    const d = chapterDef(t, ch);
    g += chapterSection(t, ch, "##");
    g += `### Frågor till granskaren, kapitel ${ch}\n\n`;
    const qs = [...(d.review ?? ["Är beloppen och förloppet i kapitlet trovärdiga?"]), "Finns det något i kapitlet som en person i branschen skulle reagera på som fel eller orealistiskt?"];
    qs.forEach((q, i) => (g += `${i + 1}. ${q}\n\n   Svar:\n\n`));
  }
  g += `## Övriga synpunkter\n\nSvar:\n\n## Granskarens namn och roll (lämnas till teamet, publiceras inte)\n\n`;
  writeFileSync(`docs/granskning/${t}.md`, g);
}
console.log("docs genererade");
