import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/admin/settings";
import { bucketLabel, parsePeriod } from "@/lib/admin/period";
import { aiReport, financeReport, usersReport } from "@/lib/admin/metrics";
import { HBars, LineChart, TableView } from "@/components/admin/Charts";
import { PageHead, Panel, Stat, brl, int, pct } from "@/components/admin/ui";
import { brlFine } from "@/lib/admin/format";

export const metadata = { title: "Custos de IA" };

const usd = (cents: number, rate: number) => `US$ ${(cents / 100 / rate).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;

export default async function IA({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const first = await prisma.user.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } });
  const period = parsePeriod((await searchParams).p, first?.createdAt);
  const s = await getSettings(true);
  const [ai, fin, users] = await Promise.all([aiReport(period, s), financeReport(period, s), usersReport(period)]);
  const series = ai.series.map((r) => ({ k: r.k, label: bucketLabel(r.k), cost: r.cost, calls: r.calls }));
  const revenue = fin.totals.gross - fin.totals.refunds;

  return (
    <>
      <PageHead title="Custos de IA" sub="Cada chamada aos provedores fica registrada com tokens, tempo e custo estimado no momento da chamada." period={period} path="/admin/ia" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Custo de IA no período" value={ai.total.cost} fmt="brl" hint={revenue > 0 ? `${pct(ai.total.cost / revenue)} da receita` : undefined} />
        <Stat label="Chamadas" value={ai.total.calls} hint={`${int(ai.total.tokens)} tokens no total`} />
        <div className="rounded-2xl border border-white/10 bg-[#1d2347] p-5"><p className="text-sm text-zinc-400">Custo médio por chamada</p><p className="mt-1 text-2xl font-semibold text-zinc-50">{brlFine(ai.total.calls ? ai.total.cost / ai.total.calls : 0)}</p><p className="mt-1 text-xs text-zinc-500">{int(ai.total.calls ? 100 / (ai.total.cost / ai.total.calls) : 0)} chamadas por R$ 1</p></div>
        <Stat label="Falhas" value={ai.total.calls ? ai.total.failed / ai.total.calls : 0} fmt="pct" hint={`${int(ai.total.failed)} chamadas sem resposta válida (também custam)`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Custo por função" sub="Onde o dinheiro de IA está indo">
          <HBars rows={ai.rows.map((r) => ({ label: r.label, value: r.cost, sub: `${int(r.calls)} chamadas` }))} fmt="brl" />
        </Panel>
        <Panel title="Custo de IA por período">
          <LineChart data={series} series={[{ key: "cost", name: "Custo" }]} fmt="brl" area />
          <TableView data={series} series={[{ key: "cost", name: "Custo" }]} fmt="brl" />
        </Panel>
      </div>

      <Panel className="mt-4" title="Detalhe por função">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm tabular-nums">
            <thead className="text-xs text-zinc-400">
              <tr>{["Função", "Chamadas", "Falhas", "Tokens de entrada", "Tokens de saída", "Tempo médio", "Custo médio", "Custo total"].map((h, i) => <th key={h} className={`pb-2 font-normal ${i ? "text-right" : "text-left"}`}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {ai.rows.map((r) => (
                <tr key={r.feature} className="border-t border-white/5 text-zinc-200">
                  <td className="py-2">{r.label}</td>
                  <td className="py-2 text-right">{int(r.calls)}</td>
                  <td className="py-2 text-right text-zinc-400">{r.calls ? pct(r.failed / r.calls) : "—"}</td>
                  <td className="py-2 text-right">{int(r.inputTokens)}</td>
                  <td className="py-2 text-right">{int(r.outputTokens)}</td>
                  <td className="py-2 text-right text-zinc-400">{r.calls ? `${(r.durationMs / r.calls / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s` : "—"}</td>
                  <td className="py-2 text-right text-zinc-400" title={usd(r.cost / Math.max(1, r.calls), s.usdBrl)}>{brlFine(r.calls ? r.cost / r.calls : 0)}</td>
                  <td className="py-2 text-right">{brl(r.cost)}</td>
                </tr>
              ))}
              {!ai.rows.length && <tr><td colSpan={8} className="py-4 text-zinc-400">Nenhuma chamada registrada no período.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-zinc-500">Preços usados: entrada US$ {s.aiInputUsdPerM.toLocaleString("pt-BR")} e saída US$ {s.aiOutputUsdPerM.toLocaleString("pt-BR")} por milhão de tokens; imagem US$ {s.imageUsd.toLocaleString("pt-BR")}. O horóscopo é gerado uma vez por signo por dia e serve todo mundo. <Link href="/admin/premissas" className="underline underline-offset-4">Ajustar premissas</Link></p>
      </Panel>

      <Panel className="mt-4" title="Quem mais consome IA" sub={`Custo no período e quanto cada pessoa já pagou no total. Média por usuário ativo: ${brl(users.activeInPeriod ? ai.total.cost / users.activeInPeriod : 0)}.`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm tabular-nums">
            <thead className="text-xs text-zinc-400"><tr>{["Pessoa", "Plano", "Chamadas", "Custo de IA", "Já pagou", "Saldo"].map((h, i) => <th key={h} className={`pb-2 font-normal ${i > 1 ? "text-right" : "text-left"}`}>{h}</th>)}</tr></thead>
            <tbody>
              {ai.top.map((r) => (
                <tr key={r.user.id} className="border-t border-white/5 text-zinc-200">
                  <td className="py-2"><Link href={`/admin/usuarios/${r.user.id}`} className="hover:text-apricot">{r.user.name}</Link><span className="block text-xs text-zinc-500">{r.user.email}</span></td>
                  <td className="py-2 text-zinc-400">{r.user.plan === "MISTICO" ? "Místico" : "Grátis"}</td>
                  <td className="py-2 text-right">{int(r.calls)}</td>
                  <td className="py-2 text-right">{brl(r.cost)}</td>
                  <td className="py-2 text-right">{brl(r.revenue)}</td>
                  <td className={`py-2 text-right ${r.revenue - r.cost < 0 ? "text-[#f18a59]" : "text-zinc-100"}`}>{brl(r.revenue - r.cost)}</td>
                </tr>
              ))}
              {!ai.top.length && <tr><td colSpan={6} className="py-4 text-zinc-400">Ninguém usou IA no período.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
