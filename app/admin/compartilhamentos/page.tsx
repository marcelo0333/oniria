import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { bucketLabel, parsePeriod } from "@/lib/admin/period";
import { sharingReport, usersReport } from "@/lib/admin/metrics";
import { HBars, LineChart, TableView } from "@/components/admin/Charts";
import { PageHead, Panel, Stat, int, pct } from "@/components/admin/ui";

export const metadata = { title: "Compartilhamentos" };

export default async function Compartilhamentos({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const first = await prisma.user.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } });
  const period = parsePeriod((await searchParams).p, first?.createdAt);
  const [sh, users] = await Promise.all([sharingReport(period), usersReport(period)]);
  const series = sh.series.map((r) => ({ ...r, label: bucketLabel(r.k) }));
  const organic = sh.fromShares + sh.referrals;
  const story = sh.rows.reduce((a, r) => a + r.story, 0);

  return (
    <>
      <PageHead title="Compartilhamentos" sub="Imagens geradas para Stories, feed e TikTok, e os cadastros que vieram delas e dos links de indicação." period={period} path="/admin/compartilhamentos" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Imagens compartilhadas" value={sh.total} hint={`${int(sh.sharers)} pessoas compartilharam; ${sh.total ? pct(story / sh.total) : "0%"} no formato Stories`} />
        <Stat label="Cadastros vindos de imagens" value={sh.fromShares} hint={users.created ? `${pct(sh.fromShares / users.created)} dos cadastros do período` : undefined} />
        <Stat label="Cadastros por indicação" value={sh.referrals} hint={`${int(sh.referralsPaid)} já pagaram${sh.referrals ? ` (${pct(sh.referralsPaid / sh.referrals)})` : ""}`} />
        <Stat label="Cadastros por pessoa que compartilhou" value={sh.perSharer} fmt="dec" hint={`${organic} cadastros orgânicos ÷ ${int(sh.sharers)} pessoas. Acima de 1, o app cresce sozinho.`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="O que mais é compartilhado">
          <HBars rows={sh.rows.map((r) => ({ label: r.label, value: r.total, sub: `${int(r.story)} Stories, ${int(r.feed)} feed` }))} fmt="int" />
        </Panel>
        <Panel title="Compartilhamentos por período">
          <LineChart data={series} series={[{ key: "shares", name: "Compartilhamentos" }]} fmt="int" area />
          <TableView data={series} series={[{ key: "shares", name: "Compartilhamentos" }]} fmt="int" />
        </Panel>
        <Panel title="De onde vieram os cadastros" sub="Origem registrada no primeiro acesso">
          <HBars rows={sh.sources.map((s) => ({ label: s.label, value: s.n }))} fmt="int" note={`Links públicos de sonhos ativos: ${int(sh.publicDreams)}.`} />
        </Panel>
        <Panel title="Quem mais compartilha" sub="No período, com quantas pessoas cada um já trouxe por indicação">
          <table className="w-full text-sm tabular-nums">
            <thead className="text-xs text-zinc-400"><tr><th className="pb-2 text-left font-normal">Pessoa</th><th className="pb-2 text-right font-normal">Imagens</th><th className="pb-2 text-right font-normal">Indicados</th></tr></thead>
            <tbody>
              {sh.top.map((r) => (
                <tr key={r.user.id} className="border-t border-white/5 text-zinc-200">
                  <td className="py-1.5"><Link href={`/admin/usuarios/${r.user.id}`} className="hover:text-apricot">{r.user.name}</Link><span className="block text-xs text-zinc-500">{r.user.email}</span></td>
                  <td className="py-1.5 text-right">{int(r.shares)}</td>
                  <td className="py-1.5 text-right">{int(r.user._count.referrals)}</td>
                </tr>
              ))}
              {!sh.top.length && <tr><td colSpan={3} className="py-4 text-zinc-400">Ninguém compartilhou no período.</td></tr>}
            </tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}
