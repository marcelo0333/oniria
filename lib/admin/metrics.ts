import "server-only";
import { Prisma, type UsageKind } from "@prisma/client";
import { prisma } from "../prisma";
import { PLANS } from "../plans";
import { PRODUCT_BY_ID } from "../products";
import type { Settings } from "./settings";
import { addDays, bucketKeys, bucketOf, dayKey, type Bucket, type Period } from "./period";

// ───────── utilidades ─────────

const local = (col: string) => Prisma.raw(`(("${col}" AT TIME ZONE 'UTC') AT TIME ZONE 'America/Sao_Paulo')`);
const fmt = (b: Bucket) => Prisma.raw(b === "day" ? "'YYYY-MM-DD'" : "'YYYY-MM'");
const range = (p: Period) => ({ gte: p.from, lt: p.to });
const num = (v: unknown) => (typeof v === "bigint" ? Number(v) : typeof v === "number" ? v : Number(v ?? 0));
export const usdToCents = (usd: number, s: Settings) => usd * s.usdBrl * 100;

export const FEATURE_LABEL: Record<string, string> = {
  dream: "Interpretação de sonho",
  image: "Imagens dos sonhos",
  astral: "Leitura do mapa astral",
  tarot_daily: "Carta do dia",
  tarot_three: "Tarot de 3 cartas",
  compatibility: "Compatibilidade",
  numerology: "Numerologia",
  solar_return: "Revolução Solar",
  year_forecast: "Previsão do ano",
  love_tarot: "Tarot do amor",
  couple_map: "Mapa do casal",
  couple_images: "Imagens do casal",
  yes_no_tarot: "Tarot sim ou não",
  gypsy_deck: "Baralho cigano",
  astral_full: "Mapa astral completo",
  personal_day: "Seu dia (pelo mapa)",
  dream_report: "Relatório de sonhos",
  horoscope: "Horóscopo do dia",
};

export const USAGE_LABEL: Record<UsageKind, string> = {
  DREAM: "Sonhos",
  ASTRAL: "Mapa astral",
  TAROT_THREE: "Tarot de 3 cartas",
  COMPATIBILITY: "Compatibilidade",
  NUMEROLOGY: "Numerologia",
  SOLAR_RETURN: "Revolução Solar",
  YEAR_FORECAST: "Previsão do ano",
  LOVE_TAROT: "Tarot do amor",
  COUPLE_MAP: "Mapa do casal",
  COUPLE_IMAGES: "Imagens do casal",
  YES_NO_TAROT: "Tarot sim ou não",
  GYPSY_DECK: "Baralho cigano",
  ASTRAL_FULL: "Mapa astral completo",
};

export const SHARE_LABEL: Record<string, string> = {
  dream: "Sonho",
  big3: "Big 3 do mapa",
  tarot: "Tarot",
  compat: "Compatibilidade",
  solar: "Revolução Solar",
  year: "Previsão do ano",
  love: "Tarot do amor",
  numerology: "Numerologia",
  horoscope: "Horóscopo",
  symbol: "Símbolo de sonho",
};

/** Taxa estimada do Stripe sobre uma cobrança, em centavos. */
export function stripeFee(amount: number, kind: "subscription" | "purchase", s: Settings) {
  const card = (amount * s.cardFeePct) / 100 + s.cardFeeFixed * 100;
  if (kind === "subscription") return card;
  const pix = (amount * s.pixFeePct) / 100;
  const share = Math.min(100, s.pixSharePct) / 100;
  return share * pix + (1 - share) * card;
}

/** Custos fixos lançados, rateados por dia (recorrentes: valor do mês ÷ dias do mês). */
function fixedCostByBucket(expenses: { amount: number; recurring: boolean; startsOn: string; endsOn: string | null }[], p: Period) {
  const out = new Map<string, number>();
  for (let d = p.from; d < p.to; d = addDays(d, 1)) {
    const day = dayKey(d);
    const [y, m] = day.split("-").map(Number);
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    let total = 0;
    for (const e of expenses) {
      if (e.recurring) {
        if (day >= e.startsOn && (!e.endsOn || day <= e.endsOn)) total += e.amount / daysInMonth;
      } else if (e.startsOn === day) total += e.amount;
    }
    if (total) {
      const k = bucketOf(d, p.bucket);
      out.set(k, (out.get(k) ?? 0) + total);
    }
  }
  return out;
}

