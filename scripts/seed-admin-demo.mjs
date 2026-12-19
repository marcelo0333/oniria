// Dados de DEMONSTRAÇÃO para ver o painel admin com números (só ambiente local).
//   node scripts/seed-admin-demo.mjs           # cria ~160 contas fictícias com 120 dias de histórico
//   node scripts/seed-admin-demo.mjs --limpar  # remove tudo o que este script criou
// Contas fictícias usam e-mails @demo.oniria.local; chamadas de IA fictícias usam o modelo "demo";
// custos fixos fictícios terminam com "(demo)". Nada disso toca nas contas reais.
import "dotenv/config";
import crypto from "node:crypto";
import pg from "pg";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const url = process.env.DATABASE_URL ?? "";
if (process.env.NODE_ENV === "production" || !/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
  console.error("Recusado: este script só roda contra um banco local (localhost).");
  process.exit(2);
}
const pool = new pg.Pool({ connectionString: url });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
const DOMAIN = "@demo.oniria.local";

async function clean() {
  const ids = (await prisma.user.findMany({ where: { email: { endsWith: DOMAIN } }, select: { id: true } })).map((u) => u.id);
  await prisma.aiCall.deleteMany({ where: { OR: [{ model: "demo" }, { userId: { in: ids } }] } });
  await prisma.subscriptionPayment.deleteMany({ where: { userId: { in: ids } } });
  await prisma.purchase.deleteMany({ where: { userId: { in: ids } } });
  await prisma.shareEvent.deleteMany({ where: { userId: { in: ids } } });
  await prisma.expense.deleteMany({ where: { name: { endsWith: "(demo)" } } });
  const { count } = await prisma.user.deleteMany({ where: { id: { in: ids } } });
  return count;
}

let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rand() * a.length)];
const chance = (p) => rand() < p;
const DAY = 86400e3;
const dayKey = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const at = (base, extraDays) => new Date(base.getTime() + extraDays * DAY + rand() * DAY * 0.9);

const FIRST = ["Ana", "Bia", "Carla", "Duda", "Elisa", "Fernanda", "Gabi", "Helena", "Isa", "Júlia", "Lara", "Marina", "Nina", "Olívia", "Paula", "Rafa", "Sofia", "Tati", "Vitória", "Yasmin", "Bruno", "Caio", "Diego", "Enzo", "Felipe", "Gui", "Igor", "João", "Lucas", "Mateus", "Pedro", "Rodrigo", "Thiago", "Vini"];
const LAST = ["Silva", "Souza", "Oliveira", "Costa", "Lima", "Pereira", "Almeida", "Rocha", "Martins", "Barbosa", "Ribeiro", "Carvalho", "Gomes", "Freitas", "Moura"];
const SIGNS = ["aries", "touro", "gemeos", "cancer", "leao", "virgem", "libra", "escorpiao", "sagitario", "capricornio", "aquario", "peixes"];
const SOURCES = [null, null, null, null, "share:dream", "share:compat", "share:big3", "share:tarot", "share:horoscope"];
const PRODUCTS = [["revolucao-solar", "SOLAR_RETURN", 1, 2990], ["mapa-astral", "ASTRAL", 1, 1490], ["sonho", "DREAM", 1, 490], ["sonhos-5", "DREAM", 5, 1790], ["tarot-3", "TAROT_THREE", 1, 690], ["compatibilidade", "COMPATIBILITY", 1, 990]];
const FEATURE = { DREAM: "dream", ASTRAL: "astral", TAROT_THREE: "tarot_three", COMPATIBILITY: "compatibility", NUMEROLOGY: "numerology", SOLAR_RETURN: "solar_return" };
const TOKENS = { dream: [1400, 1700], astral: [1900, 2600], tarot_three: [900, 900], compatibility: [800, 900], numerology: [900, 1000], solar_return: [2200, 2800], tarot_daily: [500, 350], horoscope: [450, 600] };
const SHARE_KINDS = ["dream", "dream", "dream", "compat", "compat", "big3", "tarot", "horoscope", "solar", "numerology", "symbol"];
const cost = (i, o) => (i * 0.3 + o * 2.5) / 1e6;

