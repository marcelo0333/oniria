import Link from "next/link";
import NightScene from "@/components/home/NightScene";
import Glyph, { type GlyphName } from "@/components/mystic/Glyph";
import Chevron from "@/components/ui/Chevron";
import { FORECAST_YEAR } from "@/lib/mystic/year";
import { PRODUCTS, formatCents } from "@/lib/products";

type Question = {
  question: string;
  glyph: GlyphName;
  /** o que a pessoa recebe de graça ao clicar */
  freePart: string;
  hrefLoggedIn: string;
  hrefVisitor: string;
};

const QUESTIONS: Question[] = [
  {
    question: `O que ${FORECAST_YEAR} guarda para mim?`,
    glyph: "ano",
    freePart: "A prévia do seu céu é grátis",
    hrefLoggedIn: "/app/seu-ano",
    hrefVisitor: "/seu-ano",
  },
  {
    question: "Essa pessoa pensa em mim?",
    glyph: "amor",
    freePart: "A primeira carta é grátis",
    hrefLoggedIn: "/app/tarot-do-amor",
    hrefVisitor: "/tarot-do-amor",
  },
  {
    question: "O que o meu sonho quis dizer?",
    glyph: "sonho",
    freePart: "O primeiro sonho é grátis",
    hrefLoggedIn: "/app/sonhos/novo",
    hrefVisitor: "/cadastro",
  },
];

/** Menor preço do catálogo avulso, para o “a partir de” da abertura. */
const cheapestPrice = formatCents(Math.min(...PRODUCTS.map((p) => p.amount)));

/**
 * Abertura do site: a Lua desta noite sobre o mar e as perguntas que as pessoas trazem,
 * cada uma levando direto ao produto que responde.
 */
export default function QuestionHero({ loggedIn, moon }: { loggedIn: boolean; moon: { label: string; phaseAngle: number } }) {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-2 px-4 pt-4 pb-14 sm:pt-12 sm:pb-20 lg:grid-cols-[1.3fr_1fr] lg:gap-12">
      <h1 className="sr-only">Oniria: previsões {FORECAST_YEAR}, tarot do amor e interpretação de sonhos</h1>

      <figure className="lg:order-2">
        <NightScene phaseAngle={moon.phaseAngle} />
        <figcaption className="-mt-2 text-center text-sm text-zinc-400">
          Esta noite: <Link href="/lua" className="text-zinc-200 underline underline-offset-4">{moon.label}</Link>
        </figcaption>
      </figure>

      <div>
        <ul className="mt-6 border-b border-white/[0.08] lg:mt-0">
          {QUESTIONS.map((q) => (
            <li key={q.question} className="border-t border-white/[0.08]">
              <Link href={loggedIn ? q.hrefLoggedIn : q.hrefVisitor} className="group flex items-center gap-4 py-5 sm:gap-6 sm:py-7">
                <Glyph name={q.glyph} className="h-10 w-10 shrink-0 text-apricot sm:h-14 sm:w-14" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[1.65rem] leading-[1.15] text-zinc-50 decoration-apricot decoration-2 underline-offset-8 group-hover:underline sm:text-5xl">
                    {q.question}
                  </span>
                  <span className="mt-1.5 block text-sm text-zinc-400 group-hover:text-apricot sm:text-base">{q.freePart}</span>
                </span>
                <Chevron className="text-zinc-500 group-hover:text-apricot" />
              </Link>
            </li>
          ))}
        </ul>

        {!loggedIn && (
          <Link href="/descobrir" className="group mt-5 flex items-center gap-3 text-zinc-200">
            <span className="flex-1 sm:text-lg">
              Ou comece por você: <span className="text-apricot underline underline-offset-4">descubra seu Sol, Lua e ascendente</span>, grátis, em seis perguntas.
            </span>
            <Chevron className="text-zinc-500 group-hover:text-apricot" />
          </Link>
        )}

        <p className="mt-6 max-w-2xl leading-relaxed text-zinc-300 sm:mt-8 sm:text-lg">
          Tarot, astrologia e sonhos, lidos com o seu mapa astral. O começo é sempre grátis; o resto sai no Pix, a partir de {cheapestPrice}.
        </p>
      </div>
    </section>
  );
}
