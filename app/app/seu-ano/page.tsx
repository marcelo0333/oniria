import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { usageSummary } from "@/lib/usage";
import { findYearForecast, yearPreview, type YearForecastOutput } from "@/lib/services/year-forecast";
import { eventsByMonth, MONTHS_LONG, type MonthEvent } from "@/lib/mystic/transits";
import { NUMBER_MEANING } from "@/lib/mystic/numerology";
import { FORECAST_YEAR } from "@/lib/mystic/year";
import { PRODUCT_BY_ID, formatCents, priceFor } from "@/lib/products";
import { isPaid } from "@/lib/plans";
import { ButtonLink } from "@/components/ui/Button";
import ActionButton from "@/components/app/ActionButton";
import Paywall from "@/components/sections/Paywall";
import BuyButton from "@/components/sections/BuyButton";
import ShareButton from "@/components/share/ShareButton";
import { yearForecastAction } from "@/actions/readings";

export const metadata: Metadata = { title: `Seu ${FORECAST_YEAR}` };

const SECTIONS: [keyof YearForecastOutput["reading"], string][] = [
  ["love", "Amor e relações"], ["career", "Carreira e projetos"], ["money", "Dinheiro e recursos"], ["wellbeing", "Energia e autocuidado"], ["growth", "A lição do ano"],
];

const TONE_DOT: Record<MonthEvent["tone"], string> = {
  fluido: "bg-apricot", intenso: "bg-zinc-100", tenso: "bg-[#f18a59]", eclipse: "bg-[#a39cb9]", ingresso: "bg-zinc-400", retro: "bg-zinc-500",
};

