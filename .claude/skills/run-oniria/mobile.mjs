// Screenshots de página inteira no tamanho de celular (390px), com a conta admin logada.
//   MSYS_NO_PATHCONV=1 node .claude/skills/run-oniria/mobile.mjs / /app /app/tarot ...
//   STOPS="0 800 1600" ... → em vez da página inteira, a tela visível nessas posições de rolagem
// Saída: <TEMP>/oniria-shots/mobile/<rota>.png. A senha vem de .admin-local.txt e nunca é impressa.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = path.join(process.env.TEMP ?? "/tmp", "oniria-shots", "mobile");
fs.mkdirSync(OUT, { recursive: true });

const admin = fs.readFileSync(".admin-local.txt", "utf8");
const email = admin.match(/\S+@\S+/)[0];
const pass = admin.match(/senha:\s*(\S+)/)[1];

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await context.newPage();

await page.goto(`${BASE}/entrar`);
await page.fill("input[name=email]", email);
await page.fill("input[name=password]", pass);
await Promise.all([page.waitForURL(/\/app/), page.click("button[type=submit]")]);

for (const route of process.argv.slice(2)) {
  await page.goto(`${BASE}${route}`);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1800); // cartas terminam de virar
  const name = route.replace(/^\//, "").replace(/[/?#=&]/g, "_") || "home";
  const stops = process.env.STOPS?.split(" ").map(Number);
  if (!stops) {
    const file = path.join(OUT, `${name}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log(file);
    continue;
  }
  for (const y of stops) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(300);
    const file = path.join(OUT, `${name}-${y}.png`);
    await page.screenshot({ path: file });
    console.log(file);
  }
}
await browser.close();
