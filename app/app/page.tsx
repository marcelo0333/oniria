import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { todayBR, formatDateBR } from "@/lib/dates";
import { moonInfo, phaseAngleOf } from "@/lib/mystic/astro";
import { getSign } from "@/lib/mystic/signs";
import { getHoroscope } from "@/lib/services/horoscope";
import { usageSummary } from "@/lib/usage";
import { effectivePlan, PLANS, isPaid, isTrialing } from "@/lib/plans";
import UpgradeBanner from "@/components/sections/UpgradeBanner";
import ShareButton from "@/components/share/ShareButton";
import { Lock } from "lucide-react";
import type { TarotOutput } from "@/lib/services/readings";
import MoonPhaseArt from "@/components/mystic/MoonPhaseArt";
import { CONSULTATIONS, HIGHLIGHTED, ConsultationRow } from "@/components/home/ConsultationDeck";
import { moonMood } from "@/components/mystic/moon-mood";
import HoroscopeCard from "@/components/mystic/HoroscopeCard";
import TarotView from "@/components/mystic/TarotView";
import { TarotBack } from "@/components/mystic/TarotCard";
import UsageMeter from "@/components/app/UsageMeter";
import ActionButton from "@/components/app/ActionButton";
import { ButtonLink } from "@/components/ui/Button";
import Chevron from "@/components/ui/Chevron";
import { firstUnanswered } from "@/lib/about-you";
import { dailyTarotAction, personalDayAction } from "@/actions/readings";
import { userChart } from "@/lib/services/readings";
import { findPersonalDay, type PersonalDayOutput } from "@/lib/services/personal-day";
import { daySky, type DaySky } from "@/lib/mystic/daily-transits";
import { DaySkyList, PersonalDayView, moonLine } from "@/components/mystic/PersonalDay";

export const metadata: Metadata = { title: "Meu painel" };

function greeting(now: Date) {
  const h = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(now));
  return h < 5 ? "Boa madrugada" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

