import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { usageSummary } from "@/lib/usage";
import { solarYearPreview, type SolarReturnOutput } from "@/lib/services/solar-return";
import { formatDateBR } from "@/lib/dates";
import { PRODUCT_BY_ID, formatCents, priceFor } from "@/lib/products";
import ChartView from "@/components/mystic/ChartView";
import { ButtonLink } from "@/components/ui/Button";
import ActionButton from "@/components/app/ActionButton";
import UsageMeter from "@/components/app/UsageMeter";
import Paywall from "@/components/sections/Paywall";
import BuyButton from "@/components/sections/BuyButton";
import ShareButton from "@/components/share/ShareButton";
import { isPaid } from "@/lib/plans";
import { solarReturnAction } from "@/actions/readings";

export const metadata: Metadata = { title: "Revolução Solar" };

const SECTIONS: [keyof SolarReturnOutput["reading"], string][] = [
  ["love", "Amor e relações"], ["career", "Carreira e projetos"], ["money", "Dinheiro e recursos"], ["wellbeing", "Energia e autocuidado"], ["growth", "A lição do ano"],
];

export default async function Page() {
  const user = await requireUser();
  const product = PRODUCT_BY_ID["revolucao-solar"];

  if (!user.birthDate) {
    return (
      <div className="max-w-xl">
        <h1 className="text-5xl">Revolução Solar</h1>
        <p className="mt-4 text-lg leading-relaxed text-zinc-300">Para calcular o seu ano astrológico precisamos da data de nascimento, e de preferência da hora e da cidade.</p>
        <div className="mt-7"><ButtonLink href="/app/perfil" size="lg">Informar dados de nascimento</ButtonLink></div>
      </div>
    );
  }

  const preview = solarYearPreview(user);
  const [usage, latest] = await Promise.all([
    usageSummary(user),
    prisma.reading.findFirst({ where: { userId: user.id, kind: "SOLAR_RETURN", input: { path: ["start"], equals: preview.start.toISOString() } }, orderBy: { createdAt: "desc" } }),
  ]);
  const quota = usage.find((u) => u.kind === "SOLAR_RETURN")!;
  const out = latest?.output as unknown as SolarReturnOutput | undefined;

  return (
    <div className="space-y-14">
      <header className="max-w-2xl">
        <h1 className="text-5xl sm:text-6xl">Revolução Solar</h1>
        <p className="mt-3 text-lg text-zinc-300">
          O seu ano astrológico vai de {formatDateBR(preview.start, { dateStyle: "long" })} a {formatDateBR(preview.end, { dateStyle: "long" })}. Ele começa no instante em que o Sol volta ao ponto exato do seu nascimento: {formatDateBR(preview.start, { dateStyle: "short", timeStyle: "short" })}.
        </p>
        {!preview.chart.hasExactTime && <p className="mt-2 text-zinc-400">Com a cidade de nascimento entram também o ascendente e as casas. <Link href="/app/perfil" className="text-apricot underline underline-offset-4">Adicionar no perfil</Link></p>}
      </header>

      {out ? (
        <article className="space-y-12">
          <section>
            <p className="text-zinc-400">O tema do seu ano</p>
            <h2 className="mt-1 max-w-3xl text-4xl text-apricot sm:text-5xl">{out.reading.theme}</h2>
            {latest && <div className="mt-5"><ShareButton kind="solar" params={{ id: latest.id }} user={user} label="Postar o tema do meu ano" /></div>}
            <p className="mt-8 max-w-2xl whitespace-pre-line text-xl leading-relaxed text-zinc-50">{out.reading.overview}</p>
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
            <h2 className="mb-6 text-3xl">O ano, trimestre a trimestre</h2>
            <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {out.reading.quarters.map((q, i) => (
                <li key={i}>
                  <p className="font-display text-lg text-apricot">{q.period}</p>
                  <p className="mt-1 leading-relaxed text-zinc-300">{q.text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="max-w-2xl">
            <h2 className="mb-2 text-2xl">Conselho para o ano</h2>
            <p className="font-display text-xl leading-relaxed text-zinc-50">{out.reading.advice}</p>
          </section>
        </article>
      ) : quota.available > 0 ? (
        <section className="max-w-xl space-y-5">
          <p className="text-lg leading-relaxed text-zinc-300">{product.description}</p>
          <UsageMeter label={quota.label} used={quota.used} limit={quota.limit} credits={quota.credits} period={quota.period} />
          <ActionButton action={solarReturnAction} runAfterPayment="SOLAR_RETURN" pendingText="Calculando o seu ano, leva até 40 segundos…">Calcular minha Revolução Solar</ActionButton>
        </section>
      ) : (
        <div className="max-w-2xl">
          <Paywall
            user={user}
            kind="SOLAR_RETURN"
            next="/app/revolucao-solar"
            title="Descubra o que o céu reserva para o seu ano"
            subtitle={isPaid(user) ? `Preço de assinante: ${formatCents(priceFor(product, user))}, em vez de ${formatCents(product.amount)}.` : `${product.description} Assinantes do Místico pagam ${formatCents(priceFor(product, { plan: "MISTICO", subscriptionStatus: "active", currentPeriodEnd: null }))}.`}
            preview={<div className="space-y-5"><p className="text-zinc-400">O tema do seu ano</p><p className="font-display text-3xl text-apricot">O ano de…</p>{SECTIONS.map(([, t]) => <div key={t}><p className="mb-2 font-display text-zinc-100">{t}</p><div className="h-3 w-4/5 rounded bg-zinc-500/40" /></div>)}</div>}
          />
          <div className="mt-8 space-y-3">
            <p className="text-zinc-300">Ou leve junto as previsões do ano do calendário, mês a mês, por {formatCents(priceFor(PRODUCT_BY_ID["ano-completo"], user))}.</p>
            <BuyButton productId="ano-completo" next="/app/revolucao-solar" label={`${PRODUCT_BY_ID["ano-completo"].name} por ${formatCents(priceFor(PRODUCT_BY_ID["ano-completo"], user))}`} variant="outline" />
          </div>
        </div>
      )}

      <section>
        <hr className="horizon-rule mb-8" />
        <h2 className="text-3xl">O mapa da Revolução</h2>
        <p className="mt-2 mb-8 text-zinc-400">Calculado para o instante exato do retorno do Sol.</p>
        <ChartView chart={preview.chart} />
      </section>
    </div>
  );
}
