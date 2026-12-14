/**
 * Rekryteringen: en process över kapitel 3 och 4 i alla tre spår. Den tar tid, kostar pengar och
 * kräver flera beslut: behov eller alternativ, kanal, intervjuer, arbetsprov, erbjudande, motbud
 * och uppsägningstid. Kandidaternas egenskaper bestäms av fröet. En del syns i intervjun, resten
 * bara i ett arbetsprov eller efter att personen har börjat.
 *
 * Supertalangen Vega Ljung är en raritet: hon finns bara om du frågar Margit och om din specialist
 * trivs (relationen är minst 2 när intervjuerna börjar).
 */
import { formatKr, kr, rng } from "./core";
import { chapterDef } from "./season";
import type { Ctx, RequestDef } from "./track";
import type { TrackId } from "./types";

const SINCE = "sasong-1.2";
const f = (n: number) => formatKr(kr(n));
const AVGIFT_PPM = 314_200; // arbetsgivaravgifter 31,42 procent
export const RECRUITER_SHARE = 0.18; // rekryteringsfirmans arvode, andel av årslönen
export const AD_COST = 5900; // sponsrad annons
export const TEST_FEE = 3000; // ersättning för arbetsprov per kandidat
export const CONSULT_HOURS = 80; // 20 timmar i veckan i fyra veckor

/** Lön i kronor per månad till kostnad med arbetsgivaravgift, avrundad uppåt till hela hundratal. */
export function employerCost(salary: number): number {
  return Math.ceil((salary * (1_000_000 + AVGIFT_PPM)) / 1_000_000 / 100) * 100;
}

export interface Role {
  title: string;
  salary: number; // kr i månaden
  rate: number; // konsultens timpris
  need: (c: Ctx) => string[];
  postpone: string;
}

export const ROLES: Record<TrackId, Role> = {
  digital: {
    title: "dataingenjör",
    salary: 46000,
    rate: 1100,
    need: (c) =>
      c.hasFlag("teo-slutar")
        ? ["Fredag 16.10. Teo har börjat skriva ner hur exporten fungerar, inför att han slutar.", "– Någon måste ta över det här efter nyår. Jag kan lära upp en person i tre veckor, inte längre."]
        : ["Fredag 16.10. Teo har jobbat till tio tre kvällar i rad.", "– Jag hinner inte både modellen och kundens frågor. Antingen tar någon över en del, eller så blir båda sämre."],
    postpone: "Kundens nya önskemål om rapporter",
  },
  livsmedel: {
    title: "produktionsledare",
    salary: 36000,
    rate: 650,
    need: () => ["Fredag 16.10. Samira har stått i provköket sedan sex.", "– Jag kan inte både utveckla recept och köra produktionen. En av dem blir lidande, och det märks i hinkarna först."],
    postpone: "Det nya receptet till vårsäsongen",
  },
  medtech: {
    title: "mekanikkonstruktör",
    salary: 50000,
    rate: 1000,
    need: () => [
      "Fredag 16.10. Amal har två högar på bordet: den tekniska dokumentationen och ritningarna till nästa prototyp.",
      "– Jag är kvalitetsansvarig. Jag kan inte konstruera det jag själv ska granska. Det är inte bara en fråga om tid.",
    ],
    postpone: "Nästa prototyp",
  },
};

export interface Candidate {
  id: "a" | "b" | "c" | "vega";
  name: string;
  age: number;
  pron: "hon" | "han";
  cv: string;
  interview: string;
  testGood: string;
  testBad: string;
}

