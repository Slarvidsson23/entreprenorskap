// Webbläsartest: spelar kapitel 1 i Chromium vid 320 och 1280 pixlar och kontrollerar sparning,
// omspel, arkiv, flikkonflikt och att inget skrivs utanför skärmen. Körs i CI efter bygget.
import { chromium, firefox, webkit } from "playwright";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const PAGE = "file://" + resolve(fileURLToPath(new URL("../dist/index.html", import.meta.url)));
const errors = [];
const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const ENGINES = { chromium, firefox, webkit };
const wanted = (process.env.BROWSERS ?? "chromium").split(",").map((x) => x.trim()).filter(Boolean);

/** axe-core på den vy som visas. Allvarliga och kritiska fel räknas som fel. */
async function axe(pg, where) {
  await pg.addScriptTag({ content: AXE });
  const res = await pg.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa"], rules: { "color-contrast": { enabled: true } } });
    return r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.length} st (${v.nodes[0]?.target?.join(" ")})`);
  });
  for (const v of res) fail(`axe ${where}: ${v}`);
}
const fail = (msg) => { errors.push(msg); };

async function page(ctx, tag) {
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => fail(`${tag}: ${e.message}`));
  pg.on("console", (m) => m.type() === "error" && !/supabase|fonts\.googleapis|Failed to load resource/i.test(m.text()) && fail(`${tag} console: ${m.text()}`));
  await pg.route("https://*.supabase.co/**", (r) => r.fulfill({ status: 201, body: "" }));
  return pg;
}
const stage = (pg) => pg.evaluate(() => document.body.dataset.stage);

async function chapter(pg, offer, axeTag) {
  if ((await stage(pg)) === "preboard") {
    await pg.click("[data-pre=prognos]");
    await pg.click("[data-board=tidig]");
    if (await pg.locator("[data-act=end-blocks]").count()) await pg.click("[data-act=end-blocks]");
    for (const [n, v] of [["cash", "tidigt"], ["counterpart", "hela"], ["assumption", "betalning"], ["confidence", "70"]]) await pg.check(`input[name=${n}][value='${v}']`, { force: true });
    await pg.click("#pred1 button[type=submit]");
  }
  await pg.check(`input[name=offer][value=${offer}]`, { force: true });
  await pg.check("input[name=mandate][value=grans]");
  if (await pg.locator("input[name=home]").count()) await pg.check("input[name=home][value=ringt]");
  await pg.click("#decide button[type=submit]");
  for (let i = 0; i < 80; i++) {
    const st = await stage(pg);
    if (st === "end") return;
    const over = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    // Efter ett scenbyte ska fokus ligga på scenens rubrik, så att skärmläsaren börjar där.
    const focus = await pg.evaluate(() => document.activeElement?.tagName ?? "");
    if (focus !== "H2") fail(`${st}: fokus ligger på ${focus || "ingenting"} efter scenbytet, inte på rubriken`);
    if (over > 0) fail(`${st}: ${over} px utanför skärmen vid ${pg.viewportSize().width} px`);
    if (st === "day") await pg.click("[data-act=next]");
    else if (st === "crisis") await pg.click("[data-crisis]:not([disabled]) >> nth=0");
    else if (st === "request") await pg.click("[data-reply] >> nth=0");
    else if (st === "warning") await pg.click("[data-warning=ring]");
    else if (st === "predict2") {
      await pg.check("input[name=counter][value=ja]", { force: true });
      await pg.check("input[name=cash14][value=mellan]", { force: true });
      await pg.check("input[name=confidence][value='60']", { force: true });
      await pg.click("#pred2 button[type=submit]");
    } else if (st === "deal") {
      if (!(await pg.locator(".compare-table").count())) fail("fredagens möte saknar jämförelsen sida vid sida");
      if (axeTag) await axe(pg, `${axeTag} fredagens möte`);
      await pg.check("input[name=deal]:not([disabled]) >> nth=0", { force: true });
      await pg.click("#deal button[type=submit]");
    } else throw new Error(`oväntad fas ${st}`);
  }
  fail("kapitlet tog aldrig slut");
}

for (const name of wanted) {
const engine = ENGINES[name];
const browser = await engine.launch(name === "chromium" && process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
// 320 px mobil, 640 px motsvarar 1280 px vid 200 % förstoring, 844×390 är en telefon i liggande läge, 1280 px dator.
for (const [width, height] of [[320, 800], [640, 400], [844, 390], [1280, 800]]) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const tag = `${name} ${width}×${height}`;
  const pg = await page(ctx, `A ${tag}`);
  await pg.goto(PAGE);
  if (width === 1280) await axe(pg, `${tag} startsida`);
  await pg.click("[data-act=begin]");
  if (!/Sparad i den här webbläsaren/.test(await pg.innerText("#savestate"))) fail(`${tag}: ingen sparstatus efter start`);
  if (width === 1280) await axe(pg, `${tag} förmöte`);
  await chapter(pg, "A", width === 1280 ? tag : null);
  if (width === 1280) await axe(pg, `${tag} slutbrev`);
  await pg.click("[data-rewind] >> nth=0");
  await chapter(pg, "C", null);
  if (!(await pg.locator(".replay-compare table").count())) fail(`${tag}: ingen jämförelse med originalet`);
  await pg.reload();
  if (!(await pg.locator("[data-act=resume]").count())) fail(`${tag}: inget sparat spel efter omladdning`);
  if ((await pg.locator("[data-open]").count()) !== 1) fail(`${tag}: det ursprungliga genomspelet saknas i arkivet`);
  // två flikar
  await pg.click("[data-act=resume]");
  const other = await page(ctx, `B ${tag}`);
  await other.goto(PAGE);
  await other.click("[data-act=resume]");
  await pg.click("[data-act=next-chapter]");
  await other.waitForTimeout(300);
  if (!(await other.locator(".conflict").count())) fail(`${tag}: flik B fick inget konfliktbesked`);
  await ctx.close();
}
// Guidad start och övningar: varje steg låses och ger återkoppling; perspektiv från säsongen rör inte spelet.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const pg = await page(ctx, `${name} övningar`);
  await pg.goto(PAGE);
  await pg.click("[data-act=ex-guided]");
  for (let i = 0; i < 6; i++) {
    const form = pg.locator("#ex-form");
    for (const fs of await form.locator("fieldset").all()) await fs.locator("input").first().check({ force: true });
    for (const inp of await form.locator("input[type=number]").all()) await inp.fill("30000");
    for (const inp of await form.locator("input[type=text], textarea").all()) await inp.fill("Petra säger att Henrik bestämmer. Vi vet ännu inte om exporten räcker. Kan du visa rapporten på tisdag?");
    await pg.click("#ex-form button[type=submit]");
    if (!(await pg.locator(".result-box").count())) fail(`${name}: steg ${i + 1} i den guidade starten gav ingen återkoppling`);
    const over = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 0) fail(`${name}: guidade starten steg ${i + 1} ${over} px utanför skärmen`);
    if (i === 0 && name === "chromium") await axe(pg, `${name} övning`);
    const next = pg.locator("[data-ex-next], [data-ex=done]").first();
    if (!(await next.count())) { fail(`${name}: ingen väg vidare efter steg ${i + 1}`); break; }
    await next.click();
  }
  if ((await pg.evaluate(() => document.body.dataset.stage)) !== "ovning") fail(`${name}: den guidade starten slutade inte i övningslistan`);
  // Perspektiv mitt i säsongen
  await pg.click("[data-ex=leave]");
  await pg.click("[data-act=begin]");
  await pg.click("[data-pre=prognos]");
  await pg.click("[data-board=tidig]");
  if (await pg.locator("[data-act=end-blocks]").count()) await pg.click("[data-act=end-blocks]");
  for (const [n, v] of [["cash", "tidigt"], ["counterpart", "hela"], ["assumption", "betalning"], ["confidence", "70"]]) await pg.check(`input[name=${n}][value='${v}']`, { force: true });
  await pg.click("#pred1 button[type=submit]");
  const before = await pg.evaluate(() => localStorage.getItem("entreprenorskapslyftet-v4"));
  await pg.click("[data-act=perspective]");
  await pg.click("[data-ex-persp=coach]");
  await pg.fill("#px-q1", "Vad vet du om exporten?");
  await pg.fill("#px-q2", "Vem påverkas om löftet inte håller?");
  await pg.fill("#px-q3", "Hur skulle Petra beskriva problemet?");
  await pg.click("#ex-persp button[type=submit]");
  if (!(await pg.locator(".result-box").count())) fail(`${name}: perspektivet gav ingen återkoppling`);
  await pg.click("[data-ex=leave]");
  if ((await pg.evaluate(() => document.body.dataset.stage)) !== "decide") fail(`${name}: tillbaka från perspektivet hamnade inte vid beslutet`);
  if ((await pg.evaluate(() => localStorage.getItem("entreprenorskapslyftet-v4"))) !== before) fail(`${name}: perspektivet ändrade säsongens sparfil`);
  await ctx.close();
}
// Säsong 0, Margit, guidad start och rariteter.
{
  const ctx = await browser.newContext({ viewport: { width: 320, height: 800 } });
  const pg = await page(ctx, `${name} säsong 0`);
  await pg.goto(PAGE);
  await pg.click("[data-act=s0-start]");
  if (name === "chromium") await axe(pg, `${name} säsong 0`);
  let scenes = 0;
  while ((await pg.locator("[data-s0]").count()) && scenes < 12) {
    await pg.locator("[data-s0]").first().click();
    scenes++;
    const over = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 0) fail(`${name}: säsong 0 scen ${scenes} ${over} px utanför skärmen`);
  }
  if (scenes !== 8) fail(`${name}: säsong 0 hade ${scenes} scener, inte 8`);
  if (!(await pg.locator(".origin-card").count())) fail(`${name}: inget grundarkort efter säsong 0`);
  await pg.click("[data-act=margit]");
  if (!(await pg.locator(".margit").count())) fail(`${name}: Margit svarade inte i säsong 0`);
  if (name === "chromium") await axe(pg, `${name} grundarkort med Margit`);
  await pg.click("[data-act=s0-begin]");
  if ((await pg.evaluate(() => document.body.dataset.stage)) !== "preboard") fail(`${name}: säsong 1 började inte efter säsong 0`);
  if (!(await pg.locator(".origin").count())) fail(`${name}: grundarkortet syns inte i kapitel 1`);
  const save = JSON.parse(await pg.evaluate(() => localStorage.getItem("entreprenorskapslyftet-v4")) ?? "{}");
  if (!JSON.stringify(save).includes("origin")) fail(`${name}: säsong 0 finns inte i sparfilen`);
  await pg.click("[data-act=margit]");
  if (!(await pg.locator(".margit").count())) fail(`${name}: Margit svarade inte i säsong 1`);
  await pg.click("[data-act=margit-close]");
  if (await pg.locator(".margit").count()) fail(`${name}: Margits ruta stängdes inte`);
  await ctx.close();
}
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const pg = await page(ctx, `${name} guidad start`);
  await pg.goto(PAGE);
  await pg.check("input[name=track][value=livsmedel]", { force: true });
  await pg.click("[data-act=begin-guided]");
  if (!(await pg.locator(".guide").count())) fail(`${name}: ingen handledning i den guidade starten`);
  if (name === "chromium") await axe(pg, `${name} guidad start`);
  await pg.click("[data-pre=prognos]");
  if (!(await pg.locator(".guide").count())) fail(`${name}: handledningen försvann efter första valet`);
  await pg.click("[data-act=guide-off]");
  if (await pg.locator(".guide").count()) fail(`${name}: handledningen gick inte att stänga av`);
  await pg.goto(PAGE);
  await pg.click("[data-act=rarities]");
  if ((await pg.locator("ul.rarities li").count()) !== 6) fail(`${name}: samlingen visar inte sex rariteter`);
  if (name === "chromium") await axe(pg, `${name} rariteter`);
  await ctx.close();
}
// Bara tangentbord: från startsidan till förmötet.
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pg = await page(ctx, `${name} tangentbord`);
  await pg.goto(PAGE);
  let reached = false;
  for (let i = 0; i < 40 && !reached; i++) {
    await pg.keyboard.press("Tab");
    reached = await pg.evaluate(() => document.activeElement?.dataset?.act === "begin");
  }
  if (!reached) fail(`${name}: knappen Börja en ny säsong går inte att nå med Tab`);
  await pg.keyboard.press("Enter");
  if ((await pg.evaluate(() => document.body.dataset.stage)) !== "preboard") fail(`${name}: Enter på Börja startade inte säsongen`);
  if ((await pg.evaluate(() => document.activeElement?.tagName)) !== "H2") fail(`${name}: fokus hamnade inte på rubriken efter start`);
  await pg.keyboard.press("Tab");
  const first = await pg.evaluate(() => document.activeElement?.tagName);
  if (first !== "BUTTON" && first !== "A" && first !== "SUMMARY" && first !== "INPUT") fail(`${name}: första Tab efter rubriken går till ${first}`);
  await ctx.close();
}
// Rollövningen, ensam som grundare och som Liv, och två spelare.
for (const [mode, role] of [["solo", "grundare"], ["solo", "liv"], ["solo", "angel"], ["solo", "medinvesterare"], ["solo", "innovationsstod"], ["solo", "styrelse"], ["solo", "ledare"], ["par", "grundare"]]) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const tag = `${name} rollövning ${mode} ${role}`;
  const pg = await page(ctx, tag);
  await pg.goto(PAGE);
  await pg.click("[data-act=role-start]");
  await pg.check(`input[name=mode][value=${mode}]`, { force: true });
  await pg.check(`input[name=role][value=${role}]`, { force: true });
  await pg.click("#rp-intro button[type=submit]");
  for (let i = 0; i < 60; i++) {
    const over = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    // Efter ett scenbyte ska fokus ligga på scenens rubrik, så att skärmläsaren börjar där.
    const focus = await pg.evaluate(() => document.activeElement?.tagName ?? "");
    if (focus !== "H2") fail(`${st}: fokus ligger på ${focus || "ingenting"} efter scenbytet, inte på rubriken`);
    if (over > 0) fail(`${tag}: ${over} px utanför skärmen`);
    if (await pg.locator("#rp-final").count()) break;
    if (await pg.locator("[data-rp=taken]").count()) { await pg.click("[data-rp=taken]"); continue; }
    if (await pg.locator("[data-rp=to-fragor]").count()) { await pg.click("[data-rp=to-fragor]"); continue; }
    if (await pg.locator("[data-rp-ask]").count() && (await pg.locator(".result").count()) < 2) { await pg.click("[data-rp-ask] >> nth=0"); continue; }
    if (await pg.locator("[data-rp=to-bedomning]").count()) { await pg.click("[data-rp=to-bedomning]"); continue; }
    if (await pg.locator("#rp-assess").count()) {
      for (const n of ["uncertainty", "changer", "otherLimit"]) await pg.check(`input[name=${n}] >> nth=0`, { force: true });
      await pg.click("#rp-assess button[type=submit]");
      continue;
    }
    if (await pg.locator("#rp-obs").count()) {
      for (const fs of await pg.locator("#rp-obs fieldset").all()) await fs.locator("input").first().check({ force: true });
      await pg.click("#rp-obs button[type=submit]");
      if (!(await pg.locator("h3", { hasText: "Ditt beslut" }).count())) fail(`${tag}: ingen följd av rollens eget beslut`);
      continue;
    }
    if (await pg.locator("[data-rp-point]").count()) { await pg.click("[data-rp-point=etapper]"); continue; }
    if (await pg.locator("[data-rp-reply]").count()) { await pg.click("[data-rp-reply=nej-ursprungligt]"); continue; }
    if (await pg.locator("[data-rp-final]").count()) { await pg.click("[data-rp-final=original]"); continue; }
    if (await pg.locator("[data-rp=to-framat]").count()) { await pg.click("[data-rp=to-framat]"); continue; }
    if (await pg.locator("[data-rp=swap]").count()) { await pg.click("[data-rp=swap]"); continue; }
    if (await pg.locator("[data-rp=round2]").count()) { await pg.click("[data-rp=round2]"); continue; }
    if (await pg.locator("[data-rp=to-slut]").count()) { await pg.click("[data-rp=to-slut]"); continue; }
    fail(`${tag}: fastnade i steget ${await pg.locator("h2").first().innerText()}`);
    break;
  }
  if (!(await pg.locator("#rp-final").count())) fail(`${tag}: övningen nådde inte slutet`);
  else if (name === "chromium") await axe(pg, tag);
  await ctx.close();
}
await browser.close();
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`Webbläsartestet gick igenom i ${wanted.join(", ")}: 320, 640 (200 % förstoring), 844×390 (liggande) och 1280 pixlar, samt rollövningen.`);
