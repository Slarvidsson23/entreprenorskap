/**
 * Korta förklaringar av ord som påverkar ett beslut. Visas där orden förekommer, så att spelaren
 * inte behöver kunna dem i förväg. Stilguiden gäller: kort, konkret, utan värdering.
 */
export interface Term { term: string; match: RegExp; text: string; you?: string }

export const GLOSSARY: Term[] = [
  { term: "Förfall", match: /förfall/i, text: "Dagen då en räkning ska vara betald.", you: "Pengarna måste finnas på kontot den dagen. En inbetalning som kommer senare hjälper inte." },
  { term: "Kassa, resultat och fordran", match: /kassa|saldo|på kontot/i, text: "Kassa är det som finns på kontot. En fordran är det någon är skyldig dig, till exempel en skickad faktura. Resultat är intäkter minus kostnader för en period.", you: "Ett bolag kan gå med vinst och ändå inte kunna betala på måndag. Det är kassan som avgör." },
  { term: "Pilot, avsiktsförklaring och betald order", match: /pilot|avsiktsförklaring|beställ|order\b/i, text: "En pilot är ett avgränsat test. En avsiktsförklaring säger att någon vill, men binder ingen. En betald order är ett köp.", you: "Bara en betald order ger pengar. Se efter vilken av de tre som ligger på bordet." },
  { term: "Bryggmandat och ägarlån", match: /bryggmandat|ägarlån|brygglån/i, text: "Ett lån från en ägare som täcker ett kort glapp i kassan. Det ska betalas tillbaka och ger inga nya ägarandelar." },
  { term: "Fordran", match: /fordran|fordringar|faktura/i, text: "Pengar någon är skyldig bolaget, till exempel en skickad faktura. Det är inte kassa förrän kunden har betalat." },
  { term: "Sälja en faktura", match: /sälj(a|er)? (en |fakturan|faktura)|såld faktura|finansbolag/i, text: "Ett finansbolag betalar fakturan direkt, minus en avgift. Kunden betalar sedan till finansbolaget." },
  { term: "Fakturakredit", match: /fakturakredit/i, text: "Ett lån där bolagets obetalda kundfakturor är säkerhet. Banken lånar ut en andel av fakturornas värde." },
  { term: "Ägarandel och beslutsrätt", match: /ägarandel|äger \d|av bolaget|ägandet|beslutsrätt|bestämmer sedan/i, text: "Ägarandelen är hur stor del av aktierna någon har. I spelets avtal har varje aktie samma röstvärde, så andelen avgör rösterna på stämman. Vetorätt, styrelseplats och informationsrätt är särskilda rättigheter som skrivs in i avtalet.", you: "Läs andel och rättigheter var för sig. En liten ägare med vetorätt kan stoppa mer än en stor utan." },
  { term: "Nyemission och utspädning", match: /nyemission|emission|späd/i, text: "Bolaget ger ut nya aktier mot pengar. De som redan äger får en mindre andel, men av ett bolag med mer pengar." },
  { term: "Värdering efter investeringen", match: /värderar bolaget|värdering/i, text: "Investerarens belopp delat med andelen de får. 1,5 miljoner kronor för 20 procent värderar bolaget till 7,5 miljoner kronor efter investeringen." },
  { term: "Vetorätt", match: /veto/i, text: "Rätt att stoppa ett beslut, även om majoriteten vill fatta det. Avtalet säger vilka beslut det gäller." },
  { term: "Observatör i styrelsen", match: /observatör/i, text: "Deltar i styrelsemöten och får samma underlag, men röstar inte." },
  { term: "Ensamrätt och förtur", match: /ensamrätt|exklusiv|förtur/i, text: "Motparten får sälja eller köpa något som ingen annan får under avtalstiden, eller får frågan först." },
  { term: "Personlig borgen", match: /borgen/i, text: "Du lovar att betala bolagets lån med egna pengar om bolaget inte kan. Det gäller ditt hushåll, inte bara bolaget." },
  { term: "Pant", match: /\bpant/i, text: "Säkerhet för ett lån. Långivaren får rätt till det pantsatta, till exempel bolagets fordringar, om lånet inte betalas." },
  { term: "Likviddag", match: /likviddag/i, text: "Dagen pengarna faktiskt kommer in på kontot. Den kan ligga dagar eller veckor efter att avtalet är undertecknat." },
  { term: "Anstånd", match: /anstånd|förseningsersättning|dröjsmålsränta/i, text: "Mottagaren går med på att få betalt senare. Den som får betalt sent har rätt till 450 kronor i förseningsersättning och ränta." },
  { term: "Mandat", match: /mandat/i, text: "Vad en annan person får besluta utan att fråga dig, inom vilken beloppsgräns, och när hen ska ringa dig.", you: "Utan mandat väntar allt på dig. Med ett mandat utan gräns kan det kosta mer än du räknat med." },
  { term: "Verifieringsmedel", match: /verifieringsmedel/i, text: "Stöd från ett innovationskontor till ett avgränsat test. Pengarna betalas ut efter att testet är gjort och kostnaderna redovisade." },
  { term: "Arbetsgivaravgift", match: /arbetsgivaravgift/i, text: "Avgift som bolaget betalar ovanpå lönen, 31,42 procent för de flesta anställda." },
];

