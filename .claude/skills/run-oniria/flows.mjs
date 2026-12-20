// Fluxos ponta a ponta com screenshots (precisa do dev.sh no ar — IA e Stripe falsos — e da conta admin).
//   node .claude/skills/run-oniria/flows.mjs admin    # admin liberado: sonho, mapa, revolução solar, tarot, compat, numerologia, admin
//   node .claude/skills/run-oniria/flows.mjs compra   # conta nova grátis: 1º sonho, paywall, compra avulsa e assinatura (Stripe falso)
//   node .claude/skills/run-oniria/flows.mjs casal    # conta nova: convite por link → a outra pessoa preenche sem conta → compra e leitura do mapa do casal → imagens
//   node .claude/skills/run-oniria/flows.mjs cartas   # conta nova grátis: tarot sim ou não e baralho cigano (carta grátis → compra → leitura)
//   node .claude/skills/run-oniria/flows.mjs diario   # conta nova: "Seu dia" pelo mapa (grátis vê os trânsitos; assinante lê o dia) e relatório mensal dos sonhos
//   node .claude/skills/run-oniria/flows.mjs mapa     # conta nova: mapa essencial (compra → leitura) e combo mapa completo + Seu 20XX (compra → as duas leituras)
//   node .claude/skills/run-oniria/flows.mjs descobrir # visitante no celular: questionário de /descobrir → Sol, Lua e ascendente → cadastro com as respostas → retrato no app
//   node .claude/skills/run-oniria/flows.mjs amor     # conta nova grátis: tarot do amor (1ª carta grátis → compra → leitura) e Seu 20XX (prévia → compra → leitura)
// Saída: <SHOTS_DIR>/flows/<fluxo>/NN-nome.png
import { chromium } from "playwright";
import pg from "pg";
import "dotenv/config";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const which = process.argv[2] ?? "admin";
const OUT = path.join(process.env.SHOTS_DIR ?? path.join(os.tmpdir(), "oniria-shots"), "flows", which);
fs.mkdirSync(OUT, { recursive: true });

const browser = await (async () => {
  if (process.env.CHROMIUM_PATH) return chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] });
  try { return await chromium.launch({ channel: "chrome" }); } catch { return chromium.launch({ args: ["--no-sandbox"] }); }
})();
const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
const problems = [];
page.on("pageerror", (e) => problems.push(`JS ${page.url().replace(BASE, "")}: ${e.message.slice(0, 160)}`));
page.on("response", (r) => r.status() >= 500 && problems.push(`HTTP ${r.status()} ${r.url().replace(BASE, "")}`));
let n = 0;
const shot = async (name) => { await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {}); const f = path.join(OUT, `${String(++n).padStart(2, "0")}-${name}.png`); await page.screenshot({ path: f, fullPage: true }); console.log("  📸", f); };
const step = async (name, fn) => {
  try { await fn(); console.log("✔", name); }
  catch (e) { console.log("✘", name, "—", e.message.split("\n")[0].slice(0, 200)); problems.push(`${name}: ${e.message.split("\n")[0].slice(0, 160)}`); await shot("FALHA-" + name.replace(/\W+/g, "_")).catch(() => {}); }
};
const clickAndWait = async (text, waitFor, timeout = 60000) => { await page.click(`button:has-text("${text}")`); await page.waitForSelector(waitFor, { timeout }); };
// Paga no checkout e volta. Com FAKE_CHECKOUT_PAGE=1 (dev.sh) o Stripe falso mostra uma página em :4020 antes de aprovar.
// A volta passa por /app/pagamento, que confirma e devolve para a consulta onde a pessoa estava, com o aviso na tela.
const payOnCheckout = async (label) => {
  await page.waitForURL((u) => u.port === "4020" || u.pathname.startsWith("/app/pagamento"), { timeout: 30000 });
  if (page.url().includes(":4020/checkout/")) { await shot(`checkout-${label}`); await page.click("button.pay"); }
  await page.waitForURL((u) => u.port === "3000" && !u.pathname.startsWith("/app/pagamento"), { timeout: 30000 });
  await page.waitForSelector("text=/Pagamento confirmado|Assinatura ativa/", { timeout: 15000 });
};
// As tiragens chegam de costas: toca em cada carta e espera ela girar.
const revealCards = async () => {
  await page.waitForTimeout(1000);
  const closed = page.locator('button[aria-label="Revelar a carta"]');
  while (await closed.count()) { await closed.first().click(); await page.waitForTimeout(5600); }
};

