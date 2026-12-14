/**
 * Rariteter: sällsynta händelser som är svåra att hitta. De flesta kräver ett visst val i säsong 0,
 * ett visst frö och ett visst beslut längre fram. Margit lägger ledtrådar i sina berättelser.
 * En raritet räknas som hittad när den har visat sig, oavsett vad spelaren svarar.
 */
import { formatKr, kr } from "./core";
import { chapterDef } from "./season";
import type { RequestDef } from "./track";
import type { TrackId } from "./types";

const SINCE = "sasong-1.2";
const f = (n: number) => formatKr(kr(n));
export const OTTILIA_GIFT = 2500000;

export interface Rarity {
  id: string;
  flag: string; // flaggan som visar att rariteten har visat sig
  name: string;
  found: string; // vad det var, visas när den är hittad
  hint: string; // en gåta, visas innan
  uiOnly?: boolean; // hittas i gränssnittet, inte i simuleringen
}

export const RARITIES: Rarity[] = [
  {
    id: "ottilia",
    flag: "rar-ottilia",
    name: "Donatorn med dimsignalerna",
    found: "Ottilia Stjernfeldt, som tjänade sina pengar på kaffeförpackningar, ger bort 2,5 miljoner kronor till bolag som tar hand om rätt sorts ljud.",
    hint: "Något i hallen har inte låtit sedan 1974. Någon vill veta vem som äger det.",
  },
  {
    id: "vega",
    flag: "rar-vega",
    name: "Supertalangen",
    found: "Vega Ljung kan allt och vill ha allt: svamp i oktober, en dansk stol och ett wifi som heter Vega.",
    hint: "Den bästa frågar inte dig om jobbet. Hon frågar den som redan jobbar där om hen trivs.",
  },
  {
    id: "hund",
    flag: "rar-hund",
    name: "Hundrastgården",
    found: "Klockan 06.40 står den som bestämmer i samma regnjacka som du, med en grå tax.",
    hint: "Den som bestämmer går också upp tidigt. Det beror på vem som drar i kopplet.",
  },
  {
    id: "dubbel",
    flag: "rar-dubbel",
    name: "Dubbelbetalningen",
    found: "En kund betalade samma faktura två gånger. Ingen hade märkt det, utom du.",
    hint: "Ibland kommer pengarna två gånger. Det svåra är inte att ta emot dem.",
  },
  {
    id: "kronan",
    flag: "rar-kronan",
    name: "Konkurrenten för en krona",
    found: "Konkurrenten lade ner och erbjöd dig hela bolaget för en krona, med skulderna.",
    hint: "Den som håller sina löften får ett samtal från den som inte orkade.",
  },
  {
    id: "margit",
    flag: "rar-margit",
    name: "Margits sista historia",
    found: "Telexen Bertil, natten 1977 och varför Margit aldrig skrev under något hon inte läst två gånger.",
    hint: "Fråga henne tills hon inte har fler historier. Då har hon en till.",
    uiOnly: true,
  },
];

const PERSON_IN_PARK: Record<TrackId, { name: string; role: string; pron: "hon" | "han" }> = {
  digital: { name: "Henrik Ås", role: "Petras chef, inköpschef hos grossisten", pron: "han" },
  livsmedel: { name: "Lena Kraft", role: "inköpschef hos grossisten, Mikaels chef", pron: "hon" },
  medtech: { name: "Göran Ek", role: "verksamhetschef för rehabkliniken där testet görs", pron: "han" },
};

const FOG: Record<TrackId, string> = {
  digital: "Varje prognos ni levererar ska börja med en dimvarning: hur säker prognosen är, och ett ljud från en mistlur när den är osäker.",
  livsmedel: "Ni lanserar en soppa som heter Dimma, med en fyr på hinken, och säljer den till självkostnadspris till landets fyrföreningar.",
  medtech: "Hjälpmedlet ska spela en mistlur när patienten har gjort en övning rätt. Bara då.",
};

