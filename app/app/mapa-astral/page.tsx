import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { latestAstralReading, latestFullAstralReading, userChart, type AstralFullOutput, type AstralOutput } from "@/lib/services/readings";
import { usageSummary, type UsageRow } from "@/lib/usage";
import { PRODUCT_BY_ID, formatCents, priceFor } from "@/lib/products";
import type { AstralAI } from "@/lib/prompts";
import { HOUSE_THEMES } from "@/lib/mystic/houses";
import ChartView from "@/components/mystic/ChartView";
import { ButtonLink } from "@/components/ui/Button";
import ActionButton from "@/components/app/ActionButton";
import UsageMeter from "@/components/app/UsageMeter";
import { astralAction, fullAstralAction } from "@/actions/readings";
import BuyButton from "@/components/sections/BuyButton";
import ShareButton from "@/components/share/ShareButton";
import { isPaid } from "@/lib/plans";
import { formatDateBR } from "@/lib/dates";

export const metadata: Metadata = { title: "Mapa astral" };

/** As sete seções do mapa essencial (também abrem o completo). */
const ESSENTIAL_SECTIONS: [keyof AstralAI, string, string][] = [
  ["sun", "Sua essência", "Sol"], ["moon", "Suas emoções", "Lua"], ["ascendant", "Como você chega", "Ascendente"],
  ["love", "Amor e vínculos", "Vênus e casa 7"], ["career", "Carreira e propósito", "Meio do Céu"], ["dreams", "Sonhos e inconsciente", "Netuno e casa 12"], ["challenges", "Desafios e crescimento", "Saturno"],
];

/** O que só o mapa completo tem. */
const FULL_SECTIONS: [keyof AstralFullOutput["reading"], string, string][] = [
  ["mind", "Como você pensa", "Mercúrio"], ["growth", "Onde a vida se expande", "Júpiter"], ["lessons", "O que amadurece com o tempo", "Saturno"],
  ["nodes", "O caminho da sua vida", "Nodos lunares"], ["balance", "O equilíbrio do seu mapa", "Elementos"],
];

const NEXT = "/app/mapa-astral";

export default async function Page() {
  const user = await requireUser();
  const chart = userChart(user);

  if (!chart) {
    return (
      <div className="max-w-xl">
        <h1 className="text-5xl">Mapa astral</h1>
        <p className="mt-4 text-lg leading-relaxed text-zinc-300">Para desenhar o seu céu de nascimento precisamos da data. Com a hora e a cidade, entram também o ascendente e as casas.</p>
        <div className="mt-7"><ButtonLink href="/app/perfil" size="lg">Informar dados de nascimento</ButtonLink></div>
      </div>
    );
  }

  const [essential, full, usage] = await Promise.all([latestAstralReading(user.id), latestFullAstralReading(user.id), usageSummary(user)]);
  const quotas = { essential: usage.find((u) => u.kind === "ASTRAL")!, full: usage.find((u) => u.kind === "ASTRAL_FULL")! };
  const shown = full ?? essential;
  const born = [user.birthDate && formatDateBR(user.birthDate, { dateStyle: "long" }), user.birthTime && `às ${user.birthTime}`, user.birthPlace && `em ${user.birthPlace}`].filter(Boolean).join(", ");

  return (
    <div className="space-y-14">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-5xl sm:text-6xl">O céu do seu nascimento</h1>
          <p className="mt-3 text-lg text-zinc-300">{born}.</p>
          {!chart.hasExactTime && <p className="mt-2 text-zinc-400">Sem a hora exata, o ascendente e as casas ficam de fora. <Link href="/app/perfil" className="text-apricot underline underline-offset-4">Adicionar no perfil</Link></p>}
        </div>
        <ShareButton kind="big3" params={{}} user={user} label="Postar meu Big 3" />
      </header>

      <ChartView chart={chart} />

      <section>
        <hr className="horizon-rule mb-8" />
        <h2 className="text-4xl">{full ? "O seu mapa completo" : "A leitura do seu mapa"}</h2>
        {shown && <p className="mt-2 text-zinc-400">Escrita a partir das suas posições exatas, em {formatDateBR(shown.createdAt, { dateStyle: "long" })}.</p>}

        {full ? (
          <FullReading output={full.output as unknown as AstralFullOutput} />
        ) : essential ? (
          <EssentialReading reading={(essential.output as unknown as AstralOutput).reading} />
        ) : (
          <p className="mt-2 max-w-2xl text-lg text-zinc-300">O desenho acima já é o seu mapa. A leitura conta o que ele diz sobre você, em duas profundidades.</p>
        )}

        <div className="mt-12">
          {full ? (
            quotas.full.available > 0 && <GenerateAgain user={user} quota={quotas.full} action={fullAstralAction} label="Escrever uma nova leitura completa" />
          ) : (
            <AstralOffers user={user} quotas={quotas} hasEssential={!!essential} />
          )}
        </div>
      </section>
    </div>
  );
}