if (which === "admin") {
  const email = process.env.ADMIN_EMAIL ?? "admin@oniria.local";
  const pass = fs.readFileSync(".admin-local.txt", "utf8").trim().split("\n").filter((l) => l.includes(` ${email} `)).pop().split("senha: ")[1];
  await step("login admin", async () => {
    await page.goto(`${BASE}/entrar`); await page.fill("input[name=email]", email); await page.fill("input[name=password]", pass);
    await page.click("form button[type=submit]"); await page.waitForURL(/\/app/, { timeout: 30000 });
  });
  await step("sonho interpretado", async () => {
    await page.goto(`${BASE}/app/sonhos/novo`);
    await page.fill("textarea[name=description]", "Eu estava num farol à beira de um mar escuro, e a lua cheia iluminava as ondas.");
    await page.click('button:has-text("Interpretar meu sonho")');
    await page.waitForURL(/\/app\/sonhos\/[0-9a-f-]{36}/, { timeout: 90000 });
    await shot("sonho");
  });
  // reexecutável: se a leitura já existe, o botão vira "Gerar nova leitura" (mapa) ou some (Revolução Solar vale o ano todo)
  await step("mapa astral (leitura)", async () => {
    await page.goto(`${BASE}/app/mapa-astral`);
    // o admin tem cota do mapa completo; se ainda não leu, lê agora
    if (await page.locator('button:has-text("Ler o meu mapa completo")').count()) await clickAndWait("Ler o meu mapa completo", "text=As 12 casas", 90000);
    else await page.waitForSelector("text=O seu mapa completo", { timeout: 15000 });
    await shot("mapa-astral");
  });
  await step("revolução solar", async () => {
    await page.goto(`${BASE}/app/revolucao-solar`);
    if (await page.locator('button:has-text("Calcular minha Revolução Solar")').count()) await clickAndWait("Calcular minha Revolução Solar", "text=trimestre", 90000);
    else await page.waitForSelector("text=trimestre", { timeout: 15000 });
    await shot("revolucao-solar");
  });
  await step("carta do dia", async () => { await page.goto(`${BASE}/app/tarot`); await clickAndWait("Revelar minha carta do dia", "text=Carta do dia", 60000).catch(() => {}); await shot("carta-do-dia"); });
  await step("tarot 3 cartas", async () => { await page.goto(`${BASE}/app/tarot`); await page.click('button:has-text("cartas")'); await page.waitForURL(/r=/, { timeout: 90000 }); await shot("tarot-3"); });
  await step("compatibilidade", async () => { await page.goto(`${BASE}/app/compatibilidade?a=touro&b=escorpiao`); await page.click('button:has-text("leitura")'); await page.waitForURL(/r=/, { timeout: 90000 }); await shot("compat"); });
  await step("numerologia", async () => { await page.goto(`${BASE}/app/numerologia?nome=Maria%20da%20Silva&data=1990-05-15`); await page.click('main button:has-text("leitura")'); await page.waitForURL(/r=/, { timeout: 90000 }); await shot("numerologia"); });
  await step("admin: conteúdo do dia", async () => { await page.goto(`${BASE}/app/conteudo`); await shot("admin-conteudo"); });
}

