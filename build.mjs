import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "fs";

// Supabase-projektets adress och publika nyckel. Nyckeln är gjord för att ligga i webbsidor;
// tabellens RLS tillåter bara INSERT. Sätt SUPABASE_URL och SUPABASE_ANON_KEY till "" för ett bygge utan insamling.
const DEFAULTS = {
  SUPABASE_URL: "https://itwpwnvpjbzlitfjrdfo.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_qLJw79KvYucWEjwpbFXbLQ_9aVJ7CS0",
};
const env = (k) => JSON.stringify(process.env[k] ?? DEFAULTS[k]);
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
const html = readFileSync("src/ui/index.html", "utf8").replace("<!--APP-->", () => `<script>{${js}}</script>`); // som funktion: annars tolkas $& i koden
mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", html);
console.log("dist/index.html", html.length, "bytes", JSON.parse(env("SUPABASE_URL")) ? "(med Supabase)" : "(utan Supabase)");
