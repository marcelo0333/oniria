import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { formatDateBR } from "@/lib/dates";
import { findReading, recentReadings } from "@/lib/services/reading-queries";
import type { LoveTarotInput, LoveTarotOutput } from "@/lib/services/love-tarot";
import { usageSummary } from "@/lib/usage";
import { LOVE_SPREAD_BY_SLUG, loveMeaning } from "@/lib/mystic/love-tarot";
import { PRODUCT_BY_ID, formatCents, priceFor } from "@/lib/products";
import { isPaid } from "@/lib/plans";
import TarotCard, { TarotBack } from "@/components/mystic/TarotCard";
import { LoveTarotForm, UnlockLoveTarotButton } from "@/components/app/LoveTarotForm";
import UsageMeter from "@/components/app/UsageMeter";
import Paywall from "@/components/sections/Paywall";
import { AfterReveal, RevealSpread } from "@/components/mystic/Reveal";
import ShareButton from "@/components/share/ShareButton";

export const metadata: Metadata = { title: "Tarot do amor" };

export default async function Page({ searchParams }: { searchParams: Promise<{ r?: string; tema?: string; nova?: string }> }) {
  const user = await requireUser();
  const { r, tema, nova } = await searchParams;
  const [selected, history, usage] = await Promise.all([
    r ? findReading(user.id, "LOVE_TAROT", r) : null,
    recentReadings(user.id, "LOVE_TAROT", 8),
    usageSummary(user),
  ]);
  const quota = usage.find((u) => u.kind === "LOVE_TAROT")!;
  const product = PRODUCT_BY_ID["tarot-amor"];
  const shown = selected && selected.id === r && !nova ? selected : null;

  return (
    <div className="space-y-14">
      <header className="max-w-2xl">
        <h1 className="text-5xl sm:text-6xl">Tarot do amor</h1>
        <p className="mt-3 text-lg text-zinc-300">Três cartas para a pergunta do coração. A primeira você vê agora, de graça.</p>
      </header>

      {shown ? <Reading user={user} reading={shown} quota={quota} price={formatCents(priceFor(product, user))} /> : <LoveTarotForm initial={tema} />}

      {shown && (
        <p><Link href="/app/tarot-do-amor?nova=1" className="text-apricot underline underline-offset-4">Fazer outra pergunta</Link></p>
      )}

      {history.length > 0 && (
        <section>
          <hr className="horizon-rule mb-8" />
          <h2 className="mb-4 text-2xl">Suas tiragens</h2>
          <ul className="divide-y divide-white/5">
            {history.map((h) => {
              const input = h.input as unknown as LoveTarotInput;
              return (
                <li key={h.id}>
                  <Link href={`/app/tarot-do-amor?r=${h.id}`} className="flex items-baseline justify-between gap-4 py-3 text-zinc-300 hover:text-zinc-50">
                    <span>{LOVE_SPREAD_BY_SLUG[input.spread]?.question ?? "Tiragem"}{input.name ? <span className="text-zinc-400">, {input.name}</span> : null}</span>
                    <span className="shrink-0 text-sm text-zinc-400">{formatDateBR(h.createdAt, { dateStyle: "short" })}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

type Quota = Awaited<ReturnType<typeof usageSummary>>[number];

function Reading({ user, reading, quota, price }: { user: Awaited<ReturnType<typeof requireUser>>; reading: { id: string; input: unknown; output: unknown }; quota: Quota; price: string }) {
  const input = reading.input as LoveTarotInput;
  const { cards, reading: ai } = reading.output as LoveTarotOutput;
  const spread = LOVE_SPREAD_BY_SLUG[input.spread];
  const open = !!ai;
  const msg = (i: number) => ai?.cards.find((c) => c.name === cards[i].card.name)?.message ?? loveMeaning(cards[i].card.id, cards[i].reversed);

  // reveláveis: a primeira carta sempre; as outras duas depois que a leitura é aberta
  return (
    <RevealSpread id={reading.id} count={open ? cards.length : 1}>
      <article className="space-y-10">
        <div>
          <p className="text-zinc-400">{spread?.question}{input.name ? `, ${input.name}` : ""}</p>
          <AfterReveal fallback={<h2 className="mt-1 max-w-3xl text-4xl sm:text-5xl">{open ? "Revele as cartas" : "A primeira carta está na mesa"}</h2>}>
            {open ? (
              <h2 className="mt-1 max-w-3xl text-4xl text-apricot sm:text-5xl">{ai.verdict}</h2>
            ) : (
              <h2 className="mt-1 max-w-3xl text-4xl sm:text-5xl">A primeira carta já falou</h2>
            )}
          </AfterReveal>
        </div>

        <ol className="grid gap-10 sm:grid-cols-3 sm:gap-6">
          {cards.map(({ card, reversed, position }, i) => {
            const visible = open || i === 0;
            return (
              <li key={card.id} className="flex flex-col items-center text-center">
                <p className="mb-3 font-display text-lg text-zinc-400">{position}</p>
                {visible ? (
                  <TarotCard id={card.id} name={card.name} reversed={reversed} delay={200 + i * 350} revealIndex={i} />
                ) : (
                  <div className="relative aspect-[3/5] w-32 opacity-80"><TarotBack /><Lock className="absolute right-2 bottom-2 h-4 w-4 text-apricot" aria-hidden /></div>
                )}
                {visible ? (
                  <AfterReveal index={i}>
                    <h3 className="mt-5 text-2xl">{card.name}</h3>
                    {reversed && <p className="text-sm italic text-zinc-400">invertida</p>}
                    <p className="mt-3 max-w-xs leading-relaxed text-zinc-300">{msg(i)}</p>
                  </AfterReveal>
                ) : (
                  <p className="mt-5 max-w-xs text-zinc-400">Carta fechada</p>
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
              <ShareButton kind="love" params={{ id: reading.id }} user={user} label="Postar a resposta das cartas" />
            </div>
          ) : quota.available > 0 ? (
            <div className="max-w-xl space-y-4">
              <p className="text-lg leading-relaxed text-zinc-300">As outras duas cartas completam a resposta. Ao abrir, você recebe a leitura das três juntas, feita para a sua pergunta.</p>
              {isPaid(user) && <UsageMeter label={quota.label} used={quota.used} limit={quota.limit} credits={quota.credits} period={quota.period} />}
              <UnlockLoveTarotButton id={reading.id}>Revelar as outras duas cartas</UnlockLoveTarotButton>
            </div>
          ) : (
            <div className="max-w-2xl">
              <Paywall
                user={user}
                kind="LOVE_TAROT"
                next={`/app/tarot-do-amor?r=${reading.id}`}
                title="Revele as outras duas cartas"
                subtitle={`A resposta completa para “${spread?.question ?? "a sua pergunta"}”, com a leitura das três cartas. ${isPaid(user) ? `Preço de assinante: ${price}.` : `Só esta tiragem: ${price}.`}`}
              />
            </div>
          )}
        </AfterReveal>
      </article>
    </RevealSpread>
  );
}