if (which === "casal") {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query('DELETE FROM "RateLimit"');
  const email = `casal+${Date.now()}@oniria.test`;
  let inviteLink = "";
  await step("cadastro grátis + dados de nascimento", async () => {
    await page.goto(`${BASE}/cadastro`); await page.fill("input[name=name]", "Ana Teste"); await page.fill("input[name=email]", email);
    await page.fill("input[name=password]", "senha1234"); await page.check("input[name=terms]"); await page.click("form button[type=submit]");
    await page.waitForURL(/\/app\/boas-vindas/, { timeout: 30000 });
    await pool.query('UPDATE "User" SET "birthDate"=\'1992-05-14\', "birthTime"=\'08:30\', "birthPlace"=\'São Paulo\', "birthLat"=-23.55, "birthLon"=-46.63, "birthTz"=\'America/Sao_Paulo\' WHERE email=$1', [email]);
  });
  await step("mapa do casal: criar convite", async () => {
    await page.goto(`${BASE}/app/mapa-do-casal`); await shot("casal-inicio");
    await page.click('button:has-text("Criar link de convite")');
    await page.waitForSelector("text=Convite esperando resposta", { timeout: 20000 });
    inviteLink = await page.inputValue('input[aria-label="Seu link"]');
    await shot("casal-convite");
  });
  await step("convite: a outra pessoa preenche (sem conta)", async () => {
    const guest = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await guest.goto(inviteLink.replace(/^https?:\/\/[^/]+/, BASE));
    await guest.fill("input[name=name]", "Leo"); await guest.fill("input[name=birthDate]", "1990-08-03");
    await guest.click("form button[type=submit]");
    await guest.waitForSelector("text=autorize", { timeout: 15000 }); // sem consentimento não envia
    await guest.check("input[name=consent]"); await guest.click("form button[type=submit]");
    await guest.waitForSelector("text=já pode ver o mapa", { timeout: 20000 });
    await guest.screenshot({ path: path.join(OUT, "convidado-enviado.png"), fullPage: true });
    await guest.goto(inviteLink.replace(/^https?:\/\/[^/]+/, BASE));
    if (!(await guest.title()).includes("404") && !(await guest.locator("text=404").count())) throw new Error("convite usado deveria dar 404");
    await guest.close();
  });
  await step("mapa do casal: sinastria grátis + compra da leitura", async () => {
    await page.reload(); await page.waitForSelector("text=Os encontros mais fortes", { timeout: 20000 }); await shot("casal-sinastria");
    await page.locator('button:has-text("Desbloquear")').first().click();
    await payOnCheckout("casal");
    await page.waitForSelector("text=Conselho para vocês", { timeout: 90000 }); // abre sozinha ao voltar
    await shot("casal-leitura");
  });
  await step("imagens do casal: compra e geração", async () => {
    await page.locator('button:has-text("Desbloquear")').first().click();
    await payOnCheckout("imagens");
    await page.waitForSelector("text=O filho que o céu", { timeout: 60000 });
    await page.waitForTimeout(3000); await shot("casal-imagens");
  });
  await step("preencher os dados da pessoa (sem convite)", async () => {
    await page.goto(`${BASE}/app/mapa-do-casal?nova=1`);
    await page.fill("input[name=name]", "Bia"); await page.fill("input[name=birthDate]", "1995-01-20");
    await page.click('form button:has-text("Ver o mapa do casal")');
    await page.waitForURL(/p=/, { timeout: 20000 }); await page.waitForSelector("text=Os encontros mais fortes", { timeout: 20000 });
    await shot("casal-preenchido");
  });
  await pool.end();
}

if (which === "amor") {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query('DELETE FROM "RateLimit"');
  const email = `amor+${Date.now()}@oniria.test`;
  await step("cadastro grátis", async () => {
    await page.goto(`${BASE}/cadastro`); await page.fill("input[name=name]", "Teste Amor"); await page.fill("input[name=email]", email);
    await page.fill("input[name=password]", "senha1234"); await page.check("input[name=terms]"); await page.click("form button[type=submit]");
    await page.waitForURL(/\/app\/boas-vindas/, { timeout: 30000 });
    await pool.query('UPDATE "User" SET "birthDate"=\'1992-05-14\', "birthTime"=\'08:30\', "birthPlace"=\'São Paulo\', "birthLat"=-23.55, "birthLon"=-46.63, "birthTz"=\'America/Sao_Paulo\' WHERE email=$1', [email]);
  });
  await step("tarot do amor: escolher pergunta", async () => { await page.goto(`${BASE}/app/tarot-do-amor`); await page.fill("input[name=name]", "Rafa"); await shot("amor-escolha"); });
  await step("tarot do amor: 1ª carta grátis", async () => {
    await page.click('button:has-text("Tirar as três cartas")'); await page.waitForURL(/r=/, { timeout: 30000 }); await page.waitForTimeout(1500); await shot("amor-primeira-carta");
  });
  await step("tarot do amor: comprar e revelar", async () => {
    await revealCards(); // a oferta só aparece depois de virar a primeira carta
    await page.locator('button:has-text("Desbloquear")').first().click();
    await payOnCheckout("amor");
    await revealCards();
    await page.waitForSelector("text=Conselho:", { timeout: 60000 });
    await page.waitForTimeout(1800); await shot("amor-leitura");
  });
  await step("seu ano: prévia calculada + paywall", async () => { await page.goto(`${BASE}/app/seu-ano`); await shot("ano-previa"); });
  await step("seu ano: comprar e ler", async () => {
    await page.locator('button:has-text("Desbloquear")').first().click();
    await payOnCheckout("ano");
    await page.waitForSelector("text=mês a mês", { timeout: 90000 });
    await shot("ano-leitura");
  });
  await pool.end();
}