// ───────── financeiro ─────────

export type FinanceLine = {
  subs: number; purchases: number; gross: number; refunds: number; taxes: number; netRevenue: number;
  fees: number; aiText: number; aiImage: number; grossProfit: number; fixed: number; profit: number;
};

const emptyLine = (): FinanceLine => ({ subs: 0, purchases: 0, gross: 0, refunds: 0, taxes: 0, netRevenue: 0, fees: 0, aiText: 0, aiImage: 0, grossProfit: 0, fixed: 0, profit: 0 });

function close(l: FinanceLine, s: Settings) {
  l.gross = l.subs + l.purchases;
  l.taxes = ((l.gross - l.refunds) * s.taxPct) / 100;
  l.netRevenue = l.gross - l.refunds - l.taxes;
  l.grossProfit = l.netRevenue - l.fees - l.aiText - l.aiImage;
  l.profit = l.grossProfit - l.fixed;
  return l;
}

export async function financeReport(p: Period, s: Settings) {
  const [subs, purchases, subRefunds, purRefunds, ai, expenses] = await Promise.all([
    prisma.subscriptionPayment.findMany({ where: { paidAt: range(p) }, select: { amount: true, paidAt: true } }),
    prisma.purchase.findMany({ where: { status: { in: ["PAID", "REFUNDED"] }, paidAt: range(p) }, select: { amount: true, paidAt: true, productId: true } }),
    prisma.subscriptionPayment.findMany({ where: { refundedAt: range(p) }, select: { amount: true, refundedAt: true } }),
    prisma.purchase.findMany({ where: { status: "REFUNDED", refundedAt: range(p) }, select: { amount: true, refundedAt: true } }),
    prisma.$queryRaw<{ k: string; provider: string; cost: number }[]>`
      SELECT to_char(${local("createdAt")}, ${fmt(p.bucket)}) AS k, provider, SUM("costUsd")::float AS cost
      FROM "AiCall" WHERE "createdAt" >= ${p.from} AND "createdAt" < ${p.to} GROUP BY 1, 2`,
    prisma.expense.findMany(),
  ]);

  const keys = bucketKeys(p);
  const series = new Map(keys.map((k) => [k, emptyLine()]));
  const at = (d: Date) => series.get(bucketOf(d, p.bucket)) ?? series.set(bucketOf(d, p.bucket), emptyLine()).get(bucketOf(d, p.bucket))!;
  for (const r of subs) { const l = at(r.paidAt); l.subs += r.amount; l.fees += stripeFee(r.amount, "subscription", s); }
  for (const r of purchases) { const l = at(r.paidAt!); l.purchases += r.amount; l.fees += stripeFee(r.amount, "purchase", s); }
  for (const r of [...subRefunds, ...purRefunds]) at(r.refundedAt!).refunds += r.amount;
  for (const r of ai) {
    const l = series.get(r.k);
    if (!l) continue;
    if (r.provider === "pollinations") l.aiImage += usdToCents(num(r.cost), s);
    else l.aiText += usdToCents(num(r.cost), s);
  }
  for (const [k, v] of fixedCostByBucket(expenses, p)) { const l = series.get(k); if (l) l.fixed += v; }

  const totals = emptyLine();
  for (const l of series.values()) {
    close(l, s);
    for (const f of ["subs", "purchases", "refunds", "fees", "aiText", "aiImage", "fixed"] as const) totals[f] += l[f];
  }
  close(totals, s);

  const byProduct = new Map<string, { name: string; count: number; amount: number }>();
  for (const r of purchases) {
    const e = byProduct.get(r.productId) ?? { name: PRODUCT_BY_ID[r.productId]?.name ?? r.productId, count: 0, amount: 0 };
    e.count += 1;
    e.amount += r.amount;
    byProduct.set(r.productId, e);
  }

  return {
    totals,
    series: keys.map((k) => ({ k, ...series.get(k)! })),
    counts: { subs: subs.length, purchases: purchases.length, refunds: subRefunds.length + purRefunds.length },
    byProduct: [...byProduct.entries()].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.amount - a.amount),
  };
}

