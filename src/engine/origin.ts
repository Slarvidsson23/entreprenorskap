/**
 * Säsong 0: Innan bolaget. Åtta scener från mars till kvällen före vecka 1. Valen bygger grundaren:
 * idén (spåret), bakgrunden (profilen), vardagen, Alex, det andra i livet, pengarna, mentorn och
 * löftet till dig själv. Resultatet sparas som `origin` i sparfilen och blir grunden för säsong 1.
 *
 * Följderna i säsong 1 är flaggor, ändringar i hushållets buffert och Alex utgångsläge, och
 * händelser och förfrågningar som bara finns om valet gjordes. Allt är deterministiskt.
 */
import { kr, formatKr } from "./core";
import { LIFE } from "./common";
import { chapterDef } from "./season";
import { RECRUIT_REQUESTS } from "./recruit";
import { RARITY_REQUESTS } from "./rarities";
import type { Ctx, RequestDef } from "./track";
import type { LifeId, ProfileId, TrackId } from "./types";

const f = (n: number) => formatKr(kr(n));
const SINCE = "sasong-1.2";

export interface S0Option {
  id: string;
  label: string;
  /** Det som händer när du väljer. */
  text: string[];
  /** Det här tar du med dig in i säsong 1. */
  carry: string;
  requires?: (picks: Record<string, string>) => boolean;
  track?: TrackId;
  profile?: ProfileId;
  life?: LifeId;
  flags?: string[];
  household?: number; // kronor till eller från hushållets buffert
  alex?: number; // Alex utgångsläge
}

export interface S0Scene {
  id: string;
  title: string;
  when: string;
  text: (picks: Record<string, string>) => string[];
  question: string;
  options: S0Option[];
}

const IDEA_SHORT: Record<TrackId, string> = {
  digital: "prognoserna",
  livsmedel: "soppan",
  medtech: "övningarna",
};