if (which === "cartas") {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query('DELETE FROM "RateLimit"');
  const email = `cartas+${Date.now()}@oniria.test`;
  await step("cadastro grátis", async () => {
    await page.goto(`${BASE}/cadastro`); await page.fill("input[name=name]", "Teste Cartas"); await page.fill("input[name=email]", email);
    await page.fill("input[name=password]", "senha1234"); await page.check("input[name=terms]"); await page.click("form button[type=submit]");
    await page.waitForURL(/\/app\/boas-vindas/, { timeout: 30000 });
  });
  await step("sim ou não: carta e resposta grátis", async () => {
    await page.goto(`${BASE}/app/tarot#sim-ou-nao`);
    await page.fill("#sim-ou-nao input[name=question]", "Devo aceitar a proposta de trabalho?");
    await page.click('#sim-ou-nao button:has-text("Tirar uma carta")');
    await page.waitForURL(/sn=/, { timeout: 30000 });
    await revealCards(); // a resposta só aparece depois de virar a carta
    await page.waitForSelector("text=/^(Sim|Não|Talvez)\\.$/", { timeout: 15000 });
    await page.waitForTimeout(1300); await shot("sim-ou-nao-resposta");
  });
  await step("sim ou não: comprar e entender a resposta", async () => {
    await page.locator('#sim-ou-nao button:has-text("Desbloquear")').first().click();
    await payOnCheckout("sim-ou-nao");
    await page.waitForSelector("text=O que fazer agora:", { timeout: 60000 });
    await shot("sim-ou-nao-leitura");
  });
  await step("baralho cigano: primeira carta grátis", async () => {
    await page.goto(`${BASE}/app/baralho-cigano`);
    await page.fill("input[name=question]", "O que esperar deste novo trabalho?");
    await page.click('button:has-text("Tirar as três cartas")');
    await page.waitForURL(/r=/, { timeout: 30000 });
    await page.waitForTimeout(1500); await shot("cigano-primeira-carta");
  });
  await step("baralho cigano: comprar e revelar", async () => {
    await revealCards();
    await page.locator('button:has-text("Desbloquear")').first().click();
    await payOnCheckout("cigano");
    await revealCards();
    await page.waitForSelector("text=Conselho:", { timeout: 60000 });
    await page.waitForTimeout(1800); await shot("cigano-leitura");
  });
  await pool.end();
}

