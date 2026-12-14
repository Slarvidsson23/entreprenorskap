import { writeFileSync, mkdirSync } from "fs";
import { formatKr } from "../src/engine/core";
import { TRACKS, TRACK_ORDER } from "../src/engine/content";
import { formatKr as fk, kr } from "../src/engine/core";
import { simulate, makeWorld, dayLabel, requestsFor, PRIVATE_CASH, LATE_FEE, REMINDER_FEE, LATE_RATE_PPM, FACTOR_FEE_PPM, OWNER_LOAN_MIN, OWNER_LOAN_MAX, POSTPONE_DAYS, LOAN_DUE, GRANT, CASH_BANDS } from "../src/engine/sim";
import { PROFILES, BOARD, PREBOARD, CRISIS_TEXT, WARNING_CHOICES } from "../src/engine/common";
import { AWAY } from "../src/engine/content";
import type { WeekSummary } from "../src/engine/types";
import type { Choices, Offer, Mandate, Board, TrackId } from "../src/engine/types";

const seedFor = (t: TrackId, ok: boolean) => {
  for (let s = 1; s < 5000; s++) {
    const w = makeWorld(t, s);
    if (w.extOk === ok && !w.paymentLate) return s;
  }
  throw new Error("inget frö");
};
const lateSeed = (t: TrackId) => {
  for (let s = 1; s < 5000; s++) if (makeWorld(t, s).paymentLate && makeWorld(t, s).extOk) return s;
  throw new Error("inget frö");
};

const today = "2026-12-14";
const COUNT = new Set(["orderA", "smallerA", "orderB", "dealMin", "counterMin", "rebuy"]);
const PARAM: Record<string, string> = {
  start: "Startkassa", monday: "Förfall måndag dag 4", running: "Löpande kostnader dag 7", inflow: "Inbetalning dag 11", bridge: "Bryggmandat från styrelsen", kontroll: "Kontroll före klockan 16",
  price: "Pris till grossisten", unitCost: "Råvara och produktionstid", orderA: "Order i besked A", smallerA: "Mindre leverans vid bakslag", orderB: "Order i besked B", provB: "Provpass i besked B",
  omprov: "Omprov", extraBatch: "Extra råvaruparti (fria händer)", dealCover: "Distributörens bidrag, avtal med ensamrätt", dealMin: "Volymlöfte med ensamrätt, per månad", counterCover: "Distributörens bidrag, motbud", counterMin: "Volymlöfte i motbud, per månad", rebuy: "Återköp", sharedBatch: "Halvt råvaruparti med Åker & Kvarn",
  verification: "Verifieringstest hos testpartnern", deposit: "Förskott för verifieringsplatsen", milestone: "Etappbetalning vid godkänt test", review: "Extern granskning (fria händer)", subtest: "Smalare delprov",
  adrian: "Distributörens utvecklingskapital", adrianLow: "Distributörens utvecklingskapital efter missat test", ester: "Esters investering, hela", esterPpm: "Esters andel, hela", esterLow: "Esters investering, mindre", esterLowPpm: "Esters andel, mindre",
  integratorWeek: "Integratören, en vecka (32 h à 1 100 kr)", studyPart2: "Förstudien, andra delen", license: "Pilotlicens per månad", extraDays: "Extra integratörsdagar (fria händer)", analysisCost: "Beräkningskostnad, avgränsad analys", analysisPrice: "Pris för avgränsad analys",
  deal: "Integrationsprojekt med exklusivitet", dealLow: "Integrationsprojekt efter försening", counter: "Specialarbete i motbud", teoRaise: "Löneökning för Teo i december",
};
mkdirSync("docs", { recursive: true });