const Section = ({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) => (
  <section className="pt-10">
    <hr className="horizon-rule mb-8" />
    <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
      <h2 className="text-3xl">{title}</h2>
      {aside}
    </div>
    {children}
  </section>
);

export default async function Dashboard() {
  const user = await requireUser();
  const date = todayBR();
  const sign = getSign(user.sunSign);
  const chart = userChart(user);
  const [horoscope, personalDay, daily, usage, recent] = await Promise.all([
    sign ? getHoroscope(sign.slug, date) : null,
    chart ? findPersonalDay(user.id, date) : null,
    prisma.reading.findFirst({ where: { userId: user.id, kind: "TAROT_DAILY", input: { path: ["date"], equals: date } } }),
    usageSummary(user),
    prisma.dream.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 4, select: { id: true, title: true, createdAt: true, moonPhase: true, interpretation: true } }),
  ]);
  const now = new Date();
  const moon = moonInfo(now);
  const plan = effectivePlan(user);
  const paid = isPaid(user);
  const dreamUsage = usage.find((u) => u.kind === "DREAM")!;
  const lockedDreams = recent.filter((d) => !d.interpretation).length;
  const sky = chart ? daySky(chart, date) : null;

  return (
    <div>
      {/* no celular a Lua fica pequena ao lado da saudação, para os atalhos aparecerem já na primeira tela */}
      <header className="relative pb-2 sm:flex sm:items-center sm:justify-between sm:gap-8 sm:pb-4">
        <MoonPhaseArt phaseAngle={moon.phaseAngle} size={176} className="absolute top-0 right-0 h-24 w-24 sm:static sm:order-2 sm:h-44 sm:w-44" />
        <div className="max-w-xl">
          <p className="pr-28 text-zinc-400 first-letter:uppercase sm:pr-0">{formatDateBR(now, { dateStyle: "full" })}</p>
          <h1 className="mt-2 pr-24 text-4xl sm:pr-0 sm:text-6xl">{greeting(now)}, {user.name.split(" ")[0]}.</h1>
          <p className="mt-3 text-zinc-300 sm:mt-4 sm:text-lg">{moon.phaseName} em {moon.signName}. {moonMood(moon.phaseName)}.</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 sm:mt-7">
            <ButtonLink href="/app/sonhos/novo" size="lg">Contar um sonho</ButtonLink>
            <Link href="/app/tarot" className="text-zinc-200 underline decoration-zinc-500 underline-offset-4 hover:decoration-apricot">Tirar cartas de tarot</Link>
          </div>
        </div>
      </header>

      {!user.onboardedAt && (
        <Link href={`/app/boas-vindas?passo=${firstUnanswered(user)}`} className="group mt-6 flex items-center gap-4 rounded-2xl border border-apricot/30 bg-apricot/[0.06] px-5 py-4">
          <span className="flex-1">
            <span className="block font-display text-lg text-zinc-50 group-hover:text-apricot">Faltam algumas perguntas sobre você</span>
            <span className="block text-sm text-zinc-400">Leva dois minutos e deixa as leituras mais suas.</span>
          </span>
          <Chevron />
        </Link>
      )}

      <nav aria-label="Consultas" className="mt-6">
        <ConsultationRow items={[...HIGHLIGHTED, ...CONSULTATIONS]} />
      </nav>

      {!paid && <div className="mt-8"><UpgradeBanner user={user} headline={lockedDreams > 0 ? `Você tem ${lockedDreams} sonho(s) esperando interpretação` : undefined} /></div>}

      <div className="grid gap-x-12 xl:grid-cols-[1fr_17rem]">
        <Section title="Seu dia" aside={!personalDay && sign && horoscope ? <ShareButton kind="horoscope" params={{ sign: sign.slug }} user={user} label="Postar meu horóscopo" /> : undefined}>
          {personalDay ? (
            <PersonalDayView output={personalDay.output as unknown as PersonalDayOutput} />
          ) : (
            <>
              {sign && horoscope ? (
                <HoroscopeCard sign={sign} content={horoscope} title={sign.name} />
              ) : (
                <p className="text-zinc-300">Informe sua data de nascimento para receber o horóscopo do seu signo todos os dias. <Link href="/app/perfil" className="text-apricot underline underline-offset-4">Completar perfil</Link></p>
              )}
              {sky && <SkyToday sky={sky} canRead={PLANS[plan].limits.personalDay} />}
            </>
          )}
        </Section>

        <aside className="space-y-10 pt-10 xl:pt-[6.5rem]">
          <div>
            <h2 className="mb-1 text-xl">{paid ? "Este mês" : "Sua conta"}</h2>
            <p className="mb-4 text-sm text-zinc-400">{paid ? (isTrialing(user) ? "Teste grátis. Os limites aumentam após a primeira cobrança." : `Plano ${PLANS[plan].name}, renova todo mês.`) : "Plano Grátis"}</p>
            {paid ? (
              <div className="space-y-4">{usage.filter((u) => u.limit > 0).slice(0, 3).map((u) => <UsageMeter key={u.kind} label={u.label} used={u.used} limit={u.limit} credits={u.credits} period={u.period} />)}</div>
            ) : (
              <ul className="space-y-2 text-sm text-zinc-300">
                <li>{dreamUsage.available > 0 ? `${dreamUsage.available} interpretação(ões) disponível(is)` : "Nenhuma interpretação disponível"}</li>
                {lockedDreams > 0 && <li>{lockedDreams} sonho(s) aguardando interpretação</li>}
                <li className="text-zinc-400">Mapa astral e carta do dia personalizada fazem parte do plano Místico.</li>
              </ul>
            )}
          </div>
          <div>
            <h2 className="mb-1 text-xl">Revolução Solar</h2>
            <p className="text-sm leading-relaxed text-zinc-300">O que o céu reserva para você até o próximo aniversário.</p>
            <Link href="/app/revolucao-solar" className="mt-2 inline-block text-sm text-apricot underline underline-offset-4">Ver minha Revolução Solar</Link>
          </div>
        </aside>
      </div>

      <Section title="Carta do dia" aside={daily ? <ShareButton kind="tarot" params={{ id: daily.id }} user={user} label="Postar minha carta" /> : undefined}>
        {daily ? (
          <TarotView
            revealId={daily.id}
            output={daily.output as unknown as TarotOutput}
            lockedNote={!paid && <Link href="/precos" className="inline-flex items-center gap-2 text-sm text-apricot underline underline-offset-4"><Lock className="h-4 w-4" aria-hidden /> A mensagem personalizada desta carta faz parte do plano Místico</Link>}
          />
        ) : (
          <div className="flex flex-col items-center gap-8 sm:flex-row">
            <div className="relative h-44 w-28 shrink-0">
              {[-8, 0, 8].map((r, i) => <div key={r} className="absolute inset-0" style={{ transform: `rotate(${r}deg) translateX(${(i - 1) * 10}px)` }}><TarotBack /></div>)}
            </div>
            <div className="max-w-md text-center sm:text-left">
              <p className="font-display text-2xl text-zinc-50">Uma carta para hoje</p>
              <p className="mt-1 mb-5 text-zinc-400">Pense numa intenção e vire a carta. Ela fica a mesma o dia inteiro.</p>
              <ActionButton action={dailyTarotAction} pendingText="Embaralhando…">Virar a carta do dia</ActionButton>
            </div>
          </div>
        )}
      </Section>

      <Section title="Últimos sonhos" aside={recent.length > 0 ? <Link href="/app/sonhos" className="text-sm text-zinc-300 underline underline-offset-4 hover:text-zinc-50">Ver o diário</Link> : undefined}>
        {recent.length === 0 ? (
          <p className="text-zinc-300">Seu diário está vazio. <Link href="/app/sonhos/novo" className="text-apricot underline underline-offset-4">Conte o sonho de ontem à noite</Link> enquanto ainda lembra.</p>
        ) : (
          <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {recent.map((d) => (
              <li key={d.id}>
                <Link href={`/app/sonhos/${d.id}`} className="group flex items-center gap-4 py-4">
                  {/* a Lua da noite do sonho */}
                  <MoonPhaseArt phaseAngle={phaseAngleOf(d.moonPhase) ?? moon.phaseAngle} size={40} className="shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-display text-xl text-zinc-50 group-hover:text-apricot">
                      {!d.interpretation && <Lock className="h-4 w-4 shrink-0 text-zinc-400" aria-label="Aguardando interpretação" />}
                      <span className="truncate">{d.title}</span>
                    </span>
                    <span className="block text-sm text-zinc-400">{formatDateBR(d.createdAt, { dateStyle: "long" })}{d.moonPhase ? `, ${d.moonPhase}` : ""}</span>
                  </span>
                  <Chevron className="text-zinc-500 group-hover:text-apricot" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

/** Os trânsitos de hoje sobre o mapa da pessoa (calculados, sem IA) e o convite para ler o dia inteiro. */
function SkyToday({ sky, canRead }: { sky: DaySky; canRead: boolean }) {
  return (
    <div className="mt-10">
      <h3 className="text-2xl">No seu mapa hoje</h3>
      <p className="mt-1 mb-4 text-sm text-zinc-400">{moonLine(sky)} Calculado com a sua data, hora e cidade de nascimento.</p>
      <DaySkyList sky={sky} />
      <div className="mt-5">
        {canRead ? (
          <ActionButton action={personalDayAction} pendingText="Lendo o seu mapa…">Ler o meu dia</ActionButton>
        ) : (
          <Link href="/precos" className="inline-flex items-center gap-2 text-sm text-apricot underline underline-offset-4"><Lock className="h-4 w-4" aria-hidden /> O seu dia escrito para o seu mapa faz parte do plano Místico</Link>
        )}
      </div>
    </div>
  );
}
