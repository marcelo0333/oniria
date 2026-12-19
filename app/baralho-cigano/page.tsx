import type { Metadata } from "next";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import { ButtonLink } from "@/components/ui/Button";
import GypsyCard from "@/components/mystic/GypsyCard";
import { getCurrentUser } from "@/lib/auth";
import { GYPSY_BY_NUMBER, GYPSY_DECK, GYPSY_POSITIONS } from "@/lib/mystic/gypsy";
import { PRODUCT_BY_ID, formatCents, priceFor } from "@/lib/products";

export const metadata: Metadata = {
  title: "Baralho cigano online: tiragem e significado das 36 cartas",
  description: "Tire três cartas do baralho cigano para a sua pergunta: a primeira é grátis. E o significado de cada uma das 36 cartas, do Cavaleiro à Cruz.",
  alternates: { canonical: "/baralho-cigano" },
};

/** Tiragem de exemplo: O Coração, A Chave e O Sol, lidas juntas. */
const EXAMPLE = [24, 33, 31].map((number, i) => ({ card: GYPSY_BY_NUMBER[number], position: GYPSY_POSITIONS[i] }));

export default async function Page() {
  const user = await getCurrentUser();
  const product = PRODUCT_BY_ID["baralho-cigano"];
  const href = user ? "/app/baralho-cigano" : `/cadastro?next=${encodeURIComponent("/app/baralho-cigano")}`;

  return (
    <SiteShell>
      <PageContainer>
        <header className="max-w-2xl">
          <p className="text-zinc-400">Lenormand</p>
          <h1 className="mt-1 text-5xl sm:text-7xl">Baralho cigano</h1>
          <p className="mt-5 text-xl leading-relaxed text-zinc-200">
            Escreva a sua pergunta e tire três cartas. No baralho cigano elas se leem juntas, como uma frase: uma carta muda o sentido da outra.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <ButtonLink href={href} size="lg">Tirar as cartas</ButtonLink>
            <span className="text-zinc-400">A primeira carta é grátis. Leitura das três: {formatCents(priceFor(product, user))}, no Pix.</span>
          </div>
        </header>

        <figure className="mt-20 max-w-4xl">
          <figcaption className="mb-8 text-zinc-400">Um exemplo, para “Esse relacionamento vai dar certo?”</figcaption>
          {/* As três cartas ficam lado a lado também no celular: é uma frase, lida da esquerda para a direita. */}
          <ol className="grid grid-cols-3 gap-3 sm:gap-6">
            {EXAMPLE.map(({ card, position }, i) => (
              <li key={card.number} className="flex flex-col items-center text-center">
                <p className="mb-3 min-h-10 font-display text-sm leading-tight text-zinc-400 sm:min-h-0 sm:text-lg">{position}</p>
                <GypsyCard number={card.number} name={card.name} inset={card.inset} size="sm" className="sm:w-32" delay={200 + i * 300} />
                <p className="mt-4 font-display text-base text-zinc-50 sm:text-xl">{card.name}</p>
                <p className="text-xs italic text-zinc-400 sm:text-sm">{card.keywords.join(", ")}</p>
              </li>
            ))}
          </ol>
          <p className="mx-auto mt-10 max-w-2xl text-center text-lg leading-relaxed text-zinc-200">
            Lidas juntas: um sentimento verdadeiro (o Coração) encontra a saída para o que travava (a Chave) e termina em clareza (o Sol). Um sim.
          </p>
        </figure>

        <section className="mt-24" aria-labelledby="cartas">
          <hr className="horizon-rule mb-10" />
          <h2 id="cartas" className="text-4xl">O significado das 36 cartas</h2>
          <p className="mt-2 max-w-2xl text-zinc-400">O sentido de cada carta sozinha. Numa tiragem, ele muda conforme as cartas ao lado.</p>
          <dl className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {GYPSY_DECK.map((card) => (
              <div key={card.number}>
                <dt className="font-display text-xl text-zinc-50">
                  <span className="text-apricot">{card.number}.</span> {card.name}
                </dt>
                <dd className="mt-1">
                  <span className="block text-sm italic text-zinc-400">{card.keywords.join(", ")}</span>
                  <span className="mt-1 block leading-relaxed text-zinc-300">{card.meaning}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </PageContainer>
    </SiteShell>
  );
}
