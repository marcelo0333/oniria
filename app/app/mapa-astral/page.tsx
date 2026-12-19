import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { latestAstralReading, userChart, type AstralOutput } from "@/lib/services/readings";
import { usageSummary } from "@/lib/usage";
import ChartView from "@/components/mystic/ChartView";
import { ButtonLink } from "@/components/ui/Button";
import ActionButton from "@/components/app/ActionButton";
import UsageMeter from "@/components/app/UsageMeter";
import { astralAction } from "@/actions/readings";
import Paywall from "@/components/sections/Paywall";
import ShareButton from "@/components/share/ShareButton";
import { isPaid } from "@/lib/plans";
import { formatDateBR } from "@/lib/dates";

export const metadata: Metadata = { title: "Mapa astral" };

const SECTIONS: [keyof AstralOutput["reading"], string, string][] = [
  ["sun", "Sua essência", "Sol"], ["moon", "Suas emoções", "Lua"], ["ascendant", "Como você chega", "Ascendente"],
  ["love", "Amor e vínculos", "Vênus e casa 7"], ["career", "Carreira e propósito", "Meio do Céu"], ["dreams", "Sonhos e inconsciente", "Netuno e casa 12"], ["challenges", "Desafios e crescimento", "Saturno"],
];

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

  const [latest, usage] = await Promise.all([latestAstralReading(user.id), usageSummary(user)]);
  const astral = usage.find((u) => u.kind === "ASTRAL")!;
  const reading = (latest?.output as unknown as AstralOutput | undefined)?.reading;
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
        <h2 className="text-4xl">A leitura do seu mapa</h2>
        <p className="mt-2 text-zinc-400">Escrita a partir das suas posições exatas{latest ? `, em ${formatDateBR(latest.createdAt, { dateStyle: "long" })}` : ""}.</p>

        {reading && (
          <div className="mt-8">
            <p className="max-w-2xl whitespace-pre-line text-xl leading-relaxed text-zinc-50">{reading.summary}</p>
            <div className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2">
              {SECTIONS.filter(([key]) => reading[key]).map(([key, title, source]) => (
                <section key={key}>
                  <h3 className="text-2xl">{title}</h3>
                  <p className="mb-2 text-sm text-apricot">{source}</p>
                  <p className="whitespace-pre-line leading-relaxed text-zinc-300">{reading[key]}</p>
                </section>
              ))}
            </div>
          </div>
        )}

        <div className="mt-10 max-w-md">
          {astral.available > 0 ? (
            <div className="space-y-4">
              {isPaid(user) && <UsageMeter label={astral.label} used={astral.used} limit={astral.limit} credits={astral.credits} period={astral.period} />}
              <ActionButton action={astralAction} pendingText="Lendo o seu céu, leva até 30 segundos…">{reading ? "Escrever uma nova leitura" : "Ler o meu mapa"}</ActionButton>
            </div>
          ) : !reading ? (
            <Paywall
              user={user}
              kind="ASTRAL"
              next="/app/mapa-astral"
              title="Sua leitura completa está a um passo"
              subtitle="Essência, emoções, amor, carreira, sonhos e desafios, a partir das suas posições exatas."
              preview={<div className="space-y-5">{SECTIONS.map(([, t]) => <div key={t}><p className="mb-2 font-display text-zinc-100">{t}</p><div className="space-y-2">{[1, 2].map((i) => <div key={i} className="h-3 rounded bg-zinc-500/40" style={{ width: `${92 - i * 12}%` }} />)}</div></div>)}</div>}
            />
          ) : null}
        </div>
      </section>
    </div>
  );
}
