import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/admin/settings";
import { FEATURE_LABEL, SHARE_LABEL, USAGE_LABEL, usdToCents } from "@/lib/admin/metrics";
import { statusLabel } from "@/lib/admin/format";
import { PRODUCT_BY_ID } from "@/lib/products";
import { getSign } from "@/lib/mystic/signs";
import { addDays, dayKey } from "@/lib/admin/period";
import { HBars } from "@/components/admin/Charts";
import { Panel, Stat, brl, int } from "@/components/admin/ui";

export const metadata = { title: "Ficha do usuário" };

const dt = (d: Date | null | undefined, time = false) =>
  d ? d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "short", year: "numeric", ...(time ? { hour: "2-digit", minute: "2-digit" } : {}) }) : "—";

const PURCHASE_STATUS: Record<string, string> = { PENDING: "aguardando", PAID: "paga", FAILED: "falhou", EXPIRED: "expirou", REFUNDED: "reembolsada" };

export default async function Ficha({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      referredBy: { select: { id: true, name: true } },
      credits: true,
      _count: { select: { dreams: true, readings: true, referrals: true } },
    },
  });
  if (!user) notFound();
  const since30 = dayKey(addDays(new Date(), -29));
  const [s, subs, purchases, usage, ai, shares, activeDays, recentDreams, referrals] = await Promise.all([
    getSettings(),
    prisma.subscriptionPayment.findMany({ where: { userId: id }, orderBy: { paidAt: "desc" } }),
    prisma.purchase.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.usageEvent.groupBy({ by: ["kind", "source"], where: { userId: id }, _count: true }),
    prisma.aiCall.groupBy({ by: ["feature"], where: { userId: id }, _count: true, _sum: { costUsd: true } }),
    prisma.shareEvent.groupBy({ by: ["kind"], where: { userId: id }, _count: true }),
    prisma.activeDay.findMany({ where: { userId: id }, orderBy: { day: "desc" }, take: 120, select: { day: true } }),
    prisma.dream.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 5, select: { id: true, title: true, createdAt: true, interpretation: true, shareToken: true } }),
    prisma.user.findMany({ where: { referredById: id }, orderBy: { createdAt: "desc" }, take: 10, select: { id: true, name: true, createdAt: true, subscriptionPaidAt: true } }),
  ]);
  const paidSubs = subs.filter((p) => !p.refundedAt).reduce((a, p) => a + p.amount, 0);
  const paidPurchases = purchases.filter((p) => p.status === "PAID").reduce((a, p) => a + p.amount, 0);
  const revenue = paidSubs + paidPurchases;
  const aiCost = ai.reduce((a, r) => a + usdToCents(r._sum.costUsd ?? 0, s), 0);
  const active30 = activeDays.filter((d) => d.day >= since30).length;
  const sign = getSign(user.sunSign);
  const usageRows = (Object.keys(USAGE_LABEL) as (keyof typeof USAGE_LABEL)[]).map((k) => ({
    label: USAGE_LABEL[k],
    plan: usage.find((u) => u.kind === k && u.source === "PLAN")?._count ?? 0,
    credit: usage.find((u) => u.kind === k && u.source === "CREDIT")?._count ?? 0,
    balance: user.credits.find((c) => c.kind === k)?.balance ?? 0,
  }));

  // mapa de atividade: últimos 84 dias
  const activeSet = new Set(activeDays.map((d) => d.day));
  const grid = Array.from({ length: 84 }, (_, i) => dayKey(addDays(new Date(), i - 83)));

  return (
    <>
      <nav className="mb-4 text-sm text-zinc-400"><Link href="/admin/usuarios" className="underline underline-offset-4 hover:text-zinc-100">Todos os usuários</Link></nav>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">{user.name}</h1>
          <p className="mt-1 text-zinc-400">{user.email}{user.emailVerifiedAt ? ", e-mail confirmado" : ", e-mail não confirmado"}{user.role === "ADMIN" && <span className="text-apricot">, administrador</span>}</p>
        </div>
        <p className="text-sm text-zinc-400">Conta criada em {dt(user.createdAt)}. Último acesso {dt(user.lastSeenAt, true)}.</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-[#1d2347] p-5">
          <p className="text-sm text-zinc-400">Plano</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-50">{statusLabel(user)}</p>
          <p className="mt-1 text-xs text-zinc-500">{user.currentPeriodEnd ? `Até ${dt(user.currentPeriodEnd)}` : "Sem assinatura ativa"}</p>
        </div>
        <Stat label="Já pagou" value={revenue} fmt="brl" hint={`${brl(paidSubs)} em assinatura, ${brl(paidPurchases)} avulsas`} />
        <Stat label="Custo de IA" value={aiCost} fmt="brl" hint={revenue ? `Saldo para o Oniria: ${brl(revenue - aiCost)}` : "Ainda não pagou nada"} />
        <Stat label="Dias ativos nos últimos 30" value={active30} hint={`${int(activeDays.length >= 120 ? 120 : activeDays.length)}${activeDays.length >= 120 ? "+" : ""} dias ativos no total`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Assinatura" className="lg:col-span-1">
          <dl className="space-y-2 text-sm">
            {[
              ["Situação", statusLabel(user)],
              ["Status no Stripe", user.subscriptionStatus ?? "—"],
              ["Renova ou termina em", dt(user.currentPeriodEnd)],
              ["1ª cobrança paga", dt(user.subscriptionPaidAt)],
              ["Teste grátis usado", dt(user.trialUsedAt)],
              ["Garantia usada", dt(user.guaranteeUsedAt)],
              ["Cancelou em", dt(user.canceledAt)],
              ["Cliente no Stripe", user.stripeCustomerId ?? "—"],
            ].map(([l, v]) => <div key={l} className="flex justify-between gap-3 border-b border-white/5 pb-2"><dt className="text-zinc-400">{l}</dt><dd className="truncate text-right text-zinc-100">{v}</dd></div>)}
          </dl>
        </Panel>
        <Panel title="Perfil" className="lg:col-span-1">
          <dl className="space-y-2 text-sm">
            {[
              ["Signo solar", sign ? sign.name : "—"],
              ["Nascimento", user.birthDate ? `${user.birthDate.split("-").reverse().join("/")}${user.birthTime ? `, ${user.birthTime}` : ""}` : "—"],
              ["Local", user.birthPlace ?? "—"],
              ["Veio por", user.signupSource ?? (user.referredBy ? "indicação" : "acesso direto")],
              ["Indicado por", user.referredBy?.name ?? "—"],
              ["Pessoas que indicou", int(user._count.referrals)],
              ["E-mail diário", user.dailyEmail ? "ligado" : "desligado"],
            ].map(([l, v]) => <div key={l} className="flex justify-between gap-3 border-b border-white/5 pb-2"><dt className="text-zinc-400">{l}</dt><dd className="truncate text-right text-zinc-100">{v}</dd></div>)}
          </dl>
          {user.referredBy && <p className="mt-3 text-sm"><Link href={`/admin/usuarios/${user.referredBy.id}`} className="text-apricot underline-offset-4 hover:underline">Ver quem indicou</Link></p>}
        </Panel>
        <Panel title="Atividade" sub="Últimas 12 semanas; cada quadrado é um dia" className="lg:col-span-1">
          <div className="grid grid-flow-col grid-rows-7 gap-1" role="img" aria-label={`${active30} dias ativos nos últimos 30 dias`}>
            {grid.map((d) => <span key={d} title={d.split("-").reverse().join("/")} className={`h-3.5 w-3.5 rounded-sm ${activeSet.has(d) ? "bg-apricot" : "bg-white/[0.06]"}`} />)}
          </div>
          <p className="mt-4 text-sm text-zinc-400">{int(user._count.dreams)} sonhos e {int(user._count.readings)} leituras guardados.</p>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Consultas" sub="Uso da cota do plano, créditos avulsos usados e saldo">
          <table className="w-full text-sm tabular-nums">
            <thead className="text-xs text-zinc-400"><tr><th className="pb-2 text-left font-normal">Tipo</th><th className="pb-2 text-right font-normal">Plano</th><th className="pb-2 text-right font-normal">Créditos usados</th><th className="pb-2 text-right font-normal">Saldo</th></tr></thead>
            <tbody>{usageRows.map((r) => <tr key={r.label} className="border-t border-white/5 text-zinc-200"><td className="py-1.5">{r.label}</td><td className="py-1.5 text-right">{int(r.plan)}</td><td className="py-1.5 text-right">{int(r.credit)}</td><td className="py-1.5 text-right">{int(r.balance)}</td></tr>)}</tbody>
          </table>
        </Panel>
        <Panel title="Custo de IA por função">
          <HBars rows={ai.map((r) => ({ label: FEATURE_LABEL[r.feature] ?? r.feature, value: usdToCents(r._sum.costUsd ?? 0, s), sub: `${int(r._count)} chamadas` })).sort((a, b) => b.value - a.value)} fmt="brl" />
        </Panel>
        <Panel title="Pagamentos">
          <table className="w-full text-sm tabular-nums">
            <thead className="text-xs text-zinc-400"><tr><th className="pb-2 text-left font-normal">Data</th><th className="pb-2 text-left font-normal">O quê</th><th className="pb-2 text-left font-normal">Situação</th><th className="pb-2 text-right font-normal">Valor</th></tr></thead>
            <tbody>
              {[
                ...subs.map((p) => ({ id: p.id, at: p.paidAt, what: `Assinatura ${p.interval === "year" ? "anual" : "mensal"}`, status: p.refundedAt ? "reembolsada" : "paga", amount: p.amount })),
                ...purchases.map((p) => ({ id: p.id, at: p.paidAt ?? p.createdAt, what: PRODUCT_BY_ID[p.productId]?.name ?? p.productId, status: PURCHASE_STATUS[p.status], amount: p.amount })),
              ].sort((a, b) => b.at.getTime() - a.at.getTime()).map((r) => (
                <tr key={r.id} className="border-t border-white/5 text-zinc-200"><td className="py-1.5 text-zinc-400">{dt(r.at)}</td><td className="py-1.5">{r.what}</td><td className="py-1.5 text-zinc-400">{r.status}</td><td className="py-1.5 text-right">{brl(r.amount)}</td></tr>
              ))}
              {!subs.length && !purchases.length && <tr><td colSpan={4} className="py-4 text-zinc-400">Nenhum pagamento.</td></tr>}
            </tbody>
          </table>
        </Panel>
        <Panel title="Compartilhamentos e indicações">
          <HBars rows={shares.map((r) => ({ label: SHARE_LABEL[r.kind] ?? r.kind, value: r._count })).sort((a, b) => b.value - a.value)} fmt="int" />
          {referrals.length > 0 && (
            <ul className="mt-4 space-y-1 border-t border-white/10 pt-3 text-sm">
              {referrals.map((r) => <li key={r.id} className="flex justify-between"><Link href={`/admin/usuarios/${r.id}`} className="text-zinc-200 hover:text-apricot">{r.name}</Link><span className="text-zinc-400">{dt(r.createdAt)}{r.subscriptionPaidAt ? ", assinou" : ""}</span></li>)}
            </ul>
          )}
        </Panel>
        <Panel title="Últimos sonhos" className="lg:col-span-2">
          <ul className="divide-y divide-white/5 text-sm">
            {recentDreams.map((d) => <li key={d.id} className="flex justify-between gap-3 py-2"><span className="text-zinc-200">{d.title}</span><span className="whitespace-nowrap text-zinc-400">{dt(d.createdAt)}{!d.interpretation && ", bloqueado"}{d.shareToken && ", link público"}</span></li>)}
            {!recentDreams.length && <li className="py-2 text-zinc-400">Nenhum sonho ainda.</li>}
          </ul>
          <p className="mt-3 text-xs text-zinc-500">O texto dos sonhos é privado e não aparece aqui.</p>
        </Panel>
      </div>
    </>
  );
}
