import { writeFileSync, mkdirSync } from "fs";
import { formatKr } from "../src/engine/core";
import { TRACKS, TRACK_ORDER } from "../src/engine/content";
import { simulate, makeWorld, dayLabel, START_CASH } from "../src/engine/sim";
import { PROFILES, BOARD, PREBOARD, MONDAY_TEXT, WARNING_CHOICES } from "../src/engine/common";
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
mkdirSync("docs", { recursive: true });

// ---------------- Ekonomimodell ----------------
let e = `# Entreprenörskapslyftet – ekonomimodell och testfall

Version 0.1 · ${today} · Genererad ur spelets kod (\`scripts/gen-docs.ts\`). Ändra i koden, inte här.

## Modellen

- Alla belopp lagras som heltal i öre. Saldo räknas vid slutet av varje dag, dag 0 (torsdag) till dag 14.
- Startkassa: ${formatKr(START_CASH)}. Gemensamma flöden i alla spår: −20 000 kr måndag dag 4 (avtalat), −3 000 kr dag 7 (avtalat), +18 000 kr dag 11 (planerat).
- Omvärlden bestäms av spår och startfrö: spårets avgörande osäkerhet, om specialistens bedömning stämmer (75 %) och om inbetalningen dag 11 blir sen (20 %, kommer då dag 15).
- Styrelsen: ett tidigt besked ger ägarlån 20 000 kr (dag 1 med prognos, annars dag 4), återbetalas med 20 500 kr dag 14.
- Om kassan är negativ efter måndag dag 4 flyttas måndagens förfall till dag 12 mot 1 500 kr i dröjsmålsavgift. I digitalt beslutsstöd är det Teos lön som skjuts upp, vilket kostar relationen till honom. Ordföranden reagerar om hon inte fick veta i tid.
- En faktura är en fordran, inte kassa. Fordringar visas separat och påverkar inte saldot.
- Händelser med samma id avvisas, så att ett förfall aldrig bokas två gånger.

## Kontrollerade räkneexempel ur utvecklingsdokumentet

Alla körs som automatiska tester och stämmer: kassan i avsnitt 4, kassakurvan i avsnitt 21 och figur 1, de fyra vägvalen i avsnitt 50, utspädningen i avsnitt 6, förtursrätten i avsnitt 50 och förlagsavräkningen i avsnitt 62.

## Testfall per spår

Fasta val i tabellerna: prognos före mötet, inga samtal under spelblocken, Alex ringd klockan 16. Profil: forskare.
"Kassa dag 4" är saldot efter måndagens förfall. "Första glapp" är första dag med negativt saldo.

`;
const offers: Offer[] = ["A", "B", "C"];
const mandates: Mandate[] = ["inget", "grans", "fritt"];
const boards: Board[] = ["tidig", "optimistisk"];
for (const t of TRACK_ORDER) {
  const d = TRACKS[t];
  e += `### ${d.name}\n\nOsäkerhet: ${d.extAssumption.toLowerCase()} (sannolikhet ${Math.round(d.pOk * 100)} %).\n\n`;
  e += `| Styrelsen | Besked | Omvärld | Mandat | Kassa dag 4 | Lägst | Första glapp | Kassa dag 14 | Löfte till ${d.motpart.name} | ${d.motpart.name} |\n|---|---|---|---|---:|---:|---|---:|---|---|\n`;
  for (const b of boards)
    for (const o of offers)
      for (const ok of [true, false])
        for (const m of mandates) {
          if (o === "C" && (!ok || m !== "grans")) continue;
          const ch: Choices = { preBoard: "prognos", board: b, actions: [], offer: o, mandate: m, home: "ringt" };
          const r = simulate(t, "forskare", ch, seedFor(t, ok));
          const pr = r.promises.find((p) => p.to !== "Alex");
          e += `| ${b === "tidig" ? "tidigt besked" : "planen håller"} | ${o} | ${o === "C" ? "–" : ok ? "gynnsam" : "ogynnsam"} | ${m} | ${formatKr(r.series[4].balance)} | ${formatKr(r.lowest.balance)} | ${r.firstUnpaid ? `dag ${r.firstUnpaid.day}, ${formatKr(r.firstUnpaid.shortfall)}` : "inget"} | ${formatKr(r.series[14].balance)} | ${pr?.status ?? "–"} | ${r.relations.motpart.end - r.relations.motpart.start >= 0 ? "+" : ""}${r.relations.motpart.end - r.relations.motpart.start} |\n`;
        }
  const late = simulate(t, "forskare", { preBoard: "prognos", board: "tidig", actions: [], offer: "A", mandate: "grans", home: "ringt" }, lateSeed(t));
  e += `\nMed sen inbetalning (A, tidigt besked, mandat med gräns): lägst ${formatKr(late.lowest.balance)}, första glapp ${late.firstUnpaid ? `dag ${late.firstUnpaid.day}, ${formatKr(late.firstUnpaid.shortfall)}` : "inget"}.\n\n`;
}
e += `## Iakttagelser för balansering

- Ett tidigt besked till styrelsen med prognos täcker måndagens glapp i alla spår. Ett optimistiskt besked leder till flyttat förfall i de flesta fall.
- Mandat med gräns räddar löftet vid ett bakslag i alla tre spår. Fria händer räddar det också men kostar 4 000–6 000 kr som ingen godkänt.
- Ägarlånets återbetalning dag 14 kan ge ett nytt glapp när bakslag och sen betalning sammanfaller. Det är avsiktligt: bryggan flyttar problemet, den löser det inte.
- Att avstå (C) är alltid kassamässigt tryggast. Kostnaden syns i relationer och nästa möjlighet, inte i kassan. Bör prövas i speltest: väljer spelare C för ofta?
`;
writeFileSync("docs/ekonomimodell.md", e);

