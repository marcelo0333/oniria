// Screenshots da tela visível em pontos da rolagem (como a pessoa vê), desktop e celular.
//   MSYS_NO_PATHCONV=1 node .claude/skills/run-oniria/views.mjs / home 0 800 1600   (rota, nome, posições de rolagem)
import { chromium } from "playwright";
const [route, name, ...stops] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
for (const [vp, size] of [["desk", { width: 1366, height: 820 }], ["mob", { width: 390, height: 844 }]]) {
  const page = await (await b.newContext({ viewport: size, deviceScaleFactor: 1 })).newPage();
  await page.goto(`${process.env.BASE_URL ?? "http://localhost:3000"}${route}`); await page.waitForLoadState("networkidle"); await page.waitForTimeout(1500);
  for (const y of stops.map(Number)) {
    await page.evaluate((y) => window.scrollTo(0, y), vp === "mob" ? y * 1.6 : y); await page.waitForTimeout(400);
    const f = `${process.env.TEMP}/oniria-shots/${name}-${vp}-${y}.png`; await page.screenshot({ path: f }); console.log(f);
  }
}
await b.close();
