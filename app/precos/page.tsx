import type { Metadata } from "next";
import Link from "next/link";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import Pricing from "@/components/sections/Pricing";
import ProductGrid from "@/components/sections/ProductGrid";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Planos e preços",
  description: "Plano Místico da Oniria: até 40 sonhos interpretados por mês, leitura do mapa astral, tarot, compatibilidade e numerologia. Teste grátis.",
  alternates: { canonical: "/precos" },
};

const FAQ = [
  ["Como funciona o teste grátis?", "Você cadastra o cartão e usa o plano Místico sem pagar nada durante o período de teste. Se cancelar antes do fim, não é cobrado. O teste vale uma vez por pessoa."],
  ["Posso cancelar quando quiser?", "Sim. O cancelamento é feito em um clique no portal de assinatura e o acesso segue até o fim do período pago."],
  ["Existe garantia?", "Sim: 7 dias após a 1ª cobrança. Se não gostar, cancele e receba o reembolso integral com um clique, direto no app."],
  ["Quais formas de pagamento?", "Assinaturas: cartão de crédito. Consultas avulsas: Pix ou cartão. Tudo processado com segurança pela Stripe; não guardamos os dados do seu cartão."],
  ["E se eu não quiser assinar?", "Sem problema: compre só a consulta que quiser (sonho, mapa astral, Revolução Solar…) com pagamento único no Pix ou cartão."],
  ["O que acontece quando o limite do mês acaba?", "Os limites renovam todo dia 1º. Se precisar de mais antes disso, use uma consulta avulsa: assinantes pagam 30% menos. Nada é cobrado automaticamente a mais."],
  ["As interpretações são previsões?", "Não. A Oniria é um produto de entretenimento e autoconhecimento que une simbolismo, psicologia e astrologia."],
];

export default async function Page({ searchParams }: { searchParams: Promise<{ plano?: string; status?: string }> }) {
  const [user, sp] = await Promise.all([getCurrentUser(), searchParams]);
  const yearly = sp.plano === "anual";
  return (
    <SiteShell>
      <PageContainer>
        <header className="mb-12 max-w-2xl">
          <h1 className="text-5xl sm:text-6xl">Tudo o que a Oniria lê, para você</h1>
          <p className="mt-4 text-lg text-zinc-300">Seus sonhos, seu mapa e as cartas, interpretados todos os dias. Comece grátis e assine quando fizer sentido.</p>
          <div className="mt-8 inline-flex rounded-full border border-white/15 p-1" role="group" aria-label="Período de cobrança">
            <Link href="/precos" aria-current={!yearly ? "page" : undefined} className={`rounded-full px-5 py-1.5 ${!yearly ? "bg-zinc-100 text-[#1a2042]" : "text-zinc-300 hover:text-zinc-50"}`}>Mensal</Link>
            <Link href="/precos?plano=anual" aria-current={yearly ? "page" : undefined} className={`rounded-full px-5 py-1.5 ${yearly ? "bg-zinc-100 text-[#1a2042]" : "text-zinc-300 hover:text-zinc-50"}`}>Anual, 33% menos</Link>
          </div>
          {sp.status === "canceled" && <p className="mt-4 text-apricot">Pagamento cancelado. Você pode tentar de novo quando quiser.</p>}
          {sp.status === "indisponivel" && <p className="mt-4 text-apricot">Pagamentos ainda não estão disponíveis neste ambiente.</p>}
          {sp.status === "erro" && <p className="mt-4 text-red-300">Não conseguimos iniciar o pagamento. Tente de novo.</p>}
        </header>
        <Pricing user={user} yearly={yearly} />
        <section className="mt-24">
          <hr className="horizon-rule mb-10" />
          <h2 className="text-3xl">Ou compre só o que precisa</h2>
          <p className="mb-8 mt-2 text-zinc-300">Consultas avulsas, com pagamento único no Pix ou no cartão. <Link href="/consultas" className="text-apricot underline-offset-4 hover:underline">Ver todas as consultas</Link></p>
          <ProductGrid compact only={["seu-ano", "tarot-amor", "revolucao-solar"]} user={user} />
        </section>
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
        </section>
      </PageContainer>
    </SiteShell>
  );
}
