import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "fs";

// Supabase är valfritt. Utan miljövariablerna byggs spelet utan insamling.
// Den publika anon-nyckeln får finnas i webbsidan; tabellens RLS tillåter bara INSERT.
const env = (k) => JSON.stringify(process.env[k] ?? "");
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const r = await build({
  entryPoints: ["src/ui/app.ts"], bundle: true, format: "iife", target: "es2020", minify: true, write: false,
  define: {
    __SUPABASE_URL__: env("SUPABASE_URL"),
    __SUPABASE_ANON_KEY__: env("SUPABASE_ANON_KEY"),
    __APP_VERSION__: JSON.stringify(`${pkg.version}${process.env.GITHUB_SHA ? "+" + process.env.GITHUB_SHA.slice(0, 7) : ""}`),
  },
});
const js = r.outputFiles[0].text.replace(/<\/script/g, "<\\/script");
const html = readFileSync("src/ui/index.html", "utf8").replace("<!--APP-->", `<script>{${js}}</script>`);
mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", html);
console.log("dist/index.html", html.length, "bytes", process.env.SUPABASE_URL ? "(med Supabase)" : "(utan Supabase)");
