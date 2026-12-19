import type { Metadata } from "next";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import { ButtonLink } from "@/components/ui/Button";
import TarotCard from "@/components/mystic/TarotCard";
import { getCurrentUser } from "@/lib/auth";
import { MAJOR_ARCANA } from "@/lib/mystic/tarot";
import { ANSWER_LABEL, yesNoAnswer } from "@/lib/mystic/yes-no";
import { PRODUCT_BY_ID, formatCents, priceFor } from "@/lib/products";

export const metadata: Metadata = {
  title: "Tarot sim ou não online e grátis",
  description: "Faça uma pergunta de sim ou não e tire uma carta do tarot: a carta e a resposta saem de graça. Veja o que cada Arcano Maior responde, de pé e invertido.",
  alternates: { canonical: "/tarot-sim-ou-nao" },
};

const SUN = MAJOR_ARCANA[19];

export default async function Page() {
  const user = await getCurrentUser();
  const product = PRODUCT_BY_ID["tarot-sim-ou-nao"];
  const target = "/app/tarot#sim-ou-nao";
  const href = user ? target : `/cadastro?next=${encodeURIComponent(target)}`;

  return (
    <SiteShell>
      <PageContainer>
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_auto]">
          <header className="max-w-2xl">
            <p className="text-zinc-400">Arcanos Maiores</p>
            <h1 className="mt-1 text-5xl sm:text-7xl">Tarot sim ou não</h1>
            <p className="mt-5 text-xl leading-relaxed text-zinc-200">Uma pergunta fechada, uma carta, uma resposta. A carta e a resposta saem na hora, de graça.</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <ButtonLink href={href} size="lg">Fazer a minha pergunta</ButtonLink>
              <span className="text-zinc-400">Quer saber o porquê? A leitura da carta para a sua pergunta: {formatCents(priceFor(product, user))}.</span>
            </div>
          </header>
          <figure className="flex items-center gap-8 justify-self-center">
            <TarotCard id={SUN.id} name={SUN.name} size="lg" />
            <figcaption>
              <p className="text-zinc-400">Devo aceitar a proposta?</p>
              <p className="font-display text-7xl text-apricot">Sim.</p>
              <p className="mt-1 text-zinc-300">{SUN.name}</p>
            </figcaption>
          </figure>
        </div>

        <section className="mt-24 max-w-4xl" aria-labelledby="respostas">
          <hr className="horizon-rule mb-10" />
          <h2 id="respostas" className="text-4xl">O que cada carta responde</h2>
          <p className="mt-2 max-w-2xl text-zinc-400">A resposta tradicional dos 22 Arcanos Maiores. Invertida, a carta enfraquece a resposta: o sim vira talvez, e o não também perde força.</p>
          <table className="mt-10 w-full text-left">
            <thead className="text-sm text-zinc-400">
              <tr className="border-b border-white/[0.08]">
                <th scope="col" className="py-3 font-normal">Carta</th>
                <th scope="col" className="py-3 font-normal">De pé</th>
                <th scope="col" className="py-3 font-normal">Invertida</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {MAJOR_ARCANA.map((card) => (
                <tr key={card.id}>
                  <th scope="row" className="py-3 pr-4 font-display text-lg font-normal text-zinc-50">{card.name}</th>
                  <td className="py-3 pr-4 text-zinc-200">{ANSWER_LABEL[yesNoAnswer(card.id, false)]}</td>
                  <td className="py-3 text-zinc-400">{ANSWER_LABEL[yesNoAnswer(card.id, true)]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </PageContainer>
    </SiteShell>
  );
}