// ---------------- Ekonomimodell ----------------
let e = `# Entreprenörskapslyftet – ekonomimodell och testfall

Version 0.3 · ${today} · Genererad ur spelets kod (\`scripts/gen-docs.ts\`). Ändra i koden, inte här. Källor och motiveringar till beloppen finns i \`docs/ekonomiskt-underlag.md\`.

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
| Ägarlån från Hedvig | Glappet högst ${fk(OWNER_LOAN_MAX)}. Hedvig går inte att nå dag ${AWAY[0].days.join(" och ")}. | Räntefritt, ${fk(OWNER_LOAN_MIN)}–${fk(OWNER_LOAN_MAX)} i jämna 10 000 kr. Återbetalas dag ${LOAN_DUE}. |
| Privat lån | Hushållets buffert räcker (${fk(PRIVATE_CASH)} från början) | Ingen avgift. Relationen till Alex. |
| ${CRISIS_TEXT.faktura.label("…")} | En skickad kundfaktura som är känd och inte förfallen | ${FACTOR_FEE_PPM / 10000} % av fakturabeloppet. Beviljade bidrag går inte att sälja. |
| ${CRISIS_TEXT.paminnelse.label("")} | Alltid | ${fk(LATE_FEE)} + ${fk(REMINDER_FEE)} i påminnelseavgift per mottagare, plus ränta. Ordföranden får veta från någon annan. |

Förutsägelsen om kassan dag 14 har tre band: under ${fk(CASH_BANDS.low)}, ${fk(CASH_BANDS.low)}–${fk(CASH_BANDS.high)} och över ${fk(CASH_BANDS.high)}. Verifieringsmedel via innovationskontoret är ${fk(GRANT)}, beviljas dag 13 och betalas ut efter perioden.

## Ekonomitabell per spår

`;
for (const t of TRACK_ORDER) {
  const d = TRACKS[t];
  const rows = Object.entries(d.econ).flatMap(([k, v]) => {
    const name = PARAM[k] ?? k;
    if (typeof v === "number") {
      const val = k.endsWith("Ppm") ? `${v / 10000} %` : COUNT.has(k) ? `${v} hinkar` : k === "price" || k === "unitCost" ? `${fk(kr(v))} per hink` : fk(kr(v));
      return [[name, val, ""]];
    }
    if (v && typeof v === "object" && "amount" in (v as object)) return [[name, fk(kr((v as { amount: number }).amount)), (v as { label: string }).label]];
    return [];
  });
  e += `### ${d.name}\n\n| Parameter | Belopp | Post |\n|---|---:|---|\n${rows.map((r) => `| ${r[0]} | ${r[1]} | ${r[2]} |`).join("\n")}\n\n`;
}
e += `
## Kontrollerade räkneexempel ur utvecklingsdokumentet

Alla körs som automatiska tester och stämmer: kassan i avsnitt 4, kassakurvan i avsnitt 21 och figur 1, de fyra vägvalen i avsnitt 50, utspädningen i avsnitt 6, förtursrätten i avsnitt 50 och förlagsavräkningen i avsnitt 62.

## Testfall per spår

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

// ---------------- Scenpaket ----------------
let sp = `# Entreprenörskapslyftet – scenpaket: före klockan 16

