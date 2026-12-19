import type { Metadata } from "next";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import ProductGrid from "@/components/sections/ProductGrid";
import Link from "next/link";
import { PRODUCT_BY_ID } from "@/lib/products";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Consultas avulsas: Revolução Solar, mapa astral, tarot e sonhos",
  description: "Compre uma consulta avulsa sem assinatura: Revolução Solar (previsões do seu ano), leitura do mapa astral, interpretação de sonhos, tarot, compatibilidade e numerologia. Pix ou cartão.",
  alternates: { canonical: "/consultas" },
};

const FAQ = [
  ["Preciso assinar um plano?", "Não. A consulta avulsa é um pagamento único. O crédito fica na sua conta e você usa quando quiser — ele não expira."],
  ["Como pago?", "Com Pix ou cartão de crédito, em ambiente seguro da Stripe. Pagamentos por Pix são confirmados em poucos instantes."],
  ["E se eu já for assinante?", "Assinantes do Místico pagam 30% menos nas consultas avulsas. Os créditos somam com o plano: primeiro usamos a cota mensal, depois os créditos."],
  ["Posso pedir reembolso?", "Sim, em até 7 dias após a compra, se a consulta ainda não tiver sido utilizada."],
];

export default async function Page({ searchParams }: { searchParams: Promise<{ comprar?: string; status?: string; next?: string }> }) {
  const [{ comprar, status, next }, user] = await Promise.all([searchParams, getCurrentUser()]);
  const selected = comprar && PRODUCT_BY_ID[comprar] ? PRODUCT_BY_ID[comprar] : undefined;
  return (
    <SiteShell>
      <PageContainer>
        <header className="mb-12 max-w-2xl">
          <h1 className="text-5xl sm:text-6xl">Uma consulta, sem assinatura</h1>
          <p className="mt-4 text-lg text-zinc-300">Pague só pela leitura que quiser, no Pix ou no cartão. O crédito fica na sua conta e não expira.</p>
          {selected && <p role="status" className="mt-6 rounded-xl border border-apricot/40 bg-apricot/10 px-4 py-3 text-zinc-100">Sua conta está pronta. Agora é só finalizar a compra de <strong>{selected.name}</strong>.</p>}
          {status === "canceled" && <p className="mt-4 text-apricot">Pagamento cancelado. Nada foi cobrado.</p>}
          {status === "indisponivel" && <p className="mt-4 text-apricot">Pagamentos ainda não estão disponíveis neste ambiente.</p>}
          {status === "erro" && <p className="mt-4 text-sm text-red-300">Não foi possível iniciar o pagamento. Tente novamente.</p>}
          {status === "limite" && <p className="mt-4 text-sm text-red-300">Muitas tentativas de compra. Aguarde alguns minutos.</p>}
        </header>
        <ProductGrid highlightId={selected?.id} next={next} user={user} />
        <section className="mt-24 max-w-3xl">
          <hr className="horizon-rule mb-10" />
          <h2 className="mb-6 text-3xl">Perguntas frequentes</h2>
          <div className="divide-y divide-white/10 border-y border-white/10">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg text-zinc-100 [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="text-2xl leading-none text-apricot transition-transform group-open:rotate-45">+</span></summary>
                <p className="mt-3 max-w-2xl text-zinc-300">{a}</p>
              </details>
            ))}
          </div>
          <p className="mt-10 text-zinc-300">Usa com frequência? <Link href="/precos" className="text-apricot underline-offset-4 hover:underline">O plano Místico sai bem mais em conta</Link>.</p>
        </section>
      </PageContainer>
    </SiteShell>
  );
}