const CANDIDATES: Record<TrackId, Candidate[]> = {
  digital: [
    { id: "a", name: "Oskar Lind", age: 34, pron: "han", cv: "Åtta år som konsult på en stor IT-byrå, i tre olika branscher.", interview: "Pratar engagerat om AI i tjugo minuter. Har ett svar på varje fråga.", testGood: "Hittade felet i julveckorna och skrev vad han inte hann kontrollera.", testBad: "Lämnade en snygg presentation. Siffrorna för julveckorna gick inte ihop." },
    { id: "b", name: "Mira Saarinen", age: 41, pron: "hon", cv: "Tolv år som analytiker på ett åkeri. Inga titlar som låter stort.", interview: "Svarar kort. Frågar två gånger hur ni mäter att en prognos har blivit bättre.", testGood: "Räknade om två kampanjer och visade var modellen missar. Ett halvt A4.", testBad: "Gjorde en noggrann analys av fel fråga. Hon hade inte frågat vad kunden ville veta." },
    { id: "c", name: "Elias Berg", age: 25, pron: "han", cv: "Nyutexaminerad civilingenjör. Ett eget projekt om väder och glassförsäljning.", interview: "Nervös i början. Visar sitt glassprojekt och blir lugn.", testGood: "Långsam start. Lösningen höll och han skrev tester till den.", testBad: "Fastnade i datatvätten och hann inte till prognosen." },
  ],
  livsmedel: [
    { id: "a", name: "Patrik Strand", age: 38, pron: "han", cv: "Köksmästare på ett konferenshotell i tio år.", interview: "Berättar om en bankett för 400 personer. Alla vid bordet skrattar.", testGood: "Körde en batch på 40 hinkar och märkte varje hink med tid och temperatur.", testBad: "Batchen smakade bra. Ingen hade loggat nedkylningen." },
    { id: "b", name: "Leila Haddad", age: 45, pron: "hon", cv: "Skiftledare på ett mejeri i femton år.", interview: "Frågar efter er HACCP-plan innan hon frågar om lönen.", testGood: "Hittade två kritiska styrpunkter som saknades i planen.", testBad: "Ville bygga om hela flödet innan första batchen. Det fanns inte tid." },
    { id: "c", name: "Jonna Ek", age: 23, pron: "hon", cv: "Nyutexaminerad livsmedelsingenjör. Praktik på ett bageri.", interview: "Har läst allt om er på nätet. Svarar snabbt och ibland fel.", testGood: "Frågade Samira tre saker och gjorde sedan rätt.", testBad: "Gjorde exakt som det stod i instruktionen, också där instruktionen var fel." },
  ],
  medtech: [
    { id: "a", name: "Fredrik Wall", age: 39, pron: "han", cv: "Konstruktör på en fordonsleverantör i elva år.", interview: "Ritar en ny version av er prototyp på whiteboarden under intervjun.", testGood: "Förbättrade fästet och dokumenterade varför, med en riskanalys.", testBad: "Fästet blev bättre. Ingen dokumentation, och han förstod inte varför den behövdes." },
    { id: "b", name: "Sanna Öberg", age: 44, pron: "hon", cv: "Konstruktör på ett medicintekniskt bolag som köptes upp förra året.", interview: "Frågar hur ni dokumenterar konstruktionsändringar. Amal ler för första gången den dagen.", testGood: "Gjorde en ändring och hela spårbarheten från krav till ritning.", testBad: "Perfekt dokumentation av en ändring som inte löste problemet." },
    { id: "c", name: "Ali Rezai", age: 27, pron: "han", cv: "Nyutexaminerad maskiningenjör. Har 3D-skrivare hemma.", interview: "Har med sig tre utskrivna fästen i en tygpåse.", testGood: "Skrev ut fem varianter, testade dem och valde en med motivering.", testBad: "Fem varianter, inget val. – Ni får välja, sa han." },
  ],
};

export const VEGA: Candidate = {
  id: "vega",
  name: "Vega Ljung",
  age: 26,
  pron: "hon",
  cv: "Har sagt upp sig från sitt förra jobb. Ingen vet riktigt vad hon gjorde där, men alla som arbetat med henne vill göra det igen.",
  interview: "Hon har redan byggt om en del av er lösning, på en helg, utan att någon bett henne. Den är bättre.",
  testGood: "Klar på två timmar. Hon lämnade också en lista med tre saker ni gör fel.",
  testBad: "",
};

const P_GOOD = { a: 0.35, b: 0.7, c: 0.5 } as const;