export const SEASON0: S0Scene[] = [
  {
    id: "ide",
    title: "Det som skaver",
    when: "En tisdag i mars",
    text: () => [
      "Du har sett samma sak hända tre gånger nu. Någon gör ett arbete som blir fel, och alla vet varför.",
      "Den här gången skriver du ner det i telefonen innan du hinner glömma det.",
    ],
    question: "Vilket problem är det?",
    options: [
      {
        id: "digital",
        label: "Kampanjprognoserna som slår fel varje jul",
        track: "digital",
        text: [
          "Du sitter hos en grossist i Borås och tittar på förra årets julkampanj. Prognosen missade med 31 procent.",
          "Planeraren Petra visar sitt Excelark. Flikarna heter ”NY”, ”NY2”, ”NY2 rätt” och ”använd denna”.",
          "– Alla vet att den är fel, säger hon. Ingen hinner göra en bättre.",
        ],
        carry: "Bolaget: beslutsstöd för grossisters kampanjprognoser. Teo, dataingenjör på halvtid, har sagt ja till att börja.",
      },
      {
        id: "livsmedel",
        label: "Soppan som inte håller till fredag",
        track: "livsmedel",
        text: [
          "Du står i ett restaurangkök på Linnégatan i Göteborg. Kökschefen Nadia häller ut fyra liter linssoppa i avloppet. Den gjordes i måndags.",
          "– Den ska hålla fem dagar, säger hon. Den håller tre. Ingen soppa i hink håller fem dagar.",
        ],
        carry: "Bolaget: soppor och såser i hink till storkök, som håller fem dagar. Samira, produktutvecklare, är med från början.",
      },
      {
        id: "medtech",
        label: "Övningarna som görs fel hemma",
        track: "medtech",
        text: [
          "En fysioterapeut i Linköping visar dig ett hemmabygge: en bräda, två gummiband och en mobiltelefon fasttejpad med silvertejp.",
          "Patienter med nya knäleder ska göra övningarna hemma. De flesta gör dem fel.",
          "– Jag ser dem en gång i veckan, säger hon. Resten av veckan vet ingen vad de gör.",
        ],
        carry: "Bolaget: ett hjälpmedel som visar patienten om en rehabövning görs rätt. Amal, som kan kvalitet och regelverk, har lovat att vara med.",
      },
    ],
  },
  {
    id: "bakgrund",
    title: "Varifrån du kommer",
    when: "Samma vecka, på kvällen",
    text: (p) => [
      "Du sitter vid köksbordet med datorn. Bolagsverkets formulär frågar efter bolagets verksamhet. Du skriver tre meningar om " + IDEA_SHORT[(p.ide as TrackId) ?? "digital"] + " och stryker dem.",
      "Alex frågar vad du har som ingen annan har. Du vet svaret, men inte om det räcker.",
    ],
    question: "Var kommer du ifrån?",
    options: [
      {
        id: "forskare",
        label: "Från forskningen",
        profile: "forskare",
        text: [
          "Du har doktorerat på frågan och har ett resultat som ingen annan har publicerat. Universitetet äger en del av rättigheterna.",
          "Noor på innovationskontoret har gett dig sitt direktnummer. – Ring innan du visar något offentligt, säger hon.",
        ],
        carry: "Forskare med ett resultat. Noor på innovationskontoret kan hjälpa med verifieringsmedel och patent.",
      },
      {
        id: "bransch",
        label: "Från branschen",
        profile: "bransch",
        text: [
          "Du har arbetat femton år i branschen. Du vet vem som bestämmer och vem som bara säger att de bestämmer. Du vet vem som svarar i telefon en fredag efter tre.",
          "En tidigare kollega har lovat att gå i god för dig.",
        ],
        carry: "Branscherfaren. En tidigare kollega kan gå i god för dig hos kunden.",
      },
    ],
  },
  {
    id: "vardag",
    title: "Hur du ska leva under tiden",
    when: "April",
    text: () => [
      "Bolaget kan inte betala dig lön det första året. Kanske inte det andra heller.",
      "Ni har räknat på hushållet en söndag på baksidan av ett kuvert. Hyran är 11 400 kr i månaden. Mat och förskola är 9 000 kr.",
    ],
    question: "Hur får du ihop det?",
    // Läses när den används: LIFE finns inte än när modulen laddas, på grund av importordningen.
    get options(): S0Option[] {
      return (["heltid", "deltid", "studier", "omsorg"] as LifeId[]).map((id) => ({
        id,
        label: LIFE[id].name,
        life: id,
        text: [LIFE[id].line],
        carry: `Hushållets buffert börjar på ${f(LIFE[id].privateCash)}.`,
      }));
    },
  },
  {
    id: "alex",
    title: "Alex",
    when: "En söndag i april, vid diskbänken",
    text: () => ["Alex torkar samma tallrik för tredje gången.", "– Vad betyder det här för oss? Konkret. Pengar och tid."],
    question: "Vad kommer ni fram till?",
    options: [
      {
        id: "stod",
        label: "Alex säger: kör",
        alex: 1,
        flags: ["alex-stod"],
        text: ["– Kör, säger Alex. Jag tar fler hämtningar i vår. Men jag vill veta när det brinner, inte efteråt."],
        carry: "Alex stöttar dig. Relationen börjar ett steg högre. Alex vill få veta när något går snett.",
      },
      {
        id: "grans",
        label: "Alex vill ha en gräns",
        flags: ["alex-grans"],
        text: ["– Sparkontot är vårt, säger Alex. Inga pengar därifrån till bolaget utan att vi pratat först. Lova det.", "Du lovar."],
        carry: "Ett löfte till Alex: inga pengar från sparkontot till bolaget utan att ni pratat först.",
      },
      {
        id: "eget",
        label: "Alex startar också eget",
        household: -10000,
        flags: ["alex-eget"],
        text: [
          "Alex har sagt upp sig från skolan och hyr en keramikverkstad i en källare två kvarter bort. Brännugnen kostade 38 000 kr begagnad.",
          "– Då är vi två som inte vet hur det går, säger Alex. Det är nästan lugnande.",
        ],
        carry: "Alex driver en keramikverkstad. Hushållets buffert är 10 000 kr lägre, och ni vet hur den andras dagar ser ut.",
      },
      {
        id: "tyst",
        label: "Ni pratar om något annat",
        alex: -1,
        flags: ["alex-tyst"],
        text: ["Du säger att det är för tidigt att säga något. Alex nickar och ställer in tallriken i skåpet.", "Registreringsbeviset från Bolagsverket kommer med posten på fredagen. Det ligger på hallbyrån en vecka."],
        carry: "Alex vet inte hur mycket bolaget kommer att ta. Relationen börjar ett steg lägre.",
      },
    ],
  },
  {
    id: "livet",
    title: "Det andra i livet",
    when: "Maj",
    text: () => ["Bolaget tar inte hand om sig självt. Det gör inget annat heller."],
    question: "Vad mer finns i ditt liv just nu?",
    options: [
      {
        id: "mamma",
        label: "Mamma är sjuk",
        flags: ["mamma"],
        text: ["Mamma bor kvar i radhuset i Jönköping. I februari fick hon hjärtsvikt. Hon säger att det inte är något.", "Hemtjänsten kommer två gånger om dagen. Din syster bor i Umeå."],
        carry: "Mamma i Jönköping är sjuk. Ibland behöver du åka dit, och det går inte att planera.",
      },
      {
        id: "hund",
        label: "En hund",
        flags: ["hund"],
        text: ["Kaj är en strävhårig vorsteh på två år. Han behöver en timme ute på morgonen, och han äter allt som ligger på golvet.", "Hundrastgården vid parken öppnar 06.00. Där står samma människor varje morgon."],
        carry: "Hunden Kaj. En timme varje morgon och en del oväntade kostnader. I hundrastgården träffar du samma människor varje dag.",
      },
      {
        id: "brf",
        label: "Ordförande i bostadsrättsföreningen",
        flags: ["brf"],
        text: ["Föreningen har 46 lägenheter och ska byta stammar i höst. Ingen annan ville bli ordförande.", "Varje kväll ligger tre nya mejl om badrumsmattor i inkorgen."],
        carry: "Ordförande i bostadsrättsföreningen. Stambytet tar kvällar, och grannarna vet var du bor.",
      },
      {
        id: "mistlur",
        label: "Morfars mistlur",
        flags: ["mistlur"],
        text: ["Din morfar var fyrvaktare på Väderöarna i trettio år. När han dog fick du hans mistlur, en tratt av mässing med en handpump.", "Den står i hallen. Ingen vet vad man ska göra med den."],
        carry: "En mistlur i hallen, efter morfar som var fyrvaktare. Den gör ingen nytta.",
      },
      {
        id: "inget",
        label: "Inget mer just nu",
        text: ["Det får räcka som det är.", "Du skriver in en löprunda på tisdagar i kalendern. Den står kvar där i två veckor."],
        carry: "Inget mer just nu. Bara Alex och barnet räknar med din tid.",
      },
    ],
  },
  {
    id: "pengar",
    title: "Pengarna",
    when: "Juni",
    text: () => ["Bolaget har sitt aktiekapital och lite till. Hushållet har sparkontot.", "Någon behöver en buffert den måndag bolagets pengar inte räcker."],
    question: "Gör du bufferten större?",
    options: [
      {
        id: "som",
        label: "Låt sparkontot vara som det är",
        text: ["Du låter det vara. Det som finns, finns."],
        carry: "Bufferten är det din vardag ger.",
      },
      {
        id: "bil",
        label: "Sälj bilen",
        household: 38000,
        flags: ["ingen-bil"],
        text: ["En Volvo V70 från 2014 med dragkrok. Den går för 38 000 kr på fyra dagar.", "Nästa gång du ska till en kund utanför stan får du hyra bil."],
        carry: "38 000 kr mer i bufferten. Ingen bil: resor kostar mer och tar längre tid.",
      },
      {
        id: "moster",
        label: "Låna av moster Inga",
        household: 50000,
        flags: ["moster"],
        text: ["Moster Inga har 50 000 kr på ett konto som hon kallar ”det som ska användas”.", "– Tillbaka när det går, säger hon. Ingen ränta. Men jag vill höra hur det går."],
        carry: "50 000 kr mer i bufferten, lånat av moster Inga utan ränta och utan datum.",
      },
      {
        id: "bolan",
        label: "Höj bolånet",
        household: 100000,
        flags: ["bolan"],
        text: ["Banken höjer bolånet med 100 000 kr. Hushållets räntekostnad ökar med 290 kr i månaden.", "Alex skriver under. Hen läser varje rad två gånger."],
        carry: "100 000 kr mer i bufferten, mot ett större bolån som Alex också har skrivit under.",
      },
    ],
  },
  {
    id: "margit",
    title: "Margit",
    when: "Augusti",
    text: () => [
      "Du har hört talas om henne. Margit Rehn tog över sin pappas beslagsfabrik i Anderstorp 1968, när hon var 23 år. Hon sålde den 2004.",
      "Folk säger att hon ger bra råd. De säger också att man ska ha gott om tid.",
    ],
    question: "Var träffar du henne?",
    options: [
      {
        id: "tag",
        label: "På tåget från Nässjö",
        flags: ["margit", "margit-tag"],
        text: ["Hon sitter mittemot dig från Nässjö till Göteborg. Hon pratar i två timmar och tjugo minuter, mest om en telexapparat som hette Bertil.", "När du kliver av har hon skrivit sitt nummer på din biljett."],
        carry: "Margit Rehn, 81 år, är din mentor. Fråga henne när du vill. Svaren tar tid.",
      },
      {
        id: "kvall",
        label: "På en kväll för nya företagare",
        flags: ["margit", "margit-kvall"],
        text: ["Hon är kvällens talare och går 40 minuter över tiden. Ingen går hem.", "Efteråt frågar hon vad ditt bolag gör. Du svarar med tre meningar. – Två hade räckt, säger hon."],
        carry: "Margit Rehn, 81 år, är din mentor. Fråga henne när du vill. Svaren tar tid.",
      },
      {
        id: "hundrast",
        label: "I hundrastgården",
        requires: (p) => p.livet === "hund",
        flags: ["margit", "margit-hund"],
        text: ["Hennes tax heter Pontus den fjärde. Han och Kaj blir vänner på tre sekunder.", "Margit står kvar en timme i regnet och frågar om ditt bolag."],
        carry: "Margit Rehn, 81 år, är din mentor. Ni ses i hundrastgården. Svaren tar tid.",
      },
      {
        id: "noor",
        label: "Via Noor på innovationskontoret",
        requires: (p) => p.bakgrund === "forskare",
        flags: ["margit", "margit-noor"],
        text: ["Noor ger dig ett telefonnummer som börjar på 0371.", "– Hon har inget med forskning att göra, säger Noor. Det är därför du ska ringa henne."],
        carry: "Margit Rehn, 81 år, är din mentor. Noor tycker att du behöver henne. Svaren tar tid.",
      },
      {
        id: "nej",
        label: "Du hinner inte",
        flags: ["margit-sen"],
        text: ["Du tackar nej till kaffet. Du har för mycket att göra.", "Margit skriver sitt nummer på en servett ändå. – När du har tid, säger hon. Det brukar bli i november."],
        carry: "Margits nummer står på en servett. Hon hör av sig ändå, men mer sällan.",
      },
    ],
  },
  {
    id: "lofte",
    title: "Det du lovar dig själv",
    when: "Kvällen före vecka 1",
    text: () => ["I morgon börjar det på riktigt. Du skriver en mening på insidan av anteckningsboken.", "Ingen annan kommer att läsa den."],
    question: "Vad skriver du?",
    options: [
      { id: "majoritet", label: "Jag behåller majoriteten i bolaget", flags: ["lofte-majoritet"], text: ["Du skriver det med versaler."], carry: "Löfte till dig själv: grundarna äger mer än hälften av bolaget." },
      { id: "privat", label: "Jag sätter inte in våra sparpengar i bolaget", flags: ["lofte-privat"], text: ["Du stryker under ”våra”."], carry: "Löfte till dig själv: hushållets sparpengar stannar i hushållet." },
      { id: "hamtning", label: "Jag missar ingen hämtning", flags: ["lofte-hamtning"], text: ["Du ritar en liten klocka som visar 17."], carry: "Löfte till dig själv: du missar ingen hämtning." },
      { id: "sanning", label: "Jag säger som det är till styrelsen, också när det är dåligt", flags: ["lofte-sanning"], text: ["Det tar tre försök att få meningen kort."], carry: "Löfte till dig själv: styrelsen får veta läget som det är." },
      { id: "inget", label: "Jag skriver ingenting", text: ["Sidan förblir tom."], carry: "Inget löfte till dig själv. Du har nog med andras." },
    ],
  },
];