if (which === "diario") {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query('DELETE FROM "RateLimit"');
  const email = `diario+${Date.now()}@oniria.test`;
  const addDream = (title, description, emotion, daysAgo = 0) => pool.query(
    `INSERT INTO "Dream" (id, title, description, type, emotion, scenerie, intensity, "moonPhase", "createdAt", "userId")
     SELECT gen_random_uuid(), $2, $3, 'common', $4, '', 5, 'Lua Cheia em Câncer', now() - ($5 || ' days')::interval, id FROM "User" WHERE email = $1`,
    [email, title, description, emotion, String(daysAgo)]);
  await step("cadastro grátis + dados de nascimento", async () => {
    await page.goto(`${BASE}/cadastro`); await page.fill("input[name=name]", "Teste Diario"); await page.fill("input[name=email]", email);
    await page.fill("input[name=password]", "senha1234"); await page.check("input[name=terms]"); await page.click("form button[type=submit]");
    await page.waitForURL(/\/app\/boas-vindas/, { timeout: 30000 });
    await pool.query('UPDATE "User" SET "birthDate"=\'1992-05-14\', "birthTime"=\'08:30\', "birthPlace"=\'São Paulo\', "birthLat"=-23.55, "birthLon"=-46.63, "birthTz"=\'America/Sao_Paulo\', "sunSign"=\'touro\' WHERE email=$1', [email]);
  });
  await step("seu dia (grátis): trânsitos calculados + convite ao plano", async () => {
    await page.goto(`${BASE}/app`);
    await page.waitForSelector("text=No seu mapa hoje", { timeout: 15000 });
    await page.waitForSelector("text=faz parte do plano Místico", { timeout: 5000 });
    await shot("dia-gratis");
  });
  await step("relatório (grátis): números do mês + convite ao plano", async () => {
    await addDream("A ponte sobre o rio", "Eu atravessava uma ponte sobre a água escura e tinha medo de cair.", "anxious", 0);
    await addDream("A casa da avó", "Voltava para a casa da minha avó e a porta estava aberta.", "calm", 0);
    await addDream("O mar calmo", "Nadava num mar calmo, a água era morna e clara.", "happy", 0);
    await addDream("A estrada", "Dirigia numa estrada vazia à noite.", "wonder", 40);
    await page.goto(`${BASE}/app/sonhos/relatorio`);
    await page.waitForSelector("text=sonhos contados", { timeout: 15000 });
    await page.waitForSelector("text=O relatório do mês é do plano Místico", { timeout: 5000 });
    await shot("relatorio-gratis");
  });
  await pool.query(`UPDATE "User" SET plan='MISTICO', "subscriptionStatus"='active', "currentPeriodEnd"=now() + interval '30 days' WHERE email=$1`, [email]);
  await step("seu dia (assinante): ler o dia pelo mapa", async () => {
    await page.goto(`${BASE}/app`);
    await clickAndWait("Ler o meu dia", "text=Lido no seu mapa", 60000);
    await shot("dia-assinante");
  });
  await step("relatório (assinante): gerar e atualizar com sonho novo", async () => {
    await page.goto(`${BASE}/app/sonhos/relatorio`);
    await clickAndWait("Ler o relatório do mês", "text=A mensagem do mês", 60000);
    await shot("relatorio-assinante");
    await addDream("O jardim", "Um jardim cheio de flores na frente de casa.", "calm", 0);
    await page.reload();
    await page.waitForSelector('button:has-text("Atualizar o relatório")', { timeout: 15000 });
  });
  await pool.end();
}

if (which === "mapa") {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query('DELETE FROM "RateLimit"');
  const email = `mapa+${Date.now()}@oniria.test`;
  await step("cadastro grátis + dados de nascimento", async () => {
    await page.goto(`${BASE}/cadastro`); await page.fill("input[name=name]", "Teste Mapa"); await page.fill("input[name=email]", email);
    await page.fill("input[name=password]", "senha1234"); await page.check("input[name=terms]"); await page.click("form button[type=submit]");
    await page.waitForURL(/\/app\/boas-vindas/, { timeout: 30000 });
    await pool.query('UPDATE "User" SET "birthDate"=\'1992-05-14\', "birthTime"=\'08:30\', "birthPlace"=\'São Paulo\', "birthLat"=-23.55, "birthLon"=-46.63, "birthTz"=\'America/Sao_Paulo\' WHERE email=$1', [email]);
  });
  await step("mapa: as duas profundidades e o combo", async () => {
    await page.goto(`${BASE}/app/mapa-astral`);
    await page.waitForSelector('button:has-text("Ler por R$ 24,90")', { timeout: 15000 });
    await page.waitForSelector('button:has-text("Ler por R$ 59,90")', { timeout: 5000 });
    await page.waitForSelector('button:has-text("por R$ 79,90")', { timeout: 5000 });
    await shot("mapa-ofertas");
  });
  await step("mapa essencial: comprar e ler", async () => {
    await page.click('button:has-text("Ler por R$ 24,90")');
    await payOnCheckout("essencial");
    await page.waitForSelector("text=Sua essência", { timeout: 60000 });
    await page.waitForSelector("text=Quer o mapa inteiro?", { timeout: 5000 });
    await shot("mapa-essencial");
  });
  await step("combo: comprar e ler o mapa completo", async () => {
    await page.click('button:has-text("por R$ 79,90")');
    await payOnCheckout("combo");
    await page.waitForSelector("text=As 12 casas", { timeout: 90000 });
    await page.waitForSelector("text=Os aspectos do seu mapa", { timeout: 5000 });
    await shot("mapa-completo");
  });
  await step("combo: o crédito do Seu ano veio junto", async () => {
    await page.goto(`${BASE}/app/seu-ano`);
    await clickAndWait("Ler o meu", "text=mês a mês", 90000);
    await shot("combo-seu-ano");
  });
  await pool.end();
}