async function main() {
  if (process.argv.includes("--limpar")) {
    console.log(`Removidas ${await clean()} contas de demonstração e seus dados.`);
    return;
  }
  await clean();
  const now = new Date();
  const users = [], subs = [], purchases = [], credits = [], usage = [], ai = [], shares = [], active = [], dreams = [];
  const N = 160;
  for (let i = 0; i < N; i++) {
    // cadastros crescendo ao longo de 120 dias
    const ageDays = Math.floor(120 * (1 - Math.sqrt(rand())));
    const createdAt = at(now, -ageDays - 1);
    const id = crypto.randomUUID();
    const name = `${pick(FIRST)} ${pick(LAST)}`;
    const source = pick(SOURCES);
    const referredById = users.length > 10 && chance(0.12) ? pick(users).id : null;
    const trial = chance(0.24);
    const paid = trial && chance(0.7);
    const yearly = paid && chance(0.12);
    const paidStart = paid ? new Date(createdAt.getTime() + 3 * DAY) : null;
    const churn = paid && chance(0.18);
    const months = paid ? Math.max(1, Math.floor((now - paidStart) / (30 * DAY)) + 1) : 0;
    const churnAfter = churn ? 1 + Math.floor(rand() * Math.max(1, months - 1)) : months;
    const canceledAt = churn && churnAfter < months ? new Date(paidStart.getTime() + churnAfter * 30 * DAY) : null;
    const stillPaying = paid && !canceledAt && paidStart < now;
    const trialing = trial && !paid && now - createdAt < 3 * DAY;
    const pastDue = stillPaying && chance(0.04);
    users.push({
      id, name, email: `${name.toLowerCase().normalize("NFD").replace(/[^a-z ]/g, "").replace(" ", ".")}.${i}${DOMAIN}`, password: "!", createdAt, updatedAt: createdAt,
      emailVerifiedAt: chance(0.72) ? createdAt : null, termsAcceptedAt: createdAt, sunSign: pick(SIGNS), signupSource: source, referredById,
      plan: stillPaying || trialing ? "MISTICO" : "FREE", subscriptionStatus: pastDue ? "past_due" : stillPaying ? "active" : trialing ? "trialing" : canceledAt ? "canceled" : null,
      currentPeriodEnd: stillPaying ? new Date(now.getTime() + 15 * DAY) : null, cancelAtPeriodEnd: stillPaying && chance(0.08), trialUsedAt: trial ? createdAt : null,
      subscriptionPaidAt: paidStart && paidStart < now ? paidStart : null, canceledAt, lastSeenAt: null,
    });
    if (paid) {
      const n = yearly ? 1 : Math.min(months, churnAfter);
      for (let m = 0; m < n; m++) {
        const paidAt = new Date(paidStart.getTime() + m * 30 * DAY);
        if (paidAt > now) break;
        subs.push({ id: `in_demo_${id.slice(0, 8)}_${m}`, userId: id, amount: yearly ? 23900 : 2990, interval: yearly ? "year" : "month", paidAt, refundedAt: m === 0 && churn && chance(0.25) ? new Date(paidAt.getTime() + 3 * DAY) : null });
      }
    }
    if (chance(0.16)) {
      for (let k = 0; k < (chance(0.3) ? 2 : 1); k++) {
        const [productId, kind, quantity, base] = pick(PRODUCTS);
        const paidAt = at(createdAt, rand() * Math.max(1, ageDays));
        if (paidAt > now) continue;
        const refunded = chance(0.06);
        purchases.push({ id: crypto.randomUUID(), userId: id, productId, kind, quantity, amount: stillPaying ? Math.round(base * 0.7) : base, status: refunded ? "REFUNDED" : "PAID", paidAt, refundedAt: refunded ? new Date(paidAt.getTime() + DAY) : null, createdAt: paidAt });
        usage.push({ id: crypto.randomUUID(), userId: id, kind, source: "CREDIT", createdAt: new Date(paidAt.getTime() + 600e3) });
      }
    }
    // atividade: quem paga volta mais; a vontade de voltar cai com o tempo
    let last = null;
    for (let d = 0; d <= ageDays; d++) {
      const day = at(createdAt, d);
      if (day > now) break;
      const p = d === 0 ? 1 : (stillPaying ? 0.55 : trial ? 0.25 : 0.12) * Math.exp(-d / (stillPaying ? 200 : 25)) + 0.02;
      if (!chance(p)) continue;
      active.push({ userId: id, day: dayKey(day) });
      last = day;
      if (d === 0 || chance(0.6)) {
        // uso do dia
        const kinds = stillPaying || (trial && d < 3) ? ["DREAM", "DREAM", "DREAM", "TAROT_THREE", "TAROT_THREE", "COMPATIBILITY", "ASTRAL", "NUMEROLOGY"] : d === 0 ? ["DREAM"] : [];
        for (let u = 0; u < (kinds.length ? 1 + Math.floor(rand() * 2) : 0); u++) {
          const kind = d === 0 && u === 0 ? "DREAM" : pick(kinds);
          const t = new Date(day.getTime() + u * 900e3);
          usage.push({ id: crypto.randomUUID(), userId: id, kind, source: "PLAN", createdAt: t });
          const f = FEATURE[kind];
          const [ti, to] = TOKENS[f];
          const inT = Math.round(ti * (0.8 + rand() * 0.4)), outT = Math.round(to * (0.8 + rand() * 0.4));
          const ok = chance(0.97);
          ai.push({ id: crypto.randomUUID(), feature: f, provider: "gemini", model: "demo", inputTokens: inT, outputTokens: outT, costUsd: cost(inT, outT), durationMs: 3000 + Math.floor(rand() * 6000), ok, createdAt: t, userId: id });
          if (kind === "DREAM") {
            dreams.push({ id: crypto.randomUUID(), userId: id, title: "Sonho de demonstração", description: "demo", type: "comum", emotion: "curiosidade", scenerie: "cidade", intensity: 5, interpretation: "demo", createdAt: t });
            for (let im = 0; im < (stillPaying ? 2 : 1); im++) ai.push({ id: crypto.randomUUID(), feature: "image", provider: "pollinations", model: "demo", costUsd: 0, durationMs: 8000, ok: true, createdAt: t, userId: id });
          }
        }
        if (stillPaying && chance(0.5)) ai.push({ id: crypto.randomUUID(), feature: "tarot_daily", provider: "gemini", model: "demo", inputTokens: 500, outputTokens: 350, costUsd: cost(500, 350), durationMs: 2500, ok: true, createdAt: day, userId: id });
        if (chance(stillPaying ? 0.12 : 0.05)) shares.push({ id: crypto.randomUUID(), userId: id, kind: pick(SHARE_KINDS), format: chance(0.65) ? "story" : "feed", createdAt: day });
      }
    }
    users[users.length - 1].lastSeenAt = last;
    if (purchases.some((p) => p.userId === id)) credits.push({ userId: id, kind: "SOLAR_RETURN", balance: chance(0.3) ? 1 : 0 });
  }
  // horóscopo: 12 signos por dia, uma vez
  for (let d = 0; d < 120; d++) for (let k = 0; k < SIGNS.length; k++) ai.push({ id: crypto.randomUUID(), feature: "horoscope", provider: "gemini", model: "demo", inputTokens: 450, outputTokens: 600, costUsd: cost(450, 600), durationMs: 2800, ok: true, createdAt: new Date(now.getTime() - d * DAY - 6 * 3600e3), userId: null });

  // indicados só podem apontar para quem já existe na lista (ordem de inserção)
  for (const u of users) await prisma.user.create({ data: u });
  const chunks = async (model, rows) => { for (let i = 0; i < rows.length; i += 1000) await prisma[model].createMany({ data: rows.slice(i, i + 1000), skipDuplicates: true }); };
  await chunks("subscriptionPayment", subs);
  await chunks("purchase", purchases);
  await chunks("creditBalance", credits);
  await chunks("usageEvent", usage);
  await chunks("aiCall", ai);
  await chunks("shareEvent", shares);
  await chunks("activeDay", active);
  await chunks("dream", dreams);
  const start = new Date(now.getTime() - 120 * DAY);
  await prisma.expense.createMany({ data: [
    { name: "Hospedagem do app (demo)", category: "infraestrutura", amount: 11000, recurring: true, startsOn: dayKey(start) },
    { name: "Banco de dados (demo)", category: "infraestrutura", amount: 10500, recurring: true, startsOn: dayKey(start) },
    { name: "Envio de e-mails (demo)", category: "ferramentas", amount: 10400, recurring: true, startsOn: dayKey(new Date(now.getTime() - 60 * DAY)) },
    { name: "Domínio, 1 ano (demo)", category: "infraestrutura", amount: 4000, recurring: false, startsOn: dayKey(start) },
    { name: "Anúncios de teste (demo)", category: "marketing", amount: 30000, recurring: false, startsOn: dayKey(new Date(now.getTime() - 40 * DAY)) },
  ] });
  console.log(`Demonstração criada: ${users.length} contas, ${subs.length} cobranças de assinatura, ${purchases.length} compras avulsas, ${ai.length} chamadas de IA, ${shares.length} compartilhamentos, ${active.length} dias de atividade.`);
  console.log("Para remover: node scripts/seed-admin-demo.mjs --limpar");
}

try { await main(); } finally { await prisma.$disconnect(); await pool.end(); }
