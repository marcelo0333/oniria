import type { Metadata } from "next";
import Link from "next/link";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import { ButtonLink } from "@/components/ui/Button";
import CoupleScores from "@/components/couple/CoupleScores";
import { getCurrentUser } from "@/lib/auth";
import { computeNatalChart } from "@/lib/mystic/astro";
import { synastry } from "@/lib/mystic/synastry";
import { PRODUCT_BY_ID, formatCents, priceFor } from "@/lib/products";

export const metadata: Metadata = {
  title: "Mapa astral do casal (sinastria) online",
  description: "A sinastria de vocês dois: os mapas astrais inteiros cruzados, com atração, emoções, conversa e futuro. Convide a outra pessoa por link. A pontuação é grátis.",
  alternates: { canonical: "/mapa-do-casal" },
};

/** Um casal de exemplo, calculado de verdade, para mostrar a parte grátis. */
const EXAMPLE = {
  first: "Ana",
  second: "Leo",
  synastry: synastry(
    computeNatalChart({ date: "1992-05-14", time: "08:30", latitude: -23.55, longitude: -46.63, timeZone: "America/Sao_Paulo" }),
    computeNatalChart({ date: "1990-11-02", time: "21:10", latitude: -22.91, longitude: -43.17, timeZone: "America/Sao_Paulo" }),
  ),
};

const STEPS = [
  ["Convite por link", "Você manda o link. A outra pessoa preenche a data, a hora e a cidade em que nasceu, sem criar conta. Se você já sabe os dados, preenche você mesmo."],
  ["A pontuação, grátis", "Os dois mapas calculados e cruzados: atração, emoções, conversa e longo prazo, com os encontros mais fortes entre os planetas de vocês."],
  ["A leitura do casal", "O que aproxima, o que sustenta a relação e onde ela pede cuidado, escrito a partir dos aspectos de vocês dois."],
];

export default async function Page() {
  const user = await getCurrentUser();
  const product = PRODUCT_BY_ID["mapa-do-casal"];
  const href = user ? "/app/mapa-do-casal" : `/cadastro?next=${encodeURIComponent("/app/mapa-do-casal")}`;

  return (
    <SiteShell>
      <PageContainer>
        <header className="max-w-2xl">
          <p className="text-zinc-400">Sinastria</p>
          <h1 className="mt-1 text-5xl sm:text-7xl">Mapa do casal</h1>
          <p className="mt-5 text-xl leading-relaxed text-zinc-200">
            Não é a compatibilidade dos signos: são os dois mapas astrais inteiros, cruzados. Como o Sol, a Lua, Vênus e Marte de um conversam com os do outro.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <ButtonLink href={href} size="lg">Fazer o mapa de nós dois</ButtonLink>
            <span className="text-zinc-400">A pontuação é grátis. Leitura completa: {formatCents(priceFor(product, user))}, no Pix.</span>
          </div>
        </header>

        <figure className="mt-20 max-w-5xl">
          <figcaption className="mb-8 text-zinc-400">Um exemplo calculado: {EXAMPLE.first} (Touro) e {EXAMPLE.second} (Escorpião)</figcaption>
          <CoupleScores synastry={EXAMPLE.synastry} first={EXAMPLE.first} second={EXAMPLE.second} />
        </figure>

        <section className="mt-24 max-w-5xl" aria-labelledby="como-funciona">
          <hr className="horizon-rule mb-10" />
          <h2 id="como-funciona" className="text-4xl">Como funciona</h2>
          <ol className="mt-10 grid gap-10 sm:grid-cols-3">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="border-t border-white/10 pt-4">
                <p className="font-display text-lg text-apricot">{i + 1}. {title}</p>
                <p className="mt-2 leading-relaxed text-zinc-300">{text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-12 max-w-2xl leading-relaxed text-zinc-400">
            Os dados da outra pessoa só são usados com a autorização dela, e você pode apagá-los quando quiser. Depois da leitura, dá para criar duas ilustrações do casal, sem usar fotos de ninguém.
            {" "}Só quer saber como os signos combinam? <Link href="/compatibilidade" className="text-zinc-200 underline underline-offset-4 hover:text-zinc-50">Veja a compatibilidade de signos</Link>.
          </p>
        </section>
      </PageContainer>
    </SiteShell>
  );
}