// ───────── assinaturas ─────────

export async function subscriptionReport(p: Period) {
  const paidWhere = { plan: "MISTICO" as const, subscriptionStatus: "active" };
  const [paying, trialing, pastDue, cancelScheduled, churned, startedPaid, payingIds] = await Promise.all([
    prisma.user.count({ where: paidWhere }),
    prisma.user.count({ where: { plan: "MISTICO", subscriptionStatus: "trialing" } }),
    prisma.user.count({ where: { subscriptionStatus: "past_due" } }),
    prisma.user.count({ where: { plan: "MISTICO", cancelAtPeriodEnd: true } }),
    prisma.user.count({ where: { canceledAt: range(p) } }),
    prisma.user.count({ where: { subscriptionPaidAt: range(p) } }),
    prisma.user.findMany({ where: paidWhere, select: { id: true } }),
  ]);
  // MRR: cada assinante ativo pelo intervalo da última cobrança (anual entra como 1/12)
  const last = payingIds.length
    ? await prisma.subscriptionPayment.findMany({ where: { userId: { in: payingIds.map((u) => u.id) }, refundedAt: null }, orderBy: { paidAt: "desc" }, distinct: ["userId"], select: { userId: true, amount: true, interval: true } })
    : [];
  const byUser = new Map(last.map((l) => [l.userId, l]));
  let mrr = 0;
  let yearly = 0;
  for (const u of payingIds) {
    const l = byUser.get(u.id);
    if (l?.interval === "year") { yearly += 1; mrr += l.amount / 12; } else mrr += l?.amount ?? PLANS.MISTICO.priceMonthly * 100;
  }
  const base = paying + churned;
  return { paying, trialing, pastDue, cancelScheduled, churned, startedPaid, mrr, yearly, monthly: paying - yearly, churnRate: base ? churned / base : 0 };
}

// ───────── usuários ─────────

export async function usersReport(p: Period) {
  const today = dayKey(new Date());
  const d7 = dayKey(addDays(new Date(), -6));
  const d30 = dayKey(addDays(new Date(), -29));
  const [total, created, verified, dau, wau, mau, activeInPeriod, signups, active] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: range(p) } }),
    prisma.user.count({ where: { createdAt: range(p), emailVerifiedAt: { not: null } } }),
    prisma.activeDay.count({ where: { day: today } }),
    prisma.activeDay.groupBy({ by: ["userId"], where: { day: { gte: d7 } } }).then((r) => r.length),
    prisma.activeDay.groupBy({ by: ["userId"], where: { day: { gte: d30 } } }).then((r) => r.length),
    prisma.activeDay.groupBy({ by: ["userId"], where: { day: { gte: dayKey(p.from), lt: dayKey(p.to) } } }).then((r) => r.length),
    prisma.$queryRaw<{ k: string; n: bigint }[]>`
      SELECT to_char(${local("createdAt")}, ${fmt(p.bucket)}) AS k, COUNT(*) AS n
      FROM "User" WHERE "createdAt" >= ${p.from} AND "createdAt" < ${p.to} GROUP BY 1`,
    p.bucket === "day"
      ? prisma.$queryRaw<{ k: string; n: bigint }[]>`SELECT day AS k, COUNT(*) AS n FROM "ActiveDay" WHERE day >= ${dayKey(p.from)} AND day < ${dayKey(p.to)} GROUP BY 1`
      : prisma.$queryRaw<{ k: string; n: bigint }[]>`SELECT substring(day, 1, 7) AS k, COUNT(DISTINCT "userId") AS n FROM "ActiveDay" WHERE day >= ${dayKey(p.from)} AND day < ${dayKey(p.to)} GROUP BY 1`,
  ]);
  const keys = bucketKeys(p);
  const sMap = new Map(signups.map((r) => [r.k, num(r.n)]));
  const aMap = new Map(active.map((r) => [r.k, num(r.n)]));
  return {
    total, created, verified, dau, wau, mau, activeInPeriod,
    stickiness: mau ? dau / mau : 0,
    series: keys.map((k) => ({ k, signups: sMap.get(k) ?? 0, active: aMap.get(k) ?? 0 })),
  };
}

