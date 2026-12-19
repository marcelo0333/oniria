import Link from "next/link";
import { FORECAST_YEAR } from "@/lib/mystic/year";
import { PRODUCTS, formatCents } from "@/lib/products";

type Question = {
  question: string;
  /** o que a pessoa recebe de graça ao clicar */
  freePart: string;
  hrefLoggedIn: string;
  hrefVisitor: string;
};

const QUESTIONS: Question[] = [
  {
    question: `O que ${FORECAST_YEAR} guarda para mim?`,
    freePart: "A prévia do seu céu é grátis",
    hrefLoggedIn: "/app/seu-ano",
    hrefVisitor: "/seu-ano",
  },
  {
    question: "Essa pessoa pensa em mim?",
    freePart: "A primeira carta é grátis",
    hrefLoggedIn: "/app/tarot-do-amor",
    hrefVisitor: "/tarot-do-amor",
  },
  {
    question: "O que o meu sonho quis dizer?",
    freePart: "O primeiro sonho é grátis",
    hrefLoggedIn: "/app/sonhos/novo",
    hrefVisitor: "/cadastro",
  },
];

/** Menor preço do catálogo avulso, para o “a partir de” da abertura. */
const cheapestPrice = formatCents(Math.min(...PRODUCTS.map((p) => p.amount)));

/**
 * Abertura do site: as perguntas que as pessoas trazem, grandes, cada uma levando direto ao produto que responde.
 * É o único elemento chamativo da página; o resto fica quieto.
 */
export default function QuestionHero({ loggedIn, moonLabel }: { loggedIn: boolean; moonLabel: string }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-14 pb-20 sm:pt-20">
      <h1 className="sr-only">Oniria: previsões {FORECAST_YEAR}, tarot do amor e interpretação de sonhos</h1>

      <ul className="border-b border-white/[0.08]">
        {QUESTIONS.map((q) => (
          <li key={q.question} className="border-t border-white/[0.08]">
            <Link
              href={loggedIn ? q.hrefLoggedIn : q.hrefVisitor}
              className="group flex flex-col gap-2 py-7 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8"
            >
              <span className="font-display text-4xl leading-[1.1] text-zinc-50 decoration-apricot decoration-2 underline-offset-[10px] group-hover:underline sm:text-6xl">
                {q.question}
              </span>
              <span className="shrink-0 text-zinc-400 group-hover:text-apricot">{q.freePart}</span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-8 max-w-2xl text-lg leading-relaxed text-zinc-300">
        Tarot, astrologia e sonhos, lidos com o seu mapa astral. O começo é sempre grátis; o resto sai no Pix, a partir de {cheapestPrice}.
      </p>
      <p className="mt-3 text-sm text-zinc-400">
        Esta noite: <Link href="/lua" className="text-zinc-200 underline underline-offset-4">{moonLabel}</Link>.
      </p>
    </section>
  );
}
