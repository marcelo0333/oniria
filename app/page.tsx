import type { Metadata } from "next";
import Link from "next/link";
import SiteShell from "@/components/layout/SiteShell";
import Hero from "@/components/sections/Hero";
import Pricing from "@/components/sections/Pricing";
import ProductGrid from "@/components/sections/ProductGrid";
import { ButtonLink } from "@/components/ui/Button";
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

const FOR_DREAMS = [
  ["Interpretação", "Um texto feito para o seu sonho, com os símbolos explicados um a um."],
  ["Duas imagens", "A cena do sonho e a emoção dele, pintadas a partir do que você contou."],
  ["A Lua da noite", "A leitura considera a fase e o signo da Lua quando você sonhou, e o seu mapa."],
  ["Diário", "Seus sonhos guardados num lugar só, para ver os símbolos que se repetem."],
];

const FOR_SKY = [
  ["Mapa astral", "Sol, Lua, Ascendente, planetas, casas e aspectos, com cálculo astronômico."],
  ["Revolução Solar", "O seu ano astrológico, calculado no instante em que o Sol volta ao ponto do seu nascimento."],
  ["Tarot", "Uma carta grátis por dia e tiragens de três cartas para as perguntas que importam."],
  ["Compatibilidade e numerologia", "A química entre dois signos e os números do seu nome e da sua data."],
];

const STEPS = [
  ["Conte o sonho", "Em poucas linhas, o que você viu e o que sentiu."],
  ["O Oniria cruza com o céu", "O relato encontra a Lua daquela noite e o seu signo."],
  ["Leia e guarde", "Interpretação, símbolos e imagens em segundos, salvos no seu diário."],
];

const List = ({ title, items }: { title: string; items: string[][] }) => (
  <div>
    <h3 className="mb-4 text-2xl">{title}</h3>
    <dl className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
      {items.map(([t, d]) => (
        <div key={t} className="py-4">
          <dt className="font-display text-lg text-zinc-50">{t}</dt>
          <dd className="mt-1 text-zinc-400">{d}</dd>
        </div>
      ))}
    </dl>
  </div>
);

export default async function Home() {
  const user = await getCurrentUser();
  const moon = moonInfo(new Date());
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: "Oniria", url: appUrl(), inLanguage: "pt-BR", description: SITE_DESCRIPTION },
      { "@type": "Organization", name: "Oniria", url: appUrl(), logo: `${appUrl()}/icon.svg` },
      {
        "@type": "SoftwareApplication",
        name: "Oniria",
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web",
        offers: [{ "@type": "Offer", price: "0", priceCurrency: "BRL", name: "Grátis" }, { "@type": "Offer", price: "29.90", priceCurrency: "BRL", name: "Místico" }],
      },
    ],
  };
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Hero loggedIn={!!user} moonLabel={moon.label} />

      <section className="mx-auto max-w-6xl px-4" aria-labelledby="como">
        <hr className="horizon-rule mb-10" />
        <h2 id="como" className="mb-8 text-4xl">Como funciona</h2>
        <ol className="grid gap-8 md:grid-cols-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <span className="font-display text-4xl leading-none text-apricot" aria-hidden>{i + 1}</span>
              <div><h3 className="text-xl">{t}</h3><p className="mt-1 text-zinc-400">{d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto mt-28 max-w-6xl px-4" aria-labelledby="recursos">
        <h2 id="recursos" className="max-w-2xl text-4xl">Para os seus sonhos, e para o céu que você carrega.</h2>
        <div className="mt-10 grid gap-12 md:grid-cols-2">
          <List title="Sonhos" items={FOR_DREAMS} />
          <List title="Astrologia e oráculos" items={FOR_SKY} />
        </div>
      </section>

      <section className="mx-auto mt-28 max-w-6xl px-4" aria-labelledby="signos">
        <h2 id="signos" className="text-4xl">Qual é o seu signo?</h2>
        <p className="mt-2 text-zinc-400">Horóscopo do dia, personalidade e compatibilidade para os doze.</p>
        <ul className="mt-8 grid grid-cols-2 border-t border-white/[0.08] sm:grid-cols-3 lg:grid-cols-6">
          {SIGNS.map((s) => (
            <li key={s.slug} className="border-b border-white/[0.08]">
              <Link href={`/signos/${s.slug}`} className="group flex items-center gap-3 py-4 pr-2">
                <span className="font-display text-2xl text-apricot" aria-hidden>{s.glyph}{"\uFE0E"}</span>
                <span className="text-zinc-200 group-hover:text-zinc-50 group-hover:underline group-hover:underline-offset-4">{s.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto mt-28 max-w-6xl px-4" aria-labelledby="planos">
        <h2 id="planos" className="text-4xl">O primeiro sonho é por nossa conta</h2>
        <p className="mt-2 mb-10 text-zinc-400">Depois, o plano Místico libera tudo. Dá para testar grátis e cancelar em um clique.</p>
        <Pricing user={user} />
      </section>

      <section className="mx-auto mt-28 max-w-6xl px-4" aria-labelledby="avulsas">
        <h2 id="avulsas" className="text-4xl">Prefere sem assinatura?</h2>
        <p className="mt-2 mb-10 text-zinc-400">Consultas avulsas, com pagamento único no Pix ou no cartão. O crédito não expira.</p>
        <ProductGrid compact user={user} />
        <p className="mt-6"><Link href="/consultas" className="text-zinc-200 underline underline-offset-4 hover:text-zinc-50">Ver todas as consultas avulsas</Link></p>
      </section>

      <section className="mx-auto mt-28 max-w-6xl px-4 pb-8">
        <hr className="horizon-rule mb-10" />
        <h2 className="max-w-xl text-4xl">Sonhou esta noite? Conte enquanto ainda lembra.</h2>
        <p className="mt-3 text-zinc-400">A conta leva meio minuto e o primeiro sonho sai sem cartão.</p>
        <div className="mt-7"><ButtonLink href={user ? "/app/sonhos/novo" : "/cadastro"} size="lg">Contar meu sonho</ButtonLink></div>
      </section>
    </SiteShell>
  );
}
