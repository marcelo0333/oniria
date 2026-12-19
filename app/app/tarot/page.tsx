import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import type { Reading } from "@prisma/client";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { todayBR, formatDateBR } from "@/lib/dates";
import { findReading, recentReadings } from "@/lib/services/reading-queries";
import type { TarotOutput } from "@/lib/services/readings";
import type { YesNoInput, YesNoOutput } from "@/lib/services/yes-no-tarot";
import { usageSummary } from "@/lib/usage";
import { ANSWER_LABEL } from "@/lib/mystic/yes-no";
import { MAJOR_ARCANA } from "@/lib/mystic/tarot";
import { PRODUCT_BY_ID, formatCents, priceFor } from "@/lib/products";
import { isPaid } from "@/lib/plans";
import TarotView from "@/components/mystic/TarotView";
import TarotCard from "@/components/mystic/TarotCard";
import { AfterReveal, RevealSpread } from "@/components/mystic/Reveal";
import ActionButton from "@/components/app/ActionButton";
import UsageMeter from "@/components/app/UsageMeter";
import { TarotThreeForm } from "@/components/app/ReadingForms";
import { OpenYesNoButton, YesNoForm } from "@/components/app/CardDrawForms";
import { dailyTarotAction } from "@/actions/readings";
import Paywall from "@/components/sections/Paywall";
import ShareButton from "@/components/share/ShareButton";

export const metadata: Metadata = { title: "Tarot" };

type Quota = Awaited<ReturnType<typeof usageSummary>>[number];

const Section = ({ id, title, sub, aside, children }: { id?: string; title: string; sub: string; aside?: ReactNode; children: ReactNode }) => (
  <section id={id} className="scroll-mt-24">
    <hr className="horizon-rule mb-8" />
    <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
      <div className="max-w-2xl">
        <h2 className="text-3xl sm:text-4xl">{title}</h2>
        <p className="mt-2 text-zinc-300">{sub}</p>
      </div>
      {aside}
    </div>
    {children}
  </section>
);

export default async function Page({ searchParams }: { searchParams: Promise<{ r?: string; sn?: string }> }) {
  const user = await requireUser();
  const { r, sn } = await searchParams;
  const date = todayBR();
  const [daily, threeCards, threeHistory, yesNo, yesNoHistory, usage] = await Promise.all([
    prisma.reading.findFirst({ where: { userId: user.id, kind: "TAROT_DAILY", input: { path: ["date"], equals: date } } }),
    r ? findReading(user.id, "TAROT_THREE", r) : null,
    recentReadings(user.id, "TAROT_THREE", 5),
    sn ? findReading(user.id, "YES_NO_TAROT", sn) : null,
    recentReadings(user.id, "YES_NO_TAROT", 5),
    usageSummary(user),
  ]);
  const threeQuota = usage.find((u) => u.kind === "TAROT_THREE")!;
  const yesNoQuota = usage.find((u) => u.kind === "YES_NO_TAROT")!;
  const shownThree = r && threeCards?.id === r ? threeCards : null;
  const shownYesNo = sn && yesNo?.id === sn ? yesNo : null;
  const paid = isPaid(user);

  return (
    <div className="space-y-16">
      <header className="max-w-2xl">
        <h1 className="text-5xl sm:text-6xl">Tarot</h1>
        <p className="mt-3 text-lg text-zinc-300">Os 22 Arcanos Maiores: uma carta por dia, uma para sim ou não, três para uma pergunta.</p>
      </header>

      <Section
        title="Carta do dia"
        sub={`${formatDateBR(date, { dateStyle: "long" })}. Grátis, e a mesma o dia inteiro.`}
        aside={daily ? <ShareButton kind="tarot" params={{ id: daily.id }} user={user} label="Postar minha carta" /> : undefined}
      >
        {daily ? (
          <TarotView
            revealId={daily.id}
            output={daily.output as unknown as TarotOutput}
            lockedNote={!paid && <Link href="/precos" className="inline-flex items-center gap-2 text-sm text-apricot underline underline-offset-4"><Lock className="h-4 w-4" aria-hidden /> A mensagem personalizada desta carta faz parte do plano Místico</Link>}
          />
        ) : (
          <ActionButton action={dailyTarotAction} pendingText="Embaralhando…" size="lg">Revelar minha carta do dia</ActionButton>
        )}
      </Section>

      <Section id="sim-ou-nao" title="Sim ou não" sub="Uma pergunta fechada, uma carta. A carta e a resposta saem de graça; a leitura explica o porquê.">
        {shownYesNo ? (
          <div className="space-y-8">
            <YesNoResult user={user} reading={shownYesNo} quota={yesNoQuota} />
            <p><Link href="/app/tarot#sim-ou-nao" className="text-apricot underline underline-offset-4">Fazer outra pergunta</Link></p>
          </div>
        ) : (
          <YesNoForm />
        )}
        <History
          title="Perguntas recentes"
          items={yesNoHistory.map((h) => ({ id: h.id, href: `/app/tarot?sn=${h.id}#sim-ou-nao`, label: (h.input as unknown as YesNoInput).question, date: h.createdAt }))}
        />
      </Section>

      <Section title="Tiragem de três cartas" sub="Passado, presente e futuro, com uma leitura feita para a sua pergunta.">
        {threeQuota.available > 0 ? (
          <div className="max-w-xl space-y-5">
            {paid && <UsageMeter label={threeQuota.label} used={threeQuota.used} limit={threeQuota.limit} credits={threeQuota.credits} period={threeQuota.period} />}
            <TarotThreeForm />
          </div>
        ) : (
          <div className="max-w-2xl">
            <Paywall
              user={user}
              kind="TAROT_THREE"
              next="/app/tarot"
              title="Faça sua pergunta às cartas"
              subtitle="Três Arcanos Maiores para o passado, o presente e o futuro, interpretados para a sua pergunta."
              preview={<div className="flex justify-center gap-4">{MAJOR_ARCANA.slice(17, 20).map((c) => <TarotCard key={c.id} id={c.id} name={c.name} size="sm" />)}</div>}
            />
          </div>
        )}
        {shownThree && (
          <div className="mt-12 space-y-4">
            <div className="flex justify-end"><ShareButton kind="tarot" params={{ id: shownThree.id }} user={user} label="Postar minha tiragem" /></div>
            <TarotView revealId={shownThree.id} output={shownThree.output as unknown as TarotOutput} />
          </div>
        )}
        <History
          title="Tiragens recentes"
          items={threeHistory.map((h) => ({ id: h.id, href: `/app/tarot?r=${h.id}`, label: formatDateBR(h.createdAt, { dateStyle: "short", timeStyle: "short" }) }))}
        />
      </Section>
    </div>
  );
}