/** Funil de quem se cadastrou no período. */
export async function funnelReport(p: Period) {
  const base = { createdAt: range(p) };
  const [signups, verified, firstDream, trial, paid] = await Promise.all([
    prisma.user.count({ where: base }),
    prisma.user.count({ where: { ...base, emailVerifiedAt: { not: null } } }),
    prisma.user.count({ where: { ...base, dreams: { some: { interpretation: { not: null } } } } }),
    prisma.user.count({ where: { ...base, trialUsedAt: { not: null } } }),
    prisma.user.count({ where: { ...base, OR: [{ subscriptionPaidAt: { not: null } }, { purchases: { some: { status: "PAID" } } }] } }),
  ]);
  return [
    { label: "Criaram conta", n: signups },
    { label: "Receberam a 1ª interpretação", n: firstDream },
    { label: "Confirmaram o e-mail", n: verified },
    { label: "Começaram o teste grátis", n: trial },
    { label: "Pagaram (assinatura ou avulsa)", n: paid },
  ];
}

/** Retenção semanal: das pessoas que entraram em cada semana, quantas voltaram nas semanas seguintes. */
export async function retentionReport(weeks = 8) {
  const since = addDays(new Date(), -weeks * 7);
  const [sizes, actives] = await Promise.all([
    prisma.$queryRaw<{ cohort: string; n: bigint }[]>`
      SELECT to_char(date_trunc('week', ${local("createdAt")}), 'YYYY-MM-DD') AS cohort, COUNT(*) AS n
      FROM "User" WHERE "createdAt" >= ${since} GROUP BY 1 ORDER BY 1`,
    prisma.$queryRaw<{ cohort: string; wk: number; n: bigint }[]>`
      WITH c AS (SELECT id, date_trunc('week', ${local("createdAt")})::date AS w FROM "User" WHERE "createdAt" >= ${since})
      SELECT to_char(c.w, 'YYYY-MM-DD') AS cohort, FLOOR((a.day::date - c.w) / 7)::int AS wk, COUNT(DISTINCT a."userId") AS n
      FROM c JOIN "ActiveDay" a ON a."userId" = c.id AND a.day::date >= c.w
      GROUP BY 1, 2`,
  ]);
  const map = new Map(actives.map((r) => [`${r.cohort}:${r.wk}`, num(r.n)]));
  const nowWeek = Math.floor(Date.now() / (7 * 86400e3));
  return sizes.map((c) => {
    const age = nowWeek - Math.floor(new Date(`${c.cohort}T00:00:00-03:00`).getTime() / (7 * 86400e3));
    const size = num(c.n);
    return { cohort: c.cohort, size, weeks: Array.from({ length: Math.min(weeks, age + 1) }, (_, w) => (size ? (map.get(`${c.cohort}:${w}`) ?? 0) / size : 0)) };
  });
}

// ───────── uso ─────────

