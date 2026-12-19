import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { effectivePlan, PLANS } from "@/lib/plans";
import {
  currentMonth, findDreamReport, isMonth, MIN_DREAMS_FOR_REPORT, monthLabel, monthStats, monthsWithDreams,
  type DreamMonthStats, type DreamReportOutput,
} from "@/lib/services/dream-report";
import { dreamReportAction } from "@/actions/readings";
import ActionButton from "@/components/app/ActionButton";
import SubscribeButton from "@/components/sections/SubscribeButton";

export const metadata: Metadata = { title: "Relatório do mês" };

export default async function Page({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const user = await requireUser();
  const { m } = await searchParams;
  const months = await monthsWithDreams(user.id);
  // sem mês na URL: o mais recente em que a pessoa sonhou (ou o mês atual)
  const month = isMonth(m) ? m : months[0]?.month ?? currentMonth();
  const [stats, report] = await Promise.all([monthStats(user.id, month), findDreamReport(user.id, month)]);
  const output = report?.output as unknown as DreamReportOutput | undefined;
  const canGenerate = PLANS[effectivePlan(user)].limits.dreamReport;
  const generate = dreamReportAction.bind(null, month);

  return (
    <div className="space-y-12">
      <header className="max-w-2xl">
        <Link href="/app/sonhos" className="text-sm text-zinc-400 underline underline-offset-4 hover:text-zinc-200">Diário de sonhos</Link>
        <h1 className="mt-3 text-4xl sm:text-6xl">Seus sonhos de {monthLabel(month)}</h1>
        <p className="mt-3 text-lg text-zinc-300">O que os sonhos do mês contam quando lidos juntos.</p>
      </header>

      {months.length > 1 && (
        <nav aria-label="Meses" className="flex flex-wrap gap-x-6 gap-y-2">
          {months.map((item) => (
            <Link
              key={item.month}
              href={`/app/sonhos/relatorio?m=${item.month}`}
              aria-current={item.month === month ? "page" : undefined}
              className={item.month === month ? "text-apricot underline underline-offset-4" : "text-zinc-300 hover:text-zinc-50"}
            >
              {monthLabel(item.month)}
            </Link>
          ))}
        </nav>
      )}

      {stats.count === 0 ? (
        <p className="text-zinc-300">Nenhum sonho contado neste mês. <Link href="/app/sonhos/novo" className="text-apricot underline underline-offset-4">Conte o de ontem à noite</Link>.</p>
      ) : (
        <>
          <MonthNumbers stats={stats} />

          <section className="max-w-3xl">
            <hr className="horizon-rule mb-10" />
            {output ? (
              <ReportView output={output} />
            ) : stats.count < MIN_DREAMS_FOR_REPORT ? (
              <p className="text-lg text-zinc-300">
                O relatório fica pronto a partir de {MIN_DREAMS_FOR_REPORT} sonhos no mês. Faltam {MIN_DREAMS_FOR_REPORT - stats.count}.{" "}
                <Link href="/app/sonhos/novo" className="text-apricot underline underline-offset-4">Contar um sonho</Link>
              </p>
            ) : canGenerate ? (
              <div className="space-y-4">
                <p className="text-lg text-zinc-300">Os {stats.count} sonhos do mês lidos juntos: os temas que voltam, o caminho das emoções e a mensagem do mês.</p>
                <ActionButton action={generate} runAfterPayment="assinatura" pendingText="Lendo os sonhos do mês…" size="lg">Ler o relatório do mês</ActionButton>
              </div>
            ) : (
              <div className="space-y-4">
                <h2 className="text-3xl">O relatório do mês é do plano Místico</h2>
                <p className="text-lg text-zinc-300">Os seus {stats.count} sonhos lidos juntos: os temas que voltam, o caminho das emoções e a mensagem do mês. Todo mês, junto com as interpretações.</p>
                <SubscribeButton user={user} size="lg" next={`/app/sonhos/relatorio?m=${month}`} />
              </div>
            )}

            {/* chegaram sonhos depois do relatório: dá para refazer com todos */}
            {output && canGenerate && stats.count > output.stats.count && (
              <div className="mt-10 space-y-3">
                <p className="text-zinc-300">Você contou {stats.count - output.stats.count} sonho(s) depois deste relatório.</p>
                <ActionButton action={generate} pendingText="Lendo os sonhos do mês…" variant="outline">Atualizar o relatório</ActionButton>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

/** Os números do mês, calculados sem IA. */
function MonthNumbers({ stats }: { stats: DreamMonthStats }) {
  // "o mais frequente" só vale se apareceu em pelo menos dois sonhos; empate de um a um não diz nada
  const mostCommon = (list: { label: string; count: number }[]) => (list[0]?.count > 1 ? list[0].label : undefined);
  const numbers = [
    { value: String(stats.count), label: stats.count === 1 ? "sonho contado" : "sonhos contados" },
    { value: mostCommon(stats.emotions), label: "a emoção que mais apareceu" },
    { value: mostCommon(stats.moonPhases), label: "a fase da Lua em que você mais sonhou" },
    { value: mostCommon(stats.types), label: "o tipo de sonho mais comum" },
  ].filter((n) => n.value);

  return (
    <section className="space-y-8">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:gap-x-10 lg:grid-cols-4">
        {numbers.map((n) => (
          <div key={n.label}>
            <dt className="sr-only">{n.label}</dt>
            <dd>
              <span className="block font-display text-3xl text-zinc-50 sm:text-4xl">{n.value}</span>
              <span className="mt-1 block text-sm text-zinc-400">{n.label}</span>
            </dd>
          </div>
        ))}
      </dl>
      {stats.symbols.length > 0 && (
        <p className="max-w-3xl text-zinc-300">
          Símbolos que voltaram:{" "}
          {stats.symbols.map((s, i) => (
            <span key={s.slug}>
              {i > 0 && ", "}
              <Link href={`/simbolos/${s.slug}`} className="text-zinc-100 underline decoration-zinc-500 underline-offset-4 hover:decoration-apricot">{s.label.toLowerCase()}</Link>
              {s.count > 1 && <span className="text-zinc-400"> ({s.count} sonhos)</span>}
            </span>
          ))}
          .
        </p>
      )}
    </section>
  );
}

function ReportView({ output }: { output: DreamReportOutput }) {
  const { reading } = output;
  return (
    <article>
      <h2 className="text-4xl sm:text-5xl">{reading.title}</h2>
      <p className="mt-6 text-xl leading-relaxed text-zinc-50">{reading.overview}</p>
      <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {reading.themes.map((theme) => (
          <section key={theme.name}>
            <h3 className="text-2xl">{theme.name}</h3>
            <p className="mt-2 leading-relaxed text-zinc-300">{theme.text}</p>
          </section>
        ))}
      </div>
      <p className="mt-10 leading-relaxed text-zinc-300"><span className="font-display text-zinc-100">As emoções do mês.</span> {reading.emotions}</p>
      <blockquote className="mt-10 border-l-2 border-apricot/60 pl-5">
        <p className="font-display text-2xl leading-snug text-zinc-50">{reading.message}</p>
        <footer className="mt-2 text-sm text-zinc-400">A mensagem do mês</footer>
      </blockquote>
    </article>
  );
}