// ---------------- Scenpaket ----------------
let sp = `# Entreprenörskapslyftet – scenpaket: före klockan 16

Version 0.1 · ${today} · Genererad ur spelets innehåll. Ändra i \`src/engine/content.ts\` och \`common.ts\`.

## Gemensam struktur

Torsdag vecka 3. Samma tryck i alla tre spår: styrelsemöte om tolv minuter, en motpart som behöver besked före 16, ett kassaglapp på måndag och en hämtning klockan 17.

1. **13.48 – Före styrelsen (ett val):** ${Object.values(PREBOARD).map((x) => x.label.toLowerCase()).join(" / ")}.
2. **14.00 – Styrelsen:** ${Object.values(BOARD).map((x) => x.label.toLowerCase()).join(" / ")}.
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

Efter klockan 16 går spelet vidare dag för dag till torsdag dag 14. Varje dag visar inkorgen det som hänt, kassan som grundaren ser den (bokfört plus prognos utifrån det som är känt) och kommande förfall. Händelser som beror på omvärlden syns först den dag de blir kända. Tre beslut kan dyka upp på vägen.

### Måndag dag 4: förfallet går inte att betala

Visas bara när kassan inte räcker måndag morgon.

- **${MONDAY_TEXT.flytta.label}.** ${MONDAY_TEXT.flytta.detail} Tillgängligt bara om glappet är högst 18 500 kr. I digitalt beslutsstöd är det Teos lön som skjuts upp, vilket kostar relationen till honom.
- **Ring Hedvig och be om ett ägarlån** (20 000–30 000 kr). ${MONDAY_TEXT.hedvig.detail} Sa du på torsdagen att planen höll kostar det förtroende.
- **Låna ut pengar från ert privata sparande** (högst 20 000 kr av 25 000 kr). ${MONDAY_TEXT.privat.detail}

### Tisdag dag 5: det går inte som planerat

Visas bara när beskedet A har gett ett bakslag, ingen har mandat och grundaren inte redan visste. Valen: *${WARNING_CHOICES("motparten").ring.label.toLowerCase()}* eller *${WARNING_CHOICES("motparten").vanta.label.toLowerCase()}*. Att ringa räddar löftet i omförhandlad form men ger ingen medalj; att vänta ger samma utfall som i steg 1.

`;
const states: [string, WeekSummary][] = [
  ["Efter en vecka där löftet hölls", { motpartTrust: 3, promise: "hållet", extOk: true, move: "hela", offer: "A" }],
  ["Efter ett mindre steg", { motpartTrust: 2, promise: "hållet", extOk: true, move: "mindre", offer: "B" }],
  ["Efter ett brutet löfte", { motpartTrust: -2, promise: "brutet", extOk: false, move: "vantar", offer: "A" }],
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