export async function usageReport(p: Period) {
  const [byKind, series, dreams, dreamsLocked, readings] = await Promise.all([
    prisma.usageEvent.groupBy({ by: ["kind", "source"], where: { createdAt: range(p) }, _count: true }),
    prisma.$queryRaw<{ k: string; kind: UsageKind; n: bigint }[]>`
      SELECT to_char(${local("createdAt")}, ${fmt(p.bucket)}) AS k, kind, COUNT(*) AS n
      FROM "UsageEvent" WHERE "createdAt" >= ${p.from} AND "createdAt" < ${p.to} GROUP BY 1, 2`,
    prisma.dream.count({ where: { createdAt: range(p), interpretation: { not: null } } }),
    prisma.dream.count({ where: { createdAt: range(p), interpretation: null } }),
    prisma.reading.groupBy({ by: ["kind"], where: { createdAt: range(p) }, _count: true }),
  ]);
  const kinds = Object.keys(USAGE_LABEL) as UsageKind[];
  const rows = kinds.map((kind) => {
    const plan = byKind.find((r) => r.kind === kind && r.source === "PLAN")?._count ?? 0;
    const credit = byKind.find((r) => r.kind === kind && r.source === "CREDIT")?._count ?? 0;
    return { kind, label: USAGE_LABEL[kind], plan, credit, total: plan + credit };
  });
  const sMap = new Map<string, Record<string, number>>();
  for (const r of series) {
    const e = sMap.get(r.k) ?? {};
    e[r.kind] = num(r.n);
    sMap.set(r.k, e);
  }
  return {
    rows,
    total: rows.reduce((a, r) => a + r.total, 0),
    series: bucketKeys(p).map((k) => ({ k, ...Object.fromEntries(kinds.map((kind) => [kind, sMap.get(k)?.[kind] ?? 0])) })) as ({ k: string } & Record<UsageKind, number>)[],
    dreams, dreamsLocked,
    dailyCards: readings.find((r) => r.kind === "TAROT_DAILY")?._count ?? 0,
  };
}

// ───────── IA ─────────

export async function aiReport(p: Period, s: Settings) {
  const [byFeature, series, top] = await Promise.all([
    prisma.aiCall.groupBy({ by: ["feature", "ok"], where: { createdAt: range(p) }, _count: true, _sum: { inputTokens: true, outputTokens: true, costUsd: true, durationMs: true } }),
    prisma.$queryRaw<{ k: string; cost: number; calls: bigint }[]>`
      SELECT to_char(${local("createdAt")}, ${fmt(p.bucket)}) AS k, SUM("costUsd")::float AS cost, COUNT(*) AS calls
      FROM "AiCall" WHERE "createdAt" >= ${p.from} AND "createdAt" < ${p.to} GROUP BY 1`,
    prisma.aiCall.groupBy({ by: ["userId"], where: { createdAt: range(p), userId: { not: null } }, _count: true, _sum: { costUsd: true }, orderBy: { _sum: { costUsd: "desc" } }, take: 10 }),
  ]);
  const features = new Map<string, { feature: string; label: string; calls: number; failed: number; inputTokens: number; outputTokens: number; cost: number; durationMs: number }>();
  for (const r of byFeature) {
    const e = features.get(r.feature) ?? { feature: r.feature, label: FEATURE_LABEL[r.feature] ?? r.feature, calls: 0, failed: 0, inputTokens: 0, outputTokens: 0, cost: 0, durationMs: 0 };
    e.calls += r._count;
    if (!r.ok) e.failed += r._count;
    e.inputTokens += r._sum.inputTokens ?? 0;
    e.outputTokens += r._sum.outputTokens ?? 0;
    e.cost += usdToCents(r._sum.costUsd ?? 0, s);
    e.durationMs += r._sum.durationMs ?? 0;
    features.set(r.feature, e);
  }
  const rows = [...features.values()].sort((a, b) => b.cost - a.cost);
  const sMap = new Map(series.map((r) => [r.k, r]));
  const users = top.length ? await prisma.user.findMany({ where: { id: { in: top.map((t) => t.userId!) } }, select: { id: true, name: true, email: true, plan: true } }) : [];
  const revenue = await revenueByUser(top.map((t) => t.userId!));
  return {
    rows,
    total: rows.reduce((a, r) => ({ calls: a.calls + r.calls, failed: a.failed + r.failed, cost: a.cost + r.cost, tokens: a.tokens + r.inputTokens + r.outputTokens }), { calls: 0, failed: 0, cost: 0, tokens: 0 }),
    series: bucketKeys(p).map((k) => ({ k, cost: usdToCents(num(sMap.get(k)?.cost), s), calls: num(sMap.get(k)?.calls) })),
    top: top.map((t) => ({ user: users.find((u) => u.id === t.userId)!, calls: t._count, cost: usdToCents(t._sum.costUsd ?? 0, s), revenue: revenue.get(t.userId!) ?? 0 })).filter((t) => t.user),
  };
}