Version 0.3 · ${today} · Genererad ur spelets innehåll. Ändra i \`src/engine/content.ts\` och \`common.ts\`.

## Gemensam struktur

Torsdag vecka 3. Samma tryck i alla tre spår: styrelsemöte om tolv minuter, en motpart som behöver besked före 16, ett kassaglapp på måndag och en hämtning klockan 17.

1. **13.48 – Före styrelsen (ett val):** ${Object.values(PREBOARD).map((x) => x.label.toLowerCase()).join(" / ")}.
2. **14.00 – Styrelsen:** ${Object.values(BOARD(TRACKS.digital)).map((x) => x.label.toLowerCase()).join(" / ")}.
3. **14.30–16.00 – Tre spelblock** av fem möjliga samtal: motparten, genomgång med specialisten, kontroll av den avgörande osäkerheten, Alex, samt ett profilsamtal (Noor på innovationskontoret för forskare, en tidigare kollega för branscherfarna).
4. **15.55 – Förutsägelse:** kassan, motpartens drag, mest osäkra antagande, säkerhet 50–90 %.
5. **16.00 – Beslut:** besked A/B/C, mandat till specialisten, hämtningen.
6. **Veckobrev:** följder dag för dag med orsak, kassakurva, relationer, löften, medaljer, förutsägelse mot utfall, omspel i samma omvärld.

## Profiler

${Object.values(PROFILES).map((p) => `- **${p.name}.** ${p.line} ${p.detail}`).join("\n")}

`;
for (const t of TRACK_ORDER) {
  const d = TRACKS[t];
  sp += `## ${d.name} – ${d.tagline.toLowerCase()}\n\n### Öppning\n\n${d.opening.map((l) => `> ${l}`).join("\n>\n")}\n\n`;
  sp += `### Personer\n\n- **${d.motpart.name}**, ${d.motpart.role}\n- **${d.specialist.name}**, ${d.specialist.role}\n- Konkurrent om ${d.slot}: ${d.competitor}\n\n`;
  sp += `### Avgörande osäkerhet\n\n${d.extAssumption}. Sannolikhet att det håller: ${Math.round(d.pOk * 100)} %.\n\n- Specialistens bedömning om det håller: ${d.hint.ok}\n- Om det inte håller: ${d.hint.bad}\n- Kontroll (${d.kontroll.label.toLowerCase()}): ${d.kontroll.ok} / ${d.kontroll.bad}\n- Samtal med motparten: ${d.motpartCall}\n\n`;
  sp += `### Besked klockan 16\n\n| | Besked | Pris och tid | Blir bindande |\n|---|---|---|---|\n${offers.map((o) => `| ${o} | ${d.offers[o].label} | ${d.offers[o].detail} | ${d.offers[o].binds} |`).join("\n")}\n\n`;
  sp += `Mandat: ${mandates.map((m) => `*${d.mandateText[m]}*`).join(" / ")}.\n\n### Följder (mandat med gräns respektive inget mandat)\n\n`;
  for (const o of offers)
    for (const ok of o === "C" ? [true] : [true, false])
      for (const m of (o === "C" ? ["grans"] : ["grans", "inget"]) as Mandate[]) {
        const r = simulate(t, "bransch", { preBoard: "prognos", board: "tidig", actions: [], offer: o, mandate: m, home: "ringt" }, seedFor(t, ok));
        const lines = r.consequences.filter((c) => !["home", "board"].includes(c.cause) && !c.text.startsWith("Ägarlånet"));
        sp += `**${o}${o === "C" ? "" : ok ? ", gynnsam omvärld" : ", ogynnsam omvärld"}, mandat ${m === "grans" ? "med gräns" : "saknas"}:** ${lines.map((c) => `${dayLabel(c.day)}: ${c.text}`).join(" ")}${r.medals.length ? ` *Medaljer: ${r.medals.join(", ")}.*` : ""}\n\n`;
      }
}
sp += `## Vecka 3 och 4: dagarna efter beslutet

Efter klockan 16 går spelet vidare dag för dag till torsdag dag 14. Varje dag visar inkorgen det som hänt, kassan som grundaren ser den (bokfört plus prognos utifrån det som är känt) och kommande förfall. Händelser som beror på omvärlden syns först den dag de blir kända. Beslut kan dyka upp på vägen.

### Kassakris: vilken vardag som helst

Visas varje morgon då saldot inte räcker till dagens förfall. Alternativen och deras kostnader står i \`docs/ekonomimodell.md\`. Det vanligaste är måndag dag 4. En andra kris kommer ofta måndag dag 11, när det uppskjutna förfallet möter en sen inbetalning och en ordförande som inte går att nå.

### Förfrågningar: andra människors initiativ

Andra hör av sig med egna frågor och tidsfrister. Den som inte svarar samma dag får ändå en följd.

`;
for (const t of TRACK_ORDER) {
  sp += `**${TRACKS[t].name}**\n\n`;
  for (const r of requestsFor(t)) {
    sp += `- *${dayLabel(r.day)}, ${r.from}, ${r.role}.* ${r.text.join(" ")} Svar: ${r.options.map((o) => `${o.label.toLowerCase()} (${o.detail})`).join("; ")}; eller inget svar.\n`;
  }
  sp += "\n";
}
sp += `
### Tisdag dag 5: det går inte som planerat

Visas bara när beskedet A har gett ett bakslag, ingen har mandat och grundaren inte redan visste. Valen: *${WARNING_CHOICES("motparten").ring.label.toLowerCase()}* eller *${WARNING_CHOICES("motparten").vanta.label.toLowerCase()}*. Att ringa räddar löftet i omförhandlad form men ger ingen medalj; att vänta ger samma utfall som i steg 1.

`;
const states: [string, WeekSummary][] = [
  ["Efter en vecka där löftet hölls", { motpartTrust: 3, promise: "hållet", extOk: true, move: "hela", offer: "A", specialistTrust: 2, flags: [] }],
  ["Efter ett mindre steg", { motpartTrust: 2, promise: "hållet", extOk: true, move: "mindre", offer: "B", specialistTrust: 1, flags: [] }],
  ["Efter ett brutet löfte", { motpartTrust: -2, promise: "brutet", extOk: false, move: "vantar", offer: "A", specialistTrust: -1, flags: [] }],
];
for (const t of TRACK_ORDER) {
  const d = TRACKS[t];
  sp += `## Vecka 4, fredag dag 8 – ${d.name}: ${d.deal.title.toLowerCase()}\n\nMotpart: **${d.deal.who.name}**, ${d.deal.who.role}. Före mötet gör spelaren en andra förutsägelse: godtas ett motbud, och var hamnar kassan dag 14?\n\n`;
  sp += `### Tisdagens varning\n\n${d.warning.map((l) => `> ${l}`).join("\n>\n")}\n\n`;
  for (const [name, w] of states) {
    sp += `### ${name}\n\n${d.deal.intro(w).map((l) => `> ${l}`).join("\n>\n")}\n\n| | Alternativ | Pengar | Blir bindande | Öppet |\n|---|---|---|---|---|\n`;
    for (const o of d.deal.options(w)) sp += `| ${o.id} | ${o.label} | ${o.detail} | ${o.binds} | ${o.available ? "ja" : `nej: ${o.why}`} |\n`;
    sp += `\nMotbudet godtas i det här läget: **${d.deal.counterAccepted(w) ? "ja" : "nej"}**.\n\n`;
  }
}
writeFileSync("docs/scenpaket-fore-klockan-16.md", sp);
console.log("docs genererade");