/** Ord ur ordlistan som förekommer i texten, i ordlistans ordning. */
export function termsIn(text: string): Term[] {
  return GLOSSARY.filter((g) => g.match.test(text));
}

/**
 * Nyckelbegrepp per scen, valda utifrån vad scenen ska lära ut. De visas alltid i scenen, med en rad om
 * hur begreppet syns just här. Övriga ord som förekommer i texten läggs till efter dem.
 */
export const SCENE_TERMS: Record<string, { term: string; here: string }[]> = {
  preboard: [{ term: "Förfall", here: "Måndagens förfall står i kassan till höger. Det är det som ska vara betalt dag 4." }, { term: "Kassa, resultat och fordran", here: "Kassan i panelen är det som finns på kontot nu." }],
  board: [{ term: "Bryggmandat och ägarlån", here: "Hedvig kan låna ut pengar till måndagen. Det ska betalas tillbaka." }, { term: "Förfall", here: "Lånet behövs bara om måndagens förfall är större än kassan." }],
  blocks: [{ term: "Kassa, resultat och fordran", here: "Varje samtal kostar en halvtimme, inte pengar. Det som kostar pengar står i kassan." }],
  predict1: [{ term: "Förfall", here: "Frågan om kassan gäller dagen efter måndagens förfall." }, { term: "Kassa, resultat och fordran", here: "Räkna bara med pengar som finns på kontot den dagen." }],
  decide: [{ term: "Mandat", here: "Mandatet du ger nu avgör vad som händer när du inte är där." }, { term: "Pilot, avsiktsförklaring och betald order", here: "Läs vad varje besked binder dig till." }],
  crisis: [{ term: "Förfall", here: "Dagens förfall är större än kassan." }, { term: "Anstånd", here: "Ett anstånd flyttar betalningen en vecka mot ersättning och ränta." }],
  deal: [{ term: "Ägarandel och beslutsrätt", here: "Kolumnen Vem bestämmer sedan visar rättigheterna. Andelen står för sig." }, { term: "Kassa, resultat och fordran", here: "Kolumnerna med kronor räknar pengar på kontot, med fordringar på förfallodagen." }],
  predict2: [{ term: "Kassa, resultat och fordran", here: "Kassan dag 14 räknas utan fakturor som inte är betalda." }],
  end: [{ term: "Kassa, resultat och fordran", here: "Kundfordringar och beviljade medel står på egna rader. De är inte pengar på kontot än." }, { term: "Förfall", here: "Första kassagapet är den första dag då kassan inte räcker till det som förfaller." }],
};
