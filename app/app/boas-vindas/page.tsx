import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { todayBR } from "@/lib/dates";
import { firstUnanswered, hasSomeone, isStep, STEPS, type StepSlug } from "@/lib/about-you";
import { listPartners } from "@/lib/services/couple";
import OnboardingStep from "@/components/app/OnboardingStep";
import Glyph, { type GlyphName } from "@/components/mystic/Glyph";
import { ButtonLink } from "@/components/ui/Button";
import Chevron from "@/components/ui/Chevron";
import BigThree from "@/components/mystic/BigThree";
import { bigThreeOf, type BigThree as Signs } from "@/lib/quiz";

export const metadata: Metadata = { title: "Boas-vindas" };

/** Por que perguntamos: a pessoa vê o que ganha com cada resposta. */
const WHY: Record<StepSlug, string> = {
  voce: "Para as leituras falarem com você do jeito certo.",
  nascimento: "É a base do seu mapa astral, do horóscopo do seu signo e do Seu 2027. Com a hora, o ascendente e as casas ficam exatos.",
  amor: "O tarot do amor e o mapa do casal partem daqui.",
  focos: "Seu dia, o tarot e o Seu 2027 dão mais espaço a esses temas.",
  sonhos: "A interpretação passa a considerar o que você costuma sonhar.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ passo?: string }> }) {
  const user = await requireUser();
  const { passo } = await searchParams;

  if (passo === "pronto") {
    const partners = await listPartners(user.id);
    const signs = user.birthDate ? bigThreeOf({ ...user, birthDate: user.birthDate }) : null;
    return <Done name={user.name.split(" ")[0]} signs={signs} hasPartner={hasSomeone(user.loveStatus) && partners.length > 0} />;
  }

  const step = isStep(passo) ? passo : firstUnanswered(user);
  const index = STEPS.findIndex((s) => s.slug === step);
  const partner = step === "amor" ? (await listPartners(user.id))[0] : undefined;

  return (
    <div className="mx-auto max-w-xl pt-2 sm:pt-8">
      <Progress current={index} />
      {/* a key refaz a pergunta inteira a cada passo: ela entra suave e não leva estado de um para o outro */}
      <section key={step} className="question page-arrive mt-8">
        <h1 className="text-4xl leading-tight sm:text-5xl">{STEPS[index].title}</h1>
        <p className="question-hint mt-3 mb-8 text-zinc-400 sm:text-lg">{WHY[step]}</p>
        <OnboardingStep
          step={step}
          isLast={index === STEPS.length - 1}
          today={todayBR()}
          partnerName={partner?.name ?? null}
          answers={{
            name: user.name,
            treatment: user.treatment,
            fullName: user.fullName,
            birthDate: user.birthDate,
            birthTime: user.birthTime,
            birthPlace: user.birthPlace,
            birthLat: user.birthLat,
            birthLon: user.birthLon,
            birthTz: user.birthTz,
            loveStatus: user.loveStatus,
            lifeFocus: user.lifeFocus,
            dreamRecall: user.dreamRecall,
            recurringDreams: user.recurringDreams,
            dreamThemes: user.dreamThemes,
          }}
        />
      </section>
    </div>
  );
}

/** "Passo 2 de 5" e uma barra com um traço por passo. Os passos já vistos viram links. */
function Progress({ current }: { current: number }) {
  return (
    <nav aria-label="Passos">
      <p className="text-sm text-zinc-400">Passo {current + 1} de {STEPS.length}</p>
      <ol className="mt-3 flex gap-1.5">
        {STEPS.map((s, i) => {
          const bar = <span className={`block h-1 rounded-full transition-colors duration-700 ${i <= current ? "bg-apricot" : "bg-white/12"}`} />;
          return (
            <li key={s.slug} className="flex-1">
              {i < current ? <Link href={`/app/boas-vindas?passo=${s.slug}`} aria-label={`Voltar para: ${s.title}`} className="block py-2">{bar}</Link> : <span className="block py-2" aria-current={i === current ? "step" : undefined}>{bar}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Fim da trilha (e chegada de quem fez o questionário de /descobrir): o retrato e o que já dá para abrir. */
function Done({ name, signs, hasPartner }: { name: string; signs: Signs | null; hasPartner: boolean }) {
  const hasBirth = !!signs;
  const next: { glyph: GlyphName; title: string; text: string; href: string }[] = [
    { glyph: "sonho", title: "Contar um sonho", text: "A primeira interpretação já leva em conta o que você contou.", href: "/app/sonhos/novo" },
    ...(hasBirth ? [{ glyph: "mapa" as const, title: "Seu mapa astral", text: "Sol, Lua, ascendente e o que eles dizem de você.", href: "/app/mapa-astral" }] : []),
    ...(hasPartner ? [{ glyph: "casal" as const, title: "Mapa do casal", text: "A pessoa que você cadastrou já está lá.", href: "/app/mapa-do-casal" }] : []),
    { glyph: "tarot", title: "Tirar cartas de tarot", text: "Três cartas para o que estiver na sua cabeça.", href: "/app/tarot" },
  ];

  return (
    <div className="mx-auto max-w-xl pt-2 sm:pt-8">
      <h1 className="text-4xl leading-tight sm:text-5xl">Pronto, {name}.</h1>
      <p className="mt-3 text-zinc-400 sm:text-lg">Daqui para a frente, as leituras partem do que você contou. Dá para mudar as respostas quando quiser, no seu perfil.</p>
      {signs && (
        <section className="mt-10">
          <h2 className="mb-6 text-3xl">O seu retrato</h2>
          <BigThree {...signs} />
        </section>
      )}
      <h2 className="mt-14 text-3xl">Por onde seguir</h2>
      <ul className="mt-6 divide-y divide-white/10 border-y border-white/10">
        {next.map((n) => (
          <li key={n.href}>
            <Link href={n.href} className="group flex items-center gap-4 py-4">
              <Glyph name={n.glyph} className="h-10 w-10 shrink-0 text-apricot" />
              <span className="flex-1">
                <span className="block font-display text-xl text-zinc-50 group-hover:text-apricot">{n.title}</span>
                <span className="block text-sm text-zinc-400">{n.text}</span>
              </span>
              <Chevron />
            </Link>
          </li>
        ))}
      </ul>
      <ButtonLink href="/app" variant="ghost" className="mt-8">Ir para o painel</ButtonLink>
    </div>
  );
}
