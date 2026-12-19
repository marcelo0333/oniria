import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/admin/settings";
import { bucketLabel, parsePeriod, previousPeriod } from "@/lib/admin/period";
import { financeReport, subscriptionReport, usersReport } from "@/lib/admin/metrics";
import { ColumnChart, TableView } from "@/components/admin/Charts";
import { PageHead, Panel, Stat, brl, int, pct } from "@/components/admin/ui";

export const metadata = { title: "Financeiro" };

export default async function Financeiro({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const first = await prisma.user.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } });
  const period = parsePeriod((await searchParams).p, first?.createdAt);
  const s = await getSettings(true);
  const [fin, prev, subs, users] = await Promise.all([financeReport(period, s), financeReport(previousPeriod(period), s), subscriptionReport(period), usersReport(period)]);
  const t = fin.totals;
  const base = t.gross || 1;

  // DRE simplificada
  const dre: { label: string; value: number; prev: number; kind?: "total" | "sub" | "minus" }[] = [
    { label: "Assinaturas", value: t.subs, prev: prev.totals.subs, kind: "sub" },
    { label: "Consultas avulsas", value: t.purchases, prev: prev.totals.purchases, kind: "sub" },
    { label: "Receita bruta", value: t.gross, prev: prev.totals.gross, kind: "total" },
    { label: "Reembolsos", value: -t.refunds, prev: -prev.totals.refunds, kind: "minus" },
    { label: `Impostos (${s.taxPct.toLocaleString("pt-BR")}% sobre a receita)`, value: -t.taxes, prev: -prev.totals.taxes, kind: "minus" },
    { label: "Receita líquida", value: t.netRevenue, prev: prev.totals.netRevenue, kind: "total" },
    { label: "Taxas do Stripe (estimadas)", value: -t.fees, prev: -prev.totals.fees, kind: "minus" },
    { label: "IA: textos", value: -t.aiText, prev: -prev.totals.aiText, kind: "minus" },
    { label: "IA: imagens", value: -t.aiImage, prev: -prev.totals.aiImage, kind: "minus" },
    { label: "Lucro bruto", value: t.grossProfit, prev: prev.totals.grossProfit, kind: "total" },
    { label: "Custos fixos", value: -t.fixed, prev: -prev.totals.fixed, kind: "minus" },
    { label: "Lucro líquido", value: t.profit, prev: prev.totals.profit, kind: "total" },
  ];

  const costSeries = fin.series.map((r) => ({ k: r.k, label: bucketLabel(r.k), taxes: Math.max(0, r.taxes), fees: r.fees, aiText: r.aiText, aiImage: r.aiImage, fixed: r.fixed }));
  const costKeys = [{ key: "taxes", name: "Impostos" }, { key: "fees", name: "Taxas do Stripe" }, { key: "aiText", name: "IA: textos" }, { key: "aiImage", name: "IA: imagens" }, { key: "fixed", name: "Custos fixos" }];
  const revSeries = fin.series.map((r) => ({ k: r.k, label: bucketLabel(r.k), subs: r.subs, purchases: r.purchases, refunds: r.refunds }));

  // economia por usuário
  const net = t.gross - t.refunds;
  const arpu = users.activeInPeriod ? net / users.activeInPeriod : 0;
  const arppu = subs.paying ? subs.mrr / subs.paying : 0;
  const aiPerActive = users.activeInPeriod ? (t.aiText + t.aiImage) / users.activeInPeriod : 0;
  const grossMargin = t.netRevenue > 0 ? t.grossProfit / t.netRevenue : 0;
  const monthlyChurn = subs.churnRate * (30 / period.days);
  const ltv = monthlyChurn > 0 ? (arppu * grossMargin) / monthlyChurn : null;

  return (
    <>
      <PageHead title="Financeiro" sub="Resultado do período, com as premissas de taxas, imposto e câmbio da aba Premissas." period={period} path="/admin/financeiro" />

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <Panel title="Resultado do período" sub="Valores em reais; a coluna da direita é o período anterior">
          <div className="overflow-x-auto"><table className="w-full min-w-[460px] text-sm tabular-nums">
            <thead className="text-xs text-zinc-400"><tr><th className="pb-2 text-left font-normal" /><th className="pb-2 text-right font-normal">Período</th><th className="pb-2 text-right font-normal">% da bruta</th><th className="pb-2 text-right font-normal">Anterior</th></tr></thead>
            <tbody>
              {dre.map((r) => (
                <tr key={r.label} className={r.kind === "total" ? "border-t border-white/15 font-semibold text-zinc-50" : "text-zinc-300"}>
                  <td className={`py-1.5 ${r.kind === "sub" ? "pl-3 text-zinc-400" : ""}`}>{r.label}</td>
                  <td className={`py-1.5 text-right ${r.kind === "total" && r.value < 0 ? "text-[#f18a59]" : ""}`}>{brl(r.value)}</td>
                  <td className="py-1.5 text-right text-zinc-400">{t.gross ? pct(r.value / base) : "—"}</td>
                  <td className="py-1.5 text-right text-zinc-400">{brl(r.prev)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <p className="mt-4 text-xs text-zinc-500">
            Taxas: cartão {s.cardFeePct.toLocaleString("pt-BR")}% + R$ {s.cardFeeFixed.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}, Pix {s.pixFeePct.toLocaleString("pt-BR")}% ({s.pixSharePct}% das avulsas). IA convertida a R$ {s.usdBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} por dólar. Taxas de cobranças reembolsadas não voltam. <Link href="/admin/premissas" className="underline underline-offset-4">Ajustar premissas</Link>
          </p>
        </Panel>
        <div className="grid content-start gap-4 sm:grid-cols-2">
          <Stat label="Margem bruta" value={grossMargin} fmt="pct" hint="Lucro bruto ÷ receita líquida" />
          <Stat label="Margem líquida" value={net > 0 ? t.profit / net : 0} fmt="pct" hint="Lucro líquido ÷ receita sem reembolsos" />
          <Stat label="Receita por usuário ativo" value={arpu} fmt="brl" hint={`${int(users.activeInPeriod)} ativos no período`} />
          <Stat label="Receita mensal por assinante" value={arppu} fmt="brl" hint="Receita recorrente ÷ pagantes" />
          <Stat label="Custo de IA por usuário ativo" value={aiPerActive} fmt="brl" />
          <Stat label="Valor estimado de um assinante" value={ltv ?? 0} fmt="brl" hint={ltv === null ? "Sem cancelamentos no período para estimar" : `Receita mensal × margem bruta ÷ cancelamento mensal (${pct(monthlyChurn)})`} />
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Custos por período" sub="Impostos, taxas, IA e custos fixos">
          <ColumnChart data={costSeries} series={costKeys} fmt="brl" />
          <TableView data={costSeries} series={costKeys} fmt="brl" />
        </Panel>
        <Panel title="Receita por período" sub="Assinaturas e consultas avulsas, pela data do pagamento">
          <ColumnChart data={revSeries} series={[{ key: "subs", name: "Assinaturas" }, { key: "purchases", name: "Consultas avulsas" }]} fmt="brl" />
          <TableView data={revSeries} series={[{ key: "subs", name: "Assinaturas" }, { key: "purchases", name: "Avulsas" }, { key: "refunds", name: "Reembolsos" }]} fmt="brl" />
        </Panel>
        <Panel title="Consultas avulsas vendidas" sub="Por produto, no período">
          {fin.byProduct.length ? (
            <div className="overflow-x-auto"><table className="w-full min-w-[460px] text-sm tabular-nums">
              <thead className="text-xs text-zinc-400"><tr><th className="pb-2 text-left font-normal">Produto</th><th className="pb-2 text-right font-normal">Vendas</th><th className="pb-2 text-right font-normal">Receita</th><th className="pb-2 text-right font-normal">Ticket médio</th></tr></thead>
              <tbody>{fin.byProduct.map((p) => <tr key={p.id} className="border-t border-white/5 text-zinc-200"><td className="py-1.5">{p.name}</td><td className="py-1.5 text-right">{int(p.count)}</td><td className="py-1.5 text-right">{brl(p.amount)}</td><td className="py-1.5 text-right text-zinc-400">{brl(p.amount / p.count)}</td></tr>)}</tbody>
            </table></div>
          ) : <p className="text-sm text-zinc-400">Nenhuma consulta avulsa vendida no período.</p>}
        </Panel>
        <Panel title="Assinaturas agora" sub="Situação atual da base">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {[
              ["Pagantes", int(subs.paying)], ["Em teste grátis", int(subs.trialing)], ["Mensais", int(subs.monthly)], ["Anuais", int(subs.yearly)],
              ["Pagamento pendente", int(subs.pastDue)], ["Cancelamento agendado", int(subs.cancelScheduled)],
              ["Primeiras cobranças no período", int(subs.startedPaid)], ["Cancelaram no período", int(subs.churned)],
            ].map(([l, v]) => <div key={l} className="flex justify-between border-b border-white/5 pb-2"><dt className="text-zinc-400">{l}</dt><dd className="tabular-nums text-zinc-100">{v}</dd></div>)}
          </dl>
        </Panel>
      </div>
    </>
  );
}
