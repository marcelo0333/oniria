import Link from "next/link";
import TarotCard, { TarotBack } from "@/components/mystic/TarotCard";
import Chevron from "@/components/ui/Chevron";
import type { CurrentUser } from "@/lib/auth";
import { LOVE_SPREADS } from "@/lib/mystic/love-tarot";
import { PRODUCT_BY_ID, formatCents, priceFor } from "@/lib/products";

const LOVERS_CARD_ID = 6; // Os Enamorados

/** Vitrine do tarot do amor: as três cartas como aparecem na tiragem (a primeira aberta) e as perguntas prontas. */
export default function LoveSpotlight({ user }: { user: CurrentUser | null }) {
  const product = PRODUCT_BY_ID["tarot-amor"];
  const linkFor = (slug: string) => (user ? `/app/tarot-do-amor?tema=${slug}` : `/tarot-do-amor`);

  return (
    <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 lg:grid-cols-[auto_1fr]" aria-labelledby="tarot-amor">
      <div className="flex items-end justify-center gap-3" aria-hidden>
        <TarotCard id={LOVERS_CARD_ID} name="Os Enamorados" size="md" delay={300} />
        <div className="aspect-[3/5] w-24 opacity-70"><TarotBack /></div>
        <div className="aspect-[3/5] w-24 opacity-70"><TarotBack /></div>
      </div>

      <div>
        <h2 id="tarot-amor" className="text-5xl sm:text-6xl">Tarot do amor</h2>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-zinc-300">
          Escolha a pergunta e tire três cartas. A primeira você vê na hora, de graça.
        </p>

        <ul className="mt-8 grid border-t border-white/[0.08] sm:grid-cols-2">
          {LOVE_SPREADS.map((spread) => (
            <li key={spread.slug} className="border-b border-white/[0.08]">
              <Link href={linkFor(spread.slug)} className="group flex items-center gap-3 py-4 pr-2">
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-xl text-zinc-50 group-hover:underline group-hover:decoration-apricot group-hover:underline-offset-4">
                    {spread.question}
                  </span>
                  <span className="text-sm text-zinc-400">{spread.short}</span>
                </span>
                <Chevron className="text-zinc-500 group-hover:text-apricot" />
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-5 text-zinc-400">
          As outras duas cartas e a leitura completa: {formatCents(priceFor(product, user))} no Pix, ou incluídas no plano Místico.
        </p>
      </div>
    </section>
  );
}
