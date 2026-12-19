import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/admin/settings";
import { bucketLabel, parsePeriod, previousPeriod } from "@/lib/admin/period";
import { financeReport, funnelReport, subscriptionReport, usersReport } from "@/lib/admin/metrics";
import { fmtValue } from "@/lib/admin/format";
import { ColumnChart, LineChart, TableView } from "@/components/admin/Charts";
import { Delta, PageHead, Panel, Stat, brl, int, pct } from "@/components/admin/ui";

export const metadata = { title: "Visão geral" };

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const first = await prisma.user.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } });
  const period = parsePeriod((await searchParams).p, first?.createdAt);
  const prev = previousPeriod(period);
  const s = await getSettings(true);
  const [fin, finPrev, subs, users, usersPrev, funnel, aiFailures, pastDue] = await Promise.all([
    financeReport(period, s),
    financeReport(prev, s),
    subscriptionReport(period),
    usersReport(period),
    usersReport(prev),
    funnelReport(period),
    prisma.aiCall.groupBy({ by: ["ok"], where: { createdAt: { gte: period.from, lt: period.to } }, _count: true }),
    prisma.user.count({ where: { subscriptionStatus: "past_due" } }),
  ]);
  const t = fin.totals;
  const costs = (r: typeof t) => r.fees + r.aiText + r.aiImage + r.fixed + r.taxes;
  const margin = t.gross - t.refunds > 0 ? t.profit / (t.gross - t.refunds) : 0;
  const series = fin.series.map((r) => ({ k: r.k, label: bucketLabel(r.k), receita: r.gross - r.refunds, custos: costs(r), lucro: r.profit }));
  const userSeries = users.series.map((r) => ({ k: r.k, label: bucketLabel(r.k), active: r.active, signups: r.signups }));
  const calls = aiFailures.reduce((a, r) => a + r._count, 0);
  const failed = aiFailures.find((r) => !r.ok)?._count ?? 0;

  const alerts = [
    pastDue > 0 && { text: `${int(pastDue)} assinatura${pastDue > 1 ? "s" : ""} com pagamento pendente`, href: "/admin/usuarios?plano=pendente" },
    calls > 20 && failed / calls > 0.05 && { text: `${pct(failed / calls)} das chamadas de IA falharam no período`, href: "/admin/ia" },
    t.profit < 0 && t.gross > 0 && { text: "O período fechou no prejuízo: veja onde estão os custos", href: "/admin/financeiro" },
  ].filter(Boolean) as { text: string; href: string }[];

  return (
    <>
      <PageHead title="Visão geral" sub={`Do dia ${period.from.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })} até hoje, comparado ao período anterior de mesma duração.`} period={period} path="/admin" />

      {alerts.length > 0 && (
        <ul className="mb-6 space-y-2">
          {alerts.map((a) => (
            <li key={a.text} className="flex items-center justify-between gap-3 rounded-xl border border-[#f18a59]/40 bg-[#f18a59]/10 px-4 py-3 text-sm">
              <span className="flex items-center gap-2 text-zinc-100"><span aria-hidden className="text-[#f18a59]">●</span> {a.text}</span>
              <Link href={a.href} className="whitespace-nowrap text-zinc-300 underline underline-offset-4 hover:text-zinc-50">Ver detalhes</Link>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.2fr_2fr]">
        <section className="rounded-2xl border border-white/10 bg-[#1d2347] p-6">
          <p className="text-sm text-zinc-400">Lucro líquido no período</p>
          <p className={`mt-2 text-5xl font-semibold tracking-tight ${t.profit < 0 ? "text-[#f18a59]" : "text-zinc-50"}`}>{brl(t.profit)}</p>
          <p className="mt-2"><Delta now={t.profit} before={finPrev.totals.profit} /></p>
          <dl className="mt-6 space-y-2 border-t border-white/10 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-zinc-400">Margem líquida</dt><dd className="tabular-nums text-zinc-100">{pct(margin)}</dd></div>
            <div className="flex justify-between"><dt className="text-zinc-400">Receita, já sem reembolsos</dt><dd className="tabular-nums text-zinc-100">{brl(t.gross - t.refunds)}</dd></div>
            <div className="flex justify-between"><dt className="text-zinc-400">Custos e impostos</dt><dd className="tabular-nums text-zinc-100">{brl(costs(t))}</dd></div>
          </dl>
          <Link href={`/admin/financeiro?p=${period.key}`} className="mt-4 inline-block text-sm text-apricot underline-offset-4 hover:underline">Ver o resultado completo</Link>
        </section>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Stat label="Receita bruta" value={t.gross} fmt="brl" delta={<Delta now={t.gross} before={finPrev.totals.gross} />} hint={`${int(fin.counts.subs)} cobranças de assinatura, ${int(fin.counts.purchases)} avulsas`} />
          <Stat label="Lucro bruto" value={t.grossProfit} fmt="brl" delta={<Delta now={t.grossProfit} before={finPrev.totals.grossProfit} />} hint="Receita líquida menos IA e taxas" />
          <Stat label="Custo de IA" value={t.aiText + t.aiImage} fmt="brl" delta={<Delta now={t.aiText + t.aiImage} before={finPrev.totals.aiText + finPrev.totals.aiImage} goodWhenUp={false} />} hint={t.gross ? `${pct((t.aiText + t.aiImage) / t.gross)} da receita bruta` : undefined} />
          <Stat label="Receita recorrente mensal" value={subs.mrr} fmt="brl" hint={`${int(subs.monthly)} mensais e ${int(subs.yearly)} anuais`} />
          <Stat label="Assinantes pagantes" value={subs.paying} hint={`${int(subs.trialing)} em teste grátis, ${int(subs.cancelScheduled)} com cancelamento agendado`} />
          <Stat label="Cancelamentos" value={subs.churned} delta={<span className="text-xs text-zinc-400">{pct(subs.churnRate)} da base no período</span>} />
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Novos cadastros" value={users.created} delta={<Delta now={users.created} before={usersPrev.created} />} />
        <Stat label="Ativos no período" value={users.activeInPeriod} delta={<Delta now={users.activeInPeriod} before={usersPrev.activeInPeriod} />} hint="Abriram o app pelo menos uma vez" />
        <Stat label="Ativos hoje, 7 e 30 dias" value={users.dau} hint={`${int(users.wau)} nos últimos 7 dias, ${int(users.mau)} nos últimos 30`} />
        <Stat label="Contas no total" value={users.total} hint={`Frequência (ativos hoje ÷ 30 dias): ${pct(users.stickiness)}`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Receita e custos" sub="Receita já sem reembolsos; custos incluem impostos, taxas, IA e custos fixos">
          <LineChart data={series} series={[{ key: "receita", name: "Receita" }, { key: "custos", name: "Custos" }]} fmt="brl" />
          <TableView data={series} series={[{ key: "receita", name: "Receita" }, { key: "custos", name: "Custos" }, { key: "lucro", name: "Lucro" }]} fmt="brl" />
        </Panel>
        <Panel title="Usuários ativos" sub={period.bucket === "day" ? "Pessoas que abriram o app em cada dia" : "Pessoas que abriram o app em cada mês"}>
          <LineChart data={userSeries} series={[{ key: "active", name: "Ativos" }]} fmt="int" area />
          <TableView data={userSeries} series={[{ key: "active", name: "Ativos" }, { key: "signups", name: "Cadastros" }]} fmt="int" />
        </Panel>
        <Panel title="Cadastros" sub="Contas criadas">
          <ColumnChart data={userSeries} series={[{ key: "signups", name: "Cadastros" }]} fmt="int" height={200} />
        </Panel>
        <Panel title="Funil de quem chegou no período" sub="Proporção de quem criou conta no período">
          <ol className="space-y-3">
            {funnel.map((f, i) => {
              const top = funnel[0].n || 1;
              return (
                <li key={f.label} className="grid grid-cols-[minmax(9rem,14rem)_1fr] items-center gap-4 text-sm">
                  <span className="text-zinc-300">{f.label}</span>
                  <span className="flex items-center gap-3">
                    <span className="h-3 rounded-r bg-apricot" style={{ width: `${(f.n / top) * 70}%`, minWidth: f.n ? 3 : 0 }} />
                    <span className="whitespace-nowrap tabular-nums text-zinc-100">{int(f.n)}</span>
                    {i > 0 && <span className="whitespace-nowrap text-xs text-zinc-400">{funnel[0].n ? fmtValue(f.n / funnel[0].n, "pct") : "0%"}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        </Panel>
      </div>
    </>
  );
}
