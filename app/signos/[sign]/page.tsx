import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import HoroscopeCard from "@/components/mystic/HoroscopeCard";
import { ButtonLink } from "@/components/ui/Button";
import { SIGNS, SIGN_BY_SLUG } from "@/lib/mystic/signs";
import { compatibility } from "@/lib/mystic/compat";
import { getHoroscope } from "@/lib/services/horoscope";
import { todayBR, formatDateBR } from "@/lib/dates";
import ShareButton from "@/components/share/ShareButton";
import { getCurrentUser } from "@/lib/auth";

// Horóscopo do dia + sessão no header: renderizado sob demanda (o horóscopo fica em cache no banco).
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ sign: string }> }): Promise<Metadata> {
  const s = SIGN_BY_SLUG[(await params).sign];
  if (!s) return {};
  return {
    title: `Horóscopo de ${s.name} hoje, características e compatibilidade`,
    description: `Horóscopo do dia de ${s.name} (${s.glyph}): amor, trabalho e energia. Veja também personalidade, pontos fortes, compatibilidade e o signo ${s.name} no amor e na carreira.`,
    alternates: { canonical: `/signos/${s.slug}` },
  };
}

export default async function Page({ params }: { params: Promise<{ sign: string }> }) {
  const sign = SIGN_BY_SLUG[(await params).sign];
  if (!sign) notFound();
  const date = todayBR();
  const horoscope = await getHoroscope(sign.slug, date);
  const best = SIGNS.filter((s) => s.slug !== sign.slug)
    .map((s) => ({ s, score: compatibility(sign.slug, s.slug).score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return (
    <SiteShell>
      <PageContainer narrow>
        <nav className="mb-6 text-zinc-400"><Link href="/signos" className="underline underline-offset-4 hover:text-zinc-100">Todos os signos</Link></nav>
        <header className="mb-10 flex items-center gap-6">
          <span className="font-display text-8xl leading-none text-apricot" aria-hidden>{sign.glyph}{"\uFE0E"}</span>
          <div>
            <h1 className="text-5xl sm:text-6xl">{sign.name}</h1>
            <p className="mt-2 text-zinc-300">{sign.symbol}, signo de {sign.element.toLowerCase()} e {sign.modality.toLowerCase()}, regido por {sign.ruler}.</p>
          </div>
        </header>

        <p className="mb-4 text-zinc-400 first-letter:uppercase">{formatDateBR(date, { dateStyle: "full" })}</p>
        <HoroscopeCard sign={sign} content={horoscope} title={`Hoje para ${sign.name}`} />
        <div className="mt-5"><ShareButton kind="horoscope" params={{ sign: sign.slug }} user={await getCurrentUser()} label="Compartilhar o horóscopo" /></div>

        <article className="mt-14 space-y-12">
          <section>
            <hr className="horizon-rule mb-8" />
            <h2 className="mb-3 text-3xl">Quem é {sign.name}</h2>
            <p className="text-lg leading-relaxed text-zinc-200">{sign.description}</p>
            <p className="mt-3 italic text-zinc-400">{sign.keywords.join(", ")}.</p>
          </section>
          <div className="grid gap-10 sm:grid-cols-2">
            <section><h2 className="mb-3 text-2xl">Pontos fortes</h2><ul className="space-y-1.5 text-zinc-300">{sign.strengths.map((x) => <li key={x}>{x}</li>)}</ul></section>
            <section><h2 className="mb-3 text-2xl">Pontos de atenção</h2><ul className="space-y-1.5 text-zinc-300">{sign.shadows.map((x) => <li key={x}>{x}</li>)}</ul></section>
          </div>
          <div className="grid gap-10 sm:grid-cols-2">
            <section><h2 className="mb-3 text-2xl">{sign.name} no amor</h2><p className="leading-relaxed text-zinc-300">{sign.love}</p></section>
            <section><h2 className="mb-3 text-2xl">{sign.name} na carreira</h2><p className="leading-relaxed text-zinc-300">{sign.career}</p></section>
          </div>
          <section>
            <h2 className="mb-3 text-2xl">Combina mais com</h2>
            <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {best.map(({ s, score }) => (
                <li key={s.slug}>
                  <Link href={`/compatibilidade/${sign.slug}/${s.slug}`} className="group flex items-baseline justify-between py-3">
                    <span className="flex items-baseline gap-3 text-zinc-200 group-hover:text-zinc-50"><span className="font-display text-xl text-apricot" aria-hidden>{s.glyph}{"\uFE0E"}</span>{s.name}</span>
                    <span className="font-display text-xl text-zinc-50">{score}%</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </article>

        <section className="mt-16">
          <hr className="horizon-rule mb-8" />
          <h2 className="text-3xl">Quer ir além do signo solar?</h2>
          <p className="mt-2 max-w-lg text-zinc-300">Calcule o seu mapa astral com Lua, Ascendente e planetas, e entenda os seus sonhos com a ajuda do céu.</p>
          <div className="mt-6"><ButtonLink href="/cadastro">Criar conta grátis</ButtonLink></div>
        </section>
      </PageContainer>
    </SiteShell>
  );
}