export interface Traits {
  good: boolean;
  notice: 0 | 1 | 3; // månader
  ask: number; // kr i månaden
  counter: boolean; // nuvarande arbetsgivare lägger ett motbud
  likesOptions: boolean;
  acceptsTrial: boolean;
  staysIfNotRaised: boolean;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Kandidatens dolda egenskaper. Bestäms av frö, spår och kandidat. */
export function traits(seed: number, track: TrackId, id: Candidate["id"], channel?: string): Traits {
  const role = ROLES[track];
  if (id === "vega") return { good: true, notice: 0, ask: Math.round((role.salary * 1.1) / 500) * 500, counter: false, likesOptions: true, acceptsTrial: false, staysIfNotRaised: false };
  const r = rng((seed ^ hash(`rk-${track}-${id}`)) >>> 0);
  let good = r() < P_GOOD[id];
  // En firma presenterar minst en kandidat som klarar jobbet.
  if (channel === "firma" && id === "b") {
    const others = (["a", "c"] as const).some((x) => rng((seed ^ hash(`rk-${track}-${x}`)) >>> 0)() < P_GOOD[x]);
    if (!others) good = true;
  }
  const n = r();
  const notice: Traits["notice"] = id === "c" ? (n < 0.6 ? 0 : 1) : n < (id === "a" ? 0.6 : 0.5) ? 3 : 1;
  const ask = Math.round((role.salary * (id === "a" ? 1.12 : id === "b" ? 1.0 : 0.86)) / 500) * 500;
  return {
    good,
    notice,
    ask,
    counter: r() < (id === "a" ? 0.5 : id === "b" ? 0.3 : 0.1),
    likesOptions: r() < (id === "a" ? 0.3 : id === "b" ? 0.5 : 0.7),
    acceptsTrial: r() < 0.5,
    staysIfNotRaised: r() < 0.5,
  };
}

/** Kandidaterna en kanal ger. */
export function candidatesFor(c: Pick<Ctx, "track" | "hasFlag" | "relNow">): Candidate[] {
  const all = CANDIDATES[c.track];
  const pick = (ids: string[]) => all.filter((x) => ids.includes(x.id));
  if (c.hasFlag("rk-kanal-natverk")) return pick(["a", "b"]);
  if (c.hasFlag("rk-kanal-mentor")) return [...pick(["b"]), ...(c.relNow("specialist") >= 2 ? [VEGA] : [])];
  return all;
}

const channelOf = (c: Ctx) => ["natverk", "annons", "firma", "mentor"].find((k) => c.hasFlag(`rk-kanal-${k}`));
const chosenOf = (c: Ctx): Candidate | null => {
  const id = (["a", "b", "c", "vega"] as const).find((x) => c.hasFlag(`rk-val-${x}`));
  if (!id) return null;
  return id === "vega" ? VEGA : CANDIDATES[c.track].find((x) => x.id === id)!;
};
const noticeText = (n: number) => (n === 0 ? "ingen uppsägningstid" : n === 1 ? "en månads uppsägningstid" : "tre månaders uppsägningstid");
/** Första arbetsdagen i kapitel 4, givet uppsägningstiden räknad från fredag dag 1. Alltid en måndag. */
const startDay = (n: number) => (n === 0 ? 11 : n === 1 ? 39 : 95);
const startText = (n: number) => (n === 0 ? "måndag dag 11" : n === 1 ? "i vecka 13" : "i vecka 21");

function hire(c: Ctx, cand: Candidate, salary: number, t: Traits, extra: string) {
  const role = ROLES[c.track];
  const cost = employerCost(salary);
  const day = cand.id === "vega" ? 4 : startDay(t.notice);
  c.recurring(`Lön ${cand.name}, ${role.title}, med arbetsgivaravgift`, kr(-cost), day, 3, "choice:request");
  c.bind(`${cand.name} börjar som ${role.title} ${cand.id === "vega" ? "måndag dag 4" : startText(t.notice)}. ${f(cost)} i månaden med arbetsgivaravgift.${extra}`);
  c.flag("rk-anstalld");
  c.flag(t.good ? "rk-bra" : "rk-svag");
  if (c.hasFlag("rk-kanal-firma")) {
    const fee = Math.round(role.salary * 12 * RECRUITER_SHARE);
    c.add({ id: "RK4-11-firma", day: 11, amount: kr(-(fee - Math.round(fee / 2))), label: "Rekryteringsfirma, andra delen", status: "avtalat", cause: "choice:request" });
  }
}

export function RECRUIT_REQUESTS(track: TrackId, chapter: number): RequestDef[] {
  const role = ROLES[track];
  const spec = chapterDef(track, chapter).specialist.name;
  const motpart = chapterDef(track, chapter).motpart.name;
  const cost = employerCost(role.salary);
  const fee = Math.round(role.salary * 12 * RECRUITER_SHARE);
  const consult = role.rate * CONSULT_HOURS;
  if (chapter === 3)
    return [
      {
        id: "rk-behov",
        day: 1,
        since: SINCE,
        from: spec,
        role: chapterDef(track, 3).specialist.role,
        text: [],
        textFor: (c) => role.need(c),
        options: [
          { id: "anstall", label: `Starta en rekrytering till en fast tjänst som ${role.title}`, detail: `Lön ${f(role.salary)} i månaden, ${f(cost)} med arbetsgivaravgift. Annons eller kontakter, intervjuer och uppsägningstid innan någon kan börja.` },
          { id: "konsult", label: "Ta in en konsult 20 timmar i veckan i fyra veckor", detail: `${f(role.rate)} i timmen, ${f(consult)} totalt. Börjar på måndag. Hälften betalas dag 11.` },
          { id: "prioritera", label: "Bestäm vad som får vänta", detail: `Ingen kostnad. ${role.postpone} skjuts upp till efter vecka 9.` },
        ],
        when: () => true,
        resolve(c, reply) {
          if (reply === "anstall") {
            c.say(1, `Du sa att ni ska anställa en ${role.title}. ${spec} ser lättad ut och frågar hur lång tid det tar.`, "choice:request");
            c.flag("rk-anstall");
          } else if (reply === "konsult") {
            c.say(1, `Du ringde en konsult som kan börja på måndag. ${spec} lägger måndagen på att visa hur allt hänger ihop.`, "choice:request");
            c.add({ id: "RK3-11-konsult", day: 11, amount: kr(-consult / 2), label: "Konsult, två första veckorna", status: "avtalat", cause: "choice:request" });
            c.add({ id: "RK3-25-konsult", day: 25, amount: kr(-consult / 2), label: "Konsult, två sista veckorna", status: "avtalat", cause: "choice:request" });
            c.rel("specialist", 1, "Hen fick hjälp inom en vecka.", "choice:request");
            c.bind("Konsult 20 timmar i veckan i fyra veckor");
            c.flag("rk-konsult");
          } else if (reply === "prioritera") {
            c.say(1, `Ni strök ”${role.postpone.toLowerCase()}” från listan för de närmaste fyra veckorna.`, "choice:request");
            c.rel("specialist", 1, "Någon bestämde vad som inte behöver göras.", "choice:request");
            c.bind(`${role.postpone} väntar till efter vecka 9`);
            c.flag("rk-prioritera");
          } else {
            c.say(12, `${spec} har arbetat till efter tio fem kvällar av sju.`, "choice:request");
            c.rel("specialist", -1, "Hen sa till och ingenting hände.", "choice:request");
          }
        },
      },
      {
        id: "rk-kanal",
        day: 4,
        since: SINCE,
        from: spec,
        role: chapterDef(track, 3).specialist.role,
        text: [`Måndag 08.30. ${spec} har skrivit ett utkast till annons på ett A4.`, "– Hur ska vi hitta någon? Jag kan inte lägga mer tid på det än det här."],
        optionsFor: (c) => [
          { id: "natverk", label: "Fråga runt bland dina kontakter", detail: "Gratis. Två namn, kanske. Det tar längre tid." },
          { id: "annons", label: "Annonsera på Platsbanken och LinkedIn", detail: `${f(AD_COST)} för en sponsrad annons. Många ansökningar att läsa.` },
          { id: "firma", label: "Anlita en rekryteringsfirma", detail: `${f(fee)}, 18 procent av årslönen. Hälften dag 11, resten när någon skriver på.` },
          ...(c.hasFlag("margit") ? [{ id: "mentor", label: "Ring Margit och fråga om hon känner någon", detail: "Gratis. Samtalet tar en timme och tio minuter." }] : []),
        ],
        options: [],
        when: (c) => c.hasFlag("rk-anstall"),
        resolve(c, reply) {
          if (reply === "natverk") {
            c.say(4, "Du skrev till tolv personer. Två svarade med ett namn.", "choice:request");
          } else if (reply === "annons") {
            c.add({ id: "RK3-5-annons", day: 5, amount: kr(-AD_COST), label: "Platsannons, sponsrad", status: "bokfört", cause: "choice:request" });
            c.say(8, "Annonsen gav 73 ansökningar. Du läste dem på kvällarna och valde ut tre.", "choice:request");
            c.rel("alex", -1, "Fyra kvällar vid datorn med ansökningar.", "choice:request");
          } else if (reply === "firma") {
            c.add({ id: "RK3-11-firma", day: 11, amount: kr(-Math.round(fee / 2)), label: "Rekryteringsfirma, första delen", status: "avtalat", cause: "choice:request" });
            c.say(4, "Firman ringde tillbaka samma eftermiddag. De har tre kandidater som de redan har träffat.", "choice:request");
          } else if (reply === "mentor") {
            c.say(4, "Margit berättade om en svetsare hon anställde 1974, som först inte ville. Efter fyrtio minuter sa hon ett namn. Sedan ett till, mer tveksamt.", "choice:request");
          } else {
            c.say(6, "Annonsutkastet ligger kvar på skrivbordet.", "choice:request");
            c.flag("rk-avbruten");
            return;
          }
          if (reply) c.flag(`rk-kanal-${reply}`);
        },
      },
      {
        id: "rk-intervju",
        day: 11,
        since: SINCE,
        from: "Rekryteringen",
        role: `${role.title}, fast tjänst`,
        text: [],
        textFor: (c) => {
          const list = candidatesFor(c);
          return [
            `Måndag 13.00. Intervjuerna. ${channelOf(c) === "firma" ? "Firman har bokat dem tätt, på en eftermiddag." : `De tar ${list.length > 2 ? "två eftermiddagar" : "en eftermiddag"}.`}`,
            ...list.map((x) => `${x.name}, ${x.age} år. ${x.cv} I intervjun: ${x.interview}`),
            ...(list.some((x) => x.id === "vega") ? ["Vega har ett papper med tre villkor. Hon lägger det på bordet innan ni har satt er."] : []),
          ];
        },
        optionsFor: (c) => {
          const list = candidatesFor(c);
          return [
            ...list.map((x) => ({ id: `valj-${x.id}`, label: `Gå vidare med ${x.name}`, detail: x.id === "vega" ? "Hon vill ha besked och villkoren på fredag." : "Du ringer med ett erbjudande på fredag." })),
            ...(list.length > 1 && !list.some((x) => x.id === "vega") ? [{ id: "prov", label: `Be ${list.map((x) => x.name.split(" ")[0]).join(" och ")} göra ett arbetsprov`, detail: `${f(TEST_FEE)} i ersättning per person. ${spec} lägger en dag på att bedöma. Besked på onsdag.` }] : []),
            { id: "om", label: "Ingen av dem. Börja om efter säsongen", detail: "Inga fler kostnader nu. Behovet finns kvar." },
          ];
        },
        options: [],
        when: (c) => !!channelOf(c) && !c.hasFlag("rk-avbruten"),
        resolve(c, reply) {
          const list = candidatesFor(c);
          if (list.some((x) => x.id === "vega")) c.flag("rar-vega");
          if (channelOf(c) === "annons" && list.length > 2) {
            c.say(11, `Du flyttade ett möte med ${motpart} för att hinna intervjua.`, "choice:request");
            c.rel("motpart", -1, "Ett möte flyttades med kort varsel.", "choice:request");
          }
          if (reply && reply.startsWith("valj-")) {
            const id = reply.slice(5);
            c.flag(`rk-val-${id}`);
            c.say(11, `Du valde ${list.find((x) => x.id === id)!.name} efter intervjun.`, "choice:request");
          } else if (reply === "prov") {
            list.forEach((x, i) => c.add({ id: `RK3-13-prov${i}`, day: 13, amount: kr(-TEST_FEE), label: `Ersättning för arbetsprov, ${x.name}`, status: "avtalat", cause: "choice:request" }));
            c.say(11, `Kandidaterna fick samma uppgift och två dagar på sig. ${spec} gör bedömningen.`, "choice:request");
            c.rel("specialist", 1, "Hen fick vara med och bedöma sin blivande kollega.", "choice:request");
            c.flag("rk-prov");
          } else if (reply === "om") {
            c.say(11, "Du tackade kandidaterna. Rekryteringen börjar om i vecka 10.", "choice:request");
            c.bind(`Ny rekrytering av ${role.title} från vecka 10`);
            c.flag("rk-avbruten");
          } else {
            c.say(13, `${list[0].name} hörde inget och tackade ja till ett annat jobb.`, "choice:request");
            c.flag("rk-avbruten");
          }
        },
      },
      {
        id: "rk-prov",
        day: 13,
        since: SINCE,
        from: spec,
        role: "bedömer arbetsproven",
        text: [],
        textFor: (c) => {
          const ch = channelOf(c);
          return [
            `Onsdag 15.00. ${spec} har läst arbetsproven två gånger.`,
            ...candidatesFor(c).map((x) => `${x.name}: ${traits(c.world.seed, c.track, x.id, ch).good ? x.testGood : x.testBad}`),
          ];
        },
        optionsFor: (c) => [
          ...candidatesFor(c).map((x) => ({ id: `valj-${x.id}`, label: `Gå vidare med ${x.name}`, detail: "Du ringer med ett erbjudande på fredag." })),
          { id: "om", label: "Ingen av dem. Börja om efter säsongen", detail: "Behovet finns kvar." },
        ],
        options: [],
        when: (c) => c.hasFlag("rk-prov"),
        resolve(c, reply) {
          if (reply && reply.startsWith("valj-")) {
            c.flag(`rk-val-${reply.slice(5)}`);
            c.say(13, "Ni bestämde er efter proven.", "choice:request");
          } else {
            c.say(13, "Ingen gick vidare. Rekryteringen börjar om i vecka 10.", "choice:request");
            c.bind(`Ny rekrytering av ${role.title} från vecka 10`);
            c.flag("rk-avbruten");
          }
        },
      },
    ];
  if (chapter === 4)
    return [
      {
        id: "rk-erbjud",
        day: 1,
        since: SINCE,
        from: "Kandidaten",
        role: `${role.title}, fast tjänst`,
        text: [],
        textFor: (c) => {
          const cand = chosenOf(c)!;
          const t = traits(c.world.seed, c.track, cand.id, channelOf(c));
          if (cand.id === "vega")
            return [
              "Fredag 10.00. Du ringer Vega. Hon svarar efter första signalen och läser upp sina villkor.",
              `– ${f(t.ask)} i månaden. Fyra veckor ledigt i oktober, jag plockar svamp i Jämtland. En kontorsstol från en dansk formgivare, den kostar 14 900 kr. Och bolagets wifi ska heta Vega.`,
              "– Jag kan börja på måndag.",
            ];
          return [`Fredag 10.00. Du ringer ${cand.name}.`, `– Jag vill ha ${f(t.ask)} i månaden, säger ${cand.pron}. Jag har ${noticeText(t.notice)}.`];
        },
        optionsFor: (c) => {
          const cand = chosenOf(c)!;
          const t = traits(c.world.seed, c.track, cand.id, channelOf(c));
          const low = Math.round((t.ask * 0.9) / 500) * 500;
          if (cand.id === "vega")
            return [
              { id: "allt", label: "Ja till allt", detail: `${f(employerCost(t.ask))} i månaden med arbetsgivaravgift från måndag dag 4. Stolen 14 900 kr. Oktober ledig.` },
              { id: "lon", label: "Ja till lönen, nej till resten", detail: "Ett normalt anställningsavtal." },
              { id: "nej", label: "Tacka nej", detail: "Du vet inte vad du ska göra med henne." },
            ];
          return [
            { id: "krav", label: `Erbjud det ${cand.pron} bad om: ${f(t.ask)} i månaden`, detail: `${f(employerCost(t.ask))} med arbetsgivaravgift.` },
            { id: "optioner", label: `Erbjud ${f(low)} och 0,5 procent i personaloptioner`, detail: "Lägre lön nu, en del av bolaget på sikt." },
            { id: "prov", label: `Erbjud ${f(low)} med sex månaders provanställning`, detail: "Lägre risk för bolaget om det inte fungerar." },
          ];
        },
        options: [],
        when: (c) => !!chosenOf(c) && !c.hasFlag("rk-avbruten"),
        resolve(c, reply) {
          const cand = chosenOf(c)!;
          const t = traits(c.world.seed, c.track, cand.id, channelOf(c));
          const low = Math.round((t.ask * 0.9) / 500) * 500;
          if (cand.id === "vega") {
            if (reply === "allt") {
              c.add({ id: "RK4-4-stol", day: 4, amount: kr(-14900), label: "Kontorsstol, dansk formgivning", status: "avtalat", cause: "choice:request" });
              c.say(4, "Vega kom 07.12 på måndagen. Klockan nio hette nätverket Vega.", "choice:request");
              hire(c, cand, t.ask, t, " Fyra veckor ledigt i oktober.");
              c.flag("vega-anstalld");
              c.say(11, `Vega löste på två dagar det ${spec} har arbetat med i en månad. Hon skrev en sida om varför det hade varit svårt.`, "choice:request");
              c.rel("specialist", 2, "Någon tog över det tyngsta.", "choice:request");
              c.proof(`Vega löste det ${spec} hade fastnat på, på två dagar`);
            } else if (reply === "lon") {
              c.say(1, "– Då är det inte rätt ställe, säger Vega. Men tack för att du ringde. Det gör inte alla.", "choice:request");
              c.flag("rk-nej");
            } else {
              c.say(1, "Vega skickar ett sms klockan 10.04: ”Okej. Lycka till med julveckorna.”", "choice:request");
              c.flag("rk-nej");
            }
            return;
          }
          const accepts = reply === "krav" || (reply === "optioner" && t.likesOptions) || (reply === "prov" && t.acceptsTrial);
          if (!reply) {
            c.say(4, `${cand.name} hörde inget på fredagen och tackade ja till ett annat jobb på måndagen.`, "choice:request");
            c.flag("rk-nej");
            return;
          }
          if (!accepts) {
            c.say(4, `${cand.name} ringde på måndagen och tackade nej. ${reply === "prov" ? "– Jag lämnar inte en fast anställning för en provanställning." : "– Optionerna betalar inte hyran."}`, "choice:request");
            c.bind(`Ny rekrytering av ${role.title} från vecka 10`);
            c.flag("rk-nej");
            return;
          }
          if (t.counter && reply !== "krav") {
            c.say(4, `${cand.name} sa ja på fredagen. På måndagen ringde ${cand.pron} igen: arbetsgivaren lade ett motbud, och ${cand.pron} stannar.`, "choice:request");
            c.flag("rk-nej");
            return;
          }
          if (t.counter) {
            c.say(4, `${cand.name} sa ja på fredagen. På måndagen ringde ${cand.pron}: arbetsgivaren vill inte släppa ${cand.pron === "hon" ? "henne" : "honom"}.`, "choice:request");
            c.flag("rk-motbud");
            return;
          }
          const salary = reply === "krav" ? t.ask : low;
          c.say(4, `${cand.name} skrev på. ${cand.pron === "hon" ? "Hon" : "Han"} börjar ${startText(t.notice)}, efter ${noticeText(t.notice)}.`, "choice:request");
          hire(c, cand, salary, t, reply === "optioner" ? " Personaloptioner 0,5 procent." : reply === "prov" ? " Sex månaders provanställning." : "");
          if (reply === "prov") c.flag("rk-provanst");
          if (reply === "optioner") c.flag("rk-optioner");
        },
      },
      {
        id: "rk-motbud",
        day: 6,
        since: SINCE,
        from: "Kandidaten",
        role: `${role.title}, motbud från nuvarande arbetsgivare`,
        text: [],
        textFor: (c) => {
          const cand = chosenOf(c)!;
          return [`Onsdag 09.00. ${cand.name} ringer.`, "– De erbjuder 5 000 kr mer i månaden om jag stannar. Jag vill egentligen till er. Kan ni möta det?"];
        },
        optionsFor: (c) => {
          const t = traits(c.world.seed, c.track, chosenOf(c)!.id, channelOf(c));
          return [
            { id: "hoj", label: `Höj till ${f(t.ask + 5000)} i månaden`, detail: `${f(employerCost(t.ask + 5000))} med arbetsgivaravgift.` },
            { id: "lat", label: "Säg att erbjudandet står kvar som det är", detail: "Hen får välja själv." },
          ];
        },
        options: [],
        when: (c) => c.hasFlag("rk-motbud"),
        resolve(c, reply) {
          const cand = chosenOf(c)!;
          const t = traits(c.world.seed, c.track, cand.id, channelOf(c));
          if (reply === "hoj") {
            c.say(6, `${cand.name} sa upp sig samma eftermiddag.`, "choice:request");
            hire(c, cand, t.ask + 5000, t, "");
          } else if (reply === "lat" && !t.staysIfNotRaised) {
            c.say(7, `${cand.name} valde er ändå. – Det var inte pengarna, säger ${cand.pron}.`, "choice:request");
            hire(c, cand, t.ask, t, "");
          } else {
            c.say(7, `${cand.name} stannar på sitt gamla jobb.`, "choice:request");
            c.bind(`Ny rekrytering av ${role.title} från vecka 10`);
            c.flag("rk-nej");
          }
        },
      },
      {
        id: "vega-titel",
        day: 6,
        since: SINCE,
        from: "Vega Ljung",
        role: `${role.title}`,
        text: ["Onsdag 08.15. Vega har en lapp på din skärm.", "– Jag vill byta titel till Chief Mushroom Officer. Och jag vill ha fredagarna fria fram till första frosten. Jag tar igen det på nätterna."],
        options: [
          { id: "ja", label: "Ja", detail: "Visitkort 450 kr. Fredagarna går inte att planera in henne." },
          { id: "nej", label: "Nej till fredagarna, ja till titeln", detail: "Titeln kostar ingenting." },
        ],
        when: (c) => c.hasFlag("vega-anstalld"),
        resolve(c, reply) {
          if (reply === "ja") {
            c.add({ id: "RK4-7-visitkort", day: 7, amount: kr(-450), label: "Visitkort, Chief Mushroom Officer", status: "avtalat", cause: "choice:request" });
            c.say(8, "Vega var i skogen på fredagen. På lördagsnatten kom tre commits och en bild på en trattkantarell.", "choice:request");
          } else if (reply === "nej") {
            c.say(6, "– Okej, säger Vega. Titeln räcker. I dag.", "choice:request");
          } else {
            c.say(8, "Vega var inte på kontoret på fredagen. Ingen hade sagt nej.", "choice:request");
          }
        },
      },
      {
        id: "vega-optioner",
        day: 12,
        since: SINCE,
        from: "Vega Ljung",
        role: "Chief Mushroom Officer, eller dataingenjör",
        text: [],
        textFor: (c) => [`Tisdag 16.40. Vega sätter sig på ditt skrivbord.`, `– ${chapterDef(c.track, 4).competitor} har ringt. De erbjuder mer. Jag vill ha en procent av bolaget i personaloptioner, annars går jag. Jag vill inte gå.`],
        options: [
          { id: "ja", label: "Ge Vega en procent i personaloptioner", detail: "Ingen kostnad nu. Styrelsen behöver godkänna det." },
          { id: "nej", label: "Säg nej", detail: "Hon menar det." },
        ],
        when: (c) => c.hasFlag("vega-anstalld"),
        resolve(c, reply) {
          if (reply === "ja") {
            c.say(12, "– Bra, säger Vega. Då slutar jag fråga. Till januari.", "choice:request");
            c.bind("Personaloptioner till Vega: en procent, fyra års intjänande");
          } else {
            c.say(13, `Vega lämnade in sin uppsägning på onsdagen. Hon lämnade också en lista med tre saker ${spec} borde göra härnäst.`, "choice:request");
            c.flag("vega-slutar");
            c.rel("specialist", -1, "Den som tog det tyngsta går.", "choice:request");
          }
        },
      },
    ];
  return [];
}

/** Signal efter säsongen om den som anställdes, när det har märkts. */
export function recruitSignal(flags: string[]): { verdict: "håller" | "osäkert" | "spricker"; text: string } | null {
  const has = (x: string) => flags.includes(x);
  if (has("vega-anstalld")) return has("vega-slutar") ? { verdict: "spricker", text: "Vega slutar. Det hon byggde finns kvar, men bara hon förstår varför det fungerar." } : { verdict: "håller", text: "Vega är kvar. Hon ringer i oktober från en skog i Jämtland. Lösningen håller." };
  if (!has("rk-anstalld")) return has("rk-avbruten") || has("rk-nej") ? { verdict: "osäkert", text: "Rekryteringen börjar om i vecka 10. Behovet är kvar, och samma person bär det." } : null;
  if (has("rk-bra")) return { verdict: "håller", text: "Den nyanställda klarar jobbet. Efter sex veckor frågar ingen längre hur det var innan." };
  return has("rk-provanst")
    ? { verdict: "spricker", text: "Den nyanställda klarar inte jobbet. Provanställningen avslutas efter två månader. Rekryteringen börjar om." }
    : { verdict: "spricker", text: "Den nyanställda klarar inte jobbet. Utan provanställning krävs saklig grund och uppsägningstid för att avsluta anställningen." };
}
