"use client";

import Link from "next/link";

export type OfferInfo = { id: string; name: string; price: string };

/**
 * Saídas quando a cota acaba: a consulta avulsa (que, depois de paga, volta para esta mesma página)
 * ou os planos. Só aparece depois de um clique, então `window` já existe.
 */
export default function OfferLinks({ offer }: { offer?: OfferInfo }) {
  const here = typeof window === "undefined" ? "" : window.location.pathname + window.location.search;
  return (
    <span className="mt-2 flex flex-wrap gap-2">
      {offer && (
        <Link href={`/consultas?comprar=${offer.id}&next=${encodeURIComponent(here)}#${offer.id}`} className="rounded-full bg-apricot px-4 py-1.5 text-xs font-semibold text-[#1a2042]">
          Comprar {offer.name} por {offer.price}
        </Link>
      )}
      <Link href="/precos" className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-white/10">Ver planos</Link>
    </span>
  );
}