/** Löftet till dig själv, som det står i anteckningsboken. */
export const SELF_PROMISE: Record<string, string> = {
  majoritet: "Jag behåller majoriteten i bolaget",
  privat: "Jag sätter inte in våra sparpengar i bolaget",
  hamtning: "Jag missar ingen hämtning",
  sanning: "Jag säger som det är till styrelsen, också när det är dåligt",
};

export interface Origin {
  track: TrackId;
  profile: ProfileId;
  life: LifeId;
  flags: string[];
  household: number; // kronor
  alex: number;
  card: { scene: string; label: string; carry: string }[];
}

/** Scenen som väntar, eller null när alla är valda. Hoppar över alternativ som inte går att välja. */
export function nextScene(picks: Record<string, string>): S0Scene | null {
  return SEASON0.find((s) => !(s.id in picks)) ?? null;
}

export function optionsFor(scene: S0Scene, picks: Record<string, string>): S0Option[] {
  return scene.options.filter((o) => !o.requires || o.requires(picks));
}

/** Kontrollera valen i säsong 0. Returnerar ett felbesked som går att förstå, eller null. */
export function checkOrigin(picks: unknown): string | null {
  if (!picks || typeof picks !== "object") return "Valen från säsong 0 saknas.";
  const p = picks as Record<string, string>;
  for (const s of SEASON0) {
    if (!(s.id in p)) return `Säsong 0 saknar valet i scenen ”${s.title}”.`;
    const o = s.options.find((x) => x.id === p[s.id]);
    if (!o) return `Säsong 0 har ett okänt val i scenen ”${s.title}”.`;
    if (o.requires && !o.requires(p)) return `Valet ”${o.label}” i scenen ”${s.title}” går inte med de andra valen.`;
  }
  for (const k of Object.keys(p)) if (!SEASON0.some((s) => s.id === k)) return `Säsong 0 har en okänd scen: ${k}.`;
  return null;
}

