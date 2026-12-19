import type { Metadata } from "next";
import Link from "next/link";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import { getCurrentUser } from "@/lib/auth";
import { LOVE_SPREADS } from "@/lib/mystic/love-tarot";
import { PRODUCT_BY_ID, formatCents, priceFor } from "@/lib/products";

export const metadata: Metadata = {
  title: "Tarot do amor online: ele pensa em mim? vamos voltar?",
  description: "Tarot do amor com três cartas para a sua pergunta: a primeira carta é grátis. Desbloqueie a leitura completa no Pix.",
  alternates: { canonical: "/tarot-do-amor" },
};

export default async function Page() {
  const user = await getCurrentUser();
  const product = PRODUCT_BY_ID["tarot-amor"];
  const hrefFor = (slug: string) => {
    const target = `/app/tarot-do-amor?tema=${slug}`;
    return user ? target : `/cadastro?next=${encodeURIComponent(target)}`;
  };
  return (
    <SiteShell>
      <PageContainer>
        <header className="max-w-2xl">
          <h1 className="text-5xl sm:text-7xl">Tarot do amor</h1>
          <p className="mt-5 text-xl leading-relaxed text-zinc-200">Escolha a sua pergunta e tire três cartas. A primeira você vê na hora, de graça.</p>
        </header>
        <ul className="mt-12 grid max-w-4xl gap-4 sm:grid-cols-2">
          {LOVE_SPREADS.map((s) => (
            <li key={s.slug}>
              <Link href={hrefFor(s.slug)} className="block rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-5 transition hover:border-apricot/50 hover:bg-apricot/[0.06]">
                <span className="block font-display text-2xl text-zinc-50">{s.question}</span>
                <span className="mt-1 block text-zinc-400">{s.short}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-zinc-400">As outras duas cartas e a leitura completa: {formatCents(priceFor(product, user))} no Pix, ou incluídas no plano Místico.</p>
      </PageContainer>
    </SiteShell>
  );
}