export function RARITY_REQUESTS(track: TrackId, chapter: number): RequestDef[] {
  const out: RequestDef[] = [];
  if (chapter === 2) {
    out.push({
      id: "rar-vykort",
      day: 12,
      since: SINCE,
      from: "Ett vykort",
      role: "utan avsändare",
      text: [
        "Tisdag 08.50. Ett vykort ligger på hallmattan, nedanför mistluren. Det föreställer en fyr i dimma.",
        "På baksidan står det med blyerts: ”Vem äger mistluren i hallen? Svara till Box 17, Fiskebäckskil.”",
        "Inget namn. Frimärket visar en fyr.",
      ],
      options: [
        { id: "svara", label: "Skicka ett svar med ett foto på mistluren", detail: "Ett frimärke, 22 kr." },
        { id: "slang", label: "Släng kortet", detail: "Det är förmodligen reklam." },
      ],
      when: (c) => c.hasFlag("mistlur") && c.world.seed % 2 === 0,
      resolve(c, reply) {
        if (reply === "svara") {
          c.say(13, "Du skrev tre rader och lade i ett foto på mistluren. Kuvertet gick med eftermiddagsposten.", "choice:request");
          c.flag("ottilia-kontakt");
        } else {
          c.say(13, "Vykortet ligger i pappersåtervinningen. Fyren är uppåt.", "choice:request");
        }
      },
    });
    out.push({
      id: "rar-hundrast",
      day: 5,
      since: SINCE,
      from: "Hundrastgården",
      role: "06.40, i regnet",
      text: [],
      textFor: (c) => {
        const p = PERSON_IN_PARK[c.track];
        return [
          "Tisdag 06.40 i hundrastgården. Kaj leker med en grå strävhårig tax. Taxens ägare har samma regnjacka som du.",
          `– ${p.name}, säger ${p.pron} och sträcker fram handen. ${p.role.charAt(0).toUpperCase() + p.role.slice(1)}.`,
          `Ni pratar om hundar i en kvart. Sedan frågar ${p.pron} vad du gör.`,
        ];
      },
      options: [
        { id: "berata", label: "Berätta vad bolaget gör, kort", detail: "Två meningar." },
        { id: "hundar", label: "Säg att du jobbar med prognoser, mat eller rehab, och fortsätt prata om hundar", detail: "Det är tidigt på morgonen." },
      ],
      when: (c) => c.hasFlag("hund") && c.world.seed % 3 === 0,
      resolve(c, reply) {
        const p = PERSON_IN_PARK[c.track];
        c.flag("rar-hund");
        if (reply === "berata") {
          c.say(5, `${p.name} lyssnade och sa att ${p.pron} skulle komma ihåg det. Taxen heter Doris.`, "choice:request");
          c.rel("motpart", 1, `${p.name} har hört talas om er, från dig.`, "choice:request");
        } else if (reply === "hundar") {
          c.say(5, "Ni pratade om vorstehar och taxar till klockan sju.", "choice:request");
          c.say(12, `${p.name} ringde på tisdagen. – Du sa aldrig vad bolaget gör. Nu är jag nyfiken.`, "choice:request");
          c.rel("motpart", 2, `${p.name} frågade själv efter er.`, "choice:request");
        } else {
          c.say(5, "Du gick hem med Kaj innan ni hann prata.", "choice:request");
        }
      },
    });
    out.push({
      id: "rar-dubbel",
      day: 11,
      since: SINCE,
      from: "Banken",
      role: "kontoutdraget",
      text: [],
      textFor: (c) => [
        `Måndag 09.15. Du öppnar banken. ${c.inflow.payer} har betalat ${c.inflow.label.toLowerCase()} två gånger.`,
        `Det står ${f(c.inflow.amount)} för mycket på kontot. Ingen har hört av sig.`,
      ],
      options: [
        { id: "tillbaka", label: "Betala tillbaka i dag och mejla dem", detail: "Kassan blir som den skulle." },
        { id: "vanta", label: "Låt pengarna stå tills de hör av sig", detail: "Det ger luft några dagar." },
      ],
      when: (c) => c.world.seed % 11 === 4 && !c.world.paymentLate,
      resolve(c, reply) {
        c.flag("rar-dubbel");
        const amount = kr(c.inflow.amount);
        c.add({ id: "RAR2-11-dubbel", day: 11, amount, label: `Dubbelbetalning: ${c.inflow.label}`, status: "bokfört", cause: "choice:request" });
        if (reply === "tillbaka") {
          c.add({ id: "RAR2-11-tillbaka", day: 11, amount: -amount, label: "Återbetalning av dubbelbetalningen", status: "bokfört", cause: "choice:request" });
          c.say(11, `Du betalade tillbaka samma förmiddag. Ekonomichefen svarade: ”Tack. Det hade vi inte sett.”`, "choice:request");
          c.rel("motpart", 1, "Ni sa till om ett fel som gynnade er.", "choice:request");
        } else {
          c.add({ id: "RAR2-13-tillbaka", day: 13, amount: -amount, label: "Återbetalning av dubbelbetalningen, efter påminnelse", status: "avtalat", cause: "choice:request", known: 12 });
          c.say(12, "Deras ekonomiavdelning hittade felet själva och ber er betala tillbaka senast i morgon.", "choice:request");
          c.rel("motpart", -1, "De fick hitta felet själva.", "choice:request");
        }
      },
    });
  }
  if (chapter === 4) {
    out.push({
      id: "rar-ottilia",
      day: 5,
      since: SINCE,
      from: "Ottilia Stjernfeldt",
      role: "Stiftelsen Dimsignalen",
      text: [],
      textFor: (c) => [
        "Tisdag 11.00. En svart Mercedes från 1979 stannar utanför kontoret. Chauffören håller upp dörren för en kvinna i gul regnrock.",
        "– Ottilia Stjernfeldt. Jag tjänade mina pengar på kaffeförpackningar som går att stänga igen. Nu ägnar jag mig åt dimsignaler. Er mistlur är en Kockums från 1931. Det finns sju kvar.",
        `– Stiftelsen ger bolaget ${f(OTTILIA_GIFT)}. Inga aktier. Två villkor.`,
        "– Ett: bolaget flyttar sitt säte till den gamla fyrvaktarbostaden på Väderöarna och håller årsstämman där i november.",
        `– Två: ${FOG[c.track]}`,
        "– Jag behöver svar i dag. Jag är 79 år och jag väntar inte på styrelser.",
      ],
      options: [
        { id: "ja", label: "Tacka ja till båda villkoren", detail: `${f(OTTILIA_GIFT)} onsdag dag 13. En gåva till ett aktiebolag är en skattepliktig intäkt. Styrelsen och kunden får veta i efterhand.` },
        { id: "forhandla", label: "Säg ja till pengarna och nej till ett av villkoren", detail: "Du får se vad hon säger." },
        { id: "nej", label: "Tacka nej, vänligt", detail: "Bolaget fortsätter som förut." },
      ],
      when: (c) => c.hasFlag("ottilia-kontakt"),
      resolve(c, reply) {
        c.flag("rar-ottilia");
        if (reply === "ja") {
          c.add({ id: "RAR4-13-gava", day: 13, amount: kr(OTTILIA_GIFT), label: "Gåva från Stiftelsen Dimsignalen", status: "avtalat", cause: "choice:request" });
          c.add({ id: "RAR4-12-bat", day: 12, amount: kr(-6800), label: "Båt till Väderöarna och ändrad bolagsordning", status: "avtalat", cause: "choice:request" });
          c.bind("Bolagets säte på Väderöarna, årsstämma i fyrvaktarbostaden i november");
          c.bind(FOG[c.track]);
          c.say(5, "Ottilia skrev under på motorhuven. Chauffören hade med sig en reservoarpenna.", "choice:request");
          c.say(6, "Hedvig läste om sätet i ditt mejl. Hon ringde och var tyst i fyra sekunder innan hon sa något.", "choice:request");
          c.rel("hedvig", -1, "Hon fick veta om en ändrad bolagsordning i efterhand.", "choice:request");
          const liked = c.world.seed % 4 < 2;
          c.say(7, liked ? `${chapterDef(c.track, 4).motpart.name} skrattade i telefon och frågade om hon fick komma på stämman.` : `${chapterDef(c.track, 4).motpart.name} frågade två gånger om det var ett skämt.`, "choice:request");
          c.rel("motpart", liked ? 1 : -1, liked ? "Hen tyckte om mistluren." : "Hen förstod inte mistluren.", "choice:request");
          c.flag("ottilia-ja");
        } else if (reply === "forhandla") {
          c.say(5, "– Villkor är villkor, säger Ottilia. Hon ger dig en burk kaffe i en förpackning som går att stänga igen och åker.", "choice:request");
        } else {
          c.say(5, "Ottilia nickar. Hon lämnar ett kort: ”Om ni ändrar er: Box 17.” Mercedesen backar ut över trottoaren.", "choice:request");
        }
      },
    });
    out.push({
      id: "rar-kronan",
      day: 12,
      since: SINCE,
      from: "Grundaren hos konkurrenten",
      role: "ringer från ett tomt kontor",
      text: [],
      textFor: (c) => {
        const comp = chapterDef(c.track, 4).competitor;
        return [
          `Tisdag 14.30. Grundaren av ${comp} ringer. Rösten är trött.`,
          "– Vi lägger ner. Våra ägare vill inte skjuta till mer. Ni kan ta över bolaget för en krona. Då får ni två kundavtal, utrustningen och 140 000 kr i skulder till leverantörer.",
          `– Jag vill hellre att det hamnar hos någon som ${chapterDef(c.track, 4).motpart.name} litar på.`,
        ];
      },
      options: [
        { id: "ja", label: "Köp bolaget för en krona", detail: "Ni tar över avtal, utrustning och skulder från i morgon." },
        { id: "granska", label: "Säg ja om ni får se bokföringen först", detail: "Hedvigs revisor kan titta i morgon." },
        { id: "nej", label: "Tacka nej", detail: "Ni har nog med ert eget." },
      ],
      when: (c) => c.world.seed % 9 === 3 && c.relNow("motpart") >= 2,
      resolve(c, reply) {
        c.flag("rar-kronan");
        if (reply === "ja" || reply === "granska") {
          c.add({ id: "RAR4-13-krona", day: 13, amount: kr(-1), label: "Köpeskilling för konkurrenten", status: "avtalat", cause: "choice:request" });
          c.add({ id: "RAR4-40-skulder", day: 40, amount: kr(-140000), label: "Övertagna leverantörsskulder", status: "avtalat", cause: "choice:request" });
          c.recurring("Övertagna kundavtal", kr(45000), 26, 3, "choice:request");
          c.bind("Övertagna kundavtal och leverantörsskulder från konkurrenten");
          if (reply === "ja") {
            c.add({ id: "RAR4-54-skatt", day: 54, amount: kr(-62000), label: "Skatteskuld i det köpta bolaget", status: "avtalat", cause: "choice:request", known: 13 });
            c.say(13, "Avtalet skrevs på onsdagen. På kvällen hittade du en skatteskuld på 62 000 kr i bokföringen. Den följer med bolaget.", "choice:request");
          } else {
            c.say(13, "Revisorn hittade en skatteskuld på 62 000 kr. Säljaren betalade den innan ni skrev på.", "choice:request");
            c.rel("hedvig", 1, "Du lät revisorn titta först.", "choice:request");
          }
        } else if (reply === "nej") {
          c.say(12, "– Jag förstår, säger grundaren. Jag ringer någon annan.", "choice:request");
        } else {
          c.say(13, "Grundaren ringde en annan köpare på onsdagen.", "choice:request");
        }
      },
    });
  }
  return out;
}

/** Rariteter som har visat sig i ett genomspel, efter flaggorna. */
export function raritiesIn(flags: string[]): string[] {
  return RARITIES.filter((r) => !r.uiOnly && flags.includes(r.flag)).map((r) => r.id);
}

/** Hjälp för tester och handledare: villkoren som gör en raritet möjlig. */
export const RARITY_CONDITIONS: Record<string, string> = {
  ottilia: "Säsong 0: morfars mistlur. Frö jämnt. Kapitel 2: svara på vykortet. Kapitel 4: Ottilia kommer.",
  vega: "Säsong 0: träffa Margit. Kapitel 3: rekrytera via Margit, med specialistens relation minst 2 vid intervjuerna.",
  hund: "Säsong 0: hunden. Fröet delbart med 3. Kapitel 2, tisdag 06.40.",
  dubbel: "Fröet ger rest 4 vid division med 11 och inbetalningen i kapitel 2 kommer i tid.",
  kronan: "Fröet ger rest 3 vid division med 9 och motpartens relation är minst 2 i kapitel 4.",
  margit: "Fråga Margit tolv gånger i samma genomspel.",
};