export function originOf(picks: Record<string, string>): Origin {
  const err = checkOrigin(picks);
  if (err) throw new Error(err);
  const chosen = SEASON0.map((s) => ({ s, o: s.options.find((x) => x.id === picks[s.id])! }));
  const by = (id: string) => chosen.find((x) => x.s.id === id)!.o;
  return {
    track: by("ide").track!,
    profile: by("bakgrund").profile!,
    life: by("vardag").life!,
    flags: [...new Set(chosen.flatMap((x) => x.o.flags ?? []))].sort(),
    household: chosen.reduce((a, x) => a + (x.o.household ?? 0), 0),
    alex: chosen.reduce((a, x) => a + (x.o.alex ?? 0), 0),
    card: chosen.map((x) => ({ scene: x.s.title, label: x.o.label, carry: x.o.carry })),
  };
}

// ---------------- Följder i säsong 1 ----------------

/** En händelse utan val: den bara händer, om villkoret gäller. */
export interface Happening {
  chapter: number;
  day: number;
  when(c: Ctx): boolean;
  run(c: Ctx): void;
}

const HAPPENINGS: Happening[] = [
  {
    chapter: 1,
    day: 6,
    when: (c) => c.hasFlag("hund"),
    run(c) {
      c.say(6, "Kaj åt en strumpa på tisdagskvällen. Veterinären i Mölndal tar 4 200 kr. Du betalar från hushållets konto.", "world");
      c.household(kr(-4200));
    },
  },
  {
    chapter: 1,
    day: 4,
    when: (c) => c.hasFlag("ingen-bil") && c.offer === "A",
    run(c) {
      c.add({ id: "O1-5-hyrbil", day: 5, amount: kr(-1180), label: "Hyrbil till kunden, en dag", status: "avtalat", cause: "world", known: 4 });
      c.say(4, "Bussen till kunden tar en timme och fyrtio minuter. Du bokar en hyrbil till tisdag för 1 180 kr på bolagets kort.", "world");
    },
  },
  {
    chapter: 2,
    day: 4,
    when: (c) => c.hasFlag("bolan"),
    run(c) {
      c.say(4, "Den första höjda räntan på bolånet dras från hushållets konto: 290 kr.", "world");
      c.household(kr(-290));
    },
  },
  {
    chapter: 3,
    day: 4,
    when: (c) => c.hasFlag("alex-stod") && c.hasFlag("privat-lan") && !c.hasFlag("alex-vet"),
    run(c) {
      c.say(4, "– Du sa att du skulle säga till när det brann, säger Alex. Jag såg det i appen.", "world");
      c.rel("alex", -1, "Hen fick veta det från banken, inte från dig.", "world");
    },
  },
];

