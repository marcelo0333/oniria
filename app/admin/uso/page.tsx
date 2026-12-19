import { prisma } from "@/lib/prisma";
import { bucketLabel, parsePeriod } from "@/lib/admin/period";
import { USAGE_LABEL, retentionReport, subscriptionReport, usageReport, usersReport } from "@/lib/admin/metrics";
import { ColumnChart, TableView } from "@/components/admin/Charts";
import { PageHead, Panel, Stat, int, pct } from "@/components/admin/ui";

export const metadata = { title: "Uso" };

export default async function Uso({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const first = await prisma.user.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } });
  const period = parsePeriod((await searchParams).p, first?.createdAt);
  const [usage, users, subs, retention] = await Promise.all([usageReport(period), usersReport(period), subscriptionReport(period), retentionReport(8)]);
  const kinds = usage.rows.map((r) => ({ key: r.kind, name: r.label }));
  const series = usage.series.map((r) => ({ ...r, label: bucketLabel(r.k) }));
  const maxWeeks = Math.max(1, ...retention.map((r) => r.weeks.length));

  return (
    <>
      <PageHead title="Uso" sub="O que as pessoas fazem no app: consultas que contam na cota, por tipo e origem." period={period} path="/admin/uso" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Consultas no período" value={usage.total} hint={`${int(usage.rows.reduce((a, r) => a + r.credit, 0))} pagas com crédito avulso`} />
        <Stat label="Sonhos interpretados" value={usage.dreams} hint={`${int(usage.dreamsLocked)} sonhos guardados esperando desbloqueio`} />
        <Stat label="Cartas do dia abertas" value={usage.dailyCards} />
        <Stat label="Consultas por assinante" value={subs.paying ? usage.rows.reduce((a, r) => a + r.plan, 0) / subs.paying : 0} fmt="dec" hint="Consumo da cota do plano ÷ pagantes" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Panel title="Consultas por período" sub="Por tipo de consulta">
          <ColumnChart data={series} series={kinds} fmt="int" />
          <TableView data={series} series={kinds} fmt="int" />
        </Panel>
        <Panel title="Por tipo e origem">
          <table className="w-full text-sm tabular-nums">
            <thead className="text-xs text-zinc-400"><tr><th className="pb-2 text-left font-normal">Tipo</th><th className="pb-2 text-right font-normal">Cota do plano</th><th className="pb-2 text-right font-normal">Crédito avulso</th><th className="pb-2 text-right font-normal">Total</th></tr></thead>
            <tbody>
              {usage.rows.map((r) => (
                <tr key={r.kind} className="border-t border-white/5 text-zinc-200"><td className="py-1.5">{USAGE_LABEL[r.kind]}</td><td className="py-1.5 text-right">{int(r.plan)}</td><td className="py-1.5 text-right">{int(r.credit)}</td><td className="py-1.5 text-right font-medium">{int(r.total)}</td></tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>

      <Panel className="mt-4" title="Retenção semanal" sub={`De quem criou conta em cada semana, quantos voltaram a abrir o app nas semanas seguintes. Hoje: ${int(users.dau)} ativos, ${int(users.wau)} na semana, ${int(users.mau)} no mês.`}>
        {retention.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm tabular-nums">
              <thead className="text-xs text-zinc-400">
                <tr><th className="pb-2 text-left font-normal">Semana de entrada</th><th className="pb-2 text-right font-normal">Pessoas</th>{Array.from({ length: maxWeeks }, (_, w) => <th key={w} className="pb-2 text-center font-normal">{w === 0 ? "1ª semana" : `+${w}`}</th>)}</tr>
              </thead>
              <tbody>
                {retention.map((r) => (
                  <tr key={r.cohort} className="border-t border-white/5">
                    <td className="py-1.5 text-zinc-300">{new Date(`${r.cohort}T12:00:00-03:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}</td>
                    <td className="py-1.5 text-right text-zinc-200">{int(r.size)}</td>
                    {Array.from({ length: maxWeeks }, (_, w) => {
                      const v = r.weeks[w];
                      return (
                        <td key={w} className="p-0.5 text-center">
                          {v === undefined ? null : (
                            // um único tom (damasco) do mais claro ao mais forte: intensidade = retenção
                            <span className="block rounded py-1 text-xs" style={{ background: `rgba(240,180,138,${0.08 + v * 0.8})`, color: v > 0.5 ? "#1a2042" : "#ece8f2" }}>{pct(v)}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-sm text-zinc-400">Ainda não há cadastros nas últimas 8 semanas.</p>}
      </Panel>
    </>
  );
}
