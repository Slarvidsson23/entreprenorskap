// Webbläsartest: spelar kapitel 1 i Chromium vid 320 och 1280 pixlar och kontrollerar sparning,
// omspel, arkiv, flikkonflikt och att inget skrivs utanför skärmen. Körs i CI efter bygget.
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const PAGE = "file://" + resolve(fileURLToPath(new URL("../dist/index.html", import.meta.url)));
const errors = [];
const fail = (msg) => { errors.push(msg); };

async function page(ctx, tag) {
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => fail(`${tag}: ${e.message}`));
  pg.on("console", (m) => m.type() === "error" && !/supabase/i.test(m.text()) && fail(`${tag} console: ${m.text()}`));
  await pg.route("https://*.supabase.co/**", (r) => r.fulfill({ status: 201, body: "" }));
  return pg;
}
const stage = (pg) => pg.evaluate(() => document.body.dataset.stage);

async function chapter(pg, offer) {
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
      await pg.check("input[name=deal]:not([disabled]) >> nth=0", { force: true });
      await pg.click("#deal button[type=submit]");
    } else throw new Error(`oväntad fas ${st}`);
  }
  fail("kapitlet tog aldrig slut");
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
for (const width of [320, 1280]) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 } });
  const pg = await page(ctx, `A${width}`);
  await pg.goto(PAGE);
  await pg.click("[data-act=begin]");
  if (!/Sparad i den här webbläsaren/.test(await pg.innerText("#savestate"))) fail("ingen sparstatus efter start");
  await chapter(pg, "A");
  await pg.click("[data-rewind] >> nth=0");
  await chapter(pg, "C");
  await pg.reload();
  if (!(await pg.locator("[data-act=resume]").count())) fail("inget sparat spel efter omladdning");
  if ((await pg.locator("[data-open]").count()) !== 1) fail("det ursprungliga genomspelet saknas i arkivet");
  // två flikar
  await pg.click("[data-act=resume]");
  const other = await page(ctx, `B${width}`);
  await other.goto(PAGE);
  await other.click("[data-act=resume]");
  await pg.click("[data-act=next-chapter]");
  await other.waitForTimeout(200);
  if (!(await other.locator(".conflict").count())) fail("flik B fick inget konfliktbesked");
  await ctx.close();
}
await browser.close();
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("Webbläsartestet gick igenom vid 320 och 1280 pixlar.");