/** A carta, a resposta e, aberta ou não, a leitura do porquê. */
function YesNoResult({ user, reading, quota }: { user: CurrentUser; reading: Reading; quota: Quota }) {
  const { question } = reading.input as unknown as YesNoInput;
  const { card: drawn, answer, reading: ai } = reading.output as unknown as YesNoOutput;
  const { card, reversed } = drawn;
  const answerLabel = ANSWER_LABEL[answer];
  const price = formatCents(priceFor(PRODUCT_BY_ID["tarot-sim-ou-nao"], user));

  return (
    <RevealSpread id={reading.id} count={1}>
      <article className="grid items-start gap-10 sm:grid-cols-[auto_1fr] sm:gap-14">
        <TarotCard id={card.id} name={card.name} reversed={reversed} size="lg" className="mx-auto" revealIndex={0} />
        <div className="max-w-xl">
          <p className="text-zinc-400">{question}</p>
          <AfterReveal index={0} fallback={<p className="mt-3 text-lg text-zinc-300">A resposta está na carta. Revele para ver.</p>}>
            <p className="mt-1 font-display text-7xl text-apricot">{answerLabel}.</p>
            <p className="mt-5 text-xl text-zinc-50">{card.name}{reversed && <span className="text-zinc-400">, invertida</span>}</p>
            <p className="mt-2 leading-relaxed text-zinc-300">{reversed ? card.reversed : card.upright}</p>

            <div className="mt-8">
              {ai ? (
                <div className="space-y-4">
                  <p className="text-lg leading-relaxed text-zinc-50">{ai.why}</p>
                  <p className="leading-relaxed text-zinc-300"><span className="font-display text-apricot">O que fazer agora:</span> {ai.advice}</p>
                </div>
              ) : quota.available > 0 ? (
                <div className="space-y-4">
                  <p className="leading-relaxed text-zinc-300">Por que a carta respondeu assim para a sua pergunta, e o que fazer agora.</p>
                  {isPaid(user) && <UsageMeter label={quota.label} used={quota.used} limit={quota.limit} credits={quota.credits} period={quota.period} />}
                  <OpenYesNoButton id={reading.id}>Entender a resposta</OpenYesNoButton>
                </div>
              ) : (
                <Paywall
                  user={user}
                  kind="YES_NO_TAROT"
                  next={`/app/tarot?sn=${reading.id}#sim-ou-nao`}
                  title={`Por que a carta disse ${answerLabel.toLowerCase()}?`}
                  subtitle={`A leitura da carta para a sua pergunta e o que fazer agora. ${isPaid(user) ? `Preço de assinante: ${price}.` : `Só esta pergunta: ${price}.`}`}
                />
              )}
            </div>
          </AfterReveal>
        </div>
      </article>
    </RevealSpread>
  );
}

function History({ title, items }: { title: string; items: { id: string; href: string; label: string; date?: Date }[] }) {
  if (items.length === 0) return null;
  return (
    <div className="mt-10 max-w-2xl">
      <p className="mb-2 text-sm text-zinc-400">{title}</p>
      <ul className="divide-y divide-white/5">
        {items.map((item) => (
          <li key={item.id}>
            <Link href={item.href} className="flex items-baseline justify-between gap-4 py-2.5 text-zinc-300 hover:text-zinc-50">
              <span className="line-clamp-1">{item.label}</span>
              {item.date && <span className="shrink-0 text-sm text-zinc-400">{formatDateBR(item.date, { dateStyle: "short" })}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