if (which === "compra") {
  { const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL }); await pool.query('DELETE FROM "RateLimit"'); await pool.end(); }
  const email = `comprador+${Date.now()}@oniria.test`;
  await step("cadastro grátis", async () => {
    await page.goto(`${BASE}/cadastro`); await page.fill("input[name=name]", "Comprador Teste"); await page.fill("input[name=email]", email);
    await page.fill("input[name=password]", "senha1234"); await page.check("input[name=terms]"); await page.click("form button[type=submit]");
    await page.waitForURL(/\/app\/boas-vindas/, { timeout: 30000 });
  });
  await step("paywall do mapa astral", async () => { await page.goto(`${BASE}/app/mapa-astral`); await shot("paywall-mapa"); });
  await step("página de consultas avulsas", async () => { await page.goto(`${BASE}/app/consultas`); await shot("consultas"); });
  await step("comprar avulsa (Stripe falso)", async () => {
    await page.goto(`${BASE}/app/consultas`);
    await page.locator('button:has-text("Comprar")').first().click();
    await payOnCheckout("avulsa");
    await shot("apos-compra-avulsa");
  });
  await step("página de assinatura", async () => { await page.goto(`${BASE}/app/assinatura`); await shot("assinatura"); });
  await step("assinar Místico com teste grátis (Stripe falso)", async () => {
    await page.goto(`${BASE}/precos`);
    await page.locator('form button:has-text("grátis")').first().click();
    await payOnCheckout("assinatura");
    await page.waitForTimeout(1500); // webhook chega em paralelo ao redirecionamento
    await page.reload();
    await page.waitForSelector("text=Místico", { timeout: 15000 });
    await shot("apos-assinar");
  });
  await step("painel depois da compra", async () => { await page.goto(`${BASE}/app`); await shot("painel-depois"); });
}