/** Receita líquida de reembolsos de cada pessoa, em todo o histórico (centavos). */
export async function revenueByUser(ids: string[]) {
  const out = new Map<string, number>();
  if (!ids.length) return out;
  const [subs, purchases] = await Promise.all([
    prisma.subscriptionPayment.groupBy({ by: ["userId"], where: { userId: { in: ids }, refundedAt: null }, _sum: { amount: true } }),
    prisma.purchase.groupBy({ by: ["userId"], where: { userId: { in: ids }, status: "PAID" }, _sum: { amount: true } }),
  ]);
  for (const r of [...subs, ...purchases]) if (r.userId) out.set(r.userId, (out.get(r.userId) ?? 0) + (r._sum.amount ?? 0));
  return out;
}

// ───────── compartilhamentos ─────────

export async function sharingReport(p: Period) {
  const [byKind, series, sources, referrals, referralsPaid, top, sharers, publicDreams] = await Promise.all([
    prisma.shareEvent.groupBy({ by: ["kind", "format"], where: { createdAt: range(p) }, _count: true }),
    prisma.$queryRaw<{ k: string; n: bigint }[]>`
      SELECT to_char(${local("createdAt")}, ${fmt(p.bucket)}) AS k, COUNT(*) AS n
      FROM "ShareEvent" WHERE "createdAt" >= ${p.from} AND "createdAt" < ${p.to} GROUP BY 1`,
    prisma.user.groupBy({ by: ["signupSource"], where: { createdAt: range(p), signupSource: { not: null } }, _count: true }),
    prisma.user.count({ where: { createdAt: range(p), referredById: { not: null } } }),
    prisma.user.count({ where: { createdAt: range(p), referredById: { not: null }, OR: [{ subscriptionPaidAt: { not: null } }, { purchases: { some: { status: "PAID" } } }] } }),
    prisma.shareEvent.groupBy({ by: ["userId"], where: { createdAt: range(p), userId: { not: null } }, _count: true, orderBy: { _count: { userId: "desc" } }, take: 10 }),
    prisma.shareEvent.groupBy({ by: ["userId"], where: { createdAt: range(p), userId: { not: null } } }).then((r) => r.length),
    prisma.dream.count({ where: { shareToken: { not: null } } }),
  ]);
  const kinds = new Map<string, { kind: string; label: string; story: number; feed: number; total: number }>();
  for (const r of byKind) {
    const e = kinds.get(r.kind) ?? { kind: r.kind, label: SHARE_LABEL[r.kind] ?? r.kind, story: 0, feed: 0, total: 0 };
    if (r.format === "story") e.story += r._count; else e.feed += r._count;
    e.total += r._count;
    kinds.set(r.kind, e);
  }
  const rows = [...kinds.values()].sort((a, b) => b.total - a.total);
  const fromShares = sources.filter((s) => s.signupSource?.startsWith("share:")).reduce((a, s) => a + s._count, 0);
  const users = top.length ? await prisma.user.findMany({ where: { id: { in: top.map((t) => t.userId!) } }, select: { id: true, name: true, email: true, _count: { select: { referrals: true } } } }) : [];
  const sMap = new Map(series.map((r) => [r.k, num(r.n)]));
  return {
    rows,
    total: rows.reduce((a, r) => a + r.total, 0),
    series: bucketKeys(p).map((k) => ({ k, shares: sMap.get(k) ?? 0 })),
    sources: sources.map((s) => ({ source: s.signupSource!, label: s.signupSource!.startsWith("share:") ? `Imagem de ${(SHARE_LABEL[s.signupSource!.slice(6)] ?? s.signupSource!.slice(6)).toLowerCase()}` : `Link com origem "${s.signupSource}"`, n: s._count })).sort((a, b) => b.n - a.n),
    fromShares, referrals, referralsPaid, sharers, publicDreams,
    perSharer: sharers ? (fromShares + referrals) / sharers : 0,
    top: top.map((t) => ({ user: users.find((u) => u.id === t.userId)!, shares: t._count })).filter((t) => t.user),
  };
}