function ReadingSection({ title, source, children }: { title: string; source: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-2xl">{title}</h3>
      <p className="mb-2 text-sm text-apricot">{source}</p>
      <p className="whitespace-pre-line leading-relaxed text-zinc-300">{children}</p>
    </section>
  );
}

function EssentialReading({ reading }: { reading: AstralAI }) {
  return (
    <div className="mt-8">
      <p className="max-w-2xl whitespace-pre-line text-xl leading-relaxed text-zinc-50">{reading.summary}</p>
      <div className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2">
        {ESSENTIAL_SECTIONS.filter(([key]) => reading[key]).map(([key, title, source]) => <ReadingSection key={key} title={title} source={source}>{reading[key]}</ReadingSection>)}
      </div>
    </div>
  );
}

function FullReading({ output }: { output: AstralFullOutput }) {
  const { reading, houses, nodes } = output;
  const houseText = (house: number) => reading.houses.find((h) => h.house === house)?.text;
  return (
    <div>
      <EssentialReading reading={reading} />
      <div className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2">
        {FULL_SECTIONS.map(([key, title, source]) => (
          <ReadingSection key={key} title={title} source={key === "nodes" ? `Nodo norte em ${nodes.north.signName}, nodo sul em ${nodes.south.signName}` : source}>
            {reading[key] as string}
          </ReadingSection>
        ))}
      </div>

      {houses.length > 0 && (
        <section className="mt-16">
          <hr className="horizon-rule mb-8" />
          <h3 className="text-3xl">As 12 casas</h3>
          <p className="mt-1 text-zinc-400">Cada casa é uma área da vida. O signo dela mostra o jeito, e os planetas, onde há mais energia.</p>
          <ol className="mt-8 max-w-3xl divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {houses.map((h) => (
              <li key={h.house} className="grid gap-2 py-5 sm:grid-cols-[3rem_1fr] sm:gap-6">
                <span className="font-display text-3xl text-apricot">{h.house}</span>
                <div>
                  <p className="font-display text-xl text-zinc-50">{HOUSE_THEMES[h.house]}</p>
                  <p className="text-sm text-zinc-400">{h.signName}{h.planets.length ? `, com ${h.planets.join(", ")}` : ""}</p>
                  {houseText(h.house) && <p className="mt-2 leading-relaxed text-zinc-300">{houseText(h.house)}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {reading.aspects.length > 0 && (
        <section className="mt-16">
          <hr className="horizon-rule mb-8" />
          <h3 className="text-3xl">Os aspectos do seu mapa</h3>
          <p className="mt-1 text-zinc-400">As conversas entre os seus planetas, das mais exatas para as mais soltas.</p>
          <dl className="mt-8 grid max-w-4xl gap-x-12 gap-y-6 md:grid-cols-2">
            {reading.aspects.map((a) => (
              <div key={a.name}>
                <dt className="font-display text-lg text-zinc-50">{a.name}</dt>
                <dd className="mt-1 leading-relaxed text-zinc-300">{a.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}

type Quotas = { essential: UsageRow; full: UsageRow };

function GenerateAgain({ user, quota, action, label }: { user: CurrentUser; quota: UsageRow; action: () => ReturnType<typeof astralAction>; label: string }) {
  return (
    <div className="max-w-md space-y-4">
      {isPaid(user) && <UsageMeter label={quota.label} used={quota.used} limit={quota.limit} credits={quota.credits} period={quota.period} />}
      <ActionButton action={action} pendingText="Lendo o seu céu, leva até um minuto…" variant="outline">{label}</ActionButton>
    </div>
  );
}

/**
 * As duas profundidades lado a lado (ou só o completo, para quem já leu o essencial).
 * Com cota ou crédito, o botão já escreve a leitura; sem, leva ao pagamento e volta para cá.
 */
function AstralOffers({ user, quotas, hasEssential }: { user: CurrentUser; quotas: Quotas; hasEssential: boolean }) {
  const price = (id: string) => formatCents(priceFor(PRODUCT_BY_ID[id], user));
  const options = [
    !hasEssential && {
      key: "essential",
      title: "Essencial",
      text: "Sol, Lua e ascendente, amor, carreira, sonhos e desafios. Sete partes, o principal do seu mapa.",
      quota: quotas.essential,
      action: astralAction,
      kind: "ASTRAL" as const,
      generateLabel: "Ler o meu mapa essencial",
      productId: "mapa-astral",
    },
    {
      key: "full",
      title: hasEssential ? "Quer o mapa inteiro?" : "Completo",
      text: `${hasEssential ? "O completo traz o que você já leu e mais:" : "Tudo do essencial e mais:"} Mercúrio, Júpiter e Saturno, os nodos lunares, as 12 casas uma a uma e todos os aspectos do seu mapa.`,
      quota: quotas.full,
      action: fullAstralAction,
      kind: "ASTRAL_FULL" as const,
      generateLabel: "Ler o meu mapa completo",
      productId: "mapa-astral-completo",
    },
  ].filter((o) => !!o);

  return (
    <div className="space-y-10">
      <div className={`grid gap-10 ${options.length > 1 ? "md:grid-cols-2 md:gap-0 md:divide-x md:divide-white/[0.08]" : "max-w-xl"}`}>
        {options.map((o, i) => (
          <div key={o.key} className={options.length > 1 ? (i === 0 ? "md:pr-10" : "md:pl-10") : ""}>
            <h3 className="text-3xl">{o.title}</h3>
            <p className="mt-3 leading-relaxed text-zinc-300">{o.text}</p>
            <div className="mt-6 space-y-3">
              {o.quota.available > 0 ? (
                <>
                  {isPaid(user) && <UsageMeter label={o.quota.label} used={o.quota.used} limit={o.quota.limit} credits={o.quota.credits} period={o.quota.period} />}
                  <ActionButton action={o.action} runAfterPayment={o.kind} pendingText="Lendo o seu céu, leva até um minuto…" size="lg">{o.generateLabel}</ActionButton>
                </>
              ) : (
                <BuyButton productId={o.productId} next={NEXT} label={`Ler por ${price(o.productId)}`} variant={o.key === "full" ? "primary" : "outline"} />
              )}
            </div>
          </div>
        ))}
      </div>

      {quotas.full.available === 0 && (
        <div className="max-w-2xl space-y-3">
          <p className="text-zinc-300">
            Ou leve o mapa completo junto com as previsões do seu ano, mês a mês, por {price("mapa-e-ano")}.
            {!isPaid(user) && <> No plano Místico, o mapa completo já vem incluído. <Link href="/precos" className="text-apricot underline underline-offset-4">Ver o plano</Link></>}
          </p>
          <BuyButton productId="mapa-e-ano" next={NEXT} label={`${PRODUCT_BY_ID["mapa-e-ano"].name} por ${price("mapa-e-ano")}`} variant="outline" />
        </div>
      )}
    </div>
  );
}