if (which === "descobrir") {
  { const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL }); await pool.query('DELETE FROM "RateLimit"'); await pool.end(); }
  await page.setViewportSize({ width: 390, height: 844 });
  const email = `descobrir+${Date.now()}@oniria.test`;
  const choose = async (label) => { await page.click(`label:has-text("${label}")`); };
  // no celular o botão da vez fica preso no pé da tela
  const pinnedContinue = async () => {
    const box = await page.locator('button:has-text("Continuar")').last().boundingBox();
    if (!box || box.y + box.height < 844 - 120) throw new Error(`o "Continuar" não está preso embaixo (y=${box?.y})`);
  };
  await step("da página inicial para o questionário, sem menu nem rodapé", async () => {
    await page.goto(BASE);
    await page.click('a[href="/descobrir"]:has-text("descubra")');
    await page.waitForURL(/\/descobrir/, { timeout: 15000 });
    await page.waitForSelector("text=Pergunta 1 de 6");
    if (await page.locator("footer").count()) throw new Error("o rodapé apareceu no questionário");
    if (await page.locator('header a:has-text("Começar grátis")').count()) throw new Error("o menu do site apareceu no questionário");
    await shot("pergunta-tratamento");
  });
  await step("tratamento e nome", async () => {
    for (const label of ["Mulher", "Homem", "Não binário"]) await page.waitForSelector(`label:has-text("${label}")`);
    await choose("Mulher");
    await page.waitForSelector("text=como podemos te chamar");
    await page.fill("input[name=name]", "Lia");
    await pinnedContinue();
    await page.click('button:has-text("Continuar")');
    await page.waitForSelector("text=Quando você nasceu, Lia?");
  });
  await step("nascimento com cidade e a roda do mapa se desenhando", async () => {
    await page.fill("input[name=birthDate]", "1992-05-14");
    await page.fill("input[name=birthTime]", "08:30");
    await page.fill("input[name=birthPlace]", "São Paulo");
    await shot("nascimento");
    await page.click('button:has-text("Buscar")');
    await page.locator("li button").first().click({ timeout: 15000 }).catch(() => console.log("  (sem resultado da busca de cidade; segue sem ascendente)"));
    await page.click('button:has-text("Continuar")');
    await page.waitForSelector("text=Lia, você é de Touro", { timeout: 15000 });
    await page.waitForSelector("svg.wheel-draw");
    await page.waitForTimeout(2500); await shot("revelacao-desenhando");
    await page.waitForTimeout(3800); await shot("revelacao");
    await pinnedContinue();
  });
  await step("amor, focos e sonhos", async () => {
    await page.click('button:has-text("Continuar")');
    await choose("Namorando");
    await page.waitForSelector("text=O que mais pede atenção"); // a pergunta anterior ainda está se apagando, e "Namorando" contém "amor"
    await choose("Amor"); await choose("Dinheiro");
    await page.click('button:has-text("Continuar")');
    await choose("Algumas vezes");
    await page.waitForSelector("text=Lia, este é o seu retrato.", { timeout: 10000 });
    await shot("retrato-trancado");
  });
  await step("a folha de cadastro sobe sozinha e fecha para ver o retrato", async () => {
    await page.waitForSelector('section[aria-label="Criar conta"] >> text=Crie a sua conta grátis, Lia', { state: "visible" });
    await page.waitForTimeout(1000); await shot("folha-cadastro");
    await page.click('button:has-text("Agora não")');
    await page.waitForSelector("text=Falta pouco para ler");
  });
  await step("cartão do Big 3 para compartilhar", async () => {
    const img = page.locator('img[src*="/api/share/big3"]');
    await img.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => { const i = document.querySelector('img[src*="/api/share/big3"]'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 20000 });
    await shot("cartao-big3");
  });
  await step("recarregar não perde as respostas", async () => {
    await page.reload();
    await page.waitForSelector("text=Lia, este é o seu retrato.", { timeout: 10000 });
  });
  await step("cadastro leva as respostas", async () => {
    await page.click('button:has-text("Criar conta e ler")');
    if ((await page.inputValue("input[name=name]")) !== "Lia") throw new Error("o nome não veio do questionário");
    await page.fill("input[name=email]", email); await page.fill("input[name=password]", "senha1234");
    await page.check("input[name=terms]"); await page.click('form button:has-text("Criar conta grátis")');
    await page.waitForURL(/\/app\/boas-vindas\?passo=pronto/, { timeout: 30000 });
    await page.waitForSelector("text=O seu retrato");
    await page.waitForSelector("text=Lua em");
    await shot("retrato-aberto");
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
    const { rows: [u] } = await pool.query('SELECT treatment, "birthDate", "sunSign", "loveStatus", "lifeFocus", "dreamRecall", "onboardedAt" FROM "User" WHERE email=$1', [email]);
    await pool.end();
    console.log("  no banco:", JSON.stringify(u));
    if (u.treatment !== "feminino" || u.sunSign !== "touro" || u.loveStatus !== "namorando" || u.lifeFocus.length !== 2 || !u.onboardedAt) throw new Error("respostas não gravadas na conta");
  });
  await step("painel não pede a trilha de novo", async () => {
    await page.goto(`${BASE}/app`);
    if (await page.locator("text=Faltam algumas perguntas sobre você").count()) throw new Error("o lembrete da trilha apareceu");
  });
}

await browser.close();
console.log(problems.length ? "\nPROBLEMAS:\n- " + problems.join("\n- ") : "\nsem erros de JS / HTTP 5xx");
