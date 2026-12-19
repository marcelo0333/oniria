import type { Metadata } from "next";
import Link from "next/link";
import SiteShell from "@/components/layout/SiteShell";
import QuestionHero from "@/components/home/QuestionHero";
import YearSpotlight from "@/components/home/YearSpotlight";
import LoveSpotlight from "@/components/home/LoveSpotlight";
import DreamSpotlight from "@/components/home/DreamSpotlight";
import Pricing from "@/components/sections/Pricing";
import ProductGrid from "@/components/sections/ProductGrid";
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

const EVERYTHING_ELSE = [
  { title: "Mapa do casal", text: "Os dois mapas astrais cruzados. Convide a outra pessoa por link; a pontuação é grátis.", href: "/mapa-do-casal" },
  { title: "Tarot sim ou não", text: "Uma pergunta, uma carta, uma resposta. A carta e a resposta saem de graça.", href: "/tarot-sim-ou-nao" },
  { title: "Baralho cigano", text: "Três das 36 cartas, lidas juntas como uma frase. A primeira é grátis.", href: "/baralho-cigano" },
  { title: "Mapa astral", text: "Essencial ou completo, com as 12 casas, os nodos lunares e todos os aspectos.", href: "/app/mapa-astral" },
  { title: "Revolução Solar", text: "O seu ano astrológico, a partir do instante em que o Sol volta ao ponto do seu nascimento.", href: "/app/revolucao-solar" },
  { title: "Tarot", text: "Uma carta grátis por dia e tiragens de três cartas para qualquer pergunta.", href: "/app/tarot" },
  { title: "Compatibilidade", text: "A química entre dois signos no amor, na amizade, na conversa e no desejo.", href: "/compatibilidade" },
  { title: "Numerologia", text: "Os números do seu nome e da sua data de nascimento.", href: "/app/numerologia" },
  { title: "Fases da Lua", text: "A Lua de hoje e as próximas fases, com o que cada uma pede.", href: "/lua" },
];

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

      <QuestionHero loggedIn={!!user} moonLabel={moon.label} />

      <YearSpotlight user={user} />

      <div className="mx-auto mt-28 max-w-6xl px-4"><hr className="horizon-rule mb-20" /></div>
      <LoveSpotlight user={user} />

      <div className="mx-auto mt-28 max-w-6xl px-4"><hr className="horizon-rule mb-20" /></div>
      <DreamSpotlight loggedIn={!!user} />

      <section className="mx-auto mt-32 max-w-6xl px-4" aria-labelledby="mais">
        <h2 id="mais" className="text-4xl">E mais o que você quiser perguntar</h2>
        <ul className="mt-8 grid border-t border-white/[0.08] sm:grid-cols-2 lg:grid-cols-3">
          {EVERYTHING_ELSE.map((item) => (
            <li key={item.title} className="border-b border-white/[0.08]">
              <Link href={item.href} className="group block py-5 pr-6">
                <span className="font-display text-xl text-zinc-50 group-hover:underline group-hover:decoration-apricot group-hover:underline-offset-4">{item.title}</span>
                <span className="mt-1 block text-zinc-400">{item.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto mt-28 max-w-6xl px-4" aria-labelledby="signos">
        <h2 id="signos" className="text-4xl">Qual é o seu signo?</h2>
        <p className="mt-2 text-zinc-400">Horóscopo do dia, personalidade e compatibilidade para os doze.</p>
        <ul className="mt-8 grid grid-cols-2 border-t border-white/[0.08] sm:grid-cols-3 lg:grid-cols-6">
          {SIGNS.map((sign) => (
            <li key={sign.slug} className="border-b border-white/[0.08]">
              <Link href={`/signos/${sign.slug}`} className="group flex items-center gap-3 py-4 pr-2">
                <span className="font-display text-2xl text-apricot" aria-hidden>{sign.glyph}{"︎"}</span>
                <span className="text-zinc-200 group-hover:text-zinc-50 group-hover:underline group-hover:underline-offset-4">{sign.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto mt-28 max-w-6xl px-4" aria-labelledby="planos">
        <h2 id="planos" className="text-4xl">Ou tudo isso, todo mês</h2>
        <p className="mt-2 mb-10 text-zinc-400">O plano Místico libera sonhos, mapa, tarot e o tarot do amor. Dá para testar grátis e cancelar em um clique.</p>
        <Pricing user={user} />
      </section>

      <section className="mx-auto mt-28 max-w-6xl px-4 pb-8" aria-labelledby="avulsas">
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
