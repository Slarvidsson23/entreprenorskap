/**
 * Korta förklaringar av ord som påverkar ett beslut. Visas där orden förekommer, så att spelaren
 * inte behöver kunna dem i förväg. Stilguiden gäller: kort, konkret, utan värdering.
 */
export const GLOSSARY: { term: string; match: RegExp; text: string }[] = [
  { term: "Bryggmandat och ägarlån", match: /bryggmandat|ägarlån|brygglån/i, text: "Ett lån från en ägare som täcker ett kort glapp i kassan. Det ska betalas tillbaka och ger inga nya ägarandelar." },
  { term: "Fordran", match: /fordran|fordringar|faktura/i, text: "Pengar någon är skyldig bolaget, till exempel en skickad faktura. Det är inte kassa förrän kunden har betalat." },
  { term: "Sälja en faktura", match: /sälj(a|er)? (en |fakturan|faktura)|såld faktura|finansbolag/i, text: "Ett finansbolag betalar fakturan direkt, minus en avgift. Kunden betalar sedan till finansbolaget." },
  { term: "Fakturakredit", match: /fakturakredit/i, text: "Ett lån där bolagets obetalda kundfakturor är säkerhet. Banken lånar ut en andel av fakturornas värde." },
  { term: "Ägarandel", match: /ägarandel|äger \d|av bolaget|ägandet/i, text: "Hur stor del av bolaget någon äger. Den avgör rösterna på bolagsstämman och andelen av en framtida försäljning." },
  { term: "Nyemission och utspädning", match: /nyemission|emission|späd/i, text: "Bolaget ger ut nya aktier mot pengar. De som redan äger får en mindre andel, men av ett bolag med mer pengar." },
  { term: "Värdering efter investeringen", match: /värderar bolaget|värdering/i, text: "Investerarens belopp delat med andelen de får. 1,5 miljoner kronor för 20 procent värderar bolaget till 7,5 miljoner kronor efter investeringen." },
  { term: "Vetorätt", match: /veto/i, text: "Rätt att stoppa ett beslut, även om majoriteten vill fatta det. Avtalet säger vilka beslut det gäller." },
  { term: "Observatör i styrelsen", match: /observatör/i, text: "Deltar i styrelsemöten och får samma underlag, men röstar inte." },
  { term: "Ensamrätt och förtur", match: /ensamrätt|exklusiv|förtur/i, text: "Motparten får sälja eller köpa något som ingen annan får under avtalstiden, eller får frågan först." },
  { term: "Personlig borgen", match: /borgen/i, text: "Du lovar att betala bolagets lån med egna pengar om bolaget inte kan. Det gäller ditt hushåll, inte bara bolaget." },
  { term: "Pant", match: /\bpant/i, text: "Säkerhet för ett lån. Långivaren får rätt till det pantsatta, till exempel bolagets fordringar, om lånet inte betalas." },
  { term: "Likviddag", match: /likviddag/i, text: "Dagen pengarna faktiskt kommer in på kontot. Den kan ligga dagar eller veckor efter att avtalet är undertecknat." },
  { term: "Anstånd", match: /anstånd|förseningsersättning|dröjsmålsränta/i, text: "Mottagaren går med på att få betalt senare. Den som får betalt sent har rätt till 450 kronor i förseningsersättning och ränta." },
  { term: "Mandat", match: /mandat/i, text: "Vad en annan person får besluta utan att fråga dig, och upp till vilket belopp." },
  { term: "Verifieringsmedel", match: /verifieringsmedel/i, text: "Stöd från ett innovationskontor till ett avgränsat test. Pengarna betalas ut efter att testet är gjort och kostnaderna redovisade." },
  { term: "Arbetsgivaravgift", match: /arbetsgivaravgift/i, text: "Avgift som bolaget betalar ovanpå lönen, 31,42 procent för de flesta anställda." },
];

/** Ord ur ordlistan som förekommer i texten, i ordlistans ordning. */
export function termsIn(text: string): typeof GLOSSARY {
  return GLOSSARY.filter((g) => g.match.test(text));
}