function Events({ list, max = 4 }: { list: MonthEvent[]; max?: number }) {
  if (!list.length) return <p className="text-sm text-zinc-500">Céu tranquilo para o seu mapa.</p>;
  return (
    <ul className="space-y-1">
      {list.slice(0, max).map((e) => (
        <li key={e.text} className="flex items-start gap-2 text-sm text-zinc-400">
          <span className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${TONE_DOT[e.tone]}`} aria-hidden />{e.text}
        </li>
      ))}
      {list.length > max && <li className="pl-3.5 text-sm text-zinc-500">e mais {list.length - max}</li>}
    </ul>
  );
}

const monthNames = (ns: number[]) => ns.filter((n) => n >= 1 && n <= 12).map((n) => MONTHS_LONG[n - 1]).join(", ");

export default async function Page() {
  const user = await requireUser();
  const year = FORECAST_YEAR;
  const product = PRODUCT_BY_ID["seu-ano"];

  if (!user.birthDate) {
    return (
      <div className="max-w-xl">
        <h1 className="text-5xl">Seu {year}</h1>
        <p className="mt-4 text-lg leading-relaxed text-zinc-300">Para cruzar o céu de {year} com o seu mapa precisamos da data de nascimento, e de preferência da hora e da cidade.</p>
        <div className="mt-7"><ButtonLink href="/app/perfil" size="lg">Informar dados de nascimento</ButtonLink></div>
      </div>
    );
  }

  const [{ sky, personalYear, natal }, usage, latest] = await Promise.all([
    Promise.resolve(yearPreview(user, year)),
    usageSummary(user),
    findYearForecast(user.id, year),
  ]);
  const quota = usage.find((u) => u.kind === "YEAR_FORECAST")!;
  const out = latest?.output as unknown as YearForecastOutput | undefined;
  const months = eventsByMonth(out?.sky ?? sky);
  const busiest = months.map((l, i) => ({ i, n: l.filter((e) => e.tone !== "retro").length })).sort((a, b) => b.n - a.n).slice(0, 3).map((x) => x.i).sort((a, b) => a - b);

  return (
    <div className="space-y-14">
      <header className="max-w-2xl">
        <h1 className="text-5xl sm:text-6xl">Seu {year}</h1>
        <p className="mt-3 text-lg text-zinc-300">O céu de {year} cruzado com o seu mapa: o que Júpiter, Saturno e os planetas lentos fazem com os seus planetas, mês a mês.</p>
        {!natal.hasExactTime && <p className="mt-2 text-zinc-400">Com a hora e a cidade de nascimento entram também o ascendente e as casas. <Link href="/app/perfil" className="text-apricot underline underline-offset-4">Adicionar no perfil</Link></p>}
      </header>

      {out ? (
        <article className="space-y-12">
          <section>
            <p className="text-zinc-400">O tema do seu {year}</p>
            <h2 className="mt-1 max-w-3xl text-4xl text-apricot sm:text-5xl">{out.reading.theme}</h2>
            <p className="mt-4 text-zinc-300">Palavra do ano: <span className="font-display text-xl text-zinc-50">{out.reading.word}</span>. Ano pessoal <span className="font-display text-xl text-zinc-50">{out.personalYear}</span> na numerologia.</p>
            {latest && <div className="mt-5"><ShareButton kind="year" params={{ id: latest.id }} user={user} label={`Postar o meu ${year}`} /></div>}
            <p className="mt-8 max-w-2xl whitespace-pre-line text-xl leading-relaxed text-zinc-50">{out.reading.overview}</p>
          </section>

          <section className="grid gap-6 sm:grid-cols-3">
            {([["Melhores meses para o amor", out.reading.bestMonths.love], ["Melhores meses para a carreira", out.reading.bestMonths.career], ["Meses para ir com calma", out.reading.bestMonths.care]] as const).map(([t, ns]) => (
              <div key={t} className="border-t border-white/10 pt-4">
                <p className="text-sm text-zinc-400">{t}</p>
                <p className="mt-1 font-display text-xl text-zinc-50">{monthNames([...ns]) || "Ao longo do ano"}</p>
              </div>
            ))}
          </section>

          <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
            {SECTIONS.map(([k, t]) => (
              <section key={k}>
                <h3 className="mb-2 text-2xl">{t}</h3>
                <p className="leading-relaxed text-zinc-300">{out.reading[k] as string}</p>
              </section>
            ))}
          </div>

          <section>
            <hr className="horizon-rule mb-8" />
            <h2 className="mb-8 text-3xl">O ano, mês a mês</h2>
            <ol className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {out.reading.months.map((mo, i) => (
                <li key={i}>
                  <p className="text-sm text-zinc-400">{MONTHS_LONG[i]}</p>
                  <p className="font-display text-xl text-apricot">{mo.title}</p>
                  <p className="mt-2 leading-relaxed text-zinc-300">{mo.text}</p>
                  <div className="mt-3"><Events list={months[i]} max={3} /></div>
                </li>
              ))}
            </ol>
          </section>

          <section className="max-w-2xl">
            <h2 className="mb-2 text-2xl">Conselho para {year}</h2>
            <p className="font-display text-xl leading-relaxed text-zinc-50">{out.reading.advice}</p>
          </section>
        </article>
      ) : (
        <>
          <section>
            <h2 className="text-3xl">O que já dá para ver no seu céu</h2>
            <p className="mt-2 mb-8 max-w-2xl text-zinc-400">
              Calculamos {sky.transits.length} trânsitos importantes sobre o seu mapa em {year}{sky.eclipses.length ? `, ${sky.eclipses.length} eclipses` : ""} e o seu ano pessoal {personalYear} na numerologia ({NUMBER_MEANING[personalYear]?.toLowerCase()}). Os meses mais movimentados: <span className="text-zinc-200">{busiest.map((i) => MONTHS_LONG[i]).join(", ")}</span>.
            </p>
            <ol className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {months.map((list, i) => (
                <li key={i} className="border-t border-white/10 pt-3">
                  <p className="mb-2 font-display text-lg text-zinc-100">{MONTHS_LONG[i]}</p>
                  <Events list={list} max={3} />
                </li>
              ))}
            </ol>
          </section>

          {quota.available > 0 ? (
            <section className="max-w-xl space-y-5">
              <p className="text-lg leading-relaxed text-zinc-300">Agora a leitura: o que cada um desses movimentos significa para você, o tema e a palavra do ano, os melhores meses para o amor e a carreira e o conselho para {year}.</p>
              <ActionButton action={yearForecastAction} runAfterPayment="YEAR_FORECAST" pendingText={`Lendo o seu ${year}, leva até 40 segundos…`} size="lg">Ler o meu {year}</ActionButton>
            </section>
          ) : (
            <div className="max-w-2xl">
              <Paywall
                user={user}
                kind="YEAR_FORECAST"
                next="/app/seu-ano"
                title={`Leia o que ${year} reserva para você`}
                subtitle={isPaid(user) ? `Preço de assinante: ${formatCents(priceFor(product, user))}, em vez de ${formatCents(product.amount)}.` : `O tema e a palavra do ano, os 12 meses interpretados e os melhores meses para amor e carreira. Assinantes do Místico pagam ${formatCents(priceFor(product, { plan: "MISTICO", subscriptionStatus: "active", currentPeriodEnd: null }))}.`}
                preview={<div className="space-y-5"><p className="text-zinc-400">O tema do seu {year}</p><p className="font-display text-3xl text-apricot">O ano de…</p>{SECTIONS.map(([, t]) => <div key={t}><p className="mb-2 font-display text-zinc-100">{t}</p><div className="h-3 w-4/5 rounded bg-zinc-500/40" /></div>)}</div>}
              />
              <div className="mt-8 space-y-3">
                <p className="text-zinc-300">Ou leve junto o mapa astral completo, com as 12 casas e todos os aspectos, por {formatCents(priceFor(PRODUCT_BY_ID["mapa-e-ano"], user))}.</p>
                <BuyButton productId="mapa-e-ano" next="/app/seu-ano" label={`${PRODUCT_BY_ID["mapa-e-ano"].name} por ${formatCents(priceFor(PRODUCT_BY_ID["mapa-e-ano"], user))}`} variant="outline" />
                <p className="pt-3 text-zinc-300">Ou junto com a Revolução Solar, o seu ano de aniversário a aniversário, por {formatCents(priceFor(PRODUCT_BY_ID["ano-completo"], user))}.</p>
                <BuyButton productId="ano-completo" next="/app/seu-ano" label={`${PRODUCT_BY_ID["ano-completo"].name} por ${formatCents(priceFor(PRODUCT_BY_ID["ano-completo"], user))}`} variant="outline" />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
