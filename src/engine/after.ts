/**
 * Efter säsongen: de 90 dagarna efter vecka 9. Allt som är avtalat får en dag, en ägare och ett belopp,
 * och några tecken visar om bolaget kan leverera igen utan att grundaren går in i varje beslut.
 * Räknas bara ur det som redan står i utfallet, så ingenting nytt slumpas fram.
 */
import type { Ore } from "./core";
import type { Outcome, TrackId } from "./types";
import { chapterDef } from "./season";
import { seasonWeek } from "./calendar";
import { HORIZON } from "./sim";

export const AFTER_DAYS = 90;

export interface AfterItem {
  day: number; // dag i kapitel 4, alltså 15–104
  week: number;
  label: string;
  amount: Ore | null;
  owner: string; // vem som ska se till att det blir gjort eller betalt
}

export interface Signal {
  verdict: "håller" | "spricker" | "osäkert";
  text: string;
}

function ownerFor(label: string, o: Outcome, track: TrackId): string {
  const def = chapterDef(track, o.chapter);
  const spec = def.specialist.name;
  if (/^Återbetalning/.test(label)) return /Almi|Fakturakredit/.test(label) ? "Du, som vd" : /grundaren|privat/i.test(label) ? "Du, privat" : "Du, till Hedvig";
  if (/Jourkonsult/i.test(label)) return `Jourkonsulten, med ${spec} som reserv`;
  if (/Support|licens|drift/i.test(label)) return `${spec}, med dig som reserv`;
  if (/Råvara|leverans|kilo|hinkar|burkar/i.test(label)) return `${spec}, produktionen`;
  if (/Löner|lön/i.test(label)) return "Du, som vd";
  return "Du, som vd";
}

/** Kalendern för de 90 dagarna efter säsongen. */
export function afterCalendar(track: TrackId, o: Outcome): AfterItem[] {
  const end = HORIZON + AFTER_DAYS;
  const items: AfterItem[] = [];
  for (const e of o.events)
    if (e.voided === undefined && e.day > HORIZON && e.day <= end)
      items.push({ day: e.day, week: seasonWeek(o.chapter, e.day), label: e.label.replace(/ \(försenad\)$/, ""), amount: e.amount, owner: ownerFor(e.label, o, track) });
  for (const r of o.receivables)
    if (!r.sold && r.due > HORIZON && r.due <= end)
      items.push({ day: r.due, week: seasonWeek(o.chapter, r.due), label: `${r.grant ? "Utbetalning" : "Kunden betalar"}: ${r.label}`, amount: r.amount, owner: r.grant ? "Du: redovisa kostnaderna först" : "Kunden. Du följer upp om den inte kommer" });
  for (const d of o.debts)
    if (!d.scheduled && d.due > HORIZON && d.due <= end && !o.events.some((e) => e.ref === d.id))
      items.push({ day: d.due, week: seasonWeek(o.chapter, d.due), label: `Återbetalning: ${d.label}`, amount: -d.amount, owner: ownerFor(`Återbetalning: ${d.label}`, o, track) });
  return items.sort((a, b) => a.day - b.day || a.label.localeCompare(b.label, "sv"));
}

/** Åtaganden utan fast dag: rättigheter och löften som gäller under perioden. */
export function standingCommitments(o: Outcome): { text: string; owner: string }[] {
  return o.binds.map((b) => ({
    text: b.text,
    owner: /stugan|förskolan|hämtar|Lön till dig|ledig/i.test(b.text)
      ? "Du, privat"
      : /veto|syndikat|Liv/i.test(b.text)
      ? "Liv och syndikatet kan stoppa"
      : /ensamrätt|exklusiv|förtur/i.test(b.text)
        ? "Motparten bestämmer"
        : /borgen/i.test(b.text)
          ? "Ditt hushåll står för det"
          : /hinkar|kilo|burkar|Support|Jour|leverans/i.test(b.text)
            ? "Produktionen och specialisten"
            : "Du, som vd",
  }));
}

/** Kan bolaget leverera igen, betala för arbetet igen och göra det utan grundarens ingripande? */
export function deliverySignals(track: TrackId, o: Outcome): Signal[] {
  const def = chapterDef(track, o.chapter);
  const spec = def.specialist.name;
  const f = new Set(o.flags);
  const out: Signal[] = [];
  const rel = o.relations.specialist.end;
  out.push(
    rel >= 1
      ? { verdict: "håller", text: `${spec} har förtroende för hur besluten fattas. Ett mandat till ${def.specialist.pron === "hon" ? "henne" : "honom"} kan bära utan att du är där.` }
      : rel <= -1
        ? { verdict: "spricker", text: `${spec} bär för mycket och har sagt ifrån. Nästa leverans hänger på en person som inte orkar mer.` }
        : { verdict: "osäkert", text: `${spec} gör jobbet men har inget uttalat mandat. Varje avvikelse kommer att gå via dig.` },
  );
  const deliveries = o.binds.filter((b) => /hinkar|kilo|burkar|Support|Jour|leverans|licens/i.test(b.text)).length;
  if (deliveries >= 2) out.push({ verdict: "osäkert", text: `${deliveries} löpande leveransåtaganden drar i samma personer under samma veckor. Vem som prioriterar när två krockar är inte bestämt.` });
  if (track === "digital") {
    if (f.has("inforande") && !f.has("jour")) out.push({ verdict: "spricker", text: "Supporten 06–22 har ingen jour. Någon måste svara på kvällarna från vecka 9, och just nu är det du eller Teo." });
    else if (f.has("inforande")) out.push({ verdict: "håller", text: "Supporten har en betald jour. Kvällarna hänger inte på Teo." });
    if (f.has("teo-slutar")) out.push({ verdict: "spricker", text: "Teo har sagt upp sig. Allt han kan om datan finns bara i hans huvud tills någon har skrivit ner det." });
  }
  if (track === "livsmedel") {
    if (f.has("holm")) out.push({ verdict: "osäkert", text: "Holms volym kräver råvara varje månad innan han betalar. Rörelsekapitalet växer med varje leverans." });
    if (f.has("haccp")) out.push({ verdict: "håller", text: "Egenkontrollen är genomgången med en konsult. En ny inspektion stoppar inte produktionen." });
    if (f.has("kort-hallbarhet")) out.push({ verdict: "spricker", text: "Hållbarheten är kortare än grossisten räknar med. Returer kommer med varje leverans tills receptet är ändrat." });
  }
  if (track === "medtech") {
    if (f.has("veto")) out.push({ verdict: "osäkert", text: "Liv kan stoppa budget, anställningar och nästa runda. Varje större beslut får en extra dag." });
    if (f.has("salt-utan-ce")) out.push({ verdict: "spricker", text: "Exemplar är sålda utan CE-märkning. Tills Läkemedelsverket är nöjda går inga fler att sälja." });
    if (f.has("verifierad")) out.push({ verdict: "håller", text: "Testet är verifierat. Nästa finansiär kan läsa samma protokoll utan att du förklarar det." });
  }
  return out;
}
