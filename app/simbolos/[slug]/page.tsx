import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import { ButtonLink } from "@/components/ui/Button";
import { DREAM_SYMBOLS, SYMBOL_BY_SLUG } from "@/lib/mystic/symbols";
import { appUrl } from "@/lib/site";
import ShareButton from "@/components/share/ShareButton";
import { getCurrentUser } from "@/lib/auth";

export function generateStaticParams() {
  return DREAM_SYMBOLS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = SYMBOL_BY_SLUG[(await params).slug];
  if (!s) return {};
  return { title: `${s.title}: significado e interpretação`, description: `${s.summary} Veja os significados simbólicos e psicológicos de ${s.title.toLowerCase()}.`, alternates: { canonical: `/simbolos/${s.slug}` } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const s = SYMBOL_BY_SLUG[(await params).slug];
  if (!s) notFound();
  const others = DREAM_SYMBOLS.filter((x) => x.slug !== s.slug).slice(0, 6);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `${s.title}: significado e interpretação`,
    description: s.summary,
    mainEntityOfPage: `${appUrl()}/simbolos/${s.slug}`,
    inLanguage: "pt-BR",
  };
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageContainer narrow>
        <nav className="mb-6 text-zinc-400"><Link href="/simbolos" className="underline underline-offset-4 hover:text-zinc-100">Todos os símbolos</Link></nav>
        <h1 className="text-5xl sm:text-6xl">{s.title}</h1>
        <p className="mt-4 text-xl leading-relaxed text-zinc-200">{s.summary}</p>
        <div className="mt-5"><ShareButton kind="symbol" params={{ slug: s.slug }} user={await getCurrentUser()} label="Compartilhar" /></div>
        <article className="mt-12 space-y-12">
          <section><hr className="horizon-rule mb-8" /><h2 className="mb-4 text-3xl">O que pode significar</h2><ul className="space-y-3 text-lg leading-relaxed text-zinc-300">{s.meanings.map((m) => <li key={m}>{m}</li>)}</ul></section>
          <section><h2 className="mb-4 text-3xl">O olhar da psicologia</h2><p className="text-lg leading-relaxed text-zinc-300">{s.psychological}</p></section>
          <section><h2 className="mb-4 text-3xl">Para pensar</h2><ul className="space-y-2 font-display text-xl text-zinc-100">{s.ask.map((q) => <li key={q}>{q}</li>)}</ul></section>
          <section>
            <hr className="horizon-rule mb-8" />
            <h2 className="text-3xl">E o seu sonho, o que quis dizer?</h2>
            <p className="mt-2 max-w-lg text-zinc-300">Cada sonho é único. Conte o seu e receba uma leitura feita para ele, com imagens e a Lua daquela noite.</p>
            <div className="mt-6"><ButtonLink href="/cadastro">Contar meu sonho</ButtonLink></div>
          </section>
        </article>
        <section className="mt-14"><h2 className="mb-3 text-xl">Veja também</h2><p className="leading-loose text-zinc-300">{others.map((o, i) => <span key={o.slug}>{i > 0 && ", "}<Link href={`/simbolos/${o.slug}`} className="underline decoration-zinc-600 underline-offset-4 hover:text-zinc-50 hover:decoration-apricot">{o.title}</Link></span>)}</p></section>
        <p className="mt-8 text-xs text-zinc-500">Conteúdo para entretenimento e autoconhecimento.</p>
      </PageContainer>
    </SiteShell>
  );
}
