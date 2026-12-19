import Link from "next/link";
import Glyph, { type GlyphName } from "@/components/mystic/Glyph";
import { FORECAST_YEAR } from "@/lib/mystic/year";

type Consultation = {
  title: string;
  glyph: GlyphName;
  /** frase curta, para caber na carta do celular */
  short: string;
  /** frase completa, mostrada a partir do tablet */
  text: string;
  href: string;
  /** para quem já está logado: direto na ferramenta, em vez da página de apresentação */
  appHref?: string;
};

export const CONSULTATIONS: Consultation[] = [
  { title: "Mapa do casal", glyph: "casal", short: "Os dois mapas astrais, cruzados", text: "Os dois mapas astrais cruzados. Convide a outra pessoa por link; a pontuação é grátis.", href: "/mapa-do-casal", appHref: "/app/mapa-do-casal" },
  { title: "Tarot sim ou não", glyph: "pendulo", short: "Uma pergunta, uma carta, uma resposta", text: "Uma pergunta, uma carta, uma resposta. A carta e a resposta saem de graça.", href: "/tarot-sim-ou-nao", appHref: "/app/tarot#sim-ou-nao" },
  { title: "Baralho cigano", glyph: "cigano", short: "Três cartas lidas como uma frase", text: "Três das 36 cartas, lidas juntas como uma frase. A primeira é grátis.", href: "/baralho-cigano", appHref: "/app/baralho-cigano" },
  { title: "Mapa astral", glyph: "mapa", short: "Casas, nodos e todos os aspectos", text: "Essencial ou completo, com as 12 casas, os nodos lunares e todos os aspectos.", href: "/app/mapa-astral" },
  { title: "Revolução Solar", glyph: "revolucao", short: "O seu ano, do aniversário em diante", text: "O seu ano astrológico, a partir do instante em que o Sol volta ao ponto do seu nascimento.", href: "/app/revolucao-solar" },
  { title: "Tarot", glyph: "tarot", short: "Carta do dia e tiragens de três", text: "Uma carta grátis por dia e tiragens de três cartas para qualquer pergunta.", href: "/app/tarot" },
  { title: "Compatibilidade", glyph: "compatibilidade", short: "A química entre dois signos", text: "A química entre dois signos no amor, na amizade, na conversa e no desejo.", href: "/compatibilidade", appHref: "/app/compatibilidade" },
  { title: "Numerologia", glyph: "numerologia", short: "Os números do nome e da data", text: "Os números do seu nome e da sua data de nascimento.", href: "/app/numerologia" },
  { title: "Fases da Lua", glyph: "lua", short: "A Lua de hoje e as próximas", text: "A Lua de hoje e as próximas fases, com o que cada uma pede.", href: "/lua" },
];

/** As duas consultas que a página inicial mostra em destaque; no painel elas entram no baralho. */
export const HIGHLIGHTED: Consultation[] = [
  { title: `Seu ${FORECAST_YEAR}`, glyph: "ano", short: "O céu do ano sobre o seu mapa", text: `O céu de ${FORECAST_YEAR} calculado sobre o seu mapa, mês a mês.`, href: "/seu-ano", appHref: "/app/seu-ano" },
  { title: "Tarot do amor", glyph: "amor", short: "Essa pessoa pensa em mim?", text: "Escolha a pergunta e tire três cartas.", href: "/tarot-do-amor", appHref: "/app/tarot-do-amor" },
];

/**
 * As outras consultas como um baralho: no celular, cartas que deslizam para o lado
 * (a terceira aparece cortada, para mostrar que há mais); do tablet em diante, uma grade.
 */
export default function ConsultationDeck({ items = CONSULTATIONS, loggedIn = false }: { items?: Consultation[]; loggedIn?: boolean }) {
  return (
    <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.title} className="w-[40vw] max-w-44 shrink-0 snap-start sm:w-auto sm:max-w-none">
          <Link
            href={loggedIn && item.appHref ? item.appHref : item.href}
            className="group relative flex aspect-[3/4.4] h-full flex-col items-center rounded-xl border border-apricot/45 bg-linear-to-br from-[#2b3160] to-[#171c3a] px-3 pt-4 pb-4 text-center shadow-lg shadow-black/30 transition-colors hover:border-apricot sm:aspect-auto sm:flex-row sm:items-start sm:gap-5 sm:p-5 sm:text-left"
          >
            <CardFrame />
            {/* no celular o símbolo ocupa o meio da carta, como a figura de um arcano */}
            <span className="flex flex-1 items-center sm:flex-none">
              <Glyph name={item.glyph} className="h-16 w-16 shrink-0 text-apricot sm:h-12 sm:w-12" />
            </span>
            <span>
              <span className="block font-display text-lg leading-tight text-zinc-50 sm:text-xl">{item.title}</span>
              <span className="mt-1.5 block text-xs leading-snug text-zinc-400 sm:hidden">{item.short}</span>
              <span className="mt-1 hidden text-zinc-400 sm:block">{item.text}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Versão pequena, para o painel: uma fileira de cartas que desliza em qualquer tela. */
export function ConsultationRow({ items }: { items: Consultation[] }) {
  return (
    <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-3 [scrollbar-width:thin] [scrollbar-color:rgba(240,180,138,0.3)_transparent]">
      {items.map((item) => (
        <li key={item.title} className="w-[6.5rem] shrink-0 snap-start">
          <Link
            href={item.appHref ?? item.href}
            className="group relative flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-xl border border-apricot/45 bg-linear-to-br from-[#2b3160] to-[#171c3a] px-2 text-center shadow-lg shadow-black/30 transition-colors hover:border-apricot"
          >
            <CardFrame />
            <Glyph name={item.glyph} className="h-10 w-10 text-apricot" />
            <span className="font-display text-sm leading-tight text-zinc-50">{item.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Moldura interna, como nas cartas de tarot. */
function CardFrame() {
  return <span className="pointer-events-none absolute inset-1.5 rounded-lg border border-apricot/20" aria-hidden />;
}