export function happeningsFor(chapter: number): Happening[] {
  return HAPPENINGS.filter((h) => h.chapter === chapter);
}

/** Förfrågningar som finns för att grundaren valde något i säsong 0. */
function originRequests(track: TrackId, chapter: number): RequestDef[] {
  const out: RequestDef[] = [];
  const spec = chapterDef(track, chapter).specialist.name;
  const motpart = chapterDef(track, chapter).motpart.name;
  if (chapter === 1)
    out.push({
      id: "alex-utdraget",
      day: 1,
      since: SINCE,
      from: "Alex",
      role: "din partner",
      text: ["Fredag 07.15. Alex har kontoutdraget från sparkontot på köksbänken.", "– Du har inte tagit ut någon lön sedan maj. När tänkte du säga hur det går?"],
      options: [
        { id: "allt", label: "Berätta allt: kassan, måndagens förfall och vad du inte vet", detail: "Det tar en halvtimme före förskolan." },
        { id: "lugnt", label: "Säg att det går bra", detail: "Det går fort." },
      ],
      when: (c) => c.hasFlag("alex-tyst"),
      resolve(c, reply) {
        if (reply === "allt") {
          c.say(1, "Ni står vid köksbänken tills det är dags att gå. Alex frågar två saker och skriver upp måndagens belopp på kylskåpet.", "choice:request");
          c.rel("alex", 2, "Hen fick veta hur det är.", "choice:request");
          c.flag("alex-vet");
        } else if (reply === "lugnt") {
          c.say(1, "– Okej, säger Alex. Hen tar sin jacka.", "choice:request");
          c.flag("alex-lugnad");
        } else {
          c.say(1, "Du säger att du är sen. Alex lägger tillbaka kontoutdraget i lådan.", "choice:request");
          c.rel("alex", -1, "Hen frågade och fick inget svar.", "choice:request");
        }
      },
    });
  if (chapter === 2) {
    out.push({
      id: "mamma-akuten",
      day: 5,
      since: SINCE,
      from: "Hemtjänsten i Jönköping",
      role: "undersköterska",
      text: [
        "Tisdag 10.20. Hemtjänsten ringer. Mamma har ramlat i badrummet. Hon är på akuten på Ryhov för kontroll.",
        "– Hon säger att du inte ska komma. Vi tycker att någon borde komma.",
      ],
      options: [
        { id: "aka", label: "Åk till Jönköping nu", detail: "Du är borta resten av tisdagen och onsdagen." },
        { id: "syster", label: "Ring din syster i Umeå och be henne flyga ner", detail: "Du betalar flyget, 2 900 kr." },
        { id: "kvall", label: "Åk i kväll efter jobbet", detail: "Du är framme 21.30." },
      ],
      when: (c) => c.hasFlag("mamma"),
      resolve(c, reply) {
        if (reply === "aka") {
          c.say(5, `Du sitter på tåget 11.04${c.hasFlag("ingen-bil") ? ", utan bil" : ""}. Mamma har en spricka i handleden. Hon blir kvar en natt.`, "choice:request");
          c.household(kr(-640));
          if (c.mandate !== "inget") {
            c.say(6, `${spec} fattade onsdagens beslut själv, inom mandatet. Ingen behövde vänta på dig.`, "choice:request");
            c.rel("specialist", 1, "Hen fick ta ansvar när du var borta.", "choice:request");
          } else {
            c.say(6, `${spec} hade inget mandat. Mötet med ${motpart} flyttades till torsdag.`, "choice:request");
            c.rel("motpart", -1, "Mötet flyttades med en dags varsel.", "choice:request");
          }
          c.flag("mamma-akt");
        } else if (reply === "syster") {
          c.say(5, "Din syster tar planet 14.10 från Umeå. Du betalar biljetten, 2 900 kr.", "choice:request");
          c.household(kr(-2900));
          c.say(6, "– Hon frågade efter dig, skriver din syster. Det gör hon alltid.", "choice:request");
          c.flag("syster-akte");
        } else if (reply === "kvall") {
          c.say(5, "Du kommer fram 21.30. Mamma sover. Du sitter på en stol i korridoren till midnatt och tar första tåget hem.", "choice:request");
          c.say(6, "Du sov fyra timmar. På onsdagens möte frågar någon två gånger om du har förstått.", "choice:request");
          c.household(kr(-640));
        } else {
          c.say(6, "Hemtjänsten ringde igen på kvällen. Mamma fick åka hem med taxi. Ingen mötte henne.", "choice:request");
        }
      },
    });
    out.push({
      id: "alex-ugnen",
      day: 12,
      since: SINCE,
      from: "Alex",
      role: "din partner",
      text: ["Tisdag 18.40. Alex kommer upp från verkstaden med sot på händerna.", "– Ugnen har gått sönder. Ett nytt element kostar 8 400 kr. Jag har en julmarknad på lördag och fyrtio koppar som inte är brända."],
      options: [
        { id: "betala", label: "Ta 8 400 kr från hushållets buffert", detail: "Ni har pratat om det. Ugnen lagas i morgon." },
        { id: "lana", label: "Ring runt och hitta en ugn att låna", detail: "Det tar din onsdagseftermiddag." },
        { id: "nej", label: "Säg att det får vänta till januari", detail: "Inga pengar och ingen tid." },
      ],
      when: (c) => c.hasFlag("alex-eget"),
      resolve(c, reply) {
        if (reply === "betala") {
          c.household(kr(-8400));
          c.say(13, "Elementet kom med posten. Alex brände fyrtio koppar på torsdagskvällen.", "choice:request");
          c.rel("alex", 1, "Ni bestämde det tillsammans.", "choice:request");
        } else if (reply === "lana") {
          c.say(13, "En keramiker i Mölndal lånar ut sin ugn på torsdag. Du bär lådorna. Onsdagen går åt.", "choice:request");
          c.rel("alex", 2, "Du lade din tid på hens problem.", "choice:request");
          if (c.mandate === "inget") c.rel("specialist", -1, "Du var borta en eftermiddag utan att någon fick besluta.", "choice:request");
        } else {
          c.say(13, "Alex säljer tolv koppar på marknaden, de som redan var brända.", "choice:request");
          c.rel("alex", -2, "Hens bolag fick vänta på ditt.", "choice:request");
        }
      },
    });
  }
  if (chapter === 3) {
    out.push({
      id: "brf-stambyte",
      day: 11,
      since: SINCE,
      from: "Bengt i 4B",
      role: "vice ordförande i bostadsrättsföreningen",
      text: ["Måndag 07.55. Bengt står utanför din dörr i morgonrock.", "– Entreprenören vill börja stambytet två veckor tidigare. Vi måste ha en extrastämma, och kallelsen måste ut i dag. Du är ordförande."],
      options: [
        { id: "kalla", label: "Skriv kallelsen i kväll och led stämman på torsdag", detail: "Två kvällar." },
        { id: "bengt", label: "Be Bengt ta det den här gången", detail: "Han har aldrig lett en stämma." },
        { id: "avga", label: "Säg att du lämnar ordförandeposten", detail: "Föreningen får välja ny på stämman." },
      ],
      when: (c) => c.hasFlag("brf"),
      resolve(c, reply) {
        if (reply === "kalla") {
          c.say(14, "Stämman varade två timmar. Badrumsmattorna tog fyrtio minuter. Beslutet blev ja.", "choice:request");
          c.rel("alex", -1, "Två kvällar till på föreningen.", "choice:request");
        } else if (reply === "bengt") {
          c.say(14, "Bengt läste upp hela entreprenadavtalet på stämman. Den varade fyra timmar. Beslutet blev ja.", "choice:request");
        } else if (reply === "avga") {
          c.say(14, "Stämman valde Bengt till ordförande. Han tackade dig i fem minuter.", "choice:request");
          c.flag("brf-slut");
          c.rel("alex", 1, "Kvällarna blev era igen.", "choice:request");
        } else {
          c.say(12, "Kallelsen gick inte ut i tid. Stambytet börjar som planerat i stället.", "choice:request");
        }
      },
    });
    out.push({
      id: "moster-taket",
      day: 12,
      since: SINCE,
      from: "Moster Inga",
      role: "din moster",
      text: ["Tisdag 19.30. Moster Inga ringer. Hon pratar fort.", "– Taket läcker över sovrummet. Snickaren vill ha 30 000 kr innan han börjar. Kan jag få tillbaka en del av det jag lånade ut?"],
      optionsFor: (c) => [
        ...(c.householdNow() >= kr(30000) ? [{ id: "allt", label: "Betala tillbaka 30 000 kr i morgon", detail: `Kvar i hushållets buffert: ${formatKr(c.householdNow() - kr(30000))}.` }] : []),
        ...(c.householdNow() >= kr(10000) ? [{ id: "del", label: "Betala 10 000 kr nu och resten i februari", detail: "Ett nytt datum att hålla." }] : []),
        { id: "vanta", label: "Be henne vänta till februari", detail: "Du har inte pengarna, eller vill inte ta dem nu." },
      ],
      options: [],
      when: (c) => c.hasFlag("moster"),
      resolve(c, reply) {
        if (reply === "allt") {
          c.household(kr(-30000));
          c.say(13, "Du förde över 30 000 kr till moster Inga. Hon skickade en bild på snickaren uppe på taket.", "choice:request");
        } else if (reply === "del") {
          c.household(kr(-10000));
          c.say(13, "Du förde över 10 000 kr. Moster Inga skrev ”februari” i sin almanacka och läste upp det för dig.", "choice:request");
          c.bind("20 000 kr tillbaka till moster Inga i februari");
        } else {
          c.say(13, "– Jag förstår, säger moster Inga. Hon lånar av grannen.", "choice:request");
          c.flag("moster-vantar");
        }
      },
    });
  }
  if (chapter === 4)
    out.push({
      id: "mamma-boende",
      day: 12,
      since: SINCE,
      from: "Biståndshandläggaren",
      role: "Jönköpings kommun",
      text: [
        "Tisdag 09.30. Biståndshandläggaren ringer om mamma.",
        "– Hon har ramlat två gånger till. Vi vill ha ett möte om korttidsboende på torsdag klockan 10. Hon vill att du är med på plats.",
      ],
      options: [
        { id: "plats", label: "Åk dit på torsdag", detail: "Torsdag dag 14 är också dagen nästa runda ska vara klar." },
        { id: "telefon", label: "Var med på telefon", detail: "Mamma hör dig, men ser dig inte." },
        { id: "syster", label: "Be din syster åka", detail: "Hon tar ledigt från sitt jobb." },
      ],
      when: (c) => c.hasFlag("mamma"),
      resolve(c, reply) {
        if (reply === "plats") {
          c.say(14, "Du satt bredvid mamma på mötet. Hon fick plats på korttidsboendet från måndag. På tåget hem svarade du på 31 mejl.", "choice:request");
          c.household(kr(-640));
        } else if (reply === "telefon") {
          c.say(14, "Du var med på telefon från kontoret. Mamma sa ”ja” till allt och frågade sedan vem som pratade.", "choice:request");
        } else if (reply === "syster") {
          c.say(14, "Din syster var på mötet. Hon skickade ett sms efteråt: ”Klart. Du tar nästa.”", "choice:request");
          c.bind("Du tar nästa möte om mamma");
        } else {
          c.say(14, "Mötet hölls utan anhöriga. Beslutet skickas med post.", "choice:request");
        }
      },
    });
  return out;
}

/** Alla förfrågningar som tillkom med säsong 0, rekryteringen och rariteterna. */
export function extraRequests(track: TrackId, chapter: number): RequestDef[] {
  return [...originRequests(track, chapter), ...RECRUIT_REQUESTS(track, chapter), ...RARITY_REQUESTS(track, chapter)];
}

/** Hur löftet till dig själv gick, givet flaggorna efter säsongen. */
export function selfPromiseStatus(flags: string[]): { text: string; kept: boolean } | null {
  const kind = Object.keys(SELF_PROMISE).find((k) => flags.includes(`lofte-${k}`));
  if (!kind) return null;
  return { text: SELF_PROMISE[kind], kept: !flags.includes("lofte-brutet") };
}
