// Varredura de UI: visita todas as rotas (anônimo + logado como admin) em desktop e celular.
// Registra: status HTTP, erros de JS, console.error, requisições >= 400, overflow horizontal; tira screenshot.
//   node .claude/skills/run-oniria/audit.mjs                 # tudo
//   ONLY=/precos,/app/tarot node .claude/skills/run-oniria/audit.mjs
// Login: ADMIN_EMAIL (padrão admin@oniria.local) + senha da última linha dele em .admin-local.txt
//        (crie com: node scripts/create-admin.mjs admin@oniria.local --liberado)
// Saída: <SHOTS_DIR>/audit/{desktop,mobile}/*.png e report.json
import { chromium } from "playwright";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = path.join(process.env.SHOTS_DIR ?? path.join(os.tmpdir(), "oniria-shots"), "audit");
const EMAIL = process.env.ADMIN_EMAIL ?? "admin@oniria.local";
const pass = fs.readFileSync(".admin-local.txt", "utf8").trim().split("\n").filter((l) => l.includes(` ${EMAIL} `)).pop()?.split("senha: ")[1];
if (!pass) throw new Error(`senha de ${EMAIL} não encontrada em .admin-local.txt`);

const PUBLIC = ["/", "/precos", "/signos", "/signos/escorpiao", "/lua", "/simbolos", "/simbolos/agua", "/consultas", "/compatibilidade",
  "/compatibilidade/touro/escorpiao", "/contato", "/termos", "/privacidade", "/entrar", "/cadastro", "/recuperar-senha", "/seu-ano", "/tarot-do-amor", "/mapa-do-casal", "/tarot-sim-ou-nao", "/baralho-cigano"];
const PRIVATE = ["/app", "/app/sonhos", "/app/sonhos/novo", "/app/mapa-astral", "/app/revolucao-solar", "/app/tarot", "/app/compatibilidade",
  "/app/numerologia", "/app/consultas", "/app/indique", "/app/assinatura", "/app/perfil", "/app/conteudo", "/app/seu-ano", "/app/tarot-do-amor", "/app/mapa-do-casal", "/app/baralho-cigano", "/app/sonhos/relatorio",
  "/admin", "/admin/financeiro", "/admin/ia", "/admin/uso", "/admin/compartilhamentos", "/admin/usuarios", "/admin/custos", "/admin/premissas"];
const only = process.env.ONLY?.split(",");
const pick = (l) => (only ? l.filter((r) => only.includes(r)) : l);

async function launch() {
  if (process.env.CHROMIUM_PATH) return chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] });
  try { return await chromium.launch({ channel: "chrome" }); } catch { return chromium.launch({ args: ["--no-sandbox"] }); }
}

const VIEWPORTS = { desktop: { width: 1366, height: 768 }, mobile: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } };
const report = [];
const browser = await launch();
for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  fs.mkdirSync(path.join(OUT, vpName), { recursive: true });
  const { isMobile, hasTouch, deviceScaleFactor, ...viewport } = vp;
  const ctx = await browser.newContext({ viewport, isMobile, hasTouch, deviceScaleFactor });
  const page = await ctx.newPage();
  let cur = null;
  page.on("pageerror", (e) => cur?.jsErrors.push(e.message.slice(0, 200)));
  page.on("console", (m) => m.type() === "error" && cur?.consoleErrors.push(m.text().slice(0, 200)));
  page.on("response", (r) => r.status() >= 400 && cur?.badRequests.push(`${r.status()} ${r.url().replace(BASE, "")}`.slice(0, 160)));

  const visit = async (route, auth) => {
    cur = { vp: vpName, route, auth, jsErrors: [], consoleErrors: [], badRequests: [] };
    const t = Date.now();
    try {
      const res = await page.goto(BASE + route, { timeout: 60000 });
      await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
      cur.status = res?.status();
      cur.finalUrl = page.url().replace(BASE, "");
      cur.ms = Date.now() - t;
      cur.overflowX = await page.evaluate(() => {
        const w = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth <= w + 1) return null;
        const wide = [...document.querySelectorAll("body *")].filter((el) => el.getBoundingClientRect().right > w + 1)
          .slice(0, 3).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`);
        return { scrollWidth: document.documentElement.scrollWidth, width: w, wide };
      });
      const name = (auth ? "app_" : "") + (route.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "home");
      await page.screenshot({ path: path.join(OUT, vpName, `${name}.png`), fullPage: true });
    } catch (e) { cur.error = e.message.slice(0, 200); }
    report.push(cur);
    const flags = [cur.error && "ERRO", cur.status >= 400 && `HTTP ${cur.status}`, cur.jsErrors.length && `${cur.jsErrors.length} js`,
      cur.consoleErrors.length && `${cur.consoleErrors.length} console`, cur.badRequests.length && `${cur.badRequests.length} req>=400`, cur.overflowX && "overflow-x"].filter(Boolean);
    console.log(`${flags.length ? "✘" : "✔"} [${vpName}] ${route}${cur.finalUrl && cur.finalUrl !== route ? " → " + cur.finalUrl : ""} ${cur.ms ?? ""}ms ${flags.join(", ")}`);
  };

  for (const r of pick(PUBLIC)) await visit(r, false);
  if (pick(PRIVATE).length) {
    await page.goto(`${BASE}/entrar`);
    await page.fill("input[name=email]", EMAIL);
    await page.fill("input[name=password]", pass);
    await page.click("form button[type=submit]");
    await page.waitForURL(/\/app/, { timeout: 30000 });
    for (const r of pick(PRIVATE)) await visit(r, true);
  }
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
console.log("relatório:", path.join(OUT, "report.json"));
