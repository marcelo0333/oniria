import type { Metadata } from "next";
import Link from "next/link";
import SiteShell from "@/components/layout/SiteShell";
import QuestionHero from "@/components/home/QuestionHero";
import YearSpotlight from "@/components/home/YearSpotlight";
import LoveSpotlight from "@/components/home/LoveSpotlight";
import DreamSpotlight from "@/components/home/DreamSpotlight";
import Pricing from "@/components/sections/Pricing";
import ProductGrid from "@/components/sections/ProductGrid";
import ConsultationDeck from "@/components/home/ConsultationDeck";
import { getCurrentUser } from "@/lib/auth";
import { SIGNS } from "@/lib/mystic/signs";
import { moonInfo } from "@/lib/mystic/astro";
import { SITE_DESCRIPTION } from "@/lib/constants";
import { appUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "Oniria — Interpretação de sonhos, mapa astral, tarot e horóscopo" },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

/** Consultas que não têm bloco próprio na página (Seu ano e Tarot do amor já aparecem acima). */
const OTHER_PRODUCTS = ["revolucao-solar", "mapa-astral", "sonhos-5"];

function structuredData() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: "Oniria", url: appUrl(), inLanguage: "pt-BR", description: SITE_DESCRIPTION },
      { "@type": "Organization", name: "Oniria", url: appUrl(), logo: `${appUrl()}/icon.svg` },
      {
        "@type": "SoftwareApplication",
        name: "Oniria",
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web",
        offers: [
          { "@type": "Offer", price: "0", priceCurrency: "BRL", name: "Grátis" },
          { "@type": "Offer", price: "29.90", priceCurrency: "BRL", name: "Místico" },
        ],
      },
    ],
  };
}

export default async function Home() {
  const user = await getCurrentUser();
  const moon = moonInfo(new Date());

  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData()) }} />

      <QuestionHero loggedIn={!!user} moon={moon} />

      <YearSpotlight user={user} />

      <div className="mx-auto mt-16 max-w-6xl px-4 sm:mt-28"><hr className="horizon-rule mb-14 sm:mb-20" /></div>
      <LoveSpotlight user={user} />

      <div className="mx-auto mt-16 max-w-6xl px-4 sm:mt-28"><hr className="horizon-rule mb-14 sm:mb-20" /></div>
      <DreamSpotlight loggedIn={!!user} />

      <section className="mx-auto mt-20 max-w-6xl px-4 sm:mt-32" aria-labelledby="mais">
        <h2 id="mais" className="text-4xl">E mais o que você quiser perguntar</h2>
        <div className="mt-8"><ConsultationDeck /></div>
        <p className="mt-5">
          <Link href="/consultas" className="text-zinc-200 underline underline-offset-4 hover:text-zinc-50">Ver os preços de todas as consultas</Link>
        </p>
      </section>

      <section className="mx-auto mt-20 max-w-6xl px-4 sm:mt-28" aria-labelledby="signos">
        <h2 id="signos" className="text-4xl">Qual é o seu signo?</h2>
        <p className="mt-2 text-zinc-400">Horóscopo do dia, personalidade e compatibilidade para os doze.</p>
        <ul className="mt-8 grid grid-cols-4 gap-y-2 sm:grid-cols-6">
          {SIGNS.map((sign) => (
            <li key={sign.slug}>
              <Link href={`/signos/${sign.slug}`} className="group flex flex-col items-center gap-1 rounded-xl py-3 hover:bg-white/[0.04]">
                <span className="font-display text-3xl text-apricot sm:text-4xl" aria-hidden>{sign.glyph}{"\uFE0E"}</span>
                <span className="text-sm text-zinc-300 group-hover:text-zinc-50">{sign.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto mt-20 max-w-6xl px-4 sm:mt-28" aria-labelledby="planos">
        <h2 id="planos" className="text-4xl">Ou tudo isso, todo mês</h2>
        <p className="mt-2 mb-10 text-zinc-400">O plano Místico libera sonhos, mapa, tarot e o tarot do amor. Dá para testar grátis e cancelar em um clique.</p>
        <Pricing user={user} />
      </section>

      <section className="mx-auto mt-28 hidden max-w-6xl px-4 pb-8 sm:block" aria-labelledby="avulsas">
        <h2 id="avulsas" className="text-4xl">Outras consultas sem assinatura</h2>
        <p className="mt-2 mb-10 text-zinc-400">Pagamento único, no Pix ou no cartão. O crédito não expira.</p>
        <ProductGrid compact only={OTHER_PRODUCTS} user={user} />
        <p className="mt-6">
          <Link href="/consultas" className="text-zinc-200 underline underline-offset-4 hover:text-zinc-50">Ver todas as consultas avulsas</Link>
        </p>
      </section>
    </SiteShell>
  );
}
