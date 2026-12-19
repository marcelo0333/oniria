// Driver Playwright do Oniria: dirige o app rodando (dev.sh) e tira screenshots.
//   node .claude/skills/run-oniria/driver.mjs flow             # cadastro → perfil → 1º sonho interpretado (salva sessão)
//   node .claude/skills/run-oniria/driver.mjs shot /app/tarot  # screenshot de uma rota, logado com a sessão do último `flow`
//   node .claude/skills/run-oniria/driver.mjs shot / --anon    # screenshot sem login
// Env: BASE_URL (padrão http://localhost:3000), SHOTS_DIR (padrão <tmp>/oniria-shots),
//      CHROMIUM_PATH (executável; senão tenta o Chrome instalado e depois o Chromium do Playwright).
import { chromium } from "playwright";
import pg from "pg";
import "dotenv/config";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = process.env.SHOTS_DIR ?? path.join(os.tmpdir(), "oniria-shots");
const STATE = path.join(SHOTS, "session.json"); // cookies do último `flow`
fs.mkdirSync(SHOTS, { recursive: true });

async function launch() {
  const args = ["--no-sandbox"];
  if (process.env.CHROMIUM_PATH) return chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args });
  try { return await chromium.launch({ channel: "chrome", args }); } catch { return chromium.launch({ args }); }
}

let n = 0;
async function shot(page, name) {
  const file = path.join(SHOTS, `${String(++n).padStart(2, "0")}-${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  console.log("📸", file);
}

async function flow() {
  // cadastro tem limite de 5/h por IP: limpa antes (só no banco local!)
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query('DELETE FROM "RateLimit"');
  await pool.end();

  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`${page.url()} → ${e.message.slice(0, 160)}`));
  try {
    await page.goto(BASE);
    await shot(page, "home");

    const email = `agente+${Date.now()}@oniria.test`;
    await page.goto(`${BASE}/cadastro`);
    await page.fill("input[name=name]", "Agente Teste");
    await page.fill("input[name=email]", email);
    await page.fill("input[name=password]", "senha1234");
    await page.check("input[name=terms]");
    await page.click("form button[type=submit]");
    await page.waitForURL(/\/app\/perfil/, { timeout: 30000 });
    console.log("✔ cadastro:", email);

    await page.fill("input[name=birthDate]", "1990-05-15");
    await page.fill("input[name=birthTime]", "08:30");
    await page.fill("input[name=birthPlace]", "São Paulo");
    await page.click('button:has-text("Salvar perfil")');
    await page.waitForSelector("text=Perfil atualizado", { timeout: 15000 });
    console.log("✔ perfil salvo");

    await page.goto(`${BASE}/app`);
    await page.waitForSelector("text=Horóscopo", { timeout: 30000 });
    await shot(page, "painel");

    await page.goto(`${BASE}/app/sonhos/novo`);
    await page.fill("textarea[name=description]", "Eu estava num farol à beira de um mar escuro, e a lua cheia iluminava as ondas.");
    await page.click('button:has-text("Interpretar meu sonho")');
    await page.waitForURL(/\/app\/sonhos\/[0-9a-f-]{36}/, { timeout: 60000 });
    await page.waitForSelector("h1", { timeout: 15000 });
    console.log("✔ sonho:", page.url(), "→", (await page.locator("h1").first().innerText()).trim());
    await page.waitForLoadState("networkidle").catch(() => {});
    await shot(page, "sonho");

    await ctx.storageState({ path: STATE });
    console.log("sessão salva em", STATE);
  } finally {
    if (errors.length) console.log("⚠ erros de JS na página:\n" + errors.join("\n"));
    await browser.close();
  }
}

async function shotRoute(route, anon) {
  if (!anon && !fs.existsSync(STATE)) throw new Error("sem sessão: rode `flow` antes ou use --anon");
  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...(anon ? {} : { storageState: STATE }) });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("⚠ JS:", e.message.slice(0, 160)));
  const res = await page.goto(BASE + route);
  await page.waitForLoadState("networkidle").catch(() => {});
  console.log(`HTTP ${res?.status()} ${page.url()}`);
  n = Date.now() % 100000;
  await shot(page, route.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "root");
  await browser.close();
}

const [cmd, arg, flag] = process.argv.slice(2);
if (cmd === "flow") await flow();
else if (cmd === "shot" && arg) await shotRoute(arg, flag === "--anon");
else { console.log("uso: driver.mjs flow | shot <rota> [--anon]"); process.exit(2); }
