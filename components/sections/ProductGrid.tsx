import { Check } from "lucide-react";
import { PRODUCTS, formatCents, priceFor, separatePrice } from "@/lib/products";
import type { CurrentUser } from "@/lib/auth";
import BuyButton from "./BuyButton";

type Props = {
  /** produto em destaque (ex.: o que a pessoa escolheu antes de criar a conta) */
  highlightId?: string;
  /** versão curta, sem a descrição longa */
  compact?: boolean;
  /** ids dos produtos a mostrar, na ordem; sem isso, mostra o catálogo inteiro */
  only?: string[];
  user?: CurrentUser | null;
  /** página de onde a pessoa veio: a compra do produto em destaque volta para lá */
  next?: string;
};

/** Vitrine de consultas avulsas (pagamento único). */
export default function ProductGrid({ highlightId, compact = false, only, user = null, next }: Props) {
  const list = only ? only.map((id) => PRODUCTS.find((p) => p.id === id)).filter((p) => p !== undefined) : PRODUCTS;
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((p) => {
        const focus = highlightId ? highlightId === p.id : !!p.highlight;
        const price = priceFor(p, user);
        // o preço riscado: o de quem não assina ou, num combo, o dos itens comprados separados
        const listPrice = Math.max(p.amount, separatePrice(p) ?? 0);
        return (
          <div id={p.id} key={p.id} className={`relative flex scroll-mt-24 flex-col rounded-2xl border p-6 ${focus ? "border-apricot/50 bg-[#232a52]/70" : "border-white/10 bg-[#232a52]/40"}`}>
            {p.exclusive && <p className="mb-1 text-sm text-apricot">Exclusivo do Oniria</p>}
            <h3 className="text-2xl">{p.name}</h3>
            <p className="text-sm text-zinc-400">{p.short}</p>
            {price < listPrice ? (
              <p className="mt-4 font-display text-3xl text-zinc-50">{formatCents(price)} <span className="text-base font-normal text-zinc-500 line-through">{formatCents(listPrice)}</span></p>
            ) : (
              <p className="mt-4 font-display text-3xl text-zinc-50">{formatCents(price)}</p>
            )}
            <p className="text-xs text-zinc-500">
              Pagamento único, no Pix ou no cartão
              {price < p.amount ? ", com preço de assinante" : p.grants ? ", mais barato que separados" : ""}.
            </p>
            {!compact && <p className="mt-3 text-sm text-zinc-300">{p.description}</p>}
            <ul className="my-5 flex-1 space-y-1.5 text-sm text-zinc-300">
              {p.bullets.map((b) => <li key={b} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />{b}</li>)}
            </ul>
            <BuyButton productId={p.id} next={highlightId === p.id ? next : undefined} variant={focus ? "primary" : "outline"} className="w-full" label={focus && highlightId ? "Finalizar compra" : "Comprar agora"} />
          </div>
        );
      })}
    </div>
  );
}
