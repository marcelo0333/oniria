import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { formatDateBR } from "@/lib/dates";
import { findReading, recentReadings } from "@/lib/services/reading-queries";
import type { GypsyInput, GypsyOutput } from "@/lib/services/gypsy-deck";
import { usageSummary } from "@/lib/usage";
import { GYPSY_BY_NUMBER } from "@/lib/mystic/gypsy";
import { PRODUCT_BY_ID, formatCents, priceFor } from "@/lib/products";
import { isPaid } from "@/lib/plans";
import GypsyCard from "@/components/mystic/GypsyCard";
import { TarotBack } from "@/components/mystic/TarotCard";
import { GypsyForm, OpenGypsyButton } from "@/components/app/CardDrawForms";
import UsageMeter from "@/components/app/UsageMeter";
import Paywall from "@/components/sections/Paywall";
import { AfterReveal, RevealSpread } from "@/components/mystic/Reveal";

export const metadata: Metadata = { title: "Baralho cigano" };

type Quota = Awaited<ReturnType<typeof usageSummary>>[number];

export default async function Page({ searchParams }: { searchParams: Promise<{ r?: string; nova?: string }> }) {
  const user = await requireUser();
  const { r, nova } = await searchParams;
  const [selected, history, usage] = await Promise.all([
    r ? findReading(user.id, "GYPSY_DECK", r) : null,
    recentReadings(user.id, "GYPSY_DECK", 8),
    usageSummary(user),
  ]);
  const quota = usage.find((u) => u.kind === "GYPSY_DECK")!;
  const price = formatCents(priceFor(PRODUCT_BY_ID["baralho-cigano"], user));
  const shown = selected && selected.id === r && !nova ? selected : null;

  return (
    <div className="space-y-14">
      <header className="max-w-2xl">
        <h1 className="text-5xl sm:text-6xl">Baralho cigano</h1>
        <p className="mt-3 text-lg text-zinc-300">As 36 cartas do baralho cigano. Três saem para a sua pergunta e se leem juntas, como uma frase. A primeira você vê agora, de graça.</p>
      </header>

      {shown ? <GypsyReading user={user} reading={shown} quota={quota} price={price} /> : <GypsyForm />}

      {shown && (
        <p><Link href="/app/baralho-cigano?nova=1" className="text-apricot underline underline-offset-4">Fazer outra pergunta</Link></p>
      )}

      {history.length > 0 && (
        <section>
          <hr className="horizon-rule mb-8" />
          <h2 className="mb-4 text-2xl">Suas tiragens</h2>
          <ul className="divide-y divide-white/5">
            {history.map((h) => (
              <li key={h.id}>
                <Link href={`/app/baralho-cigano?r=${h.id}`} className="flex items-baseline justify-between gap-4 py-3 text-zinc-300 hover:text-zinc-50">
                  <span className="line-clamp-1">{(h.input as unknown as GypsyInput).question}</span>
                  <span className="shrink-0 text-sm text-zinc-400">{formatDateBR(h.createdAt, { dateStyle: "short" })}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function GypsyReading({ user, reading, quota, price }: { user: CurrentUser; reading: { id: string; input: unknown; output: unknown }; quota: Quota; price: string }) {
  const { question } = reading.input as GypsyInput;
  const { cards, reading: ai } = reading.output as GypsyOutput;
  const open = !!ai;

  // reveláveis: a primeira carta sempre; as outras duas depois que a leitura é aberta
  return (
    <RevealSpread id={reading.id} count={open ? cards.length : 1}>
      <article className="space-y-10">
        <div>
          <p className="text-zinc-400">{question}</p>
          <AfterReveal fallback={<h2 className="mt-1 max-w-3xl text-4xl sm:text-5xl">{open ? "Revele as cartas" : "A primeira carta está na mesa"}</h2>}>
            {open ? (
              <h2 className="mt-1 max-w-3xl text-4xl text-apricot sm:text-5xl">{ai.verdict}</h2>
            ) : (
              <h2 className="mt-1 max-w-3xl text-4xl sm:text-5xl">A primeira carta já falou</h2>
            )}
          </AfterReveal>
        </div>

        <ol className="grid gap-10 sm:grid-cols-3 sm:gap-6">
          {cards.map(({ number, position }, i) => {
            const card = GYPSY_BY_NUMBER[number];
            const visible = open || i === 0;
            const message = ai?.cards.find((c) => c.name === card.name)?.message ?? card.meaning;
            return (
              <li key={number} className="flex flex-col items-center text-center">
                <p className="mb-3 font-display text-lg text-zinc-400">{position}</p>
                {visible ? (
                  <>
                    <GypsyCard number={card.number} name={card.name} inset={card.inset} delay={200 + i * 350} revealIndex={i} />
                    <AfterReveal index={i}>
                      <h3 className="mt-5 text-2xl">{card.name}</h3>
                      <p className="text-sm italic text-zinc-400">{card.keywords.join(", ")}</p>
                      <p className="mt-3 max-w-xs leading-relaxed text-zinc-300">{message}</p>
                    </AfterReveal>
                  </>
                ) : (
                  <>
                    <div className="relative aspect-[3/5] w-32 opacity-80"><TarotBack /><Lock className="absolute right-2 bottom-2 h-4 w-4 text-apricot" aria-hidden /></div>
                    <p className="mt-5 max-w-xs text-zinc-400">Carta fechada</p>
                  </>
                )}
              </li>
            );
          })}
        </ol>

        <AfterReveal>
          {open ? (
            <div className="max-w-2xl space-y-5">
              <hr className="horizon-rule mb-8" />
              <p className="text-xl leading-relaxed text-zinc-50">{ai.overview}</p>
              <p className="leading-relaxed text-zinc-300"><span className="font-display text-apricot">Conselho:</span> {ai.advice}</p>
            </div>
          ) : quota.available > 0 ? (
            <div className="max-w-xl space-y-4">
              <p className="text-lg leading-relaxed text-zinc-300">No baralho cigano, uma carta muda o sentido da outra. Ao abrir, você vê as três e a leitura delas juntas, feita para a sua pergunta.</p>
              {isPaid(user) && <UsageMeter label={quota.label} used={quota.used} limit={quota.limit} credits={quota.credits} period={quota.period} />}
              <OpenGypsyButton id={reading.id}>Revelar as outras duas cartas</OpenGypsyButton>
            </div>
          ) : (
            <div className="max-w-2xl">
              <Paywall
                user={user}
                kind="GYPSY_DECK"
                next={`/app/baralho-cigano?r=${reading.id}`}
                title="Revele as outras duas cartas"
                subtitle={`As três cartas lidas juntas para “${question}”. ${isPaid(user) ? `Preço de assinante: ${price}.` : `Só esta tiragem: ${price}.`}`}
              />
            </div>
          )}
        </AfterReveal>
      </article>
    </RevealSpread>
  );
}
