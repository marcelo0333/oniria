import { prisma } from "@/lib/prisma";
import { todayBR } from "@/lib/dates";
import { deleteExpense, endExpense } from "@/app/admin/actions";
import { ExpenseForm } from "@/components/admin/Forms";
import { PageHead, Panel, brl } from "@/components/admin/ui";

export const metadata = { title: "Custos fixos" };

const CAT: Record<string, string> = { infraestrutura: "Infraestrutura", ferramentas: "Ferramentas", marketing: "Marketing", impostos: "Impostos e taxas", outros: "Outros" };
const d = (s: string | null) => (s ? s.split("-").reverse().join("/") : "—");

export default async function Custos() {
  const today = todayBR();
  const expenses = await prisma.expense.findMany({ orderBy: [{ endsOn: { sort: "asc", nulls: "first" } }, { createdAt: "desc" }] });
  const active = expenses.filter((e) => e.recurring && e.startsOn <= today && (!e.endsOn || e.endsOn >= today));
  const monthly = active.reduce((a, e) => a + e.amount, 0);
  const byCat = new Map<string, number>();
  for (const e of active) byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.amount);

  return (
    <>
      <PageHead title="Custos fixos" sub="Tudo que você paga para manter o Oniria no ar e que não é IA nem taxa de pagamento. Recorrentes são rateados por dia no período." />
      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <section className="rounded-2xl border border-white/10 bg-[#1d2347] p-6">
          <p className="text-sm text-zinc-400">Custo fixo mensal hoje</p>
          <p className="mt-2 text-5xl font-semibold tracking-tight text-zinc-50">{brl(monthly)}</p>
          <ul className="mt-5 space-y-1.5 border-t border-white/10 pt-4 text-sm">
            {[...byCat.entries()].sort((a, b) => b[1] - a[1]).map(([c, v]) => <li key={c} className="flex justify-between"><span className="text-zinc-400">{CAT[c] ?? c}</span><span className="tabular-nums text-zinc-100">{brl(v)}</span></li>)}
            {!byCat.size && <li className="text-zinc-400">Nenhum custo recorrente ativo.</li>}
          </ul>
        </section>
        <Panel title="Lançar um custo">
          <ExpenseForm today={today} />
        </Panel>
      </div>
      <Panel className="mt-4" title="Custos lançados">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm tabular-nums">
            <thead className="text-xs text-zinc-400"><tr>{["Nome", "Categoria", "Frequência", "Desde", "Até", "Valor", ""].map((h, i) => <th key={i} className={`pb-2 font-normal ${i === 5 ? "text-right" : "text-left"}`}>{h}</th>)}</tr></thead>
            <tbody>
              {expenses.map((e) => {
                const ended = !!e.endsOn && e.endsOn < today;
                return (
                  <tr key={e.id} className={`border-t border-white/5 ${ended ? "text-zinc-500" : "text-zinc-200"}`}>
                    <td className="py-2">{e.name}</td>
                    <td className="py-2">{CAT[e.category] ?? e.category}</td>
                    <td className="py-2">{e.recurring ? "Todo mês" : "Uma vez"}</td>
                    <td className="py-2">{d(e.startsOn)}</td>
                    <td className="py-2">{e.recurring ? d(e.endsOn) : "—"}</td>
                    <td className="py-2 text-right">{brl(e.amount)}</td>
                    <td className="py-2 text-right">
                      <span className="inline-flex gap-3">
                        {e.recurring && !e.endsOn && <form action={endExpense}><input type="hidden" name="id" value={e.id} /><button className="text-zinc-400 underline underline-offset-4 hover:text-zinc-100">Encerrar hoje</button></form>}
                        <form action={deleteExpense}><input type="hidden" name="id" value={e.id} /><button className="text-zinc-400 underline underline-offset-4 hover:text-[#f18a59]" aria-label={`Apagar ${e.name}`}>Apagar</button></form>
                      </span>
                    </td>
                  </tr>
                );
              })}
              {!expenses.length && <tr><td colSpan={7} className="py-6 text-zinc-400">Nenhum custo lançado. Comece pela hospedagem, o banco de dados, o domínio e o serviço de e-mail.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-zinc-500">“Encerrar hoje” mantém o histórico dos meses anteriores. “Apagar” tira o custo de todos os relatórios.</p>
      </Panel>
    </>
  );
}
